from operator import or_
from backend.common.exceptions import BusinessException
from backend.config import settings
from backend.common.response import PageResponse
from backend.models.user import User
from backend.schemas.user import UserResponse, PasswordUpdateRequest
from backend.utils.password import hash_password, check_password


def get_user_info(user):
    return UserResponse.model_validate(user)


def update_user_info(db, user, data):
    update_data = data.model_dump(exclude_none=True, exclude={"role", "status"})

    # 更新用户信息
    for (key, value) in update_data.items():
        setattr(user, key, value)

    db.commit()
    db.refresh(user)

    return UserResponse.model_validate(user)


def update_password(db, user, data: PasswordUpdateRequest):
    if not check_password(data.old_password, user.password):
        raise BusinessException(code=400, status_code=400, message="密码不正确")
    if data.new_password == data.old_password:
        raise BusinessException(code=400, status_code=400, message="新密码不能与旧密码相同")

    user.password = hash_password(data.new_password)

    db.commit()
    db.refresh(user)


def get_user_page_list(db, page, page_size, keywords):
    query = db.query(User)

    if keywords:
        query = query.filter(or_(User.username.ilike(f"%{keywords}%", ), User.name.ilike(f"%{keywords}%")))

    total = query.count()
    users = query.order_by(User.id.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return PageResponse(total=total, list=[UserResponse.model_validate(user) for user in users])


def create_user(db, data):
    query = db.query(User).filter(User.username == data.username)
    user = query.first()

    if user:
        raise BusinessException(code=400, status_code=400, message="用户名已存在")

    new_user = User(
        username=data.username,
        password=hash_password(data.password),
        name=data.name if data.name is not None else data.username,
        email=data.email,
        phone=data.phone,
        avatar=data.avatar,
        role=data.role if data.role is not None else "student",
        status=data.status if data.status is not None else settings.ACTIVE_STATUS,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return UserResponse.model_validate(new_user)


def update_user(db, data, user_id):
    query = db.query(User).filter(User.id == user_id)
    user = query.first()

    if user is None:
        raise BusinessException(code=404, status_code=404, message="用户不存在")


    update_data = data.model_dump(exclude_none=True)
    for (key, value) in update_data.items():
        setattr(user, key, value)

    db.commit()
    db.refresh(user)

    return UserResponse.model_validate(user)


def delete_user(db, user_id):
    query = db.query(User).filter(User.id == user_id)
    user = query.first()

    if user is None:
        raise BusinessException(code=404, status_code=404, message="用户不存在")

    db.delete(user)
    db.commit()
