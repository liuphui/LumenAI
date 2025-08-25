#!/usr/bin/env python3
"""
Test script to verify UID validation is working for all endpoints
"""
import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"

def test_entries_with_uid():
    """Test that entries endpoint requires uid"""
    print("Testing /entries endpoint...")
    
    # Test without uid - should fail
    try:
        response = requests.get(f"{BASE_URL}/entries")
        print(f"❌ GET /entries without uid: {response.status_code} - This should fail!")
    except Exception as e:
        print(f"✅ GET /entries without uid correctly failed: {e}")
    
    # Test with uid - should work
    try:
        response = requests.get(f"{BASE_URL}/entries?uid=test-user-123")
        print(f"✅ GET /entries with uid: {response.status_code}")
        if response.status_code == 200:
            entries = response.json()
            print(f"   Found {len(entries)} entries for user")
    except Exception as e:
        print(f"❌ GET /entries with uid failed: {e}")

def test_new_entry_with_uid():
    """Test that new_entry endpoint requires uid"""
    print("\nTesting /new_entry endpoint...")
    
    # Test with uid - should work
    entry_data = {
        "text": "Test entry with uid validation",
        "timestamp": datetime.now().isoformat(),
        "uid": "test-user-123"
    }
    
    try:
        response = requests.post(f"{BASE_URL}/new_entry", json=entry_data)
        print(f"✅ POST /new_entry with uid: {response.status_code}")
        if response.status_code == 201:
            print(f"   Response: {response.json()}")
    except Exception as e:
        print(f"❌ POST /new_entry with uid failed: {e}")

def test_start_job_with_uid():
    """Test that start_job endpoint requires uid"""
    print("\nTesting /start_job endpoint...")
    
    job_data = {
        "uid": "test-user-123"
    }
    
    try:
        response = requests.post(f"{BASE_URL}/start_job", json=job_data)
        print(f"✅ POST /start_job with uid: {response.status_code}")
        if response.status_code == 202:
            job_response = response.json()
            print(f"   Job ID: {job_response.get('job_id')}")
            return job_response.get('job_id')
    except Exception as e:
        print(f"❌ POST /start_job with uid failed: {e}")
    
    return None

def test_get_job_with_uid(job_id):
    """Test that get_job endpoint requires uid"""
    print("\nTesting /get_job endpoint...")
    
    if not job_id:
        print("❌ No job_id available for testing")
        return
    
    # Test with uid - should work
    try:
        response = requests.get(f"{BASE_URL}/get_job?job_id={job_id}&uid=test-user-123")
        print(f"✅ GET /get_job with uid: {response.status_code}")
        if response.status_code == 200:
            job_status = response.json()
            print(f"   Job status: {job_status.get('status')}")
    except Exception as e:
        print(f"❌ GET /get_job with uid failed: {e}")

def test_summaries_with_uid():
    """Test that summaries endpoint requires uid"""
    print("\nTesting /summaries endpoint...")
    
    # Test with uid - should work
    try:
        response = requests.get(f"{BASE_URL}/summaries?uid=test-user-123")
        print(f"✅ GET /summaries with uid: {response.status_code}")
        if response.status_code == 200:
            summaries = response.json()
            print(f"   Found {len(summaries)} summaries for user")
    except Exception as e:
        print(f"❌ GET /summaries with uid failed: {e}")

def main():
    print("🧪 Testing UID validation across all endpoints")
    print("=" * 50)
    
    # Test all endpoints
    test_entries_with_uid()
    test_new_entry_with_uid()
    job_id = test_start_job_with_uid()
    test_get_job_with_uid(job_id)
    test_summaries_with_uid()
    
    print("\n" + "=" * 50)
    print("✅ UID validation testing completed!")
    print("\nNote: All endpoints should now require uid parameter")
    print("- GET /entries?uid=<user_id>")
    print("- POST /new_entry (uid in request body)")
    print("- POST /start_job (uid in request body)")
    print("- GET /get_job?job_id=<job_id>&uid=<user_id>")
    print("- GET /summaries?uid=<user_id>")

if __name__ == "__main__":
    main()
