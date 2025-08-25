from ..firestore_db import get_firestore_db
from ..models.firestore_models import EntryDocument, SummaryDocument, UserXPDocument, FollowDocument
from ..schemas.schemas import SummaryResponse
from firebase_admin import firestore
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from typing import List, Optional, Tuple
import uuid
import asyncio
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class EntryService:
    @staticmethod
    async def create_entry(text: str, timestamp: datetime, uid: Optional[str] = None) -> EntryDocument:
        """Create a new entry in Firestore"""
        logger.info(f"Creating new entry for user: {uid or 'new-user'}")
        logger.info(f"Timestamp: {timestamp}")
        db = get_firestore_db()
        
        # Generate a new ID for the entry
        entry = EntryDocument(
            uid=uid or str(uuid.uuid4()),
            text=text,
            timestamp=timestamp
        )
        
        # Convert entry to Firestore format
        entry_data = entry.to_dict()
        
        try:
            # Add to Firestore entries collection
            doc_ref = db.collection('entries').document()  # Let Firestore auto-generate ID
            doc_ref.set(entry_data)
            
            # Update entry with Firestore's document ID
            entry.id = doc_ref.id
            logger.info(f"Entry created successfully with ID: {entry.id}")
            
            # Generate and store summary asynchronously without waiting
            async def generate_summary():
                try:
                    mood, tip = await SummaryService.analyze_entry(text)
                    await SummaryService.create_summary(
                        date_start=timestamp,
                        date_end=timestamp,
                        mood=mood,
                        text=text,
                        tip=tip,
                        uid=entry.uid
                    )
                    logger.info(f"Summary created successfully for entry ID: {entry.id}")
                except Exception as summary_error:
                    logger.error(f"Error creating summary for entry: {str(summary_error)}")

            # Start summary generation in background
            asyncio.create_task(generate_summary())
            
            return entry
            
        except Exception as e:
            logger.error(f"Error creating entry: {str(e)}")
            raise Exception(f"Failed to create entry: {str(e)}")

    @staticmethod
    async def get_entries(uid: str = None, start_date: Optional[datetime] = None, end_date: Optional[datetime] = None) -> List[EntryDocument]:
        """Get all entries for a specific user ordered by timestamp descending"""
        if not uid:
            raise ValueError("User ID (uid) must be provided to retrieve entries.")
        db = get_firestore_db()
        
        try:
            # Query entries collection filtered by uid and ordered by timestamp
            entries_ref = db.collection('entries')
            query = entries_ref.where(filter=firestore.FieldFilter('uid', '==', uid))
            
            # Add date filtering if provided
            if start_date:
                query = query.where(filter=firestore.FieldFilter('timestamp', '>=', start_date))
            if end_date:
                query = query.where(filter=firestore.FieldFilter('timestamp', '<=', end_date))
            
            query = query.order_by('timestamp', direction=firestore.Query.DESCENDING)
            docs = query.stream()
            
            entries = []
            for doc in docs:
                entry_data = doc.to_dict()
                entry_data['id'] = doc.id
                entries.append(EntryDocument.from_dict(entry_data))
            
            return entries
            
        except Exception as e:
            logger.error(f"Error in get_entries: {str(e)}")
            raise Exception(f"Failed to retrieve entries: {str(e)}")
    
    @staticmethod
    async def get_entry_by_id(entry_id: str) -> Optional[EntryDocument]:
        """Get a single entry by ID"""
        db = get_firestore_db()
        
        doc_ref = db.collection('entries').document(entry_id)
        doc = doc_ref.get()
        
        if doc.exists:
            entry_data = doc.to_dict()
            entry_data['id'] = doc.id
            return EntryDocument.from_dict(entry_data)
        
        return None
    
    @staticmethod
    async def get_user_streak(uid: str) -> tuple[int, Optional[datetime]]:
        """Calculate consecutive days of entries ending yesterday"""
        if not uid or not uid.strip():
            raise ValueError("User ID (uid) must be provided")
        
        # Get all entries for the user
        entries = await EntryService.get_entries(uid.strip())
        
        if not entries:
            return 0, None
        
        # Group entries by date (ignoring time)
        from collections import defaultdict
        entries_by_date = defaultdict(list)
        
        for entry in entries:
            entry_date = entry.timestamp.date()
            entries_by_date[entry_date].append(entry)
        
        # Get yesterday's date
        from datetime import date, timedelta
        today = date.today()
        yesterday = today - timedelta(days=1)
        
        # Start counting from yesterday
        streak_count = 0
        current_date = yesterday
        last_entry_date = None
        
        # Find the most recent entry date for reference
        if entries:
            last_entry_date = max(entry.timestamp for entry in entries)
        
        # Count consecutive days with entries, starting from yesterday
        while current_date in entries_by_date:
            streak_count += 1
            current_date = current_date - timedelta(days=1)
        
        return streak_count, last_entry_date

