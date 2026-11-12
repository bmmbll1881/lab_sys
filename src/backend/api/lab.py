from fastapi import APIRouter, Depends
from backend.common.response import Response
from backend.schemas.lab import LabResponse, LabUpdateRequest, LabCreateRequest
from backend.database import get_db
from sqlalchemy.orm import Session
from backend.services import lab_service


router = APIRouter(prefix="/lab", tags=["实验室"])

@router.get("/lab_list")
def get_lab_list(db: Session = Depends(get_db),
                  page: int = 1,
                  page_size: int = 10,
                  keywords: str = None):
    """获取实验室列表"""
    page_res = lab_service.get_lab_page_list(db, page, page_size, keywords)
    return Response.success(data=page_res)

@router.post("")
def create_lab(data: LabCreateRequest, db: Session = Depends(get_db)):
    """创建实验室"""
    lab = lab_service.create_lab(db, data)
    return Response.success(data=LabResponse.model_validate(lab))

@router.put("/{lab_id}")
def update_lab(
                lab_id: int,
                data: LabUpdateRequest,
                db: Session = Depends(get_db),):
    """更新实验室"""
    lab = lab_service.update_lab(db, data, lab_id)
    return Response.success(data=LabResponse.model_validate(lab))

@router.delete("/{lab_id}")
def delete_lab(lab_id: int, db: Session = Depends(get_db)):
    """删除实验室"""
    lab_service.delete_lab(db, lab_id)
    return Response.success(message="删除成功")
