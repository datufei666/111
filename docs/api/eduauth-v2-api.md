# EduAuth 权限中心 API 文档 V2

| 项目 | 内容 |
| --- | --- |
| API 版本 | V2.0 |
| 文档版本 | 1.0 |
| 基础路径 | `http://127.0.0.1:8001` |
| 接口前缀 | `/api/v1` |
| 数据格式 | JSON（`application/json`） |
| 认证方式 | `X-User-Id` 请求头（受信网关注入） |
| 在线调试 | FastAPI Swagger UI：`http://127.0.0.1:8001/docs` |
| OpenAPI | `http://127.0.0.1:8001/openapi.json` |
| 关联需求 | [`docs/prd/PROJECT_PRD_V2.md`](../prd/PROJECT_PRD_V2.md) |
| 后端实现 | [`src/`](../../src) |
| 测试报告 | [`docs/test/backend/backend-test-report.md`](../test/backend/backend-test-report.md) |

## 1. 概览

EduAuth 是教育数据平台的权限中心后端，提供：

- 当前用户与有效权限查询
- 平台用户 / 机构用户的创建、更新、停用、角色分配
- 平台角色只读、机构自定义角色与权限点管理
- 权限点目录裁剪
- 机构、校区、部门只读
- 审计日志查询
- 健康检查

API 文档按 Swagger/OpenAPI 风格组织：每个接口包含方法、路径、权限、请求参数、请求体、响应字段、示例和主要错误码。

### 1.1 快速开始

```bash
curl -X GET "http://127.0.0.1:8001/api/v1/me" \
  -H "X-User-Id: 1" \
  -H "Accept: application/json"
```

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "userId": 1,
    "nickname": "沈知远",
    "userType": "platform",
    "roles": [
      {
        "roleCode": "platform_admin",
        "roleName": "平台管理员",
        "scopeType": "platform",
        "scopeNodeId": 0,
        "scopeLabel": "平台全部",
        "primary": true,
        "permissionCodes": [
          "platform:institution:read",
          "platform:user:read",
          "platform:user:create",
          "platform:user:update",
          "platform:user:disable",
          "platform:role:read",
          "platform:role:assign",
          "user:account:read",
          "user:account:create",
          "user:account:update",
          "user:account:disable",
          "user:role:assign",
          "user:sensitive:read",
          "role:definition:read",
          "role:definition:manage",
          "permission:catalog:read",
          "org:campus:read",
          "org:department:read",
          "audit:log:read"
        ]
      }
    ],
    "status": "active"
  }
}
```

> 示例为字段节选；完整 `User` 字段见第 3.1 节。

### 1.2 启动后端

```bash
cd edu-data
src/.venv/Scripts/python.exe -m src.main
```

默认使用 SQLite `edu_mvp.db`，首次启动从 `docs/design/db/script.sql` 与 `init_data.sql` 初始化。生产通过 `DATABASE_URL` 切换 MySQL。

## 2. 通用约定

### 2.1 请求头

| Header | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `X-User-Id` | string（数字） | 所有 `/api/v1` 接口必填（`/health` 除外） | 当前用户 ID，对应 `sys_user.id`；生产环境由受信网关注入，客户端不可伪造 |
| `X-Institution-Id` | string（数字） | 条件必填 | 机构上下文。嵌套接口以路径 `institution_id` 为准；无路径的机构接口在多机构用户场景必须传 |
| `Content-Type` | string | 有请求体时必填 | `application/json` |
| `Accept` | string | 可选 | `application/json` |

### 2.2 响应包裹

所有接口统一返回：

```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```

失败响应：

```json
{
  "code": "PERMISSION_DENIED",
  "message": "当前身份没有该操作权限",
  "data": null
}
```

- `code = 0` 表示成功。
- 失败时 `code` 为字符串错误码，`message` 为可读说明，`data` 为 `null`。
- HTTP 状态码同时表达失败类别（401/403/404/409/422/400）。

### 2.3 分页

分页接口使用：

| 参数 | 类型 | 默认 | 约束 | 说明 |
| --- | --- | --- | --- | --- |
| `pageNo` | integer | 1 | ≥ 1 | 页码，从 1 开始 |
| `pageSize` | integer | 20 | 1–100 | 每页条数 |

分页响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [],
    "pageNo": 1,
    "pageSize": 20,
    "total": 0
  }
}
```

非分页列表接口直接返回数组，例如 `/permissions`、`/platform/roles`、`/institutions/{id}/campuses`。

### 2.4 时间与 ID

- 日期时间：`YYYY-MM-DD HH:mm:ss`；日期：`YYYY-MM-DD`。
- 时区语义：Asia/Shanghai；数据库不存时区偏移。
- 主键：整数；示例数据使用固定 ID，生产环境由数据库自增/序列生成。
- 金额：本版 V2 接口不涉及金额。

### 2.5 权限与数据范围

有效权限 = 平台角色权限 ∪ 当前机构角色权限。

