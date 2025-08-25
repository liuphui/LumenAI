from fastapi import APIRouter, HTTPException, Query, UploadFile, File
from ...schemas.schemas import (
    EntryCreate,
    EntryResponse,
    SummaryResponse,
    MessageResponse,
    ErrorResponse,
    RelaxingActivityResponse,
    AudioEntryResponse,
    AudioRecordingResponse,
    XPResponse,
    XPAddRequest,
    XPUpdateRequest,
    AudioEntryWithData,
    StreakResponse,
    QuoteResponse,
    AllUsersResponse,
    UserInfo,
    FollowCreateRequest,
    FollowedListResponse,
    FollowResponse,
    LeaderboardResponse
)
from ...schemas.openai_schemas import (
    CompletionRequest,
    CompletionResponse,
    EmbeddingRequest,
    EmbeddingResponse
)
from ...services.openai_service import OpenAIService
from ...services.firestore_service import EntryService, SummaryService, UserXPService, UserService, FollowService
from ...services.relaxing_activity_service import RelaxingActivityService
from ...services.audio_service import AudioService
from ...services.quote_service import QuoteService
from typing import List, Optional
from datetime import datetime

router = APIRouter()
openai_service = OpenAIService()

@router.post("/openai/completion",
    response_model=CompletionResponse,
    responses={
        200: {"model": CompletionResponse},
        500: {"model": ErrorResponse}
    }
)
async def generate_completion(request: CompletionRequest):
    try:
        text = await openai_service.generate_completion(
            prompt=request.prompt,
            model=request.model,
            max_tokens=request.max_tokens,
            temperature=request.temperature
        )
        return CompletionResponse(text=text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/followed/{uid}",
    response_model=FollowedListResponse,
    responses={
        200: {"model": FollowedListResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_followed_users(uid: str):
    """Get list of users that the specified user follows"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        followed_users_tuples = await FollowService.get_followed_users(uid.strip())
        
        # Convert tuples to UserInfo objects
        followed_users = [
            UserInfo(uid=followed_uid, email=email, display_name=display_name)
            for followed_uid, email, display_name in followed_users_tuples
        ]
        
        return FollowedListResponse(
            followed_users=followed_users,
            count=len(followed_users)
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/followed/{uid}",
    response_model=FollowResponse,
    responses={
        200: {"model": FollowResponse},
        400: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def add_follow(uid: str, request: FollowCreateRequest):
    """Add a follow relationship"""
    try:
        print(f"\n=== ADD FOLLOW DEBUG ===")
        print(f"URL uid parameter: '{uid}'")
        print(f"Request object: {request}")
        print(f"Request followed_uid: '{getattr(request, 'followed_uid', 'MISSING')}'")
        
        if not uid or not uid.strip():
            print(f"ERROR: Invalid uid parameter")
            raise HTTPException(status_code=422, detail="User ID (uid) is required and cannot be empty")
        
        if not hasattr(request, 'followed_uid'):
            print(f"ERROR: Request missing followed_uid attribute")
            raise HTTPException(status_code=422, detail="Request body must contain 'followed_uid' field")
        
        if not request.followed_uid or not request.followed_uid.strip():
            print(f"ERROR: followed_uid is empty or invalid")
            raise HTTPException(status_code=422, detail="Followed UID is required and cannot be empty")
        
        follower_uid = uid.strip()
        followed_uid = request.followed_uid.strip()
        
        print(f"Processed - follower_uid: '{follower_uid}', followed_uid: '{followed_uid}'")
        
        # uid is the user doing the following, followed_uid is the user being followed
        result = await FollowService.add_follow(
            follower_uid=follower_uid,
            followed_uid=followed_uid
        )
        
        print(f"Follow service result: {result}")
        print(f"=== ADD FOLLOW SUCCESS ===\n")
        
        return FollowResponse(
            message="Follow relationship created successfully",
            success=True
        )
        
    except ValueError as e:
        # Handle business logic errors (self-follow, duplicate follow)
        print(f"ERROR: Business logic validation failed: {str(e)}")
        raise HTTPException(status_code=422, detail=f"Validation error: {str(e)}")
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        print(f"ERROR: Unexpected error in add_follow: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.delete("/followed/{uid}/{followed_uid}",
    response_model=FollowResponse,
    responses={
        200: {"model": FollowResponse},
        400: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def remove_follow(uid: str, followed_uid: str):
    """Remove a follow relationship"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        if not followed_uid or not followed_uid.strip():
            raise HTTPException(status_code=400, detail="Followed UID is required")
        
        # uid is the follower, followed_uid is the user being unfollowed
        success = await FollowService.remove_follow(
            follower_uid=uid.strip(),
            followed_uid=followed_uid.strip()
        )
        
        if not success:
            raise HTTPException(status_code=404, detail="Follow relationship not found")
        
        return FollowResponse(
            message="Follow relationship removed successfully",
            success=True
        )
        
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/openai/embedding",
    response_model=EmbeddingResponse,
    responses={
        200: {"model": EmbeddingResponse},
        500: {"model": ErrorResponse}
    }
)
async def generate_embedding(request: EmbeddingRequest):
    try:
        embedding = await openai_service.generate_embeddings(
            text=request.text,
            model=request.model
        )
        return EmbeddingResponse(embedding=embedding)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/entries",
    response_model=List[EntryResponse],
    responses={
        200: {"model": List[EntryResponse]},
        500: {"model": ErrorResponse}
    }
)
async def get_entries(
    uid: str,
    start_date: Optional[datetime] = Query(None, description="Filter entries from this date (inclusive)"),
    end_date: Optional[datetime] = Query(None, description="Filter entries until this date (inclusive)")
):
    try:
        entries = await EntryService.get_entries(uid, start_date, end_date)
        return [EntryResponse(
            uid=entry.uid,
            id=entry.id,
            timestamp=entry.timestamp,
            text=entry.text
        ) for entry in entries]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/audio_entry_with_data",
    response_model=AudioEntryResponse,
    responses={
        200: {"model": AudioEntryResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def create_audio_entry_with_data(
    uid: str,
    file: UploadFile = File(...)
):
    """Create a new entry from an audio file, storing the audio data as bytes"""
    try:
        print(f"Received file: {file.filename}")
        print(f"Content type: {file.content_type}")
        print(f"File headers: {file.headers}")
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
            
        uid = uid.strip()
        
        # Accept any audio file format, but verify it's an audio file
        if not file.content_type.startswith('audio/'):
            print(f"Rejected file with content type: {file.content_type}")
            raise HTTPException(status_code=400, detail="File must be an audio file")

        print(f"Processing file: {file.filename}")
        print(f"Content type: {file.content_type}")
        print(f"Headers: {dict(file.headers)}")

        success, message = await AudioService.process_audio_entry(file, uid)
        
        return AudioEntryResponse(
            success=success,
            message=message
        )

    except Exception as e:
        print(f"Error processing audio: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/audio_recordings/{uid}",
    response_model=List[AudioRecordingResponse],
    responses={
        200: {"model": List[AudioRecordingResponse]},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_audio_recordings(uid: str):
    """Get all audio recordings for a user"""
    try:
        recordings = await AudioService.get_user_recordings(uid)
        return recordings
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/audio_entry",
    response_model=AudioEntryResponse,
    responses={
        200: {"model": AudioEntryResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def create_audio_entry(
    uid: str,
    file: UploadFile = File(...)
):
    """Create a new entry from an audio file"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
            
        uid = uid.strip()  # Clean up any whitespace

        if not file.filename.lower().endswith(('.mp3', '.wav', '.m4a', '.ogg')):
            raise HTTPException(status_code=400, detail="Unsupported file format")

        success = await AudioService.transcribe_and_save(file, uid)
        
        if success:
            return AudioEntryResponse(
                success=True,
                message="Audio processed and entry created successfully"
            )
        else:
            return AudioEntryResponse(
                success=False,
                message="Failed to process audio file"
            )

    except Exception as e:
        print(f"Error processing audio: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/new_entry", 
    response_model=MessageResponse,
    responses={
        201: {"model": MessageResponse},
        400: {"model": ErrorResponse},
        401: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    },
    status_code=201
)
async def create_entry(entry: EntryCreate):
    try:
        await EntryService.create_entry(
            text=entry.text,
            timestamp=entry.timestamp,
            uid=entry.uid
        )
        return MessageResponse(message="Entry created successfully")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/summaries",
    response_model=SummaryResponse,
    responses={
        200: {"model": SummaryResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_summaries(uid: str):
    """Get all summaries for a user from Firestore, grouped by time slots"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")

        response = await SummaryService.get_summaries(uid.strip())
        # If it's already a SummaryResponse, return it directly
        if isinstance(response, SummaryResponse):
            return response
            
        # If it's a dict, convert it to SummaryResponse
        if isinstance(response, dict):
            return SummaryResponse(**response)
            
        # Otherwise, try to access attributes (for other object types)
        try:
            return SummaryResponse(
                time_chunks=response.time_chunks,
                total_entries=response.total_entries,
                chunks_count=response.chunks_count
            )
        except AttributeError as e:
            raise HTTPException(
                status_code=500,
                detail=f"Invalid response format from summary service: {str(e)}"
            )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/relaxing_activity",
    response_model=RelaxingActivityResponse,
    responses={
        200: {"model": RelaxingActivityResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_relaxing_activity():
    """Get a random relaxing activity suggestion"""
    try:
        activity = await RelaxingActivityService.get_random_activity()
        return RelaxingActivityResponse(
            id=activity["id"],
            name=activity["name"],
            duration=activity["duration"],
            category=activity["category"],
            difficulty=activity["difficulty"],
            icon=activity["icon"],
            instructions=activity["instructions"],
            description=activity["description"],
            timer_duration=activity["timer_duration"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/user/{uid}/xp",
    response_model=XPResponse,
    responses={
        200: {"model": XPResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_user_xp(uid: str):
    """Get current XP and level information for a user"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        total_xp = await UserXPService.get_xp(uid.strip())
        
        # Calculate level information
        current_level, current_level_xp, xp_needed_for_next_level = UserXPService.calculate_level_info(total_xp)
        
        # Get the user document to get last_updated timestamp
        from ...firestore_db import get_firestore_db
        db = get_firestore_db()
        doc_ref = db.collection('user_xp').document(uid.strip())
        doc = doc_ref.get()
        
        if doc.exists:
            data = doc.to_dict()
            last_updated = data.get('last_updated', datetime.now())
        else:
            # User doesn't exist, use current time
            last_updated = datetime.now()
        
        return XPResponse(
            uid=uid.strip(),
            total_xp=total_xp,
            current_level=current_level,
            current_level_xp=current_level_xp,
            xp_needed_for_next_level=xp_needed_for_next_level,
            last_updated=last_updated
        )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/user/{uid}/xp/add",
    response_model=XPResponse,
    responses={
        200: {"model": XPResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def add_user_xp(uid: str, request: XPAddRequest):
    """Add XP to user's current total"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        if request.xp < 0:
            raise HTTPException(status_code=400, detail="XP amount must be non-negative")
        
        new_xp = await UserXPService.add_xp(uid.strip(), request.xp)
        
        # Calculate level information
        current_level, current_level_xp, xp_needed_for_next_level = UserXPService.calculate_level_info(new_xp)
        
        # Get the updated document to return full XP response
        from ...firestore_db import get_firestore_db
        db = get_firestore_db()
        doc_ref = db.collection('user_xp').document(uid.strip())
        doc = doc_ref.get()
        data = doc.to_dict()
        
        return XPResponse(
            uid=uid.strip(),
            total_xp=new_xp,
            current_level=current_level,
            current_level_xp=current_level_xp,
            xp_needed_for_next_level=xp_needed_for_next_level,
            last_updated=data.get('last_updated', datetime.now())
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/leaderboard/{uid}",
    response_model=LeaderboardResponse,
    responses={
        200: {"model": LeaderboardResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_leaderboard(uid: str):
    """Get leaderboard data for followed users + requesting user"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        leaderboard_users = await FollowService.get_leaderboard_data(uid.strip())
        
        return LeaderboardResponse(
            users=leaderboard_users,
            count=len(leaderboard_users)
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/get_all_users",
    response_model=AllUsersResponse,
    responses={
        200: {"model": AllUsersResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_all_users():
    """Get all user IDs and emails from Firebase/Firestore"""
    try:
        users_tuples = await UserService.get_all_users()
        
        # Convert tuples to UserInfo objects
        users = [
            UserInfo(uid=uid, email=email, display_name=display_name) 
            for uid, email, display_name in users_tuples
        ]
        
        return AllUsersResponse(
            users=users,
            count=len(users)
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/streak/{uid}",
    response_model=StreakResponse,
    responses={
        200: {"model": StreakResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_user_streak(uid: str):
    """Get the number of consecutive days the user has made entries, starting from yesterday"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        streak_count, last_entry_date = await EntryService.get_user_streak(uid.strip())
        
        return StreakResponse(
            uid=uid.strip(),
            streak_count=streak_count,
            last_entry_date=last_entry_date
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/quote/{uid}",
    response_model=QuoteResponse,
    responses={
        200: {"model": QuoteResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_quote(uid: str):
    """Get a random motivational quote"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        quote = await QuoteService.get_random_quote()
        return QuoteResponse(
            id=quote["id"],
            text=quote["text"],
            author=quote["author"],
            category=quote["category"]
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/user/{uid}/xp",
    response_model=XPResponse,
    responses={
        200: {"model": XPResponse},
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def update_user_xp(uid: str, request: XPUpdateRequest):
    """Set user's XP to a specific value"""
    try:
        if not uid or not uid.strip():
            raise HTTPException(status_code=400, detail="User ID (uid) is required")
        
        if request.xp < 0:
            raise HTTPException(status_code=400, detail="XP value must be non-negative")
        
        new_xp = await UserXPService.update_xp(uid.strip(), request.xp)
        
        # Calculate level information
        current_level, current_level_xp, xp_needed_for_next_level = UserXPService.calculate_level_info(new_xp)
        
        # Get the updated document to return full XP response
        from ...firestore_db import get_firestore_db
        db = get_firestore_db()
        doc_ref = db.collection('user_xp').document(uid.strip())
        doc = doc_ref.get()
        data = doc.to_dict()
        
        return XPResponse(
            uid=uid.strip(),
            total_xp=new_xp,
            current_level=current_level,
            current_level_xp=current_level_xp,
            xp_needed_for_next_level=xp_needed_for_next_level,
            last_updated=data.get('last_updated', datetime.now())
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
