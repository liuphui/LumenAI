from ..models.models import Job, Entry
from sqlalchemy.orm import Session
from datetime import datetime
from uuid import UUID
from fastapi import HTTPException, BackgroundTasks
import json
import asyncio

class JobService:
    @staticmethod
    async def create_job(db: Session) -> Job:
        job = Job(
            status="scheduled",
            data=json.dumps({"entries": []})
        )
        db.add(job)
        db.commit()
        db.refresh(job)

        # Start processing in background
        asyncio.create_task(JobService.process_job(db, job))
        
        return job  # Return job immediately

    @staticmethod
    async def get_job(db: Session, job_id: str) -> Job:
        try:
            UUID(job_id)  # Validate UUID format
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid job ID format")
            
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
            
        return job

    @staticmethod
    async def process_job(db: Session, job: Job) -> Job:
        job.status = "in_progress"
        db.commit()
        
        try:
            # Create and store 5 mood entries
            job.data = json.dumps({
                "entries": [
                    {
                        "mood": "happy",
                        "text": "Had a productive morning team meeting! Everyone was engaged and we made great progress on project planning. The positive energy really set a good tone for the day.",
                        "tip": "Schedule important meetings in the morning when energy levels are high. Capture action items immediately while discussions are fresh.",
                        "t_start": 10,
                        "t_end": 12
                    },
                    {
                        "mood": "regular",
                        "text": "Focused on code reviews and documentation during lunch hours. Making steady progress but feeling the mid-day energy dip.",
                        "tip": "Take a proper lunch break away from your desk. A short walk can help maintain focus for the afternoon ahead.",
                        "t_start": 12,
                        "t_end": 14
                    },
                    {
                        "mood": "sad",
                        "text": "Encountered some challenging bugs that took longer than expected to resolve. The production issue was more complex than initially thought.",
                        "tip": "When stuck on difficult problems, take a 5-minute break. Try rubber duck debugging or discuss with a colleague for fresh perspective.",
                        "t_start": 14,
                        "t_end": 16
                    },
                    {
                        "mood": "regular",
                        "text": "Making good progress on the new feature implementation. Unit tests are passing and code is starting to come together.",
                        "tip": "Break large tasks into smaller, manageable chunks. Celebrate small wins as you complete each part.",
                        "t_start": 16,
                        "t_end": 18
                    },
                    {
                        "mood": "happy",
                        "text": "Successfully deployed the latest changes and received positive feedback from the team. All tests are green and documentation is updated.",
                        "tip": "End your day by noting what went well and planning tomorrow's priorities. This helps maintain momentum.",
                        "t_start": 18,
                        "t_end": 20
                    }
                ]
            })
            job.status = "finished"

        except Exception as e:
            job.status = "failed"
            job.error = str(e)
            
        db.commit()
        db.refresh(job)
        return job

class EntryService:
    @staticmethod
    async def create_entry(db: Session, text: str, timestamp: datetime) -> Entry:
        entry = Entry(
            text=text,
            timestamp=timestamp
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry
