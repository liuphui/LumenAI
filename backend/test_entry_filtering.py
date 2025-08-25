#!/usr/bin/env python3
"""
Test script to verify entry filtering functionality
"""

import requests
import json
from datetime import datetime, timedelta

# Test configuration
BASE_URL = "http://localhost:8000"  # Adjust if your server runs on a different port
TEST_UID = "test_user_123"

def test_entry_filtering():
    """Test the entry filtering functionality"""
    
    print("Testing entry filtering functionality...")
    
    # Test 1: Get all entries for a user (no date filter)
    print("\n1. Testing: Get all entries (no date filter)")
    response = requests.get(f"{BASE_URL}/entries", params={"uid": TEST_UID})
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        entries = response.json()
        print(f"Found {len(entries)} entries")
        for entry in entries[:3]:  # Show first 3 entries
            print(f"  - {entry['timestamp']}: {entry['text'][:50]}...")
    else:
        print(f"Error: {response.text}")
    
    # Test 2: Get entries from today
    print("\n2. Testing: Get entries from today")
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    response = requests.get(f"{BASE_URL}/entries", params={
        "uid": TEST_UID,
        "start_date": today.isoformat()
    })
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        entries = response.json()
        print(f"Found {len(entries)} entries from today")
    else:
        print(f"Error: {response.text}")
    
    # Test 3: Get entries from a specific date range
    print("\n3. Testing: Get entries from last 7 days")
    end_date = datetime.now()
    start_date = end_date - timedelta(days=7)
    response = requests.get(f"{BASE_URL}/entries", params={
        "uid": TEST_UID,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat()
    })
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        entries = response.json()
        print(f"Found {len(entries)} entries from last 7 days")
    else:
        print(f"Error: {response.text}")
    
    # Test 4: Get entries until a specific date
    print("\n4. Testing: Get entries until yesterday")
    yesterday = datetime.now() - timedelta(days=1)
    response = requests.get(f"{BASE_URL}/entries", params={
        "uid": TEST_UID,
        "end_date": yesterday.isoformat()
    })
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        entries = response.json()
        print(f"Found {len(entries)} entries until yesterday")
    else:
        print(f"Error: {response.text}")

if __name__ == "__main__":
    try:
        test_entry_filtering()
        print("\n✅ Entry filtering test completed!")
    except requests.exceptions.ConnectionError:
        print("❌ Error: Could not connect to the server. Make sure the API is running on http://localhost:8000")
    except Exception as e:
        print(f"❌ Error: {e}")
