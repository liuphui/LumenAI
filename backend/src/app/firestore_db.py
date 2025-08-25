import firebase_admin
from firebase_admin import credentials, firestore
import os
from typing import Optional

# Initialize Firebase Admin SDK
def initialize_firestore():
    """Initialize Firestore client using service account key"""
    if not firebase_admin._apps:
        # Use the firebase.json file as the service account key
        if not os.path.exists("firebase.json"):
            raise FileNotFoundError("firebase.json file not found. Please provide your Firebase service account key.")
        cred = credentials.Certificate("firebase.json")
        firebase_admin.initialize_app(cred)
    
    return firestore.client()

# Global Firestore client
db = initialize_firestore()

def get_firestore_db():
    """Dependency to get Firestore database client"""
    return db
