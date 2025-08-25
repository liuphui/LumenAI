import pytest
import asyncio
import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from app.services.firestore_service import FollowService

async def test_follow_functionality():
    """Test the follow functionality"""
    try:
        # Test UIDs
        user1_uid = "test_user_1"
        user2_uid = "test_user_2"
        user3_uid = "test_user_3"
        
        print("🧪 Testing Follow Functionality")
        print("=" * 50)
        
        # Test 1: Get followed users for user with no follows
        print("\n1. Testing get_followed_users for user with no follows...")
        followed_users = await FollowService.get_followed_users(user1_uid)
        assert isinstance(followed_users, list)
        print(f"   ✅ Initially, user1 follows {len(followed_users)} users")
        
        # Test 2: Add a follow relationship
        print("\n2. Testing add_follow...")
        follow_doc = await FollowService.add_follow(user1_uid, user2_uid)
        assert follow_doc.follower_uid == user1_uid
        assert follow_doc.followed_uid == user2_uid
        print(f"   ✅ Successfully created follow: {user1_uid} -> {user2_uid}")
        
        # Test 3: Verify the follow was added
        print("\n3. Verifying follow was added...")
        followed_users = await FollowService.get_followed_users(user1_uid)
        assert len(followed_users) >= 1
        followed_uids = [uid for uid, email, display_name in followed_users]
        assert user2_uid in followed_uids
        print(f"   ✅ User1 now follows {len(followed_users)} users: {followed_uids}")
        
        # Test 4: Add another follow
        print("\n4. Testing adding another follow...")
        await FollowService.add_follow(user1_uid, user3_uid)
        followed_users = await FollowService.get_followed_users(user1_uid)
        followed_uids = [uid for uid, email, display_name in followed_users]
        assert user3_uid in followed_uids
        print(f"   ✅ User1 now follows {len(followed_users)} users: {followed_uids}")
        
        # Test 5: Test duplicate follow (should raise error)
        print("\n5. Testing duplicate follow (should fail)...")
        try:
            await FollowService.add_follow(user1_uid, user2_uid)
            print("   ❌ Duplicate follow should have failed!")
            return False
        except ValueError as e:
            print(f"   ✅ Duplicate follow correctly failed: {str(e)}")
        
        # Test 6: Test self-follow (should raise error)
        print("\n6. Testing self-follow (should fail)...")
        try:
            await FollowService.add_follow(user1_uid, user1_uid)
            print("   ❌ Self-follow should have failed!")
            return False
        except ValueError as e:
            print(f"   ✅ Self-follow correctly failed: {str(e)}")
        
        # Test 7: Remove a follow
        print("\n7. Testing remove_follow...")
        success = await FollowService.remove_follow(user1_uid, user2_uid)
        assert success == True
        print(f"   ✅ Successfully removed follow: {user1_uid} -> {user2_uid}")
        
        # Test 8: Verify follow was removed
        print("\n8. Verifying follow was removed...")
        followed_users = await FollowService.get_followed_users(user1_uid)
        followed_uids = [uid for uid, email, display_name in followed_users]
        assert user2_uid not in followed_uids
        print(f"   ✅ User1 now follows {len(followed_users)} users: {followed_uids}")
        
        # Test 9: Try to remove non-existent follow
        print("\n9. Testing remove non-existent follow...")
        success = await FollowService.remove_follow(user1_uid, "non_existent_user")
        assert success == False
        print(f"   ✅ Correctly returned False for non-existent follow")
        
        # Cleanup: Remove remaining follows
        print("\n10. Cleanup...")
        await FollowService.remove_follow(user1_uid, user3_uid)
        followed_users = await FollowService.get_followed_users(user1_uid)
        print(f"   ✅ Cleanup complete. User1 now follows {len(followed_users)} users")
        
        print("\n🎉 All follow functionality tests passed!")
        return True
        
    except Exception as e:
        print(f"❌ Error testing follow functionality: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

async def test_edge_cases():
    """Test edge cases for follow functionality"""
    try:
        print("\n🧪 Testing Edge Cases")
        print("=" * 30)
        
        # Test empty/invalid UIDs
        print("\n1. Testing empty UIDs...")
        try:
            await FollowService.get_followed_users("")
            print("   ❌ Empty UID should have failed!")
            return False
        except ValueError:
            print("   ✅ Empty UID correctly failed")
        
        try:
            await FollowService.add_follow("", "user2")
            print("   ❌ Empty follower UID should have failed!")
            return False
        except ValueError:
            print("   ✅ Empty follower UID correctly failed")
        
        try:
            await FollowService.add_follow("user1", "")
            print("   ❌ Empty followed UID should have failed!")
            return False
        except ValueError:
            print("   ✅ Empty followed UID correctly failed")
        
        print("\n🎉 All edge case tests passed!")
        return True
        
    except Exception as e:
        print(f"❌ Error testing edge cases: {str(e)}")
        return False

if __name__ == "__main__":
    async def run_all_tests():
        test1_passed = await test_follow_functionality()
        test2_passed = await test_edge_cases()
        
        if test1_passed and test2_passed:
            print("\n🎉 ALL TESTS PASSED! 🎉")
            return True
        else:
            print("\n❌ Some tests failed")
            return False
    
    asyncio.run(run_all_tests())
