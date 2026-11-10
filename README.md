# 实验室管理系统

## 运行

使用 Python 3.10 或更高版本，在项目根目录执行：

```powershell
uv sync --locked
uv run uvicorn backend.main:app --reload
```

启动前，在 `src/.env` 中配置 `DATABASE_URL`、`JWT_SECRET_KEY` 和
`JWT_EXPIRE_HOURS`。数据库需要提前创建；当前应用导入时会创建缺失的表，
不会自动迁移已有表结构。不要将真实密码或密钥提交到版本库。

## JSON 登录与 JWT 鉴权

`POST /api/auth/login` 接收 `application/json` 请求体：

```json
{
  "username": "alice",
  "password": "your-password"
}
```

请求、数据库模型和响应中的用户名统一为 `username`。本项目使用自定义 JSON
登录和 JWT，不使用 OAuth2 密码流程，也不需要 `grant_type` 或表单字段。

登录成功返回 HTTP 200：

```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "user": {
      "id": 1,
      "username": "alice",
      "name": "Alice",
      "role": "student",
      "email": null,
      "phone": null,
      "status": 1
    },
    "token": "<token>"
  }
}
```

- 用户不存在或密码错误：HTTP 401，并返回 `WWW-Authenticate: Bearer`。
- 密码正确但账号禁用：HTTP 403。
- JSON 缺失必填字段：HTTP 422；不接受表单登录请求。
- 携带 `Authorization: Bearer <token>` 请求 `GET /api/user/info` 获取用户信息。
- 受保护接口缺失、无效或过期 Token：HTTP 401；账号禁用：HTTP 403。

受保护接口沿用 `OAuth2PasswordBearer` 提取请求头中的 Bearer Token，
再验证 JWT 签名、有效期和用户状态；登录接口仍是自定义 JSON，
并没有实现完整的 OAuth2 密码流程。

调试时先调用 JSON 登录接口，再由前端或 API 客户端将 `data.token` 放入
`Authorization: Bearer <token>` 请求头。当前 Swagger 的 **Authorize**
会按 OAuth2 密码流程提交表单，不能直接配合本项目的 JSON 登录接口使用。

当前保留接口内的成功响应字典和 `HTTPException`；统一响应封装、
全局异常处理及后续业务模块暂不提前实现，按后续开发进度添加。