| 范围类型 | 含义 |
| --- | --- |
| `platform` | 平台全部机构 |
| `institution` | 本机构 |
| `campus` | 本校区 |
| `department` | 本部门 |
| `self` | 仅本人 |

规则：

- 平台管理员可跨机构；平台运营为跨机构只读。
- 机构管理员只能访问本机构；校区/部门负责人按节点裁剪。
- 学员没有管理权限，访问管理接口返回 403。
- 机构角色接口必须提供机构上下文；平台角色可省略。
- 多机构用户调用无路径的机构接口时，必须传 `X-Institution-Id`，否则返回 `INSTITUTION_CONTEXT_REQUIRED`。
- 路径机构与 `X-Institution-Id` 冲突返回 `INSTITUTION_CONTEXT_MISMATCH`。

### 2.6 错误码总表

| HTTP | 错误码 | 含义 |
| --- | --- | --- |
| 401 | `MISSING_USER_ID` | 缺少 `X-User-Id` |
| 401 | `INVALID_USER_ID` | `X-User-Id` 非数字 |
| 403 | `ACCOUNT_DISABLED` | 全局账号停用 |
| 403 | `MEMBERSHIP_DISABLED` | 机构任职停用/无成员关系 |
| 403 | `PERMISSION_DENIED` | 缺少权限点 |
| 403 | `DATA_SCOPE_DENIED` | 目标不在数据范围 |
| 403 | `INSTITUTION_CONTEXT_REQUIRED` | 多机构用户缺少机构上下文 |
| 403 | `INSTITUTION_CONTEXT_MISMATCH` | 路径机构与请求头机构不一致 |
| 403 | `ROLE_SCOPE_EXCEEDED` | 角色/数据范围超过操作者 |
| 403 | `CANNOT_DISABLE_SELF` | 不能停用自己 |
| 403 | `LAST_ADMIN_PROTECTED` | 最后管理员保护 |
| 404 | `USER_NOT_FOUND` | 用户不存在 |
| 404 | `ROLE_NOT_FOUND` | 角色不存在 |
| 404 | `PERMISSION_NOT_FOUND` | 权限点不存在 |
| 404 | `INSTITUTION_NOT_FOUND` | 机构不存在 |
| 404 | `AUDIT_NOT_FOUND` | 审计记录不存在 |
| 409 | `DUPLICATE_MOBILE` | 手机号已存在 |
| 409 | `DUPLICATE_EMAIL` | 邮箱已存在 |
| 409 | `DUPLICATE_STAFF_NO` | 职员编号已存在 |
| 409 | `DUPLICATE_ROLE_CODE` | 机构内角色编码已存在 |
| 409 | `ROLE_IN_USE` | 角色仍被用户/主岗位引用 |
| 409 | `ROLE_BUILT_IN` | 内置角色不可修改/删除 |
| 422 | `VALIDATION_ERROR` | 请求体/参数校验失败 |
| 422 | `ORG_SCOPE_MISMATCH` | 机构/校区/部门归属不一致 |
| 422 | `PRIMARY_ROLE_REQUIRED` | 角色集合必须恰好一个主岗位 |
| 422 | `RESERVED_PERMISSION_NOT_ASSIGNABLE` | 预留权限点不可分配 |
| 400 | `BAD_REQUEST` | 请求语义错误 |
| 400 | `STAFF_NO_GENERATION_FAILED` | 职员编号生成失败 |

> 错误响应示例：`{"code":"PERMISSION_DENIED","message":"当前身份没有该操作权限","data":null}`。

## 3. 公共数据模型

### 3.1 User

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `userId` | integer | 用户 ID |
| `nickname` | string | 昵称 |
| `realName` | string \| null | 真实姓名 |
| `mobile` | string \| null | 手机号；无 `user:sensitive:read` 时脱敏 |
| `email` | string \| null | 邮箱；无权限时脱敏 |
| `gender` | string \| null | `female` / `male` |
| `birthday` | string \| null | 日期 |
| `userType` | string | `platform` / `staff` / `learner` |
| `institutionId` | integer \| null | 主要任职机构 |
| `institutionName` | string \| null | 机构名称 |
| `campusId` | integer \| null | 校区 |
| `campusName` | string \| null | 校区名称 |
| `deptId` | integer \| null | 部门 |
| `deptName` | string \| null | 部门名称 |
| `staffNo` | string \| null | 职员编号 |
| `roles` | RoleBinding[] | 角色绑定 |
| `status` | string | `active` / `membership` / `disabled` |
| `statusLabel` | string | 启用 / 任职停用 / 账号停用 |
| `membershipStatus` | string | `active` / `disabled` |
| `lastLoginAt` | string \| null | 最近登录 |
| `createdAt` | string | 创建时间 |

User 示例：

