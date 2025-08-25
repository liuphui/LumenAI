from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class EntryDocument(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    uid: str
    text: str
    timestamp: datetime
    audio_path: Optional[str] = None
    audio_data: Optional[bytes] = None  # For storing audio file as bytes
    
    def to_dict(self):
        """Convert to dictionary for Firestore"""
        data = {
            "uid": self.uid,
            "id": self.id,
            "timestamp": self.timestamp,
            "text": self.text
        }
        if self.audio_path:
            data["audio_path"] = self.audio_path
        if self.audio_data:
            data["audio_data"] = self.audio_data
        return data
    
    @classmethod
    def from_dict(cls, doc_dict: dict, doc_id: str = None):
        """Create from Firestore dictionary"""
        if doc_id:
            doc_dict["id"] = doc_id
        return cls(**doc_dict)

class SummaryDocument(BaseModel):
    """Firestore document model for summary collection"""
    date_start: datetime = Field(default_factory=datetime.now)  # No alias, we use timestamp in to_dict
    date_end: datetime = Field(default_factory=datetime.now)
    mood: str
    text: str
    tip: str
    uid: str
    
    model_config = {"populate_by_name": True}
    
    def to_dict(self):
        """Convert to dictionary for Firestore"""
        return {
            "timestamp": self.date_start,  # Primary timestamp field
            "mood": self.mood,
            "text": self.text,
            "tip": self.tip,
            "uid": self.uid
        }
    
    @classmethod
    def from_dict(cls, doc_dict: dict, doc_id: str = None):
        """Create from Firestore dictionary"""
        # Map Firestore fields to model fields
        model_data = {
            "date_start": doc_dict.get("timestamp", datetime.now()),
            "date_end": doc_dict.get("timestamp", datetime.now()),  # Use same timestamp for both
            "mood": doc_dict.get("mood", "neutral"),
            "text": doc_dict.get("text", ""),
            "tip": doc_dict.get("tip", ""),
            "uid": doc_dict.get("uid", "")
        }
        return cls(**model_data)

class UserXPDocument(BaseModel):
    """Firestore document model for user XP collection"""
    uid: str
    xp: int = 0
    last_updated: datetime
    
    def to_dict(self):
        """Convert to dictionary for Firestore"""
        return {
            "uid": self.uid,
            "xp": self.xp,
            "last_updated": self.last_updated
        }
    
    @classmethod
    def from_dict(cls, doc_dict: dict, doc_id: str = None):
        """Create from Firestore dictionary"""
        return cls(**doc_dict)

class FollowDocument(BaseModel):
    """Firestore document model for follow relationships"""
    id: str = Field(default_factory=generate_uuid)
    follower_uid: str
    followed_uid: str
    created_at: datetime
    
    def to_dict(self):
        """Convert to dictionary for Firestore"""
        return {
            "id": self.id,
            "follower_uid": self.follower_uid,
            "followed_uid": self.followed_uid,
            "created_at": self.created_at
        }
    
    @classmethod
    def from_dict(cls, doc_dict: dict, doc_id: str = None):
        """Create from Firestore dictionary"""
        if doc_id:
            doc_dict["id"] = doc_id
        return cls(**doc_dict)
