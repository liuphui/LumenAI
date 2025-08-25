#!/usr/bin/env python3
"""Test script to verify Firestore integration"""

import sys
import os
sys.path.append('src')

import asyncio
from datetime import datetime
from src.app.services.firestore_service import EntryService, SummaryService, JobService

async def test_firestore():
    print("Testing Firestore integration...")
    
    # Use a consistent test uid for all operations
    test_uid = "test-user-firestore-123"
    
    try:
        # Test Entry creation
        print("\n1. Testing Entry creation...")
        entry = await EntryService.create_entry(
            text="Test entry from migration",
            timestamp=datetime.now(),
            uid=test_uid
        )
        print(f"✓ Entry created: {entry.id}")
        
        # Test Entry retrieval
        print("\n2. Testing Entry retrieval...")
        entries = await EntryService.get_entries(uid=test_uid)
        print(f"✓ Retrieved {len(entries)} entries")
        
        # Test Summary creation
        print("\n3. Testing Summary creation...")
        summary = await SummaryService.create_summary(
            date_start=datetime.now(),
            date_end=datetime.now(),
            mood="happy",
            text="Test summary from migration",
            tip="This is a test tip",
            uid=test_uid
        )
        print(f"✓ Summary created")
        
        # Test Summary retrieval
        print("\n4. Testing Summary retrieval...")
        summaries = await SummaryService.get_summaries(uid=test_uid)
        print(f"✓ Retrieved {len(summaries)} summaries")
        
        # Test Job creation
        print("\n5. Testing Job creation...")
        job_id = await JobService.create_job(uid=test_uid)
        print(f"✓ Job created: {job_id}")
        
        # Wait a bit for job processing
        await asyncio.sleep(2)
        
        # Test Job status
        print("\n6. Testing Job status...")
        job_status = await JobService.get_job_status(job_id, uid=test_uid)
        print(f"✓ Job status: {job_status['status']}")
        print(f"✓ Job summaries: {len(job_status['summaries'])}")
        
        print("\n🎉 All Firestore tests passed!")
        
    except Exception as e:
        print(f"\n❌ Test failed: {str(e)}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_firestore())