```json
{
  "userId": 6,
  "nickname": "许安然",
  "realName": "许安然",
  "mobile": "13800000006",
  "email": "xuanran@xinghe.edu",
  "gender": "female",
  "birthday": "1995-08-08",
  "userType": "staff",
  "institutionId": 1,
  "institutionName": "星河教育集团",
  "campusId": 1,
  "campusName": "浦东校区",
  "deptId": 2,
  "deptName": "教务部",
  "staffNo": "XH0006",
  "roles": [
    {
      "roleCode": "teacher_primary",
      "roleName": "主讲教师",
      "scopeType": "self",
      "scopeNodeId": 0,
      "scopeLabel": "仅本人",
      "primary": true,
      "permissionCodes": []
    }
  ],
  "status": "active",
  "statusLabel": "启用",
  "membershipStatus": "active",
  "lastLoginAt": "2026-12-07 08:47:51",
  "createdAt": "2025-04-12 14:30:00"
}
```

### 3.2 RoleBinding

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `roleCode` | string | 角色编码 |
| `roleName` | string | 角色名称 |
| `scopeType` | string | `platform` / `institution` / `campus` / `department` / `self` |
| `scopeNodeId` | integer | 范围节点 ID；平台/本人为 0 |
| `scopeLabel` | string | 可读范围 |
| `primary` | boolean | 是否主岗位 |
| `permissionCodes` | string[] | 该角色的权限点 |

### 3.3 Role

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `roleId` | integer | 角色 ID |
| `roleType` | string | `platform` / `institution` |
| `institutionId` | integer \| null | 机构角色所属机构 |
| `roleCode` | string | 角色编码 |
| `roleName` | string | 角色名称 |
| `roleCategory` | string \| null | 角色类别 |
| `scopeType` | string | 最大数据范围 |
| `builtIn` | boolean | 是否内置 |
| `status` | string | `active` / `disabled` |
| `description` | string \| null | 说明 |
| `permissionCodes` | string[] | 权限点 |
| `userCount` | integer | 绑定用户数 |

### 3.4 Permission

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `permissionCode` | string | 三段式编码 |
| `permissionName` | string | 名称 |
| `domain` | string | 领域 |
| `resource` | string | 资源 |
| `action` | string | 动作 |
| `riskLevel` | string | `normal` / `sensitive` |
| `assignable` | boolean | V2 是否可分配；`false` 为预留 |
| `description` | string \| null | 说明 |

### 3.5 Institution / Campus / Department

Institution：

```json
{
  "institutionId": 1,
  "institutionCode": "XH",
  "institutionName": "星河教育集团",
  "institutionType": "training_center",
  "province": "上海市",
  "city": "上海市",
  "district": "浦东新区",
  "address": "世纪大道 1200 号 星河中心 18F",
  "status": "active"
}
```

Campus：

```json
{
  "campusId": 1,
  "institutionId": 1,
  "campusCode": "XH-PD",
  "campusName": "浦东校区",
  "province": "上海市",
  "city": "上海市",
  "district": "浦东新区",
  "address": "世纪大道 1200 号",
  "status": "active"
}
```

Department：

```json
{
  "deptId": 2,
  "institutionId": 1,
  "campusId": 1,
  "parentId": null,
  "deptCode": "XH-PD-ACAD",
  "deptName": "教务部",
  "status": "active"
}
```

### 3.6 AuditLog

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `auditId` | integer | 审计 ID |
| `occurredAt` | string | 事件时间 |
| `operatorUserId` | integer \| null | 操作者 |
| `action` | string | 事件动作 |
| `resourceType` | string | 资源类型 |
| `resourceId` | integer \| null | 资源 ID |
| `institutionId` | integer \| null | 机构 |
| `campusId` | integer \| null | 校区 |
| `deptId` | integer \| null | 部门 |
| `targetUserId` | integer \| null | 目标用户 |
| `result` | string | `success` / `denied` / `error` |
| `errorCode` | string \| null | 错误码 |
| `requestId` | string \| null | 请求串联 ID |
| `detail` | object | 脱敏详情 |

## 4. 接口索引

