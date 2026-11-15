from typing import Annotated
from fastapi import APIRouter, Depends
from backend.common.response import Response
from backend.dependencies.auth import get_current_user
from backend.models.user import User

router = APIRouter(prefix="/ai", tags=["ai"])
from backend.services import ai_service
from backend.schemas.ai import ChatRequest

@router.post("/chat")
def chat(data: ChatRequest, current_user: Annotated[User, Depends(get_current_user)],):
    res = ai_service.chat(data, current_user.id)
    return Response.success(message="请求成功", data=res)
