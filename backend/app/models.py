from sqlalchemy import Column, Integer, String, Float, Date, DateTime, UniqueConstraint
from app.database import Base

class CurrencyRate(Base):
    __tablename__ = "currency_rates"

    id = Column(Integer, primary_key=True, index=True)
    currency_code = Column(String(3), nullable=False, index=True)
    currency_name = Column(String(100), nullable=False)
    rate = Column(Float, nullable=False)
    effective_date = Column(Date, nullable=False, index=True)
    processed_at = Column(DateTime, nullable=False)
    source_system = Column(String(50), nullable=False)

    __table_args__ = (
        UniqueConstraint("currency_code", "effective_date", name="uq_currency_rate_code_date"),
    )

class ETLLog(Base):
    __tablename__ = "etl_logs"

    id = Column(Integer, primary_key=True, index=True)
    status = Column(String(20), nullable=False)  # Success or Failed
    records_fetched = Column(Integer, nullable=False)
    records_loaded = Column(Integer, nullable=False)
    records_rejected = Column(Integer, nullable=False)
    execution_time_ms = Column(Float, nullable=False)
    error_message = Column(String, nullable=True)
    started_at = Column(DateTime, nullable=False)
    finished_at = Column(DateTime, nullable=False)
