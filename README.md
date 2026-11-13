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

首次配置时，可复制 `src/.env.example` 为 `src/.env`，然后替换数据库连接和
密钥占位值。已有 `.env` 不要覆盖。

- 首页：`http://127.0.0.1:8000/`。
- 接口文档：`http://127.0.0.1:8000/docs`。
- 按 `Ctrl+C` 停止服务。

上传依赖 `python-multipart` 已纳入 `pyproject.toml`、`uv.lock` 和
`src/requirements.txt`。上传目录 `src/uploads/` 会自动创建，不提交版本库。

## 已有数据库的字段变更

本次将 `users.avatar` 从 `VARCHAR(20)` 扩为 `VARCHAR(255)`，以存储上传接口
返回的文件地址。新数据库会按当前模型建表；已有数据库必须先备份，再在目标
数据库中手动执行 `scripts/migrations/20261112_expand_user_avatar.sql`。

```sql
ALTER TABLE users MODIFY COLUMN avatar VARCHAR(255) NULL COMMENT '用户头像';
```

只修改模型或重启服务不会改变已有字段。本轮复查没有连接真实数据库，也没有
代为执行这条变更。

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

- 用户不存在或密码错误：HTTP 401。
- 密码正确但账号禁用：HTTP 403。
- JSON 缺失必填字段：HTTP 422；不接受表单登录请求。
- 携带 `Authorization: Bearer <token>` 请求 `GET /api/user/me` 获取用户信息。
- 受保护接口缺失、无效或过期 Token：HTTP 401；账号禁用：HTTP 403。
  Token 鉴权失败时保留 `WWW-Authenticate: Bearer` 响应头。

受保护接口沿用 `OAuth2PasswordBearer` 提取请求头中的 Bearer Token，
再验证 JWT 签名、有效期和用户状态；登录接口仍是自定义 JSON，
并没有实现完整的 OAuth2 密码流程。

调试时先调用 JSON 登录接口，再由前端或 API 客户端将 `data.token` 放入
`Authorization: Bearer <token>` 请求头。当前 Swagger 的 **Authorize**
会按 OAuth2 密码流程提交表单，不能直接配合本项目的 JSON 登录接口使用。

## 当前接口

| 模块 | 方法与路径 | 说明 |
| --- | --- | --- |
| 注册 | `POST /api/auth/register` | 用户名、密码必填，姓名省略时使用用户名 |
| 个人信息 | `GET /api/user/me` | 需要登录；原 `/api/user/info` 已改为此路径 |
| 修改个人资料 | `PUT /api/user/me/update_info` | 需要登录，不能通过此接口修改角色或状态 |
| 修改密码 | `PUT /api/user/update_password` | 需要登录，提交 `old_password`、`new_password` |
| 用户列表 | `GET /api/user/user_list` | 仅管理员，支持 `page`、`page_size`、`keywords` |
| 用户管理 | `POST /api/user`、`PUT /api/user/{user_id}`、`DELETE /api/user/{user_id}` | 仅管理员 |
| 实验室列表 | `GET /api/lab/lab_list` | 需要登录，支持分页、关键词和 `status` 筛选 |
| 实验室详情 | `GET /api/lab/{lab_id}` | 需要登录 |
| 实验室管理 | `POST /api/lab`、`PUT /api/lab/{lab_id}`、`DELETE /api/lab/{lab_id}` | 仅管理员 |
| 设备列表 | `GET /api/equipment/equipment_list` | 需要登录，支持分页、`keywords`、`lab_id` 和 `status` 筛选 |
| 设备详情 | `GET /api/equipment/{equipment_id}` | 需要登录，返回所属实验室名称 |
| 设备管理 | `POST /api/equipment`、`PUT /api/equipment/{equipment_id}`、`DELETE /api/equipment/{equipment_id}` | 仅管理员 |
| 文件上传 | `POST /api/file/upload` | `multipart/form-data`，文件字段名为 `file`，最大 10 MiB |
| 文件访问 | `GET /uploads/{disk_name}` | 通过上传响应的 `url` 访问文件 |

设备名称在同一实验室内不能重复，不同实验室允许同名；创建和修改使用相同规则。
创建、转移设备前会检查目标实验室；含有设备的实验室不可直接删除，需先删除或
转移设备。列表 `status=0` 筛选禁用记录，`status=1` 筛选正常记录。

若曾使用早期调试版本建表，`equipments.name` 可能仍有全局唯一索引。应先备份，
通过 `SHOW INDEX FROM equipments` 确认实际索引定义，再移除旧的名称单列唯一
索引；不要误删主键或外键所需索引。仅修改模型不会更新已有表，本轮未检查或
修改真实数据库中的索引。

文件上传及静态文件访问目前没有配置登录依赖，不应将其视为已完成生产环境安全审查。

成功响应统一使用 `code`、`message`、`data`；失败通过异常处理器返回同样的
结构。业务码 `code` 位于响应体，`status_code` 设置 HTTP 状态，二者不可混用。
常见业务输入错误返回 400，用户或实验室记录不存在返回 404，上传超限返回 413，
参数校验失败返回 422，未预期异常返回 500。

纠错经过、复查结果及验证边界见 [review.md](review.md)。
