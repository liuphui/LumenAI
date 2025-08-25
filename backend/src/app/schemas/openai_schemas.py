from pydantic import BaseModel, Field
from typing import Optional, List

class CompletionRequest(BaseModel):
    prompt: str
    model: Optional[str] = Field(default="gpt-3.5-turbo")
    max_tokens: Optional[int] = Field(default=1000)
    temperature: Optional[float] = Field(default=0.7)

class CompletionResponse(BaseModel):
    text: str

class EmbeddingRequest(BaseModel):
    text: str
    model: Optional[str] = Field(default="text-embedding-ada-002")

class EmbeddingResponse(BaseModel):
    embedding: List[float]
