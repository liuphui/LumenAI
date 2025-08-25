import random
from typing import List, Dict

class QuoteService:
    _quotes: List[Dict] = [
        {
            "id": "quote-1",
            "text": "The only way to do great work is to love what you do.",
            "author": "Steve Jobs",
            "category": "motivation"
        },
        {
            "id": "quote-2", 
            "text": "Life is what happens to you while you're busy making other plans.",
            "author": "John Lennon",
            "category": "life"
        },
        {
            "id": "quote-3",
            "text": "The future belongs to those who believe in the beauty of their dreams.",
            "author": "Eleanor Roosevelt",
            "category": "dreams"
        },
        {
            "id": "quote-4",
            "text": "It is during our darkest moments that we must focus to see the light.",
            "author": "Aristotle",
            "category": "perseverance"
        },
        {
            "id": "quote-5",
            "text": "Success is not final, failure is not fatal: it is the courage to continue that counts.",
            "author": "Winston Churchill",
            "category": "success"
        }
    ]

    @staticmethod
    async def get_random_quote() -> Dict:
        """Get a random motivational quote with all its details"""
        return random.choice(QuoteService._quotes)
