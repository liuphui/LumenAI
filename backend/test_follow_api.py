import asyncio
import aiohttp
import json
import sys
import os

# Test configuration
BASE_URL = "http://localhost:8000"
TEST_USER_1 = "test_follow_user_1"
TEST_USER_2 = "test_follow_user_2"
TEST_USER_3 = "test_follow_user_3"

async def test_follow_api_endpoints():
    """Test the follow API endpoints via HTTP requests"""
    
    print("🧪 Testing Follow API Endpoints")
    print("=" * 50)
    
    async with aiohttp.ClientSession() as session:
        try:
            # Test 1: GET /followed/{uid} - should return empty list initially
            print(f"\n1. Testing GET /followed/{TEST_USER_1}")
            async with session.get(f"{BASE_URL}/followed/{TEST_USER_1}") as response:
                assert response.status == 200
                data = await response.json()
                assert "followed_users" in data
                assert "count" in data
                assert isinstance(data["followed_users"], list)
                initial_count = data["count"]
                print(f"   ✅ Successfully got followed users: {initial_count} users")
            
            # Test 2: PUT /followed/{uid} - add a follow relationship
            print(f"\n2. Testing PUT /followed/{TEST_USER_2} (add follow)")
            follow_data = {"follower_uid": TEST_USER_1}
            async with session.put(
                f"{BASE_URL}/followed/{TEST_USER_2}",
                json=follow_data
            ) as response:
                assert response.status == 200
                data = await response.json()
                assert data["success"] == True
                assert "created successfully" in data["message"]
                print(f"   ✅ Successfully added follow: {data['message']}")
            
            # Test 3: Verify the follow was added
            print(f"\n3. Verifying follow was added")
            async with session.get(f"{BASE_URL}/followed/{TEST_USER_1}") as response:
                assert response.status == 200
                data = await response.json()
                assert data["count"] == initial_count + 1
                followed_uids = [user["uid"] for user in data["followed_users"]]
                assert TEST_USER_2 in followed_uids
                print(f"   ✅ Follow verified: {TEST_USER_1} now follows {data['count']} users")
            
            # Test 4: Add another follow
            print(f"\n4. Testing adding another follow")
            follow_data = {"follower_uid": TEST_USER_1}
            async with session.put(
                f"{BASE_URL}/followed/{TEST_USER_3}",
                json=follow_data
            ) as response:
                assert response.status == 200
                data = await response.json()
                assert data["success"] == True
                print(f"   ✅ Successfully added second follow")
            
            # Test 5: Try duplicate follow (should fail)
            print(f"\n5. Testing duplicate follow (should fail)")
            follow_data = {"follower_uid": TEST_USER_1}
            async with session.put(
                f"{BASE_URL}/followed/{TEST_USER_2}",
                json=follow_data
            ) as response:
                assert response.status == 400
                data = await response.json()
                assert "already exists" in data["detail"]
                print(f"   ✅ Duplicate follow correctly failed: {data['detail']}")
            
            # Test 6: Try self-follow (should fail)
            print(f"\n6. Testing self-follow (should fail)")
            follow_data = {"follower_uid": TEST_USER_1}
            async with session.put(
                f"{BASE_URL}/followed/{TEST_USER_1}",
                json=follow_data
            ) as response:
                assert response.status == 400
                data = await response.json()
                assert "cannot follow themselves" in data["detail"]
                print(f"   ✅ Self-follow correctly failed: {data['detail']}")
            
            # Test 7: DELETE /followed/{uid}/{followed_uid} - remove follow
            print(f"\n7. Testing DELETE /followed/{TEST_USER_1}/{TEST_USER_2}")
            async with session.delete(f"{BASE_URL}/followed/{TEST_USER_1}/{TEST_USER_2}") as response:
                assert response.status == 200
                data = await response.json()
                assert data["success"] == True
                assert "removed successfully" in data["message"]
                print(f"   ✅ Successfully removed follow: {data['message']}")
            
            # Test 8: Verify follow was removed
            print(f"\n8. Verifying follow was removed")
            async with session.get(f"{BASE_URL}/followed/{TEST_USER_1}") as response:
                assert response.status == 200
                data = await response.json()
                followed_uids = [user["uid"] for user in data["followed_users"]]
                assert TEST_USER_2 not in followed_uids
                assert TEST_USER_3 in followed_uids  # Should still have this one
                print(f"   ✅ Follow removal verified: {TEST_USER_1} now follows {data['count']} users")
            
            # Test 9: Try to remove non-existent follow (should return 404)
            print(f"\n9. Testing remove non-existent follow")
            async with session.delete(f"{BASE_URL}/followed/{TEST_USER_1}/non_existent_user") as response:
                assert response.status == 404
                data = await response.json()
                assert "not found" in data["detail"]
                print(f"   ✅ Non-existent follow correctly returned 404: {data['detail']}")
            
            # Test 10: Test invalid UIDs
            print(f"\n10. Testing invalid UIDs")
            async with session.get(f"{BASE_URL}/followed/") as response:
                assert response.status == 404  # Path not found
                print("   ✅ Empty UID correctly returned 404")
            
            # Cleanup - remove remaining follows
            print(f"\n11. Cleanup")
            async with session.delete(f"{BASE_URL}/followed/{TEST_USER_1}/{TEST_USER_3}") as response:
                if response.status == 200:
                    print("   ✅ Cleanup successful")
                else:
                    print("   ⚠️ Cleanup had issues (might be okay)")
            
            print("\n🎉 All API endpoint tests passed!")
            return True
            
        except Exception as e:
            print(f"❌ Error testing API endpoints: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

async def test_error_cases():
    """Test error cases and edge conditions"""
    print("\n🧪 Testing Error Cases")
    print("=" * 30)
    
    async with aiohttp.ClientSession() as session:
        try:
            # Test missing follower_uid in PUT request
            print("\n1. Testing missing follower_uid in PUT")
            async with session.put(f"{BASE_URL}/followed/{TEST_USER_2}", json={}) as response:
                assert response.status == 422  # Validation error
                print("   ✅ Missing follower_uid correctly failed with validation error")
            
            # Test invalid JSON in PUT request
            print("\n2. Testing invalid JSON in PUT")
            async with session.put(
                f"{BASE_URL}/followed/{TEST_USER_2}",
                data="invalid json"
            ) as response:
                assert response.status in [400, 422]  # Bad request or validation error
                print("   ✅ Invalid JSON correctly failed")
            
            print("\n🎉 All error case tests passed!")
            return True
            
        except Exception as e:
            print(f"❌ Error testing error cases: {str(e)}")
            return False

async def check_server_health():
    """Check if the server is running"""
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{BASE_URL}/health") as response:
                if response.status == 200:
                    print(f"✅ Server is running at {BASE_URL}")
                    return True
                else:
                    print(f"❌ Server health check failed with status {response.status}")
                    return False
    except Exception as e:
        print(f"❌ Server is not running or not accessible at {BASE_URL}")
        print(f"   Error: {str(e)}")
        print("\n💡 Please start the server with: cd src && python -m app.main")
        return False

if __name__ == "__main__":
    async def run_all_tests():
        print("🚀 Starting Follow API Tests")
        print("=" * 60)
        
        # Check if server is running
        if not await check_server_health():
            return False
        
        # Run the tests
        test1_passed = await test_follow_api_endpoints()
        test2_passed = await test_error_cases()
        
        if test1_passed and test2_passed:
            print("\n🎉 ALL API TESTS PASSED! 🎉")
            print("\nThe follow collection has been successfully implemented with:")
            print("✅ GET /followed/{uid} - Get list of followed users")
            print("✅ PUT /followed/{uid} - Add a follow relationship")
            print("✅ DELETE /followed/{uid}/{followed_uid} - Remove a follow relationship")
            print("✅ Proper error handling for all edge cases")
            return True
        else:
            print("\n❌ Some API tests failed")
            return False
    
    asyncio.run(run_all_tests())
