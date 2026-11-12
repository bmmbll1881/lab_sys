from fastapi import APIRouter, Depends
from backend.common.response import Response
from backend.dependencies.auth import get_current_user, get_current_admin
from backend.models.user import User
from backend.schemas.user import UserResponse, UserUpdateRequest, PasswordUpdateRequest, UserCreateRequest
from backend.database import get_db
from sqlalchemy.orm import Session
from backend.services import user_service


router = APIRouter(prefix="/user", tags=["用户验证"])

@router.get("/me")
def get_user_info(current_user: User = Depends(get_current_user)):
    """获取用户信息"""
    return Response.success(data=UserResponse.model_validate(current_user))

@router.put("/me/update_info")
def update_user_info(data: UserUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """更新用户信息"""
    res = user_service.update_user_info(db, user, data)
    return Response.success(data=res)

@router.put("/update_password")
def update_password(data: PasswordUpdateRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """更新密码"""
    user_service.update_password(db, current_user, data)
    return Response.success()

@router.get("/user_list")
def get_user_list(db: Session = Depends(get_db),
                  page: int = 1,
                  page_size: int = 10,
                  keywords: str = None,
                  current_admin: User = Depends(get_current_admin)):
    """获取用户列表"""
    if not current_admin:
        return Response.error(message="无权限访问")
    page_res = user_service.get_user_page_list(db, page, page_size, keywords)
    return Response.success(data=page_res)

@router.post("")
def create_user(data: UserCreateRequest, db: Session = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    """创建用户"""
    if not current_admin:
        return Response.error(message="无权限访问")
    user = user_service.create_user(db, data)
    return Response.success(data=UserResponse.model_validate(user))

@router.put("/{user_id}")
def update_user(
                user_id: int,
                data: UserUpdateRequest,
                current_admin: User = Depends(get_current_admin),
                db: Session = Depends(get_db),):
    """更新用户"""
    if not current_admin:
        return Response.error(message="无权限访问")
    user = user_service.update_user(db, data, user_id)
    return Response.success(data=UserResponse.model_validate(user))

@router.delete("/{user_id}")
def delete_user(user_id: int, current_admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    """删除用户"""
    if not current_admin:
        return Response.error(message="无权限访问")
    user_service.delete_user(db, user_id)
    return Response.success("删除成功")
