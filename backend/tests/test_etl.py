import pytest
from datetime import date, datetime
import pandas as pd
from app.etl import transform_rates

def test_transform_rates_valid():
    raw_data = [
        {"currency_name": " US Dollar ", "currency_code": " usd ", "rate": 3.95, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
        {"currency_name": "Euro", "currency_code": "EUR", "rate": 4.30, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"}
    ]
    
    valid_df, rejected_df = transform_rates(raw_data)
    
    assert len(valid_df) == 2
    assert len(rejected_df) == 0
    
    # Check standardization and cleaning
    assert valid_df.iloc[0]["currency_code"] == "USD"
    assert valid_df.iloc[0]["currency_name"] == "US Dollar"
    assert valid_df.iloc[0]["rate"] == 3.95
    assert valid_df.iloc[0]["effective_date"] == date(2026, 5, 24)
    
    assert valid_df.iloc[1]["currency_code"] == "EUR"
    assert valid_df.iloc[1]["currency_name"] == "Euro"
    assert valid_df.iloc[1]["rate"] == 4.30
    assert valid_df.iloc[1]["effective_date"] == date(2026, 5, 24)
    
    # Check metadata columns
    assert "processed_at" in valid_df.columns
    assert isinstance(valid_df.iloc[0]["processed_at"], datetime)

def test_transform_rates_filtering():
    raw_data = [
        # Valid
        {"currency_name": "Euro", "currency_code": "EUR", "rate": 4.30, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
        # Negative rate (should be filtered)
        {"currency_name": "Negative USD", "currency_code": "USD", "rate": -1.0, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
        # Zero rate (should be filtered)
        {"currency_name": "Zero EUR", "currency_code": "EUR", "rate": 0.0, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
        # Null rate (should be filtered)
        {"currency_name": "Null CAD", "currency_code": "CAD", "rate": None, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
        # Invalid code length (should be filtered)
        {"currency_name": "Invalid Code", "currency_code": "USDD", "rate": 4.0, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
        # Missing date (should be filtered)
        {"currency_name": "No Date", "currency_code": "CHF", "rate": 4.5, "effective_date": None, "source_system": "NBP_Table_A"},
        # Empty name (should be filtered)
        {"currency_name": "", "currency_code": "GBP", "rate": 5.1, "effective_date": "2026-05-24", "source_system": "NBP_Table_A"},
    ]
    
    valid_df, rejected_df = transform_rates(raw_data)
    
    assert len(valid_df) == 1
    assert len(rejected_df) == 6
    
    assert valid_df.iloc[0]["currency_code"] == "EUR"
    
    # Verify rejected reasons exist in rejected_df
    rejected_codes = rejected_df["currency_code"].tolist()
    assert "USDD" in rejected_codes
    assert "USD" in rejected_codes  # the negative rate
    assert "GBP" in rejected_df["currency_code"].values  # because name is empty
