"""
Test the streak API endpoint with HTTP requests
"""
import requests
import json

def test_streak_endpoint():
    """Test the streak endpoint via HTTP"""
    base_url = "http://localhost:8000"
    test_uid = "test_user_123"
    
    print("Testing GET /streak/{uid} endpoint")
    print("=" * 40)
    
    try:
        # Test the streak endpoint
        response = requests.get(f"{base_url}/streak/{test_uid}")
        
        print(f"Status Code: {response.status_code}")
        print(f"Response Headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Response Data: {json.dumps(data, indent=2, default=str)}")
            print(f"\nUser: {data['uid']}")
            print(f"Streak Count: {data['streak_count']}")
            print(f"Last Entry Date: {data['last_entry_date']}")
        else:
            print(f"Error Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("Error: Could not connect to the server. Make sure the FastAPI server is running on localhost:8000")
    except Exception as e:
        print(f"Error: {str(e)}")

def test_invalid_uid():
    """Test the endpoint with an invalid/empty UID"""
    base_url = "http://localhost:8000"
    
    print("\nTesting with empty UID")
    print("=" * 40)
    
    try:
        # Test with empty UID
        response = requests.get(f"{base_url}/streak/ ")
        
        print(f"Status Code: {response.status_code}")
        if response.status_code != 200:
            print(f"Error Response: {response.text}")
            
    except Exception as e:
        print(f"Error: {str(e)}")

if __name__ == "__main__":
    test_streak_endpoint()
    test_invalid_uid()
