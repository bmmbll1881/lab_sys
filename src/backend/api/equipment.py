from fastapi import APIRouter, Depends
from backend.common.response import Response
from backend.schemas.equipment import EquipmentUpdateRequest, EquipmentCreateRequest
from backend.database import get_db
from sqlalchemy.orm import Session
from backend.services import equipment_service
from backend.dependencies.auth import get_current_admin, get_current_user
from backend.models.user import User

router = APIRouter(prefix="/equipment", tags=["实验室"])

@router.get("/equipment_list")
def get_equipment_list(db: Session = Depends(get_db),
                  page: int = 1,
                  page_size: int = 10,
                  lab_id: int = None,
                  current_user: User = Depends(get_current_user),
                  status: int = None,
                  keywords: str = None):
    """获取实验室设备列表"""
    if not current_user:
        return Response.error(message="请先登录")
    page_res = equipment_service.get_equipment_page_list(db, page, page_size, keywords, lab_id, status)
    return Response.success(data=page_res)

@router.get("/{equipment_id}")
def get_equipment(equipment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """获取实验室设备详情"""
    if not current_user:
        return Response.error(message="请先登录")
    res = equipment_service.get_equipment(db, equipment_id)
    return Response.success(data=res)

@router.post("")
def create_equipment(data: EquipmentCreateRequest, db: Session = Depends(get_db),
                  current_admin: User = Depends(get_current_admin)):
    """创建实验室设备"""
    if not current_admin:
        return Response.error(message="无权限")
    res = equipment_service.create_equipment(db, data)
    return Response.success(data=res)

@router.put("/{equipment_id}")
def update_equipment(
                equipment_id: int,
                data: EquipmentUpdateRequest,
                current_admin: User = Depends(get_current_admin),
                db: Session = Depends(get_db),):
    """更新实验室设备"""
    if not current_admin:
        return Response.error(message="无权限")
    res = equipment_service.update_equipment(db, data, equipment_id)
    return Response.success(data=res)

@router.delete("/{equipment_id}")
def delete_equipment(equipment_id: int, db: Session = Depends(get_db),
                  current_admin: User = Depends(get_current_admin)):
    """删除实验室设备"""
    if not current_admin:
        return Response.error(message="无权限")
    equipment_service.delete_equipment(db, equipment_id)
    return Response.success(message="删除成功")
