from fastapi import File
from fastapi import APIRouter, UploadFile
from backend.common.response import Response
from backend.services import file_service

router = APIRouter(prefix='/file', tags=['文件管理'])

@router.post('/upload')
def upload(file: UploadFile = File(...)):
    result_uploaded = file_service.upload(file)
    return Response.success(
        data=result_uploaded
    )