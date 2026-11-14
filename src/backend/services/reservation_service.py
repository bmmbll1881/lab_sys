from backend.common.exceptions import BusinessException
from backend.common.response import PageResponse
from backend.database import SessionLocal
from backend.models.reservation import Reservation
from backend.models.equipment import Equipment
from backend.models.lab import Lab
from backend.schemas.reservation import ReservationResponse
from datetime import datetime
import asyncio
from sqlalchemy import and_, or_


def create_reservation(db, data, current_user):
    try:
        parsed_date = datetime.strptime(data.date, "%Y-%m-%d")
    except ValueError:
        raise BusinessException("预约日期无效，请使用 YYYY-MM-DD 格式", code=400, status_code=400)
    if parsed_date.strftime("%Y-%m-%d") != data.date:
        raise BusinessException("预约日期无效，请使用 YYYY-MM-DD 格式", code=400, status_code=400)

    for time_value in (data.start_time, data.end_time):
        try:
            parsed_time = datetime.strptime(time_value, "%H:%M")
        except ValueError:
            raise BusinessException("预约时间无效，请使用 HH:MM 格式", code=400, status_code=400)
        if parsed_time.strftime("%H:%M") != time_value:
            raise BusinessException("预约时间无效，请使用 HH:MM 格式", code=400, status_code=400)

    now = datetime.now()

    current_date = now.strftime("%Y-%m-%d")
    if data.date < current_date:
        raise BusinessException("不能预约过去的时间")

    current_time = now.strftime("%H:%M")
    if data.date == current_date and data.start_time < current_time:
        raise BusinessException("开始时间不能早于当前时间")

    if data.start_time >= data.end_time:
        raise BusinessException("开始时间必须早于结束时间", code=400, status_code=400)

    lab = db.query(Lab).filter(Lab.id == data.lab_id).first()
    if lab is None:
        raise BusinessException("实验室不存在")
    if lab.lab_status != 1:
        raise BusinessException("实验室状态异常")
    if lab.open_time is not None and data.start_time < lab.open_time:
        raise BusinessException("开始时间不能早于实验室开放时间")
    if lab.close_time is not None and data.end_time > lab.close_time:
        raise BusinessException("结束时间不能晚于实验室关闭时间")

    if data.equipment_id is not None:
        equipment = db.query(Equipment).filter(Equipment.id == data.equipment_id).first()
        if equipment is None:
            raise BusinessException("设备不存在")
        if equipment.lab_id != data.lab_id:
            raise BusinessException("设备不属于所选实验室")
        if equipment.status != 1:
            raise BusinessException("设备状态异常")

    query = db.query(Reservation).filter(Reservation.lab_id == data.lab_id,
                                         Reservation.date == data.date,
                                         Reservation.status.in_([0, 1]),
                                        Reservation.start_time < data.end_time,
                                        Reservation.end_time > data.start_time)
    if data.equipment_id is not None:
        query = query.filter(Reservation.equipment_id == data.equipment_id)
    else:
        query = query.filter(Reservation.equipment_id.is_(None))

    if query.first() is not None:
        raise BusinessException("实验室在此时间段已有人使用")

    reservation = Reservation(
        lab_id=data.lab_id,
        date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        equipment_id=data.equipment_id,
        user_id=current_user.id,
        remark=data.remark,
        status = 0
    )
    db.add(reservation)
    db.commit()
    db.refresh(reservation)

    return ReservationResponse.model_validate(reservation)


def get_reservation_page_list(db, page, page_size, status, current_user):
    query = db.query(Reservation).filter(Reservation.user_id == current_user.id)
    if query.first() is None:
        raise BusinessException("没有预约记录")
    if status is not None:
        query = query.filter(Reservation.status == status)

    total = query.count()
    items = query.order_by(Reservation.id.desc()).offset((page - 1) * page_size).limit(page_size).all()

    result = []
    for item in items:
        reservation = ReservationResponse.model_validate(item)
        reservation.user_name = item.user.name if item.user else None
        reservation.lab_name = item.lab.name if item.lab else None
        reservation.equipment_name = item.equipment.name if item.equipment else None
        reservation.type = "设备" if item.equipment_id is not None else "实验室"
        result.append(reservation)

    return PageResponse(total=total, list=result)


def cancel_reservation(db, reservation_id, current_user):
    reservation = db.query(Reservation).filter(
        Reservation.id == reservation_id,
        Reservation.user_id == current_user.id).first() # 非当前用户预约的记录不能取消

    if reservation is None:
        raise BusinessException("预约记录不存在")
    if reservation.status != 0:
        raise BusinessException("预约记录不能取消")

    reservation.status = 3  # 取消

    db.commit()
    db.refresh(reservation)

def audit_reservation(db, reservation_id, current_admin, status):
    if current_admin is None:
        raise BusinessException("管理员不存在")

    if status not in [1, 2]:
        raise BusinessException("状态异常")

    reservation = db.query(Reservation).filter(Reservation.id == reservation_id).first()

    if reservation is None:
        raise BusinessException("预约记录不存在")
    if reservation.status != 0:
        raise BusinessException("预约记录不能审核")

    reservation.status = status

    db.commit()
    db.refresh(reservation)

def expire_pending_reservation():
    """取消过期预约记录"""
    try:
        db = SessionLocal()

        now = datetime.now()
        current_date = now.strftime("%Y-%m-%d")
        current_time = now.strftime("%H:%M")

        pending = db.query(Reservation).filter(
            Reservation.status == 0,
            or_(
                Reservation.date < current_date,
                and_(
                    Reservation.date == current_date,
                    Reservation.start_time <= current_time,
                ),
            ),
        ).all()

        for reservation in pending:
            reservation.status = 3

        if pending:
            db.commit()


    finally:
        db.close()

async def run_expire_pending():
    """每分钟执行一次，取消过期预约记录"""
    while True:
        expire_pending_reservation()
        await asyncio.sleep(60)
