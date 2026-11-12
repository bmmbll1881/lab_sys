import os, shutil, uuid, time
from pathlib import Path
from fastapi import UploadFile, File, Depends
from sqlalchemy.orm import Session
from backend.config import settings, ALLOWED_FILE_TYPES, MAX_FILE_SIZE, UPLOAD_DIR
from backend.database import get_db
from backend.models.user import User
from backend.schemas.auth import LoginRequest, LoginResponse, RegisterRequest
from backend.schemas.user import UserResponse
from backend.schemas.file import FileResponse
from backend.utils.jwt import create_access_token
from backend.utils.password import check_password, hash_password
from backend.common.exceptions import BusinessException


def login(data: LoginRequest, db: Session = Depends(get_db)):
    """
    登录
    :param data:
    :param db:
    :return:
    """
    user = db.query(User).filter(User.username == data.username).first()

    if not user or not check_password(data.password, user.password):
        raise BusinessException(code=401, status_code=401, message="用户名或密码错误")

    if user.status != settings.ACTIVE_STATUS:
        raise BusinessException(code=403, status_code=403, message="用户状态异常")

    token = create_access_token(user.id)

    return LoginResponse(user=UserResponse.model_validate(user), token=token)

def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """
    注册用户
    :param data:
    :param db:
    :return:
    """
    user = db.query(User).filter(User.username == data.username).first()

    if user:
        raise BusinessException(code=400, status_code=400, message="用户已存在")

    user_model = User(
        username=data.username,
        password=hash_password(data.password),
        name=data.name or data.username,
        role="student",
        status=settings.ACTIVE_STATUS,
    )

    db.add(user_model)
    db.commit()
    db.refresh(user_model)
