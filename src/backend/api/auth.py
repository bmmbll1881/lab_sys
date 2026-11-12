from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.schemas.auth import LoginRequest, RegisterRequest
from backend.common.response import Response
from backend.services import auth_service

router = APIRouter(prefix="/auth", tags=["权限验证"])

@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    result = auth_service.login(data, db)
    return Response.success(
        message="登录成功",
        data=result
    )
@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    auth_service.register(data, db)
    return Response.success(
        message="注册成功"
    )