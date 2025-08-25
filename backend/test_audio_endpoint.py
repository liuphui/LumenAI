import requests
import os
from pathlib import Path

def test_audio_to_text():
    """Test that audio file upload generates text and stores audio data"""
    
    # Path to the test audio file
    test_file = "virus-security-message-pop-up-scam-speech-dialogue.wav"  # Using the WAV file that exists
    
    if not os.path.exists(test_file):
        print(f"Test audio file {test_file} not found!")
        return
        
    print("\nStarting audio transcription test:")
    print(f"Using file: {test_file}")
    
    # Send audio file to endpoint
    with open(test_file, "rb") as f:
        files = {"file": (test_file, f, "audio/wav")}
        response = requests.post(
            "http://localhost:8000/audio_entry_with_data",
            params={"uid": "dev-default"},
            files=files
        )
    
    # Print response for debugging
    print("\nAPI Response:")
    print(f"Status Code: {response.status_code}")
    try:
        data = response.json()
        print(f"Success: {data.get('success', False)}")
        print(f"Message: {data.get('message', 'No message')}")
    except Exception as e:
        print(f"Error parsing response: {response.text}")
        print(f"Exception: {str(e)}")
    
    # Basic assertions
    assert response.status_code == 200, f"Expected status code 200, got {response.status_code}"
    if response.ok:
        data = response.json()
        assert "success" in data, "Response missing 'success' field"
        assert "message" in data, "Response missing 'message' field"
        assert data["success"], f"Audio processing failed: {data.get('message', 'No error message')}"

if __name__ == "__main__":
    # Run the test
    test_audio_to_text()
