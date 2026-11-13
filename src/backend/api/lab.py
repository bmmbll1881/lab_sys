from fastapi import APIRouter, Depends
from backend.common.response import Response
from backend.models.user import User
from backend.schemas.lab import LabUpdateRequest, LabCreateRequest
from backend.database import get_db
from sqlalchemy.orm import Session
from backend.services import lab_service
from backend.dependencies.auth import get_current_user, get_current_admin

router = APIRouter(prefix="/lab", tags=["实验室"])

@router.get("/lab_list")
def get_lab_list(db: Session = Depends(get_db),
                  page: int = 1,
                  page_size: int = 10,
                  current_user: User = Depends(get_current_user),
                  status: int = None,
                  keywords: str = None):
    """获取实验室列表"""
    if not current_user:
        return Response.error(message="请先登录")
    page_res = lab_service.get_lab_page_list(db, page, page_size, status, keywords)
    return Response.success(data=page_res)

@router.get("/{lab_id}")
def get_lab(lab_id: int, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_user)):
    """获取实验室详情"""
    if not current_user:
        return Response.error(message="请先登录")
    res = lab_service.get_lab(db, lab_id)
    return Response.success(data=res)

@router.post("")
def create_lab(data: LabCreateRequest, db: Session = Depends(get_db),
                  current_admin: User = Depends(get_current_admin)):
    """创建实验室"""
    if not current_admin:
        return Response.error(message="无权限访问")
    res = lab_service.create_lab(db, data)
    return Response.success(data=res)

@router.put("/{lab_id}")
def update_lab(
                lab_id: int,
                data: LabUpdateRequest,
                current_admin: User = Depends(get_current_admin),
                db: Session = Depends(get_db),):
    """更新实验室"""
    if not current_admin:
        return Response.error(message="无权限访问")
    res = lab_service.update_lab(db, data, lab_id)
    return Response.success(data=res)

@router.delete("/{lab_id}")
def delete_lab(lab_id: int, db: Session = Depends(get_db),
                  current_admin: User = Depends(get_current_admin)):
    """删除实验室"""
    if not current_admin:
        return Response.error(message="无权限访问")
    lab_service.delete_lab(db, lab_id)
    return Response.success(message="删除成功")
