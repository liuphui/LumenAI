from typing import Optional
import openai
from fastapi import HTTPException
import os
from dotenv import load_dotenv

class OpenAIService:
    def __init__(self):
        load_dotenv()
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set")
        openai.api_key = self.api_key

    async def generate_completion(self, 
        prompt: str,
        model: str = "gpt-3.5-turbo",
        max_tokens: int = 1000,
        temperature: float = 0.7,
    ) -> str:
        """
        Generate a completion using OpenAI's API
        """
        try:
            system_message = {
                "role": "system",
                "content": """You are an empathetic mental health specialist. Analyze these daily entries to:
                1. Provide an overall mood summary for the day
                2. Offer psychological insights based on all entries
                3. Give a specific tip to either maintain positive mood or improve challenging feelings
                Consider the progression of emotions throughout the day in your analysis."""
            }
            
            client = openai.AsyncOpenAI(api_key=self.api_key)
            response = await client.chat.completions.create(
                model=model,
                messages=[
                    system_message,
                    {"role": "user", "content": prompt}
                ],
                max_tokens=max_tokens,
                temperature=temperature,
            )
            return response.choices[0].message.content
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"OpenAI API error: {str(e)}")

    async def generate_embeddings(self, text: str, model: str = "text-embedding-ada-002") -> list:
        """
        Generate embeddings for the given text using OpenAI's API
        """
        try:
            client = openai.AsyncOpenAI(api_key=self.api_key)
            response = await client.embeddings.create(
                input=text,
                model=model
            )
            return response.data[0].embedding
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"OpenAI API error: {str(e)}")
