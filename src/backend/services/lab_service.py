from backend.common.exceptions import BusinessException
from backend.common.response import PageResponse
from backend.models.lab import Lab
from backend.schemas.lab import LabResponse


def get_lab_page_list(db, page, page_size, keywords):
    query = db.query(Lab)

    if keywords:
        query = query.filter(Lab.name.ilike(f"%{keywords}%"))

    total = query.count()
    labs = query.order_by(Lab.id.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return PageResponse(total=total, list=[LabResponse.model_validate(lab) for lab in labs])


def create_lab(db, data):
    query = db.query(Lab).filter(Lab.name == data.name)
    lab = query.first()

    if lab:
        raise BusinessException(code=400, status_code=400, message="实验室已存在")

    new_lab = Lab(**data.model_dump())

    db.add(new_lab)
    db.commit()
    db.refresh(new_lab)

    return LabResponse.model_validate(new_lab)


def update_lab(db, data, lab_id):
    query = db.query(Lab).filter(Lab.id == lab_id)
    lab = query.first()

    if lab is None:
        raise BusinessException(code=404, status_code=404, message="实验室不存在")

    if data.name is not None and data.name != lab.name:
        existing_lab = db.query(Lab).filter(Lab.name == data.name).first()
        if existing_lab is not None:
            raise BusinessException(code=400, status_code=400, message="实验室已存在")

    update_data = data.model_dump(exclude_none=True)
    for (key, value) in update_data.items():
        setattr(lab, key, value)

    db.commit()
    db.refresh(lab)

    return LabResponse.model_validate(lab)


def delete_lab(db, lab_id):
    query = db.query(Lab).filter(Lab.id == lab_id)
    lab = query.first()

    if lab is None:
        raise BusinessException(code=404, status_code=404, message="实验室不存在")

    db.delete(lab)
    db.commit()
