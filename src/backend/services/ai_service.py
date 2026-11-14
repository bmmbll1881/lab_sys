from langchain.chat_models import init_chat_model
from langchain_core.messages import SystemMessage

from backend.common.exceptions import BusinessException
from backend.config import settings

from backend.schemas.ai import ChatRequest, ChatResponse

SYSTEM_PROMPT = """你是一个智能实验室预约系统的助手，回答要简洁。
你可以介绍本系统的预约流程：
登录后打开实验室预约，选择实验室和设备
填写日期和时段并提交，状态为待审核
管理员审核通过后即可使用
待审核、已通过的预约，本人可以取消
你目前查不到真实的实验室、设备、预约数据。
如果用户问某个实验室几点开门、有没有某台设备，请说明去「实验室列表」查看，不要编造具体数据。
"""

def get_client():
    if not all(
        (settings.API_KEY,
        settings.LLM_MODEL,
        settings.LLM_API_URL,)
    ):
        raise BusinessException(code=400, status_code=400, message="请设置API_KEY、LLM_MODEL、LLM_API_URL")
    return init_chat_model(model=settings.LLM_MODEL, model_provider="openai", api_key=settings.API_KEY,  base_url=settings.LLM_API_URL)

def chat(data:ChatRequest):
    if data.messages is None:
        raise BusinessException(code=400, status_code=400, message="消息不能为空")

    context = []

    for message in data.messages:
        if message.role in ("user", "assistant"):
            context.append({"role": message.role, "content": message.content})

    if not context:
        raise BusinessException(code=400, status_code=400, message="消息不能为空")

    client = get_client()
    inputs = [SystemMessage(content=SYSTEM_PROMPT)] + context

    try:
        response = client.invoke(input=inputs)

    except Exception as e:
        raise BusinessException(code=500, status_code=500, message=str(e))

    if response is None or response.content is None:
        raise BusinessException(code=500, status_code=500, message="AI助手未返回任何内容")

    return ChatResponse(role="assistant", content=response.content)
