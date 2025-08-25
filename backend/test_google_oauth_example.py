#!/usr/bin/env python3
"""
Example script showing how to test Google OAuth authentication
This is for demonstration purposes - in a real app, the frontend would handle Google Sign-In
"""

import requests
import json

def test_google_oauth_endpoint():
    """
    Example of how to test the Google OAuth endpoint
    
    To get a real Google ID token for testing:
    1. Go to https://developers.google.com/oauthplayground/
    2. Select "Google OAuth2 API v2"
    3. Select "https://www.googleapis.com/auth/userinfo.email"
    4. Click "Authorize APIs"
    5. Sign in with Google
    6. Click "Exchange authorization code for tokens"
    7. Copy the "id_token" value
    """
    
    # Replace this with a real Google ID token for testing
    google_id_token = "REPLACE_WITH_REAL_GOOGLE_ID_TOKEN"
    
    # Your server URL
    server_url = "http://localhost:8000"
    
    try:
        # Test Google OAuth authentication
        response = requests.post(
            f"{server_url}/auth/google",
            json={"google_token": google_id_token},
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            auth_data = response.json()
            print("✅ Google OAuth authentication successful!")
            print(f"Access Token: {auth_data['access_token'][:50]}...")
            print(f"Refresh Token: {auth_data['refresh_token'][:50]}...")
            print(f"User UID: {auth_data['user_info']['uid']}")
            print(f"User Email: {auth_data['user_info']['email']}")
            print(f"User Name: {auth_data['user_info']['display_name']}")
            
            # Test the access token with a protected endpoint
            headers = {"Authorization": f"Bearer {auth_data['access_token']}"}
            verify_response = requests.get(f"{server_url}/auth/verify", headers=headers)
            
            if verify_response.status_code == 200:
                print("✅ Access token verification successful!")
                user_info = verify_response.json()
                print(f"Verified user: {user_info['email']}")
            else:
                print(f"❌ Token verification failed: {verify_response.text}")
                
        else:
            print(f"❌ Authentication failed: {response.status_code}")
            print(response.text)
            
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to server. Make sure it's running on http://localhost:8000")
    except Exception as e:
        print(f"❌ Error: {str(e)}")

def test_endpoints_documentation():
    """Test that the API documentation is available"""
    try:
        response = requests.get("http://localhost:8000/docs")
        if response.status_code == 200:
            print("✅ API documentation available at: http://localhost:8000/docs")
        else:
            print("❌ Could not access API documentation")
    except:
        print("❌ Server not running or not accessible")

if __name__ == "__main__":
    print("🔐 Google OAuth Authentication Test")
    print("=" * 50)
    
    # Check if server is running
    test_endpoints_documentation()
    
    print("\n📋 To test Google OAuth:")
    print("1. Get a real Google ID token from https://developers.google.com/oauthplayground/")
    print("2. Replace the google_id_token variable in this script")
    print("3. Run this script again")
    print("\n⚠️  Note: This script currently has a placeholder token and will fail")
    print("   This is expected - replace with a real token to test")
    
    # Uncomment the line below to test with a real token
    # test_google_oauth_endpoint()
