import io
import base64
from typing import Optional, List
from datetime import datetime
from openai import OpenAI
from fastapi import UploadFile
from ..models.firestore_models import EntryDocument
from ..firestore_db import get_firestore_db
from ..schemas.schemas import AudioRecordingResponse

class AudioService:
    @staticmethod
    async def get_user_recordings(uid: str) -> List[AudioRecordingResponse]:
        """Get all audio recordings for a user from Firestore"""
        try:
            db = get_firestore_db()
            entries_ref = db.collection('entries')
            # Query entries that have audio_data for this user
            query = entries_ref.where('uid', '==', uid).where('audio_data', '!=', None)
            recordings = []
            for doc in query.stream():
                entry_dict = doc.to_dict()
                if entry_dict.get('audio_data'):
                    recordings.append(AudioRecordingResponse(
                        id=doc.id,
                        timestamp=entry_dict['timestamp'],
                        text=entry_dict['text'],
                        audio_data=base64.b64encode(entry_dict['audio_data']).decode('ascii')  # Encode as base64
                    ))
            return recordings
        except Exception as e:
            print(f"Error getting recordings: {str(e)}")
            raise

    @staticmethod
    async def transcribe_audio(audio_data: bytes) -> str:
        """Transcribe audio data using OpenAI Whisper API"""
        client = OpenAI()
        try:
            # Create a temporary file-like object for Whisper, extension doesn't matter
            audio_file = io.BytesIO(audio_data)
            audio_file.name = "audio.m4a"  # Whisper accepts various formats
            
            # Transcribe using newer client API
            response = client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_file
            )
            
            return response.text
        except Exception as e:
            print(f"Error in transcription: {str(e)}")
            raise

    @staticmethod
    async def process_audio_entry(file: UploadFile, uid: str) -> tuple[bool, str]:
        """Process audio file and save entry with audio data"""
        try:
            # Read audio file content
            audio_data = await file.read()
            
            # Log audio file details
            print(f"Processing audio file: {file.filename}")
            print(f"Audio content type: {file.content_type}")
            print(f"Audio data size: {len(audio_data)} bytes")
            
            # Transcribe the audio
            transcribed_text = await AudioService.transcribe_audio(audio_data)
            print(f"Transcribed text: {transcribed_text}")
            
            # Create new entry document
            entry = EntryDocument(
                uid=uid,
                text=transcribed_text,
                timestamp=datetime.utcnow(),
                audio_data=audio_data
            )
            
            # Save to Firestore
            db = get_firestore_db()
            entries_ref = db.collection('entries')
            entries_ref.document(entry.id).set(entry.to_dict())
            
            return True, "Audio processed and entry created successfully"
        except Exception as e:
            print(f"Error processing audio entry: {str(e)}")
            return False, str(e)
