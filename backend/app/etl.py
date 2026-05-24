import time
import logging
from datetime import datetime
import requests
import pandas as pd
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert
from app.models import CurrencyRate, ETLLog

logger = logging.getLogger("etl")
logging.basicConfig(level=logging.INFO)

def fetch_nbp_table(table_name: str, last_n: int = 30) -> list:
    url = f"https://api.nbp.pl/api/exchangerates/tables/{table_name}/last/{last_n}/?format=json"
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        if not data or not isinstance(data, list):
            logger.warning(f"Unexpected NBP response format for table {table_name}")
            return []
            
        parsed_rates = []
        for table_info in data:
            effective_date = table_info.get("effectiveDate")
            rates = table_info.get("rates", [])
            for rate in rates:
                parsed_rates.append({
                    "currency_name": rate.get("currency"),
                    "currency_code": rate.get("code"),
                    "rate": rate.get("mid"),
                    "effective_date": effective_date,
                    "source_system": f"NBP_Table_{table_name.upper()}"
                })
        return parsed_rates
    except Exception as e:
        logger.error(f"Failed to fetch table {table_name} from NBP API: {e}")
        raise e

def transform_rates(raw_data: list) -> tuple[pd.DataFrame, pd.DataFrame]:
    if not raw_data:
        empty_df = pd.DataFrame(columns=["currency_code", "currency_name", "rate", "effective_date", "processed_at", "source_system"])
        return empty_df, empty_df

    df = pd.DataFrame(raw_data)

    # 1. Clean types
    # Ensure types and strip whitespace
    df["currency_code"] = df["currency_code"].astype(str).str.strip().str.upper()
    df["currency_name"] = df["currency_name"].astype(str).str.strip()
    df["rate"] = pd.to_numeric(df["rate"], errors="coerce")
    df["effective_date"] = pd.to_datetime(df["effective_date"], errors="coerce").dt.date

    # 2. Validation / Negative Testing Checks
    # Reject if currency_code is not exactly 3 characters, rate <= 0, or any vital field is null
    is_valid = (
        df["currency_code"].notna() & (df["currency_code"].str.len() == 3) &
        df["rate"].notna() & (df["rate"] > 0) &
        df["effective_date"].notna() &
        df["currency_name"].notna() & (df["currency_name"] != "")
    )

    valid_df = df[is_valid].copy()
    rejected_df = df[~is_valid].copy()

    # 3. Add metadata to valid records
    processed_at = datetime.utcnow()
    valid_df["processed_at"] = processed_at

    return valid_df, rejected_df

def load_rates(db: Session, valid_df: pd.DataFrame) -> int:
    if valid_df.empty:
        return 0

    records_loaded = 0
    records = valid_df.to_dict(orient="records")

    for record in records:
        stmt = insert(CurrencyRate).values(
            currency_code=record["currency_code"],
            currency_name=record["currency_name"],
            rate=record["rate"],
            effective_date=record["effective_date"],
            processed_at=record["processed_at"],
            source_system=record["source_system"]
        )
        
        # Postgres upsert using code + date
        stmt = stmt.on_conflict_do_update(
            index_elements=["currency_code", "effective_date"],
            set_={
                "rate": stmt.excluded.rate,
                "currency_name": stmt.excluded.currency_name,
                "processed_at": stmt.excluded.processed_at,
                "source_system": stmt.excluded.source_system
            }
        )
        db.execute(stmt)
        records_loaded += 1

    db.commit()
    return records_loaded

def run_etl(db: Session) -> dict:
    started_at = datetime.utcnow()
    total_fetched = 0
    total_loaded = 0
    total_rejected = 0
    error_message = None
    status = "Success"

    try:
        logger.info("Starting ETL pipeline...")
        # Extract
        raw_rates = []
        for table in ["A", "B"]:
            limit = 30 if table.upper() == "A" else 10
            table_rates = fetch_nbp_table(table, last_n=limit)
            raw_rates.extend(table_rates)
            
        total_fetched = len(raw_rates)
        logger.info(f"Extracted {total_fetched} records from NBP tables.")

        # Transform
        valid_df, rejected_df = transform_rates(raw_rates)
        total_rejected = len(rejected_df)
        
        if total_rejected > 0:
            logger.warning(f"Rejected {total_rejected} invalid records during transformation.")
            for _, row in rejected_df.iterrows():
                logger.warning(f"Rejected row details: {row.to_dict()}")

        # Load
        total_loaded = load_rates(db, valid_df)
        logger.info(f"Successfully loaded {total_loaded} records into the database.")

    except Exception as e:
        status = "Failed"
        error_message = str(e)
        logger.error(f"ETL Pipeline execution failed: {e}")
        db.rollback()

    finally:
        finished_at = datetime.utcnow()
        execution_time_ms = (finished_at - started_at).total_seconds() * 1000

        # Log to db
        log_entry = ETLLog(
            status=status,
            records_fetched=total_fetched,
            records_loaded=total_loaded,
            records_rejected=total_rejected,
            execution_time_ms=execution_time_ms,
            error_message=error_message,
            started_at=started_at,
            finished_at=finished_at
        )
        db.add(log_entry)
        db.commit()

        logger.info(f"ETL pipeline finished with status: {status} in {execution_time_ms:.2f}ms")

    return {
        "status": status,
        "records_fetched": total_fetched,
        "records_loaded": total_loaded,
        "records_rejected": total_rejected,
        "execution_time_ms": execution_time_ms,
        "error_message": error_message
    }