| # | 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/v1/me` | 当前用户 | 启用用户 |
| 2 | GET | `/api/v1/me/permissions` | 当前用户有效权限 | 启用用户 |
| 3 | GET | `/api/v1/me/institutions` | 当前用户可用机构 | 启用用户 |
| 4 | GET | `/api/v1/permissions` | 权限点目录 | `permission:catalog:read` |
| 5 | GET | `/api/v1/platform/users` | 平台用户列表 | `platform:user:read` |
| 6 | POST | `/api/v1/platform/users` | 创建平台用户/机构管理员 | `platform:user:create` |
| 7 | GET | `/api/v1/platform/users/{user_id}` | 平台用户详情 | `platform:user:read` |
| 8 | PATCH | `/api/v1/platform/users/{user_id}` | 修改平台用户 | `platform:user:update` |
| 9 | POST | `/api/v1/platform/users/{user_id}/disable` | 全局停用 | `platform:user:disable` |
| 10 | POST | `/api/v1/platform/users/{user_id}/enable` | 全局启用 | `platform:user:disable` |
| 11 | PUT | `/api/v1/platform/users/{user_id}/platform-roles` | 替换平台角色 | `platform:role:assign` |
| 12 | GET | `/api/v1/institutions/{institution_id}/users` | 机构用户列表 | `user:account:read` |
| 13 | POST | `/api/v1/institutions/{institution_id}/users` | 创建机构员工 | `user:account:create` |
| 14 | GET | `/api/v1/institutions/{institution_id}/users/{user_id}` | 机构用户详情 | `user:account:read` |
| 15 | PATCH | `/api/v1/institutions/{institution_id}/users/{user_id}` | 修改机构用户 | `user:account:update` |
| 16 | POST | `/api/v1/institutions/{institution_id}/users/{user_id}/disable` | 机构任职停用 | `user:account:disable` |
| 17 | POST | `/api/v1/institutions/{institution_id}/users/{user_id}/enable` | 机构任职启用 | `user:account:disable` |
| 18 | PUT | `/api/v1/institutions/{institution_id}/users/{user_id}/roles` | 替换机构角色 | `user:role:assign` |
| 19 | GET | `/api/v1/platform/roles` | 平台角色 | `platform:role:read` |
| 20 | GET | `/api/v1/institutions/{institution_id}/roles` | 机构角色 | `role:definition:read` |
| 21 | POST | `/api/v1/institutions/{institution_id}/roles` | 创建机构角色 | `role:definition:manage` |
| 22 | PATCH | `/api/v1/institutions/{institution_id}/roles/{role_id}` | 修改机构角色 | `role:definition:manage` |
| 23 | DELETE | `/api/v1/institutions/{institution_id}/roles/{role_id}` | 软删除机构角色 | `role:definition:manage` |
| 24 | PUT | `/api/v1/institutions/{institution_id}/roles/{role_id}/permissions` | 设置角色权限 | `role:definition:manage` |
| 25 | GET | `/api/v1/platform/institutions` | 机构列表 | `platform:institution:read` |
| 26 | GET | `/api/v1/platform/institutions/{institution_id}` | 机构详情 | `platform:institution:read` |
| 27 | GET | `/api/v1/institutions/{institution_id}/campuses` | 校区列表 | `org:campus:read` |
| 28 | GET | `/api/v1/institutions/{institution_id}/departments` | 部门列表 | `org:department:read` |
| 29 | GET | `/api/v1/audit-logs` | 审计日志 | `audit:log:read` |
| 30 | GET | `/api/v1/audit-logs/{audit_id}` | 审计详情 | `audit:log:read` |
| 31 | GET | `/health` | 健康检查 | 无 |

## 5. 身份与权限

### 5.1 当前用户

`GET /api/v1/me`

- 权限：启用用户
- 请求头：`X-User-Id` 必填
- 响应：`User`
- 主要错误：401 `MISSING_USER_ID` / `INVALID_USER_ID`；403 `ACCOUNT_DISABLED`

```bash
curl "http://127.0.0.1:8001/api/v1/me" -H "X-User-Id: 3"
```

### 5.2 当前用户有效权限

`GET /api/v1/me/permissions`

- 权限：启用用户
- 请求头：`X-User-Id` 必填；`X-Institution-Id` 可选
- 响应字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `userId` | integer | 用户 ID |
| `isLearner` | boolean | 是否学员 |
| `platformRoles` | array | `{roleCode, roleName}` |
| `institutionMemberships` | array | 机构成员关系、角色、权限 |
| `contextRequired` | boolean | 多机构且未指定上下文时为 true |
| `permissions` | string[] | 当前上下文权限点 |

`institutionMemberships[]` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `institutionId` | integer | 机构 |
| `institutionName` | string | 机构名称 |
| `campusId` | integer \| null | 校区 |
| `campusName` | string \| null | 校区名称 |
| `deptId` | integer \| null | 部门 |
| `deptName` | string \| null | 部门名称 |
| `roles` | RoleBinding[] | 角色绑定 |
| `permissions` | string[] | 该成员关系的权限点 |

示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "userId": 3,
    "isLearner": false,
    "platformRoles": [],
    "institutionMemberships": [
      {
        "institutionId": 1,
        "institutionName": "星河教育集团",
        "campusId": null,
        "campusName": null,
        "deptId": null,
        "deptName": null,
        "roles": [
          {
            "roleCode": "institution_admin",
            "roleName": "机构管理员",
            "scopeType": "institution",
            "scopeNodeId": 1,
            "scopeLabel": "星河教育集团",
            "primary": true,
            "permissionCodes": [
              "user:account:read",
              "user:account:create",
              "user:account:update",
              "user:account:disable",
              "user:role:assign",
              "user:sensitive:read",
              "role:definition:read",
              "role:definition:manage",
              "permission:catalog:read",
              "org:campus:read",
              "org:department:read",
              "audit:log:read"
            ]
          }
        ],
        "permissions": [
          "user:account:read",
          "user:account:create",
          "user:account:update",
          "user:account:disable",
          "user:role:assign",
          "user:sensitive:read",
          "role:definition:read",
          "role:definition:manage",
          "permission:catalog:read",
          "org:campus:read",
          "org:department:read",
          "audit:log:read"
        ]
      }
    ],
    "contextRequired": false,
    "permissions": [
      "user:account:read",
      "user:account:create",
      "user:account:update",
      "user:account:disable",
      "user:role:assign",
      "user:sensitive:read",
      "role:definition:read",
      "role:definition:manage",
      "permission:catalog:read",
      "org:campus:read",
      "org:department:read",
      "audit:log:read"
    ]
  }
}
```

### 5.3 当前用户机构

`GET /api/v1/me/institutions`

- 权限：启用用户
- 响应：数组，每项包含 `institutionId`、`institutionName`、`campusId`、`campusName`、`deptId`、`deptName`

## 6. 权限目录

### 6.1 查询权限点目录

`GET /api/v1/permissions`

- 权限：`permission:catalog:read`
- 上下文：平台角色可省略；机构管理员使用单机构推断或 `X-Institution-Id`
- 返回：
  - 平台管理员：31 个权限点（含 12 个预留）
  - 平台运营：19 个可分配权限点
  - 机构管理员：12 个可分配权限点（自身权限子集）
- 响应：`Permission[]`

```bash
curl "http://127.0.0.1:8001/api/v1/permissions" \
  -H "X-User-Id: 3"
