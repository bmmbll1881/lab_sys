from langchain.tools import tool

from backend.common.exceptions import BusinessException
from backend.config import settings
from backend.database import SessionLocal
from backend.models.user import User
from backend.schemas.reservation import ReservationCreateRequest
from backend.services import reservation_service, equipment_service, lab_service


def build_tools(user_id: int):

    @tool
    def query_labs(
            keyword: str="",
    ) -> dict:
        """Find active labs by name keyword and return their real IDs and hours.

        Returns at most 10 items. If has_more is true, narrow the keyword.
        These results do not establish availability for a reservation time.
        """

        with SessionLocal() as db:
            result = lab_service.get_lab_page_list(
                db=db,
                page=1,
                page_size=10,
                keywords=keyword.strip() or None,
                status=1,)

        return {
            "success": True,
            "message": "查询成功",
            "total": result.total,
            "has_more": result.total > len(result.list),
            "items": [
                item.model_dump(mode="json")
                for item in result.list
            ],
        }

    @tool
    def query_equipments(
            keyword: str = "",
            lab_id: int | None = None,
    ) -> dict:
        """Find active equipment by name keyword and optional lab ID.

        Omit lab_id to search across labs. Use real lab IDs from query_labs.
        Returns at most 10 items; narrow the filters if has_more is true.
        Equipment status does not establish availability for a time slot.
        """
        if lab_id is not None and lab_id < 1:
            return {
                "success": False,
                "message": "lab_id 必须为正整数",
            }

        with SessionLocal() as db:
            result = equipment_service.get_equipment_page_list(
                db=db,
                page=1,
                page_size=10,
                keywords=keyword.strip() or None,
                status=1,
                lab_id=lab_id)

        return {
            "success": True,
            "message": "查询成功",
            "total": result.total,
            "has_more": result.total > len(result.list),
            "items": [
                item.model_dump(mode="json")
                for item in result.list
            ],
        }
    @tool
    def create_booking(
        lab_id: int,
        date: str,
        start_time: str,
        end_time: str,
        equipment_id: int | None = None,
        remark: str | None = None,
    ) -> dict:
        """Submit a pending reservation for the authenticated user.

        Call only when the user explicitly requests submission and supplies
        all required details. Use real lab and equipment IDs from queries.
        Use YYYY-MM-DD dates and HH:MM times. Omit equipment_id for a lab-only
        reservation. Success means pending review, not approved.
        """

        request = ReservationCreateRequest(
            lab_id=lab_id,
            equipment_id=equipment_id,
            date=date,
            start_time=start_time,
            end_time=end_time,
            remark=remark,
        )

        with SessionLocal() as db:
            user = db.get(User, user_id)

            if user is None or user.status != settings.ACTIVE_STATUS:
                return {
                    "success": False,
                    "message": "登录用户不存在或已被禁用",
                }

            try:
                reservation = reservation_service.create_reservation(
                    db,
                    request,
                    user,
                )
            except BusinessException as exc:
                db.rollback()
                return {
                    "success": False,
                    "message": exc.message,
                }

            return {
                "success": True,
                "message": "预约已提交，等待管理员审核",
                "reservation": reservation.model_dump(mode="json"),
            }

    return [query_labs, query_equipments, create_booking]
