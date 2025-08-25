import asyncio
import requests
import json
from datetime import datetime

# Test the leaderboard endpoint
def test_leaderboard_endpoint():
    """Test the /leaderboard/{uid} endpoint"""
    
    # Replace with a valid test UID from your system
    test_uid = "test-user-123"
    
    # Make request to the leaderboard endpoint
    url = f"http://localhost:8000/leaderboard/{test_uid}"
    
    try:
        response = requests.get(url)
        
        print(f"Status Code: {response.status_code}")
        print(f"Response Headers: {response.headers}")
        
        if response.status_code == 200:
            data = response.json()
            print("\n✅ Success! Leaderboard data:")
            print(json.dumps(data, indent=2, default=str))
            
            # Validate the response structure
            assert "users" in data, "Response missing 'users' field"
            assert "count" in data, "Response missing 'count' field"
            assert isinstance(data["users"], list), "'users' should be a list"
            assert isinstance(data["count"], int), "'count' should be an integer"
            
            # Check that count matches the length of users list
            assert data["count"] == len(data["users"]), "Count doesn't match users list length"
            
            # Validate each user object
            for user in data["users"]:
                required_fields = ["uid", "name", "stroke", "xp_level", "email"]
                for field in required_fields:
                    assert field in user, f"User missing required field: {field}"
                
                # Validate data types
                assert isinstance(user["uid"], str), "uid should be string"
                assert user["name"] is None or isinstance(user["name"], str), "name should be string or null"
                assert user["stroke"] is None or isinstance(user["stroke"], int), "stroke should be int or null"
                assert isinstance(user["xp_level"], int), "xp_level should be int"
                assert user["email"] is None or isinstance(user["email"], str), "email should be string or null"
            
            print("\n✅ All validations passed!")
            
        elif response.status_code == 400:
            print(f"\n❌ Bad Request: {response.json()}")
        elif response.status_code == 500:
            print(f"\n❌ Server Error: {response.json()}")
        else:
            print(f"\n❓ Unexpected status code: {response.status_code}")
            print(f"Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("❌ Connection error - make sure the server is running on localhost:8000")
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    print("Testing /leaderboard/{uid} endpoint...")
    print("=" * 50)
    test_leaderboard_endpoint()