```

## 7. 平台用户

### 7.1 平台用户列表

`GET /api/v1/platform/users`

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `q` | query | string | 否 | 昵称/邮箱/手机号关键词 |
| `userType` | query | string | 否 | `platform_operator` / `institution_admin` |
| `pageNo` | query | integer | 否 | 默认 1 |
| `pageSize` | query | integer | 否 | 默认 20，1–100 |

- 权限：`platform:user:read`
- 响应：分页 `User[]`
- 范围：平台管理员/平台运营可跨机构只读

示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "userId": 2,
        "nickname": "顾清和",
        "userType": "platform",
        "status": "active"
      }
    ],
    "pageNo": 1,
    "pageSize": 20,
    "total": 5
  }
}
```

> 示例为列表项字段节选；完整 `User` 字段见第 3.1 节。

### 7.2 创建平台用户 / 机构管理员

`POST /api/v1/platform/users`

- 权限：`platform:user:create`
- 请求体：`PlatformUserCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `userType` | string | 是 | `platform_operator` / `institution_admin` |
| `nickname` | string | 是 | 昵称 |
| `mobile` / `email` | string | 至少一个 | 全局唯一 |
| `realName` | string | 否 | 真实姓名 |
| `gender` | string | 否 | `female` / `male` |
| `birthday` | string | 否 | 日期 |
| `platformRoleCodes` | string[] | 平台运营必填 | 平台角色编码 |
| `institutionId` | integer | 机构管理员必填 | 目标机构 |
| `roleCode` | string | 机构管理员必填 | 必须为 `institution_admin` |
| `remark` | string | 否 | 备注 |

示例：

```json
{
  "userType": "platform_operator",
  "nickname": "新运营",
  "mobile": "13911115555",
  "email": "newops@edu.example",
  "platformRoleCodes": ["platform_operator"]
}
```

响应：`User`。

主要错误：409 `DUPLICATE_MOBILE` / `DUPLICATE_EMAIL`；404 `ROLE_NOT_FOUND` / `INSTITUTION_NOT_FOUND`；422 `VALIDATION_ERROR`。

### 7.3 平台用户详情

`GET /api/v1/platform/users/{user_id}`

- 权限：`platform:user:read`
- 路径参数：`user_id` integer
- 响应：`User`
- 主要错误：404 `USER_NOT_FOUND`

### 7.4 修改平台用户

`PATCH /api/v1/platform/users/{user_id}`

- 权限：`platform:user:update`
- 请求体：`PlatformUserUpdate`（全部可选）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `nickname` | string | 昵称 |
| `realName` | string | 真实姓名 |
| `mobile` | string | 手机号 |
| `email` | string | 邮箱 |
| `gender` | string | 性别 |
| `birthday` | string | 生日 |
| `remark` | string | 备注（当前实现不持久化） |

- 响应：`User`
- 主要错误：404 `USER_NOT_FOUND`；409 `DUPLICATE_MOBILE` / `DUPLICATE_EMAIL`

### 7.5 全局停用

`POST /api/v1/platform/users/{user_id}/disable`

- 权限：`platform:user:disable`
- 作用：`sys_user.yn = 0`，影响所有机构任职和本人自助
- 保护：不能停用自己；不能停用最后一个平台管理员
- 响应：`User`（status=`disabled`）
- 错误：403 `CANNOT_DISABLE_SELF` / `LAST_ADMIN_PROTECTED`

### 7.6 全局启用

`POST /api/v1/platform/users/{user_id}/enable`

- 权限：`platform:user:disable`
- 作用：`sys_user.yn = 1`；不自动恢复已撤销的角色
- 响应：`User`
- 错误：404 `USER_NOT_FOUND`

### 7.7 替换平台角色

`PUT /api/v1/platform/users/{user_id}/platform-roles`

- 权限：`platform:role:assign`
- 请求体：

```json
{
  "platformRoleCodes": ["platform_admin"]
}
```

- 作用：整体替换平台角色绑定
- 保护：不能移除最后一个平台管理员
- 响应：`User`
- 错误：404 `ROLE_NOT_FOUND`；403 `LAST_ADMIN_PROTECTED`

## 8. 机构用户

> 以下接口路径均包含 `institution_id`，路径参数是机构上下文；若额外传 `X-Institution-Id`，必须与路径一致。平台管理员可通过平台角色旁路访问任意机构；机构角色必须在该机构有启用任职。

### 8.1 机构用户列表

`GET /api/v1/institutions/{institution_id}/users`

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `institution_id` | path | integer | 是 | 机构 ID |
| `q` | query | string | 否 | 昵称/姓名/手机号/邮箱/职员编号 |
| `roleCode` | query | string | 否 | 角色编码过滤 |
| `status` | query | string | 否 | `active` / `membership` / `disabled` |
| `campusId` | query | integer | 否 | 校区过滤 |
| `deptId` | query | integer | 否 | 部门过滤 |
| `pageNo` / `pageSize` | query | integer | 否 | 分页 |

- 权限：`user:account:read`
- 范围：平台全部 / 本机构 / 本校区 / 本部门
- 响应：分页 `User[]`
- 敏感字段：无 `user:sensitive:read` 时手机号/邮箱脱敏

### 8.2 创建机构员工

`POST /api/v1/institutions/{institution_id}/users`

- 权限：`user:account:create`
- 请求体：`InstitutionUserCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `nickname` | string | 是 | 昵称 |
| `mobile` / `email` | string | 至少一个 | 全局唯一 |
| `realName` | string | 否 | 真实姓名 |
| `gender` | string | 否 | 性别 |
| `birthday` | string | 否 | 生日 |
| `campusId` | integer | 否 | 校区；机构级员工为空 |
| `deptId` | integer | 否 | 部门；必须与校区一致 |
| `staffNo` | string | 否 | 留空自动生成 |
| `roles` | RoleAssignmentItem[] | 是 | 至少一个，恰好一个主岗位 |
| `teacherIntro` | string | 否 | 教师介绍 |
| `remark` | string | 否 | 备注 |

