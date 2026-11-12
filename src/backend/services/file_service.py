import os, shutil, uuid, time
from pathlib import Path
from fastapi import UploadFile, File
from backend.config import  ALLOWED_FILE_TYPES, MAX_FILE_SIZE, UPLOAD_DIR
from backend.schemas.file import FileResponse
from backend.common.exceptions import BusinessException

def upload(file: UploadFile = File(...)):
    """
    上传文件
    :param file:
    :return:
    """
    # 文件名不能为空
    if not file.filename:
        raise BusinessException(code=400, status_code=400, message="文件名不能为空")

    # 获取文件名
    original_name = os.path.basename(file.filename)

    # 获取文件后缀名, 保证小写
    ext = Path(original_name).suffix.lower()

    # 检查文件类型
    if ext not in ALLOWED_FILE_TYPES:
        raise BusinessException(code=400, status_code=400, message=f"文件类型不允许：{ext}")

    # 检查文件大小
    if file.size > MAX_FILE_SIZE:
        raise BusinessException(code=413, status_code=413, message=f"文件大小超出限制：{file.size} > {MAX_FILE_SIZE}")

    # 生成保存文件名
    disk_name = f"{int(time.time() * 100)}_{uuid.uuid4().hex[:8]}{ext}"

    # 保存文件, 流式保存
    save_path = UPLOAD_DIR / disk_name
    with open(save_path, 'wb') as f:
        shutil.copyfileobj(file.file, f)

    # 返回结果
    return FileResponse(
        original_name=original_name,
        disk_name=disk_name,
        file_size=file.size,
        url=f"/uploads/{disk_name}"
    )
