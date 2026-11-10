from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.config import settings
from backend.database import get_db
from backend.models.user import User
from backend.schemas.auth import LoginRequest, LoginResponse
from backend.schemas.user import UserResponse
from backend.utils.jwt import create_access_token
from backend.utils.password import check_password
from backend.common.response import Response
from backend.common.exceptions import BusinessException

router = APIRouter(prefix="/auth", tags=["权限验证"])

@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()

    if not user or not check_password(data.password, user.password):
        raise BusinessException(code=401, status_code=401, message="用户名或密码错误")

    if user.status != settings.ACTIVE_STATUS:
        raise BusinessException(code=403, status_code=403, message="用户状态异常")

    token = create_access_token(user.id)

    return Response.success(
        message="登录成功",
        data=LoginResponse(
            user=UserResponse.model_validate(user),
            token=token,
        )
    )