`RoleAssignmentItem`：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `roleCode` | string | 是 | 机构角色编码 |
| `dataScopeType` | string | 是 | `institution` / `campus` / `department` / `self` |
| `scopeNodeId` | integer | 是 | 机构/校区/部门 ID；`self` 为 0 |
| `primary` | boolean | 否 | 默认 false；整个数组恰好一个 true |

示例：

```json
{
  "nickname": "测试新增",
  "mobile": "13911112222",
  "email": "test@xinghe.edu",
  "campusId": 1,
  "deptId": 2,
  "roles": [
    {
      "roleCode": "teacher_primary",
      "dataScopeType": "self",
      "scopeNodeId": 0,
      "primary": true
    }
  ]
}
```

- 响应：`User`
- 主要错误：409 `DUPLICATE_MOBILE` / `DUPLICATE_EMAIL` / `DUPLICATE_STAFF_NO`；422 `ORG_SCOPE_MISMATCH` / `PRIMARY_ROLE_REQUIRED` / `RESERVED_PERMISSION_NOT_ASSIGNABLE`；403 `ROLE_SCOPE_EXCEEDED`

### 8.3 机构用户详情

`GET /api/v1/institutions/{institution_id}/users/{user_id}`

- 权限：`user:account:read`
- 响应：`User`
- 错误：404 `USER_NOT_FOUND`；403 `DATA_SCOPE_DENIED`

### 8.4 修改机构用户

`PATCH /api/v1/institutions/{institution_id}/users/{user_id}`

- 权限：`user:account:update`
- 请求体：`InstitutionUserUpdate`（全部可选）
- 支持字段：昵称、真实姓名、手机号、邮箱、性别、生日、校区、部门、职员编号、教师介绍、备注
- 校区/部门变更会同步 `campus`/`department` 范围绑定节点
- 响应：`User`
- 错误：409 重复手机号/邮箱/职员编号；422 `ORG_SCOPE_MISMATCH`

### 8.5 机构任职停用

`POST /api/v1/institutions/{institution_id}/users/{user_id}/disable`

- 权限：`user:account:disable`
- 作用：`staff_profile.yn = 0`，停用该机构角色绑定；不影响全局账号、本人自助和其他机构任职
- 保护：不能停用自己；不能停用最后一个机构管理员
- 响应：`User`（status=`membership`）
- 错误：403 `CANNOT_DISABLE_SELF` / `LAST_ADMIN_PROTECTED` / `DATA_SCOPE_DENIED`

### 8.6 机构任职启用

`POST /api/v1/institutions/{institution_id}/users/{user_id}/enable`

- 权限：`user:account:disable`
- 作用：恢复 `staff_profile.yn = 1`；不自动恢复已撤销角色
- 响应：`User`

### 8.7 替换机构角色

`PUT /api/v1/institutions/{institution_id}/users/{user_id}/roles`

