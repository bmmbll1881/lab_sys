from fastapi import APIRouter

from backend.common.response import Response

router = APIRouter(prefix="/ai", tags=["ai"])
from backend.services import ai_service
from backend.schemas.ai import ChatRequest

@router.post("/chat")
def chat(data: ChatRequest):
    res = ai_service.chat(data)
    return Response.success(message="请求成功", data=res)
