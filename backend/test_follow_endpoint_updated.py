import requests
import json

def test_follow_endpoint_updated():
    """Test the updated /followed/{uid} endpoint with inverted parameters"""
    
    # Test data
    follower_uid = "user123"  # User doing the following (in URL path)
    followed_uid = "user4546"  # User being followed (in request body)
    
    # Test the PUT endpoint with new parameter structure
    url = f"http://localhost:8000/followed/{follower_uid}"
    
    # Request body now contains the user being followed
    request_body = {
        "followed_uid": followed_uid
    }
    
    print(f"Testing PUT {url}")
    print(f"Request body: {json.dumps(request_body, indent=2)}")
    print("=" * 50)
    
    try:
        response = requests.put(url, json=request_body)
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Success! Follow relationship created:")
            print(json.dumps(data, indent=2))
            
            # Validate response structure
            assert "message" in data, "Response missing 'message' field"
            assert "success" in data, "Response missing 'success' field"
            assert data["success"] == True, "'success' should be True"
            
            print("\n✅ Response validation passed!")
            
        elif response.status_code == 400:
            data = response.json()
            print(f"❌ Bad Request: {data}")
            if "detail" in data:
                print(f"Error details: {data['detail']}")
                
        elif response.status_code == 500:
            data = response.json()
            print(f"❌ Server Error: {data}")
            
        else:
            print(f"❓ Unexpected status code: {response.status_code}")
            print(f"Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("❌ Connection error - make sure the server is running on localhost:8000")
    except Exception as e:
        print(f"❌ Error: {str(e)}")

def test_get_followed_users():
    """Test the GET /followed/{uid} endpoint to verify the follow relationship"""
    
    follower_uid = "user123"
    url = f"http://localhost:8000/followed/{follower_uid}"
    
    print(f"\nTesting GET {url}")
    print("=" * 50)
    
    try:
        response = requests.get(url)
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Success! Followed users:")
            print(json.dumps(data, indent=2))
            
            # Validate response structure
            assert "followed_users" in data, "Response missing 'followed_users' field"
            assert "count" in data, "Response missing 'count' field"
            assert isinstance(data["followed_users"], list), "'followed_users' should be a list"
            
            print(f"\n✅ User follows {data['count']} users")
            
        else:
            print(f"❌ Status {response.status_code}: {response.json()}")
            
    except requests.exceptions.ConnectionError:
        print("❌ Connection error - make sure the server is running on localhost:8000")
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    print("Testing Updated Follow Endpoint")
    print("=" * 60)
    print("New structure:")
    print("- PUT /followed/{follower_uid} with body: {'followed_uid': 'user_to_follow'}")
    print("- follower_uid = user doing the following (URL path)")
    print("- followed_uid = user being followed (request body)")
    print("=" * 60)
    
    test_follow_endpoint_updated()
    test_get_followed_users()
