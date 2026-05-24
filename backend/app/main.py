import logging
from datetime import date
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models, schemas, database
from app.database import engine, SessionLocal, get_db
from app.etl import run_etl

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

# Create tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="RateFlow API", version="1.0.0")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local docker-compose setup
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        # If database is empty, run ETL automatically to populate it
        rate_count = db.query(models.CurrencyRate).count()
        if rate_count == 0:
            logger.info("Database is empty. Running initial ETL pipeline...")
            run_etl(db)
        else:
            logger.info(f"Database already contains {rate_count} rate records.")
    except Exception as e:
        logger.error(f"Error during startup ETL: {e}")
    finally:
        db.close()

@app.get("/api/rates/latest", response_model=List[schemas.CurrencyRateResponse])
def get_latest_rates(db: Session = Depends(get_db)):
    """
    Returns the most recent rates for all currencies.
    Uses DISTINCT ON in PostgreSQL to find the latest rate per currency.
    """
    try:
        rates = (
            db.query(models.CurrencyRate)
            .distinct(models.CurrencyRate.currency_code)
            .order_by(models.CurrencyRate.currency_code, models.CurrencyRate.effective_date.desc())
            .all()
        )
        return rates
    except Exception as e:
        logger.error(f"Failed to fetch latest rates: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

@app.get("/api/rates/history/{code}", response_model=List[schemas.HistoricalRateResponse])
def get_currency_history(
    code: str,
    start_date: Optional[date] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[date] = Query(None, description="End date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """
    Returns historical data for a specific currency filtered by optional date range.
    """
    query = db.query(models.CurrencyRate).filter(
        func.lower(models.CurrencyRate.currency_code) == code.lower()
    )

    if start_date:
        query = query.filter(models.CurrencyRate.effective_date >= start_date)
    if end_date:
        query = query.filter(models.CurrencyRate.effective_date <= end_date)

    rates = query.order_by(models.CurrencyRate.effective_date.asc()).all()

    if not rates:
        raise HTTPException(
            status_code=404, 
            detail=f"No rate history found for currency code '{code}'"
        )
    return rates

@app.get("/api/qa/metrics", response_model=List[schemas.ETLLogResponse])
def get_qa_metrics(db: Session = Depends(get_db)):
    """
    Returns data quality logs from the etl_logs table.
    """
    try:
        logs = db.query(models.ETLLog).order_by(models.ETLLog.started_at.desc()).limit(100).all()
        return logs
    except Exception as e:
        logger.error(f"Failed to fetch QA metrics: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

@app.post("/api/etl/trigger", response_model=schemas.ETLTriggerResponse)
def trigger_etl(db: Session = Depends(get_db)):
    """
    Manually triggers the ETL pipeline on-demand.
    """
    result = run_etl(db)
    if result["status"] == "Failed":
        raise HTTPException(
            status_code=500, 
            detail=f"ETL pipeline execution failed: {result['error_message']}"
        )
    
    return schemas.ETLTriggerResponse(
        status=result["status"],
        message="ETL pipeline completed successfully",
        records_fetched=result["records_fetched"],
        records_loaded=result["records_loaded"],
        records_rejected=result["records_rejected"]
    )
