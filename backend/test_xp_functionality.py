"""
Test script for XP functionality
Run this to test the three XP methods: get_xp, add_xp, update_xp
"""
import asyncio
import sys
import os

# Add the src directory to the path so we can import our modules
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from app.services.firestore_service import UserXPService
from datetime import datetime

async def test_xp_functionality():
    """Test all XP functionality"""
    test_uid = "test_user_123"
    
    print("=== Testing XP Functionality ===\n")
    
    try:
        # Test 1: Get XP for new user (should return 0)
        print("1. Testing get_xp for new user...")
        initial_xp = await UserXPService.get_xp(test_uid)
        print(f"   Initial XP: {initial_xp}")
        assert initial_xp == 0, f"Expected 0, got {initial_xp}"
        print("   ✅ PASS\n")
        
        # Test 2: Add XP to user
        print("2. Testing add_xp...")
        xp_to_add = 100
        new_xp = await UserXPService.add_xp(test_uid, xp_to_add)
        print(f"   Added {xp_to_add} XP, new total: {new_xp}")
        assert new_xp == xp_to_add, f"Expected {xp_to_add}, got {new_xp}"
        print("   ✅ PASS\n")
        
        # Test 3: Get XP again (should return the added amount)
        print("3. Testing get_xp after adding...")
        current_xp = await UserXPService.get_xp(test_uid)
        print(f"   Current XP: {current_xp}")
        assert current_xp == xp_to_add, f"Expected {xp_to_add}, got {current_xp}"
        print("   ✅ PASS\n")
        
        # Test 4: Add more XP
        print("4. Testing add_xp again...")
        more_xp = 50
        total_xp = await UserXPService.add_xp(test_uid, more_xp)
        expected_total = xp_to_add + more_xp
        print(f"   Added {more_xp} more XP, new total: {total_xp}")
        assert total_xp == expected_total, f"Expected {expected_total}, got {total_xp}"
        print("   ✅ PASS\n")
        
        # Test 5: Update XP to specific value
        print("5. Testing update_xp...")
        new_total = 500
        updated_xp = await UserXPService.update_xp(test_uid, new_total)
        print(f"   Updated XP to: {updated_xp}")
        assert updated_xp == new_total, f"Expected {new_total}, got {updated_xp}"
        print("   ✅ PASS\n")
        
        # Test 6: Verify the update
        print("6. Testing get_xp after update...")
        final_xp = await UserXPService.get_xp(test_uid)
        print(f"   Final XP: {final_xp}")
        assert final_xp == new_total, f"Expected {new_total}, got {final_xp}"
        print("   ✅ PASS\n")
        
        # Test 7: Test negative XP protection
        print("7. Testing negative XP protection...")
        try:
            await UserXPService.add_xp(test_uid, -10)
            print("   ❌ FAIL - Should have raised ValueError for negative XP")
        except ValueError as e:
            print(f"   ✅ PASS - Correctly rejected negative XP: {e}")
        
        try:
            await UserXPService.update_xp(test_uid, -50)
            print("   ❌ FAIL - Should have raised ValueError for negative XP")
        except ValueError as e:
            print(f"   ✅ PASS - Correctly rejected negative XP: {e}")
        
        print("\n=== All XP tests completed successfully! ===")
        
    except Exception as e:
        print(f"❌ Test failed with error: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(test_xp_functionality())
