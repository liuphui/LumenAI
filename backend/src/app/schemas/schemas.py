from pydantic import BaseModel, Field
from typing import Optional, Dict, List, Any
from datetime import datetime
from enum import Enum

class Emotion(str, Enum):
    HAPPY = "happy"
    SAD = "sad"
    NEUTRAL = "neutral"
    EXCITED = "excited"
    ANXIOUS = "anxious"
    TIRED = "tired"

class EntryResponse(BaseModel):
    uid: str
    id: str
    timestamp: datetime
    text: str

class EntryCreate(BaseModel):
    text: str = Field(..., max_length=1000)
    timestamp: datetime
    uid: str

class MessageWithTip(BaseModel):
    timestamp: datetime
    mood: str
    text: str
    tip: str
    collapsed: bool = True

class MoodDuration(BaseModel):
    mood: str
    duration: str
    percentage: float

class ChunkTimeSlot(BaseModel):
    """Represents a grouped time period with multiple entries"""
    start_time: str
    end_time: str
    messages: List[Dict[str, Any]]  # More flexible message structure
    mood_summary: List[MoodDuration]
    duration_tip: Optional[str] = None
    total_entries: int

    model_config = {"populate_by_name": True, "arbitrary_types_allowed": True}

class MessageDict(BaseModel):
    """Helper model for validating message dictionaries"""
    timestamp: datetime
    mood: str
    text: str
    tip: str
    collapsed: bool = True

class TimeChunkSchema(BaseModel):
    """Schema for validating time chunk data"""
    chunk_start: str  # e.g., "13:00"
    chunk_end: str    # e.g., "16:00"
    time_slots: List[Dict[str, Any]]  # More flexible time slot structure
    entries_count: int

    model_config = {"populate_by_name": True, "arbitrary_types_allowed": True}

class TimeChunk(TimeChunkSchema):
    """Represents a larger time chunk containing entries from several hours"""
    # Inherits from TimeChunkSchema but can be extended with additional validation
    pass

class SummaryResponse(BaseModel):
    time_chunks: List[Dict[str, Any]] = []  # Using Dict for more flexible validation
    total_entries: int = 0
    chunks_count: int = 0
    
    model_config = {"populate_by_name": True, "arbitrary_types_allowed": True}

class SummaryCreate(BaseModel):
    date_start: datetime = Field(alias="date-start")
    date_end: datetime = Field(alias="date-end")
    mood: Emotion
    text: str
    tip: str
    uid: str
    
    model_config = {"populate_by_name": True}

class MessageResponse(BaseModel):
    message: str

class ErrorResponse(BaseModel):
    message: str

class RelaxingActivityResponse(BaseModel):
    id: str
    name: str
    duration: str
    category: str
    difficulty: str
    icon: str
    instructions: str
    description: str
    timer_duration: int

class AudioEntryResponse(BaseModel):
    success: bool
    message: str

class XPResponse(BaseModel):
    uid: str
    total_xp: int
    current_level: int
    current_level_xp: int
    xp_needed_for_next_level: int
    last_updated: datetime

class XPAddRequest(BaseModel):
    xp: int

class XPUpdateRequest(BaseModel):
    xp: int

class AudioEntryWithData(BaseModel):
    uid: str
    audio_data: bytes
    transcribed_text: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
class StreakResponse(BaseModel):
    uid: str
    streak_count: int
    last_entry_date: Optional[datetime]

class QuoteResponse(BaseModel):
    id: str
    text: str
    author: str
    category: str

class UserInfo(BaseModel):
    uid: str
    email: Optional[str]
    display_name: Optional[str]

class AllUsersResponse(BaseModel):
    users: List[UserInfo]
    count: int

class FollowCreateRequest(BaseModel):
    followed_uid: str

class FollowedListResponse(BaseModel):
    followed_users: List[UserInfo]
    count: int

class FollowResponse(BaseModel):
    message: str
    success: bool

class LeaderboardUser(BaseModel):
    uid: str
    name: Optional[str]  # display_name from Firebase Auth
    stroke: Optional[int]  # streak count, null if no data
    xp_level: int
    email: Optional[str]

class AudioRecordingResponse(BaseModel):
    id: str
    timestamp: datetime
    text: str  # The transcribed text
    audio_data: str  # Base64 encoded audio data

class LeaderboardResponse(BaseModel):
    users: List[LeaderboardUser]
    count: int
