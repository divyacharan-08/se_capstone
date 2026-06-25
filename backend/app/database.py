import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Fetch database URL from environment variables
# For docker, it will default to mysql connection.
# For local fallback, we will support SQLite to make testing/debugging instant.
DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "sqlite:///./smart_expense_tracker.db"
)

# SQLite-specific arguments (not needed for MySQL)
connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    DATABASE_URL, 
    connect_args=connect_args
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
