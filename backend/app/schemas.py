from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional

class CurrencyRateResponse(BaseModel):
    currency_code: str
    currency_name: str
    rate: float
    effective_date: date
    processed_at: datetime
    source_system: str

    class Config:
        from_attributes = True

class HistoricalRateResponse(BaseModel):
    currency_code: str
    currency_name: str
    rate: float
    effective_date: date

    class Config:
        from_attributes = True

class ETLLogResponse(BaseModel):
    id: int
    status: str
    records_fetched: int
    records_loaded: int
    records_rejected: int
    execution_time_ms: float
    error_message: Optional[str] = None
    started_at: datetime
    finished_at: datetime

    class Config:
        from_attributes = True

class ETLTriggerResponse(BaseModel):
    status: str
    message: str
    records_fetched: Optional[int] = None
    records_loaded: Optional[int] = None
    records_rejected: Optional[int] = None