class SummaryService:
    @staticmethod
    async def analyze_entry(entry_text: str) -> tuple[str, str]:
        """Analyze an entry to determine mood and generate a tip"""
        from ..services.openai_service import OpenAIService
        openai_service = OpenAIService()
        
        # Ask AI for mood and tip for this entry
        analysis_prompt = f"""Analyze this message and provide:
1. Classify the mood as one of: happy, sad, neutral, excited, anxious, tired
2. Give a short, helpful tip based on the context

Format your response exactly like this:
Mood: [mood word]
Tip: [your tip]

Message to analyze:
{entry_text}"""
        
        analysis = await openai_service.generate_completion(
            prompt=analysis_prompt,
            max_tokens=100
        )
        
        # Parse the response
        mood = "neutral"
        tip = ""
        for line in analysis.split('\n'):
            if line.startswith('Mood:'):
                mood = line.replace('Mood:', '').strip().lower()
                logger.info(f"Analyzed mood: {mood}")
            elif line.startswith('Tip:'):
                tip = line.replace('Tip:', '').strip()
                logger.debug(f"Generated tip: {tip}")
        
        return mood, tip

    @staticmethod
    async def create_summary(date_start: datetime, date_end: datetime, mood: str, text: str, tip: str, uid: str) -> SummaryDocument:
        """Create a new summary in Firestore"""
        logger.info(f"Creating new summary for user: {uid}")
        logger.info(f"Time: {date_start}, Mood: {mood}")
        db = get_firestore_db()
        
        summary = SummaryDocument(
            date_start=date_start,
            date_end=date_end,
            mood=mood,
            text=text,
            tip=tip,
            uid=uid
        )
        
        # Convert to Firestore format
        summary_data = summary.to_dict()
        
        # Add to Firestore summaries collection
        doc_ref = db.collection('summaries').document()
        doc_ref.set(summary_data)
        
        logger.info(f"Successfully created summary document for time: {date_start}")
        return summary
    
    @staticmethod
    async def get_summaries(uid: str) -> List[dict]:
        """Get all summaries for a specific user in frontend-compatible format"""
        logger.info(f"Fetching summaries for user: {uid}")
        db = get_firestore_db()
        # Initialize all_summaries list outside try block
        all_summaries = []
        
        try:
            # Get today's date range in UTC+1 timezone
            tz = timezone(timedelta(hours=1))
            now = datetime.now(tz)
            today = now.replace(hour=0, minute=0, second=0, microsecond=0)
            tomorrow = today + timedelta(days=1)

            logger.info(f"Fetching entries between {today} and {tomorrow}")
            # Get only today's entries for this user
            entries = await EntryService.get_entries(
                uid=uid,
                start_date=today,
                end_date=tomorrow
            )
            logger.info(f"Found {len(entries)} entries for today")
            
            # Get existing summaries to compare against entries
            summaries_ref = db.collection('summaries')
            query = summaries_ref.where(filter=firestore.FieldFilter('uid', '==', uid))
            existing_summaries = list(query.stream())
            
            # Create set of timestamps that already have summaries
            existing_timestamps = set()
            for summary in existing_summaries:
                if not summary.exists:
                    continue
                summary_data = summary.to_dict()
                # Check for both possible field names
                timestamp = summary_data.get('date_start') or summary_data.get('timestamp')
                if timestamp:
                    existing_timestamps.add(timestamp)
            print(len(entries))
            # Create summaries for entries without them
            for entry in entries:
                if entry.timestamp not in existing_timestamps:
                    try:
                        print("Here")
                        # Analyze entry and generate summary
                        mood, tip = await SummaryService.analyze_entry(entry.text)
                        
                        # Create summary with analysis
                        await SummaryService.create_summary(
                            date_start=entry.timestamp,
                            date_end=entry.timestamp,
                            mood=mood,
                            text=entry.text,
                            tip=tip,
                            uid=entry.uid
                        )
                        logger.info(f"Created missing summary for entry {entry.id}")
                    except Exception as entry_error:
                        logger.error(f"Error creating summary for entry {entry.id}: {str(entry_error)}")
                        continue
            
            # Query summaries collection filtered by uid (without ordering)
            query = summaries_ref.where(filter=firestore.FieldFilter('uid', '==', uid))
            docs = query.stream()
            # Load all summaries
            for doc in docs:
                try:
                    summary_data = doc.to_dict()
                    if 'timestamp' not in summary_data:
                        continue
                    summary = SummaryDocument.from_dict(summary_data)
                    
                    # Filter for current day only
                    summary_time = summary.date_start
                    if summary_time.tzinfo is None:
                        summary_time = summary_time.replace(tzinfo=timezone.utc)
                    # Convert to local time (UTC+1)
                    local_time = summary_time.astimezone(timezone(timedelta(hours=1)))
                    
                    # Check if summary is from today
                    if local_time.date() == today.date():
                        all_summaries.append(summary)
                except Exception as parse_error:
                    logger.error(f"Error parsing summary: {str(parse_error)}, Data: {summary_data}")
                    continue
            
            # Sort summaries by date_start in memory
            all_summaries.sort(key=lambda x: x.date_start, reverse=True)
            print("All summaries:", all_summaries)
            
            # Group sorted summaries by hourly time slots
            time_slots = {}
            for summary in all_summaries:
                # First ensure datetime has timezone info (assume UTC if naive)
                ts = summary.date_start
                if ts.tzinfo is None:
                    ts = ts.replace(tzinfo=timezone.utc)
                # Convert to local time (UTC+1)
                local_time = ts.astimezone(timezone(timedelta(hours=1)))
                # Get the hour of the summary in local time
                hour = local_time.replace(minute=0, second=0, microsecond=0)
                hour_end = hour + timedelta(hours=1)
                # Times are now in local timezone
                local_hour = hour
                local_hour_end = hour_end
                slot_key = f"{local_hour.strftime('%H:00')} - {local_hour_end.strftime('%H:00')}"
                
                # Create unique identifier for each message
                message_id = f"{summary.text}_{summary.date_start.isoformat()}"
                
                if slot_key not in time_slots:
                    # Store datetime objects for reliable sorting
                    time_slots[slot_key] = {
                        "start_time": local_hour.strftime('%H:00'),
                        "end_time": (local_hour + timedelta(hours=1)).strftime('%H:00'),
                        "messages": [],
                        "processed_messages": set(),  # Track processed messages
                        "_hour_start": hour,  # Used for sorting
                        "_hour_end": hour_end  # Used for duration calculations
                    }
                
                # Check for duplicates before adding
                if message_id not in time_slots[slot_key]["processed_messages"]:
                    time_slots[slot_key]["processed_messages"].add(message_id)
                    time_slots[slot_key]["messages"].append({
                    "timestamp": summary.date_start,
                    "mood": summary.mood,
                    "text": summary.text,
                    "tip": summary.tip,
                    "collapsed": True
                })
            
            # Sort messages within each time slot by timestamp
            for slot in time_slots.values():
                slot["messages"].sort(key=lambda x: x["timestamp"])
            
            # Convert time_slots to sorted list and handle empty case
            if not time_slots:
                logger.info("No entries found for user")
                return SummaryResponse(
                    time_chunks=[],
                    total_entries=0,
                    chunks_count=0
                )

            # Process time slots
            sorted_slots = []
            for slot_key, slot_data in time_slots.items():
                slot_data["total_entries"] = len(slot_data["messages"])
                sorted_slots.append(slot_data)
            
            # Sort slots by hour start time (descending)
            sorted_slots.sort(key=lambda x: x["_hour_start"], reverse=True)
            
            # Clean up internal fields and remove processed messages set before returning
            for slot in sorted_slots:
                slot.pop("_hour_start", None)
                slot.pop("_hour_end", None)
                slot.pop("processed_messages", None)

            if not sorted_slots:
                logger.info("No time slots found after processing")
                return SummaryResponse(
                    time_chunks=[],
                    total_entries=0,
                    chunks_count=0
                )
            
            total_entries = sum(slot["total_entries"] for slot in sorted_slots)
            
            # Calculate optimal chunk size
            if total_entries <= 4:
                target_chunks = total_entries
            else:
                target_chunks = 4
            
            chunk_count = min(target_chunks, len(sorted_slots))
            base_chunk_size = max(1, total_entries // chunk_count)
            remainder = total_entries % chunk_count if chunk_count > 1 else 0
            
            logger.info(f"Chunking {total_entries} entries into {chunk_count} chunks")
            logger.info(f"Base size: {base_chunk_size}, Remainder: {remainder}")
            
            # Group time slots into chunks
            time_chunks = []
            valid_slots = []
            
            # Validate time slots before processing
            for slot in sorted_slots:
                if "start_time" not in slot or "end_time" not in slot or not isinstance(slot["messages"], list):
                    logger.error(f"Invalid slot format, skipping: {slot}")
                    continue
                valid_slots.append(slot)
            
            if not valid_slots:
                logger.info("No valid slots found after validation")
                return SummaryResponse(
                    time_chunks=[],
                    total_entries=0,
                    chunks_count=0
                )
            
            current_chunk_slots = []
            current_entries = 0
            target_entries = base_chunk_size + (1 if remainder > 0 else 0)
            
            logger.info("=== Starting Chunk Creation ===")
            logger.info(f"Target entries per chunk: {target_entries}")
            logger.info(f"Number of valid slots to process: {len(valid_slots)}")
            print("valid slots:", valid_slots)
            for slot in valid_slots:
                slot_entries = len(slot["messages"])
                current_chunk_slots.append(slot)
                current_entries += slot_entries
                print("current_chunk_slots", current_chunk_slots)
                if current_entries >= target_entries and current_chunk_slots:
                    # Create chunk
                    try:
                        # Get earliest and latest times from the slots
                        slot_start_times = [slot["start_time"] for slot in current_chunk_slots]
                        slot_end_times = [slot["end_time"] for slot in current_chunk_slots]
                        earliest_time = min(slot_start_times)
                        latest_time = max(slot_end_times)
                        
                        # Calculate mood durations for the entire chunk
                        all_messages = []
                        for slot in current_chunk_slots:
                            all_messages.extend(slot["messages"])
                        
                        # Sort all messages by timestamp
                        all_messages.sort(key=lambda x: x["timestamp"])
                        
                        # Initialize variables for mood tracking
                        mood_summary = []
                        duration_tip = None
                        mood_durations = {}

                        # Calculate mood durations for the chunk
                        if all_messages:
                            chunk_start = all_messages[0]["timestamp"].replace(minute=0, second=0, microsecond=0)
                            chunk_end = (all_messages[-1]["timestamp"].replace(minute=0, second=0, microsecond=0) 
                                      + timedelta(hours=1))
                            timestamps = [chunk_start] + [msg["timestamp"] for msg in all_messages] + [chunk_end]
                            moods = ["neutral"] + [msg["mood"] for msg in all_messages]
                            
                            for i in range(len(timestamps) - 1):
                                duration = (timestamps[i + 1] - timestamps[i]).total_seconds() / 60
                                current_mood = moods[i]
                                if current_mood not in mood_durations:
                                    mood_durations[current_mood] = 0
                                mood_durations[current_mood] += duration
                            
                            # Calculate percentages and create summary
                            total_duration = sum(mood_durations.values())
                            mood_summary = []
                            valid_moods = {k: v for k, v in mood_durations.items() if k != "unknown"}
                            for mood, minutes in valid_moods.items():
                                percentage = (minutes / total_duration) * 100 if total_duration > 0 else 0
                                mood_summary.append({
                                    "mood": mood,
                                    "duration": f"{int(minutes)} minutes",
                                    "percentage": round(percentage, 1)
                                })
                            
                            # Sort by percentage descending
                            mood_summary.sort(key=lambda x: x["percentage"], reverse=True)
                            
                            # Generate tip for dominant mood
                            duration_tip = None
                            if mood_summary:
                                dominant_mood = mood_summary[0]
                                # Check for mood patterns across time slots
                                mood_pattern = dominant_mood['mood']
                                pattern_duration = int(dominant_mood['duration'].split()[0])  # Extract minutes
                                
                                # Create mood summary text
                                mood_summary_text = "Mood Summary:\n"
                                for mood_data in mood_summary:
                                    mood_summary_text += f"The user has been feeling {mood_data['mood']} for {mood_data['duration']}.\n"

                                duration_analysis_prompt = f"""Analyze these emotional patterns and provide specific advice for each:

{mood_summary_text}

Tips:
For each mood detected, provide a brief analysis and actionable advice (50-75 words per mood).
Focus on the duration of each emotion and what it might indicate.

Format your response exactly like this example:
Tips:
[Mood 1] for [duration] suggests [brief analysis]. [Specific advice].
[Mood 2] for [duration] indicates [brief analysis]. [Specific advice].
[etc.]

Example tip structure:
"Neutral for 94 minutes suggests emotional stability. Consider using this balanced state to plan your day or tackle important tasks."
"Tired for 20 minutes hints at a temporary energy dip. Take a short break, have a healthy snack, or get some fresh air."
"""

                                try:
                                    from ..services.openai_service import OpenAIService
                                    openai_service = OpenAIService()
                                    duration_tip = await openai_service.generate_completion(
                                        prompt=duration_analysis_prompt,
                                        max_tokens=300
                                    )
                                except Exception as e:
                                    logger.error(f"Error generating duration tip: {str(e)}")
                        else:
                            mood_summary = []
                            duration_tip = None
                        
                        chunk = {
                            "chunk_start": earliest_time,
                            "chunk_end": latest_time,
                            "time_slots": current_chunk_slots.copy(),
                            "entries_count": current_entries,
                            "mood_summary": mood_summary,
                            "duration_tip": duration_tip.strip() if duration_tip else None
                        }
                        time_chunks.append(chunk)
                        logger.info(f"Created chunk: {chunk['chunk_start']} - {chunk['chunk_end']} with {current_entries} entries")
                        
                        # Reset for next chunk
                        current_chunk_slots = []
                        current_entries = 0
                        remainder = max(0, remainder - 1)
                        target_entries = base_chunk_size + (1 if remainder > 0 else 0)
                    except Exception as e:
                        logger.error(f"Error creating chunk: {str(e)}")
                        raise
            
            # Add any remaining slots to the last chunk
            if current_chunk_slots:
                try:
                        # Get earliest and latest times from the slots
                        slot_start_times = [slot["start_time"] for slot in current_chunk_slots]
                        slot_end_times = [slot["end_time"] for slot in current_chunk_slots]
                        earliest_time = min(slot_start_times)
                        latest_time = max(slot_end_times)
                        
                        # Calculate mood durations for the remaining chunk
                        all_messages = []
                        for slot in current_chunk_slots:
                            all_messages.extend(slot["messages"])
                        
                        # Sort all messages by timestamp
                        all_messages.sort(key=lambda x: x["timestamp"])
                        
                        # Calculate mood durations for the chunk
                        if all_messages:
                            chunk_start = all_messages[0]["timestamp"].replace(minute=0, second=0, microsecond=0)
                            chunk_end = (all_messages[-1]["timestamp"].replace(minute=0, second=0, microsecond=0) 
                                      + timedelta(hours=1))
                            
                            # Calculate mood durations
                            mood_durations = {}
                            timestamps = [chunk_start] + [msg["timestamp"] for msg in all_messages] + [chunk_end]
                            moods = ["neutral"] + [msg["mood"] for msg in all_messages]
                            
                            for i in range(len(timestamps) - 1):
                                duration = (timestamps[i + 1] - timestamps[i]).total_seconds() / 60
                                current_mood = moods[i]
                                if current_mood not in mood_durations:
                                    mood_durations[current_mood] = 0
                                mood_durations[current_mood] += duration
                            
                            # Calculate percentages and create summary
                            total_duration = sum(mood_durations.values())
                            mood_summary = []
                            valid_moods = {k: v for k, v in mood_durations.items() if k != "unknown"}
                            for mood, minutes in valid_moods.items():
                                percentage = (minutes / total_duration) * 100 if total_duration > 0 else 0
                                mood_summary.append({
                                    "mood": mood,
                                    "duration": f"{int(minutes)} minutes",
                                    "percentage": round(percentage, 1)
                                })
                            
                            # Sort by percentage descending
                            mood_summary.sort(key=lambda x: x["percentage"], reverse=True)
                            
                            # Generate tip for dominant mood
                            duration_tip = None
                            if mood_summary:
                                dominant_mood = mood_summary[0]
                                # Check for mood patterns across time slots
                                mood_pattern = dominant_mood['mood']
                                pattern_duration = int(dominant_mood['duration'].split()[0])  # Extract minutes
                                
                                # Create mood summary text
                                mood_summary_text = "Mood Summary:\n"
                                for mood_data in mood_summary:
                                    mood_summary_text += f"The user has been feeling {mood_data['mood']} for {mood_data['duration']}.\n"

                                duration_analysis_prompt = f"""Analyze these emotional patterns and provide specific advice for each:

{mood_summary_text}

Tips:
For each mood detected, provide a brief analysis and actionable advice (50-75 words per mood).
Focus on the duration of each emotion and what it might indicate.

Format your response exactly like this example:
Tips:
[Mood 1] for [duration] suggests [brief analysis]. [Specific advice].
[Mood 2] for [duration] indicates [brief analysis]. [Specific advice].
[etc.]

Example tip structure:
"Neutral for 94 minutes suggests emotional stability. Consider using this balanced state to plan your day or tackle important tasks."
"Tired for 20 minutes hints at a temporary energy dip. Take a short break, have a healthy snack, or get some fresh air."
"""

                                try:
                                    from ..services.openai_service import OpenAIService
                                    openai_service = OpenAIService()
                                    duration_tip = await openai_service.generate_completion(
                                        prompt=duration_analysis_prompt,
                                        max_tokens=300  # Increased for longer, more detailed tips
                                    )
                                    logger.info(f"Generated pattern analysis tip: {duration_tip}")
                                    logger.info(f"For mood: {mood_pattern} ({pattern_duration} minutes, {dominant_mood['percentage']}%)")
                                except Exception as e:
                                    logger.error(f"Error generating duration tip: {str(e)}")
                                    duration_tip = None
                        else:
                            mood_summary = []
                            duration_tip = None
                        
                        chunk = {
                            "chunk_start": earliest_time,
                            "chunk_end": latest_time,
                            "time_slots": current_chunk_slots.copy(),
                            "entries_count": current_entries,
                            "mood_summary": mood_summary,
                            "duration_tip": duration_tip.strip() if duration_tip else None
                        }
                        time_chunks.append(chunk)
                        logger.info(f"Created final chunk: {chunk['chunk_start']} - {chunk['chunk_end']} with {current_entries} entries")
                except Exception as e:
                    logger.error(f"Error creating final chunk: {str(e)}")
                    raise
            
            # Log chunk details before creating response
            logger.info("=== Final Chunk Details ===")
            for i, chunk in enumerate(time_chunks):
                logger.info(f"Chunk {i + 1}:")
                logger.info(f"  Time range: {chunk['chunk_start']} - {chunk['chunk_end']}")
                logger.info(f"  Entries: {chunk['entries_count']}")
                logger.info(f"  Slots: {len(chunk['time_slots'])}")

            # Create proper response object with validation
            if not time_chunks:
                logger.info("No valid chunks created, returning empty response")
                return SummaryResponse(
                    time_chunks=[],
                    total_entries=0,
                    chunks_count=0
                )

            # Validate all chunks have required fields and format
            validated_chunks = []
            for chunk in time_chunks:
                try:
                    # Ensure all required fields are present
                    if not all(key in chunk for key in ["chunk_start", "chunk_end", "time_slots", "entries_count"]):
                        logger.error(f"Missing required fields in chunk: {chunk}")
                        continue

                    # Ensure time_slots is a list
                    if not isinstance(chunk["time_slots"], list):
                        logger.error(f"time_slots must be a list: {chunk}")
                        continue

                    # Ensure entries_count is an integer
                    if not isinstance(chunk["entries_count"], int):
                        chunk["entries_count"] = len(chunk["time_slots"])
                        logger.warning(f"Converted entries_count to int: {chunk['entries_count']}")

                    validated_chunks.append(chunk)
                except Exception as e:
                    logger.error(f"Error validating chunk: {str(e)}")
                    continue

            # Ensure we have valid data
            if not validated_chunks and total_entries > 0:
                logger.warning("No valid chunks but entries exist, possible data corruption")
                
            response = SummaryResponse(
                time_chunks=validated_chunks,
                total_entries=total_entries,
                chunks_count=len(validated_chunks)
            )
            
            return response
            
        except Exception as e:
            logger.error(f"Error in get_summaries: {str(e)}")
            logger.error("Traceback:", exc_info=True)  # Log full traceback
            
            # Try to regenerate missing summaries before failing
            try:
                if not all_summaries:
                    entries = await EntryService.get_entries(uid)
                    logger.info(f"Found {len(entries)} entries to process as summaries")
                    
                    for entry in entries:
                        # Analyze entry and generate summary
                        try:
                            mood, tip = await SummaryService.analyze_entry(entry.text)
                            
                            # Create summary with analysis
                            await SummaryService.create_summary(
                                date_start=entry.timestamp,
                                date_end=entry.timestamp,
                                mood=mood,
                                text=entry.text,
                                tip=tip,
                                uid=entry.uid
                            )
                            logger.info(f"Created summary for entry {entry.id}")
                        except Exception as entry_error:
                            logger.error(f"Error processing entry {entry.id}: {str(entry_error)}")
                            continue
                    
                    # Try getting summaries again after regeneration
                    return await SummaryService.get_summaries(uid)
                
            except Exception as retry_error:
                logger.error(f"Error during summary regeneration: {str(retry_error)}")
                logger.error("Traceback:", exc_info=True)
            
            # If we can't fix it, raise the original error
            raise Exception(f"Failed to retrieve summaries: {str(e)}")

class UserXPService:
    @staticmethod
    def calculate_level_info(total_xp: int) -> tuple[int, int, int]:
        """Calculate level information from total XP"""
        if total_xp < 0:
            total_xp = 0
            
        level = 1
        xp_used = 0
        
        while True:
            xp_required_for_level = level * 100
            if total_xp < xp_used + xp_required_for_level:
                # User is in this level
                current_level_xp = total_xp - xp_used
                xp_needed = xp_required_for_level - current_level_xp
                return level, current_level_xp, xp_needed
            
            xp_used += xp_required_for_level
            level += 1
    
    @staticmethod
    async def get_xp(uid: str) -> int:
        """Get current XP for a user, returns 0 if user doesn't exist"""
        if not uid or not uid.strip():
            raise ValueError("User ID (uid) must be provided")
        
        db = get_firestore_db()
        
        try:
            doc_ref = db.collection('user_xp').document(uid)
            doc = doc_ref.get()
            
            if doc.exists:
                data = doc.to_dict()
                return data.get('xp', 0)
            else:
                # User doesn't exist, return 0
                return 0
                
        except Exception as e:
            logger.error(f"Error in get_xp: {str(e)}")
            raise Exception(f"Failed to retrieve XP: {str(e)}")
    
    @staticmethod
    async def add_xp(uid: str, xp: int) -> int:
        """Add XP to user's current total, returns new total"""
        if not uid or not uid.strip():
            raise ValueError("User ID (uid) must be provided")
        
        if xp < 0:
            raise ValueError("XP amount must be non-negative")
        
        db = get_firestore_db()
        
        try:
            doc_ref = db.collection('user_xp').document(uid)
            doc = doc_ref.get()
            
            current_time = datetime.now()
            
            if doc.exists:
                # User exists, add to current XP
                data = doc.to_dict()
                current_xp = data.get('xp', 0)
                new_xp = max(0, current_xp + xp)  # Ensure minimum 0
                
                # Update document
                doc_ref.update({
                    'xp': new_xp,
                    'last_updated': current_time
                })
                
                return new_xp
            else:
                # User doesn't exist, create new document
                new_xp = max(0, xp)  # Ensure minimum 0
                user_xp_doc = UserXPDocument(
                    uid=uid,
                    xp=new_xp,
                    last_updated=current_time
                )
                
                doc_ref.set(user_xp_doc.to_dict())
                return new_xp
                
        except Exception as e:
            logger.error(f"Error in add_xp: {str(e)}")
            raise Exception(f"Failed to add XP: {str(e)}")
    
    @staticmethod
    async def update_xp(uid: str, xp: int) -> int:
        """Set user's XP to a specific value, returns new total"""
        if not uid or not uid.strip():
            raise ValueError("User ID (uid) must be provided")
        
        if xp < 0:
            raise ValueError("XP value must be non-negative")
        
        db = get_firestore_db()
        
        try:
            doc_ref = db.collection('user_xp').document(uid)
            current_time = datetime.now()
            
            user_xp_doc = UserXPDocument(
                uid=uid,
                xp=xp,
                last_updated=current_time
            )
            
            # Set document (creates if doesn't exist, updates if exists)
            doc_ref.set(user_xp_doc.to_dict())
            
            return xp
            
        except Exception as e:
            logger.error(f"Error in update_xp: {str(e)}")
            raise Exception(f"Failed to update XP: {str(e)}")

class UserService:
    @staticmethod
    async def get_all_users() -> List[tuple]:
        """Get all user IDs and emails from Firebase Auth, excluding users with null emails"""
        from firebase_admin import auth
        db = get_firestore_db()
        
        try:
            # First get all user IDs from user_xp collection (active users)
            docs = db.collection('user_xp').stream()
            user_ids = [doc.id for doc in docs]
            
            # Get user details from Firebase Auth for each user
            users_with_emails = []
            
            for uid in user_ids:
                try:
                    # Get user record from Firebase Auth
                    user_record = auth.get_user(uid)
                    email = user_record.email if hasattr(user_record, 'email') else None
                    display_name = user_record.display_name if hasattr(user_record, 'display_name') else None
                    
                    # Only add users with valid emails (exclude null/None emails)
                    if email is not None:
                        users_with_emails.append((uid, email, display_name))
                        
                except auth.UserNotFoundError:
                    # User exists in Firestore but not in Firebase Auth
                    # Skip users not found in Firebase Auth (they would have no email anyway)
                    continue
                except Exception as user_error:
                    print(f"Error getting user {uid}: {str(user_error)}")
                    # Skip users with errors (they might not have valid email data)
                    continue
            
            return users_with_emails
            
        except Exception as e:
            print(f"Error in get_all_users: {str(e)}")
            raise Exception(f"Failed to retrieve all users: {str(e)}")

class FollowService:
    @staticmethod
    async def get_followed_users(uid: str) -> List[Tuple[str, Optional[str], Optional[str]]]:
        """Get all users that a specific user follows
        
        Returns:
            List of tuples: (followed_uid, email, display_name)
        """
        if not uid or not uid.strip():
            raise ValueError("User ID (uid) must be provided")
        
        db = get_firestore_db()
        
        try:
            # Query follows collection to get all users this user follows
            follows_ref = db.collection('follows')
            query = follows_ref.where(filter=firestore.FieldFilter('follower_uid', '==', uid.strip()))
            docs = query.stream()
            
            followed_uids = []
            for doc in docs:
                follow_data = doc.to_dict()
                followed_uids.append(follow_data['followed_uid'])
            
            # Get user details from Firebase Auth for each followed user
            from firebase_admin import auth
            followed_users = []
            
            for followed_uid in followed_uids:
                try:
                    # Get user record from Firebase Auth
                    user_record = auth.get_user(followed_uid)
                    email = user_record.email if hasattr(user_record, 'email') else None
                    display_name = user_record.display_name if hasattr(user_record, 'display_name') else None
                    followed_users.append((followed_uid, email, display_name))
                except auth.UserNotFoundError:
                    # User exists in follow relationship but not in Firebase Auth
                    followed_users.append((followed_uid, None, None))
                except Exception as user_error:
                    print(f"Error getting followed user {followed_uid}: {str(user_error)}")
                    followed_users.append((followed_uid, None, None))
            
            return followed_users
            
        except Exception as e:
            print(f"Error in get_followed_users: {str(e)}")
            raise Exception(f"Failed to retrieve followed users: {str(e)}")
    
    @staticmethod
    async def add_follow(follower_uid: str, followed_uid: str) -> FollowDocument:
        """Add a follow relationship
        
        Args:
            follower_uid: User who is following
            followed_uid: User being followed
            
        Returns:
            FollowDocument: Created follow relationship
            
        Raises:
            ValueError: If trying to self-follow or relationship already exists
        """
        print(f"\n=== FOLLOW SERVICE DEBUG ===")
        print(f"follower_uid: '{follower_uid}' (type: {type(follower_uid)})")
        print(f"followed_uid: '{followed_uid}' (type: {type(followed_uid)})")
        
        if not follower_uid or not follower_uid.strip():
            raise ValueError("Follower UID must be provided and cannot be empty")
        
        if not followed_uid or not followed_uid.strip():
            raise ValueError("Followed UID must be provided and cannot be empty")
        
        follower_uid = follower_uid.strip()
        followed_uid = followed_uid.strip()
        
        print(f"After stripping - follower_uid: '{follower_uid}', followed_uid: '{followed_uid}'")
        
        # Prevent self-following
        if follower_uid == followed_uid:
            raise ValueError("Users cannot follow themselves")
        
        db = get_firestore_db()
        
        try:
            print("Checking for existing follow relationship...")
            # Check if relationship already exists
            follows_ref = db.collection('follows')
            query = follows_ref.where(filter=firestore.FieldFilter('follower_uid', '==', follower_uid))
            query = query.where(filter=firestore.FieldFilter('followed_uid', '==', followed_uid))
            existing_docs = list(query.stream())
            
            if existing_docs:
                print(f"Found {len(existing_docs)} existing relationships")
                raise ValueError("Follow relationship already exists")
            
            print("No existing relationship found, creating new one...")
            # Create new follow relationship
            follow_doc = FollowDocument(
                follower_uid=follower_uid,
                followed_uid=followed_uid,
                created_at=datetime.now()
            )
            
            print(f"Created follow document: {follow_doc}")
            
            # Add to Firestore follows collection
            doc_ref = db.collection('follows').document(follow_doc.id)
            doc_ref.set(follow_doc.to_dict())
            
            print(f"Successfully saved to Firestore with doc ID: {follow_doc.id}")
            print(f"=== FOLLOW SERVICE SUCCESS ===\n")
            
            return follow_doc
            
        except ValueError:
            # Re-raise ValueError as-is (business logic errors)
            raise
        except Exception as e:
            print(f"ERROR: Unexpected error in add_follow: {str(e)}")
            import traceback
            traceback.print_exc()
            raise Exception(f"Failed to add follow relationship: {str(e)}")
    
    @staticmethod
    async def remove_follow(follower_uid: str, followed_uid: str) -> bool:
        """Remove a follow relationship
        
        Args:
            follower_uid: User who is following
            followed_uid: User being followed
            
        Returns:
            bool: True if relationship was removed, False if it didn't exist
        """
        if not follower_uid or not follower_uid.strip():
            raise ValueError("Follower UID must be provided")
        
        if not followed_uid or not followed_uid.strip():
            raise ValueError("Followed UID must be provided")
        
        follower_uid = follower_uid.strip()
        followed_uid = followed_uid.strip()
        
        db = get_firestore_db()
        
        try:
            # Find the follow relationship
            follows_ref = db.collection('follows')
            query = follows_ref.where(filter=firestore.FieldFilter('follower_uid', '==', follower_uid))
            query = query.where(filter=firestore.FieldFilter('followed_uid', '==', followed_uid))
            docs = list(query.stream())
            
            if not docs:
                return False  # Relationship doesn't exist
            
            # Delete all matching documents (should only be one)
            for doc in docs:
                doc.reference.delete()
            
            return True
            
        except Exception as e:
            print(f"Error in remove_follow: {str(e)}")
            raise Exception(f"Failed to remove follow relationship: {str(e)}")
    
    @staticmethod
    async def get_leaderboard_data(uid: str) -> List:
        """Get leaderboard data for followed users + requesting user
        
        Returns:
            List of LeaderboardUser objects with uid, name, stroke, xp_level, email
        """
        if not uid or not uid.strip():
            raise ValueError("User ID (uid) must be provided")
        
        from ..schemas.schemas import LeaderboardUser
        from firebase_admin import auth
        
        try:
            # 1. Get followed users
            followed_users = await FollowService.get_followed_users(uid.strip())
            
            # 2. Get requesting user's info from Firebase Auth
            try:
                requesting_user_record = auth.get_user(uid.strip())
                requesting_user_email = requesting_user_record.email if hasattr(requesting_user_record, 'email') else None
                requesting_user_name = requesting_user_record.display_name if hasattr(requesting_user_record, 'display_name') else None
                requesting_user_tuple = (uid.strip(), requesting_user_email, requesting_user_name)
            except auth.UserNotFoundError:
                # User not found in Firebase Auth
                requesting_user_tuple = (uid.strip(), None, None)
            except Exception as e:
                print(f"Error getting requesting user info: {str(e)}")
                requesting_user_tuple = (uid.strip(), None, None)
            
            # 3. Combine followed users with requesting user
            all_users = followed_users + [requesting_user_tuple]
            
            # 4. For each user, collect leaderboard data
            leaderboard_users = []
            
            for user_uid, email, display_name in all_users:
                try:
                    # Get XP and calculate level
                    total_xp = await UserXPService.get_xp(user_uid)
                    current_level, _, _ = UserXPService.calculate_level_info(total_xp)
                    
                    # Get streak (stroke)
                    try:
                        streak_count, _ = await EntryService.get_user_streak(user_uid)
                    except Exception as streak_error:
                        print(f"Error getting streak for user {user_uid}: {str(streak_error)}")
                        streak_count = None  # If no data or error
                    
                    leaderboard_users.append(LeaderboardUser(
                        uid=user_uid,
                        name=display_name,
                        stroke=streak_count,
                        xp_level=current_level,
                        email=email
                    ))
                    
                except Exception as user_error:
                    print(f"Error processing user {user_uid}: {str(user_error)}")
                    # Still add user with default values if there's an error
                    leaderboard_users.append(LeaderboardUser(
                        uid=user_uid,
                        name=display_name,
                        stroke=None,
                        xp_level=1,  # Default level
                        email=email
                    ))
            
            return leaderboard_users
            
        except Exception as e:
            print(f"Error in get_leaderboard_data: {str(e)}")
            raise Exception(f"Failed to get leaderboard data: {str(e)}")
