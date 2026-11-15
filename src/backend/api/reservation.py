from typing import Annotated
from fastapi import APIRouter, Depends
from backend.common.response import Response
from backend.database import get_db
from sqlalchemy.orm import Session
from backend.schemas.reservation import ReservationCreateRequest, AuditRequest
from backend.services import reservation_service
from backend.dependencies.auth import get_current_user, get_current_admin
from backend.models.user import User

router = APIRouter(prefix="/reservation", tags=["预约"])

@router.post("")
def create_reservation(data: ReservationCreateRequest,
                       current_user: Annotated[User, Depends(get_current_user)],
                       db: Annotated[Session, Depends(get_db)],):
    """创建预约"""
    if not current_user:
        return Response.error(message="无权限")
    res = reservation_service.create_reservation(db, data, current_user)
    return Response.success(data=res)

@router.get("/list")
def get_reservation_page_list(
        current_user: Annotated[User, Depends(get_current_user)],
        db: Annotated[Session, Depends(get_db)],
        page: int = 1,
        page_size: int = 10,
        status: int = None,
        ):
    """获取预约分页列表"""
    if not current_user:
        return Response.error(message="未登录")
    res = reservation_service.get_reservation_page_list(db, page, page_size, status, current_user)

    return Response.success(data=res)

@router.get("/admin/list")
def get_admin_reservation_page_list(
        current_admin: Annotated[User, Depends(get_current_admin)],
        db: Annotated[Session, Depends(get_db)],
        page: int = 1,
        page_size: int = 10,
        status: int | None = None):
    """管理员分页查询所有用户的预约，用于审核工作台。"""
    res = reservation_service.get_reservation_page_list(
        db, page, page_size, status, current_admin, all_users=True)
    return Response.success(data=res)


@router.put("/{reservation_id}/cancel")
def cancel_reservation(
        reservation_id: int,
        current_user: Annotated[User, Depends(get_current_user)],
        db: Annotated[Session, Depends(get_db)]):
    """取消预约"""
    if not current_user:
        return Response.error(message="未登录")
    res = reservation_service.cancel_reservation(db, reservation_id, current_user)
    return Response.success(data=res)

@router.put("/{reservation_id}/audit")
def audit_reservation(
        reservation_id: int,
        data: AuditRequest,
        current_admin: Annotated[User, Depends(get_current_admin)],
        db: Annotated[Session, Depends(get_db)]):
    """审核预约"""
    if not current_admin:
        return Response.error(message="未登录")
    res = reservation_service.audit_reservation(db, reservation_id, current_admin, data.status)
    return Response.success(data=res)

