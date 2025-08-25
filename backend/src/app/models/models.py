from sqlalchemy import Column, String, DateTime, JSON, Text
import uuid
from datetime import datetime
from ..database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Entry(Base):
    __tablename__ = "entries"

    id = Column(String, primary_key=True, default=generate_uuid)
    text = Column(Text, nullable=False)
    timestamp = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Job(Base):
    __tablename__ = "jobs"

    id = Column(String, primary_key=True, default=generate_uuid)
    status = Column(String, nullable=False, default="finished")
    error = Column(String, nullable=True)
    data = Column(JSON, nullable=False)  # For storing multiple mood entries
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
