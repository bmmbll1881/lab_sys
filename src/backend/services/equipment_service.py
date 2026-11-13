from backend.common.exceptions import BusinessException
from backend.common.response import PageResponse
from backend.models.equipment import Equipment
from backend.models.lab import Lab
from backend.schemas.equipment import EquipmentResponse


def get_equipment_page_list(db, page, page_size, keywords, lab_id, status):
    query = db.query(Equipment)

    if lab_id:
        query = query.filter(Equipment.lab_id == lab_id)

    if keywords:
        query = query.filter(Equipment.name.ilike(f"%{keywords}%"))

    if status is not None:
        query = query.filter(Equipment.status == status)

    total = query.count()
    equipments = query.order_by(Equipment.id.desc()).offset((page - 1) * page_size).limit(page_size).all()

    result = []
    for equipment in equipments:
        data = EquipmentResponse.model_validate(equipment)
        data.lab_name = equipment.lab.name if equipment.lab else None
        result.append(data)

    return PageResponse(total=total, list=result)


def create_equipment(db, data):
    lab = db.query(Lab).filter(Lab.id == data.lab_id).first()
    if lab is None:
        raise BusinessException(code=404, status_code=404, message="实验室不存在")

    exist = db.query(Equipment).filter(Equipment.lab_id == data.lab_id, Equipment.name == data.name).first()
    if exist is not None:
        raise BusinessException(code=400, status_code=400, message="当前实验室该设备名称已被使用")

    equipment = Equipment(**data.model_dump())

    db.add(equipment)
    db.commit()
    db.refresh(equipment)


    res = EquipmentResponse.model_validate(equipment)
    res.lab_name = equipment.lab.name if equipment.lab else None

    return res


def update_equipment(db, data, equipment_id):
    equipment = db.query(Equipment).filter(Equipment.id == equipment_id).first()
    if equipment is None:
        raise BusinessException(code=404, status_code=404, message="设备不存在")

    payload = data.model_dump(exclude_none=True)
    lab_id = payload.get("lab_id", equipment.lab_id)
    name = payload.get("name", equipment.name)

    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if lab is None:
        raise BusinessException(code=404, status_code=404, message="实验室不存在")

    exist = db.query(Equipment).filter(Equipment.lab_id == lab_id, Equipment.name == name, Equipment.id != equipment_id).first()
    if exist is not None:
        raise BusinessException(code=400, status_code=400, message="同一实验室设备名称不可重复")

    for (key, value) in payload.items():
        setattr(equipment, key, value)

    db.commit()
    db.refresh(equipment)

    res = EquipmentResponse.model_validate(equipment)
    res.lab_name = equipment.lab.name if equipment.lab else None

    return res


def delete_equipment(db, equipment_id):
    query = db.query(Equipment).filter(Equipment.id == equipment_id)
    equipment = query.first()

    if equipment is None:
        raise BusinessException(code=404, status_code=404, message="设备不存在")

    db.delete(equipment)
    db.commit()


def get_equipment(db, equipment_id):
    equipment = db.query(Equipment).filter(Equipment.id == equipment_id).first()

    if equipment is None:
        raise BusinessException(code=404, status_code=404, message="设备不存在")

    res = EquipmentResponse.model_validate(equipment)
    res.lab_name = equipment.lab.name if equipment.lab else None

    return res
