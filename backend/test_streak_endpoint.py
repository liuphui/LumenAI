"""
Test script for the streak endpoint
"""
import asyncio
import sys
import os
from datetime import datetime, timedelta

# Add the src directory to the Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from app.services.firestore_service import EntryService

async def test_streak_calculation():
    """Test the streak calculation logic"""
    print("Testing streak calculation...")
    
    test_uid = "test_streak_user"
    
    try:
        # Test with a user that doesn't exist
        streak_count, last_entry_date = await EntryService.get_user_streak("nonexistent_user")
        print(f"Non-existent user streak: {streak_count} (expected: 0)")
        
        # Test with the actual test user
        streak_count, last_entry_date = await EntryService.get_user_streak(test_uid)
        print(f"User '{test_uid}' streak: {streak_count}")
        print(f"Last entry date: {last_entry_date}")
        
    except Exception as e:
        print(f"Error testing streak: {str(e)}")

async def create_test_entries():
    """Create some test entries for testing"""
    print("Creating test entries...")
    
    test_uid = "test_streak_user"
    base_time = datetime.now().replace(hour=12, minute=0, second=0, microsecond=0)
    
    try:
        # Create entries for the last 5 days (including today)
        for i in range(5):
            entry_date = base_time - timedelta(days=i)
            await EntryService.create_entry(
                text=f"Test entry for {entry_date.strftime('%Y-%m-%d')}",
                timestamp=entry_date,
                uid=test_uid
            )
            print(f"Created entry for {entry_date.strftime('%Y-%m-%d')}")
            
    except Exception as e:
        print(f"Error creating test entries: {str(e)}")

if __name__ == "__main__":
    print("Streak Endpoint Test")
    print("===================")
    
    # Uncomment the line below to create test entries
    # asyncio.run(create_test_entries())
    
    # Test the streak calculation
    asyncio.run(test_streak_calculation())