- 权限：`user:role:assign`
- 请求体：

```json
{
  "roles": [
    {
      "roleCode": "class_teacher",
      "dataScopeType": "campus",
      "scopeNodeId": 1,
      "primary": true
    }
  ]
}
```

- 作用：整体替换该用户在本机构的角色；同步 `staff_profile.staff_role_id`
- 防提权：角色权限必须是操作者权限子集；不能分配 `institution_admin`（除非平台管理员）
- 保护：不能移除最后一个机构管理员
- 响应：`User`
- 错误：403 `ROLE_SCOPE_EXCEEDED`；422 `PRIMARY_ROLE_REQUIRED`

## 9. 角色

### 9.1 平台角色

`GET /api/v1/platform/roles`

- 权限：`platform:role:read`
- 响应：`Role[]`，当前种子数据返回 2 个平台角色

### 9.2 机构角色列表

`GET /api/v1/institutions/{institution_id}/roles`

- 权限：`role:definition:read`
- 上下文：路径 `institution_id`
- 响应：`Role[]`，包含内置与自定义角色

### 9.3 创建机构角色

`POST /api/v1/institutions/{institution_id}/roles`

- 权限：`role:definition:manage`
- 请求体：`InstitutionRoleCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `roleCode` | string | 是 | 机构内唯一 |
| `roleName` | string | 是 | 名称 |
| `roleCategory` | string | 否 | 类别 |
| `dataScopeType` | string | 是 | `institution` / `campus` / `department` / `self` |
| `permissionCodes` | string[] | 是 | 至少一个，必须可分配且属于操作者权限 |
| `description` | string | 否 | 说明 |
| `sortNo` | integer | 否 | 排序 |

示例：

```json
{
  "roleCode": "custom_test",
  "roleName": "测试角色",
  "roleCategory": "academic",
  "dataScopeType": "campus",
  "permissionCodes": ["user:account:read"],
  "description": "测试用角色",
  "sortNo": 0
}
```

- 响应：`Role`
- 错误：409 `DUPLICATE_ROLE_CODE`；422 `RESERVED_PERMISSION_NOT_ASSIGNABLE`；403 `ROLE_SCOPE_EXCEEDED`

### 9.4 修改机构角色

`PATCH /api/v1/institutions/{institution_id}/roles/{role_id}`

- 权限：`role:definition:manage`
- 请求体：`InstitutionRoleUpdate`（全部可选）
- 内置角色只允许修改名称和排序；权限点/范围不可改
- 响应：`Role`
- 错误：409 `ROLE_BUILT_IN`

### 9.5 删除机构角色

`DELETE /api/v1/institutions/{institution_id}/roles/{role_id}`

- 权限：`role:definition:manage`
- 软删除 `org_staff_role.yn = 0`
- 内置角色不可删除；有用户绑定或主岗位引用不可删除
- 响应：`data: null`
- 错误：409 `ROLE_BUILT_IN` / `ROLE_IN_USE`

### 9.6 设置角色权限

`PUT /api/v1/institutions/{institution_id}/roles/{role_id}/permissions`

- 权限：`role:definition:manage`
- 请求体：

```json
{
  "permissionCodes": ["user:account:read", "role:definition:read"]
}
```

- 作用：整体替换角色权限点
- 内置角色不可修改
- 响应：`Role`
- 错误：409 `ROLE_BUILT_IN`；422 `RESERVED_PERMISSION_NOT_ASSIGNABLE`

## 10. 组织

### 10.1 机构列表

`GET /api/v1/platform/institutions`

- 权限：`platform:institution:read`
- 查询参数：`q`（可选，按机构名称模糊搜索）
- 响应：`Institution[]`

### 10.2 机构详情

`GET /api/v1/platform/institutions/{institution_id}`

- 权限：`platform:institution:read`
- 响应：`Institution`
- 错误：404 `INSTITUTION_NOT_FOUND`

### 10.3 校区列表

`GET /api/v1/institutions/{institution_id}/campuses`

- 权限：`org:campus:read`
- 上下文：路径机构
- 范围：机构管理员看本机构全部；校区负责人只看本校区；平台角色可跨机构
- 响应：`Campus[]`

### 10.4 部门列表

`GET /api/v1/institutions/{institution_id}/departments`

- 权限：`org:department:read`
- 查询参数：`campusId`（可选，按校区过滤）
- 范围：机构管理员看本机构全部；校区负责人看本校区部门；部门负责人看本部门
- 响应：`Department[]`

## 11. 审计

### 11.1 审计日志列表

`GET /api/v1/audit-logs`

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | query | string | 否 | 动作编码 |
| `result` | query | string | 否 | `success` / `denied` / `error` |
| `operatorUserId` | query | integer | 否 | 操作者 |
| `targetUserId` | query | integer | 否 | 目标用户 |
| `institutionId` | query | integer | 否 | 机构过滤 |
| `from` | query | string | 否 | 开始时间 |
| `to` | query | string | 否 | 结束时间 |
| `pageNo` / `pageSize` | query | integer | 否 | 分页 |

- 权限：`audit:log:read`
- 上下文：平台角色可省略；机构角色使用 `X-Institution-Id` 或单机构推断；多机构必须传
- 范围：平台全部 / 本机构 / 本校区 / 本部门
- 响应：分页 `AuditLog[]`

示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "auditId": 4,
        "occurredAt": "2026-12-07 09:14:22",
        "operatorUserId": 4,
        "action": "PERMISSION_DENIED",
        "resourceType": "institution",
        "resourceId": 2,
        "institutionId": 1,
        "campusId": 1,
        "deptId": null,
        "targetUserId": null,
        "result": "denied",
        "errorCode": "DATA_SCOPE_DENIED",
        "requestId": "req_81be2d90",
        "detail": {
          "请求": "GET /api/v1/institutions/2/users",
          "原因": "目标机构不在范围节点集合内"
        }
      }
    ],
    "pageNo": 1,
    "pageSize": 20,
    "total": 9
  }
}
```

