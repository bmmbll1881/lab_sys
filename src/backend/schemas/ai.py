from typing import List

from pydantic import BaseModel


class ChatResponse(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatResponse]
