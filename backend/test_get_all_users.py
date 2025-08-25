import pytest
import asyncio
import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from app.services.firestore_service import UserService

async def test_get_all_users():
    """Test the get_all_users functionality"""
    try:
        # Test getting all users with emails
        users_tuples = await UserService.get_all_users()
        
        print(f"Found {len(users_tuples)} users:")
        for uid, email, display_name in users_tuples:
            print(f"  - UID: {uid}, Email: {email}, Display Name: {display_name}")
            
        # Verify the result is a list
        assert isinstance(users_tuples, list)
        
        # All items should be tuples of (uid, email, display_name)
        for user_tuple in users_tuples:
            assert isinstance(user_tuple, tuple)
            assert len(user_tuple) == 3
            uid, email, display_name = user_tuple
            assert isinstance(uid, str)
            assert len(uid) > 0  # Should not be empty strings
            # Email and display_name can be None or a string
            assert email is None or isinstance(email, str)
            assert display_name is None or isinstance(display_name, str)
            
        print("✅ get_all_users test passed!")
        return True
        
    except Exception as e:
        print(f"❌ Error testing get_all_users: {str(e)}")
        return False

if __name__ == "__main__":
    asyncio.run(test_get_all_users())