### 11.2 审计详情

`GET /api/v1/audit-logs/{audit_id}`

- 权限：`audit:log:read`
- 响应：`AuditLog`
- 错误：404 `AUDIT_NOT_FOUND`；403 `DATA_SCOPE_DENIED`

> 审计日志在数据库层只追加；API 不提供修改/删除接口。

## 12. 健康检查

`GET /health`

- 权限：无需认证
- 响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "status": "ok",
    "service": "eduauth-backend"
  }
}
```

## 13. 错误处理示例

### 13.1 缺少身份

```http
GET /api/v1/me HTTP/1.1
```

```json
{
  "code": "MISSING_USER_ID",
  "message": "缺少请求头 X-User-Id",
  "data": null
}
```

HTTP 401。

### 13.2 权限不足

```json
{
  "code": "PERMISSION_DENIED",
  "message": "当前身份没有该操作权限",
  "data": null
}
```

HTTP 403。

### 13.3 数据范围不足

```json
{
  "code": "DATA_SCOPE_DENIED",
  "message": "目标不在当前数据范围",
  "data": null
}
```

HTTP 403。

### 13.4 校验失败

```json
{
  "code": "VALIDATION_ERROR",
  "message": "请求体字段不合法",
  "data": null
}
```

HTTP 422。

## 14. 权限点目录

V2 已实现可分配权限（19）：

| 编码 | 名称 |
| --- | --- |
| `platform:institution:read` | 查看机构 |
| `platform:user:read` | 查看平台用户 |
| `platform:user:create` | 创建平台用户 |
| `platform:user:update` | 修改平台用户 |
| `platform:user:disable` | 全局停用平台用户 |
| `platform:role:read` | 查看平台角色 |
| `platform:role:assign` | 分配平台角色 |
| `user:account:read` | 查看机构用户 |
| `user:account:create` | 创建机构用户 |
| `user:account:update` | 修改机构用户 |
| `user:account:disable` | 机构任职停用 |
| `user:role:assign` | 分配机构角色 |
| `user:sensitive:read` | 查看敏感信息 |
| `role:definition:read` | 查看机构角色 |
| `role:definition:manage` | 管理角色与权限 |
| `permission:catalog:read` | 查看权限目录 |
| `org:campus:read` | 查看校区 |
| `org:department:read` | 查看部门 |
| `audit:log:read` | 查看审计日志 |

预留权限（12）：`platform:institution:manage`、`org:campus:manage`、`org:department:manage`、`course:series:manage`、`course:cohort:manage`、`course:session:manage`、`order:order:read`、`order:order:manage`、`refund:request:approve`、`ticket:ticket:handle`、`study:progress:read`、`coupon:coupon:manage`。

> 预留权限在 V2 不可分配给角色；角色创建/更新接口会返回 `RESERVED_PERMISSION_NOT_ASSIGNABLE`。

## 15. 示例种子身份与角色

| 用户 ID | 昵称 | 身份 | 主要角色 |
| --- | --- | --- | --- |
| 1 | 沈知远 | 平台管理员 | `platform_admin` |
| 2 | 顾清和 | 平台运营 | `platform_operator` |
| 3 | 林岚 | 机构管理员 | 星河 `institution_admin` |
| 4 | 周启明 | 校区负责人 | 星河 `campus_admin` |
| 5 | 陈曦 | 部门负责人 | 星河 `department_manager` + 班主任 |
| 6 | 许安然 | 教师 | 星河 `teacher_primary` |
| 14 | 苏晚 | 学员 | 无管理角色 |

---

## 附录：Swagger / OpenAPI

- Swagger UI：`http://127.0.0.1:8001/docs`
- ReDoc：`http://127.0.0.1:8001/redoc`
- OpenAPI JSON：`http://127.0.0.1:8001/openapi.json`

本文档与 FastAPI 自动生成的 OpenAPI schema 对齐；响应 `data` 为业务对象，未在 OpenAPI schema 中声明为强类型组件，具体字段以本文档第 3 章为准。
