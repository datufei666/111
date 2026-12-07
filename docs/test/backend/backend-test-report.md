# EduAuth 后端单元测试报告

| 项目 | 内容 |
| --- | --- |
| 项目 | `edu-data` 权限中心后端 V2 |
| 后端根目录 | `src/` |
| 技术栈 | Python + FastAPI + SQLAlchemy 2.0 + Pydantic v2 |
| 当前数据库 | SQLite（MVP） |
| 生产目标数据库 | MySQL 8 |
| 测试框架 | pytest 9.2.0 + pytest-cov 7.1.0 + FastAPI TestClient |
| 报告日期 | 2026-12-07 |
| 结论 | **通过**：7 个测试文件、45 个测试全部通过；语句覆盖率 83% |

## 1. 测试环境

| 项 | 值 |
| --- | --- |
| 操作系统 | Windows 11 Home China 10.0.26100 |
| Python | 3.13.17 |
| FastAPI | 0.165.2 |
| SQLAlchemy | 2.1.10 |
| Pydantic | 2.14.4 |
| pytest | 9.2.0 |
| pytest-cov | 7.1.0 |
| SQLite | 3.50.4 |
| 虚拟环境 | `src/.venv` |
| 依赖清单 | `src/requirements.txt` |

> 说明：FastAPI TestClient 产生一条 `StarletteDeprecationWarning`，提示未来可迁移到 httpx2。该警告不影响测试结果，当前 45 个测试全部通过。

## 2. 后端模块与结构

### 2.1 目录结构

```text
src/
├─ main.py                 FastAPI 应用、异常处理、路由注册、CORS
├─ config.py               环境变量、SQLite/MySQL 连接配置
├─ database.py             SQLAlchemy Engine、Session、SQLite 外键 PRAGMA
├─ db_init.py              从 docs/design/db 脚本初始化 SQLite
├─ errors.py               统一 AppError 与 4xx/503 错误
├─ utils.py                时间、分页、响应包装、脱敏
├─ schemas.py              Pydantic 请求校验（用户/角色/范围）
├─ models/
│  ├─ organization.py      机构、校区、部门、机构角色、机构角色权限
│  ├─ user.py              sys_user、staff_profile、student_profile、sys_user_role
│  ├─ authz.py             权限点、平台角色、平台角色权限
│  └─ audit.py             审计日志
├─ services/
│  ├─ authz.py             身份、角色、权限点、范围节点、防提权、最后管理员
│  ├─ users.py             平台/机构用户创建、更新、停用、角色替换
│  ├─ roles.py             机构角色 CRUD、角色权限、内置保护、占用保护
│  ├─ audit.py             审计写入、范围查询、详情
│  └─ serializers.py       用户/角色/组织/审计响应序列化
├─ api/
│  ├─ deps.py              X-User-Id / X-Institution-Id / 权限依赖
│  └─ routers/             me、platform-users、institution-users、roles、permissions、organizations、audit
├─ tests/                  pytest 用例
├─ requirements.txt
├─ pytest.ini
└─ .coveragerc
```

### 2.2 已实现接口（25 个 OpenAPI 路径）

| 模块 | 接口 |
| --- | --- |
| 身份 | `GET /api/v1/me`、`GET /api/v1/me/permissions`、`GET /api/v1/me/institutions` |
| 权限目录 | `GET /api/v1/permissions` |
| 平台用户 | `GET/POST /api/v1/platform/users`、`GET/PATCH /api/v1/platform/users/{user_id}`、`POST .../disable`、`POST .../enable`、`PUT .../platform-roles` |
| 机构用户 | `GET/POST /api/v1/institutions/{institution_id}/users`、`GET/PATCH .../{user_id}`、`POST .../disable`、`POST .../enable`、`PUT .../roles` |
| 角色 | `GET/POST /api/v1/institutions/{institution_id}/roles`、`PATCH/DELETE .../{role_id}`、`PUT .../{role_id}/permissions`、`GET /api/v1/platform/roles` |
| 组织 | `GET /api/v1/platform/institutions`、`GET /api/v1/platform/institutions/{institution_id}`、`GET /api/v1/institutions/{institution_id}/campuses`、`GET .../departments` |
| 审计 | `GET /api/v1/audit-logs`、`GET /api/v1/audit-logs/{audit_id}` |
| 健康检查 | `GET /health` |

### 2.3 数据库

- 默认使用 `DATABASE_URL=sqlite:///.../edu_mvp.db`；首次启动时从 [`docs/design/db/script.sql`](../../design/db/script.sql) 与 [`init_data.sql`](../../design/db/init_data.sql) 自动初始化。
- 测试使用临时 SQLite 文件，每个测试用例独立建库、导入种子数据，避免测试间污染。
- 生产 MySQL 通过 `DATABASE_URL=mysql+pymysql://...` 切换；DDL/迁移方案见 [`docs/design/db/DATABASE_DESIGN.md`](../../design/db/DATABASE_DESIGN.md)。
- 后端 SQLAlchemy 模型覆盖 V2 权限域、用户/组织基础表与审计表；业务表结构仍保留在数据库脚本中。

## 3. 测试策略

### 3.1 测试层次

| 层次 | 内容 |
| --- | --- |
| 身份与权限 | `X-User-Id` 校验、平台/机构/校区/部门/学员范围、权限点裁剪 |
| 数据范围 | 机构隔离、校区/部门过滤、平台管理员跨机构旁路 |
| 用户生命周期 | 平台/机构用户创建、更新、全局停用、机构任职停用/启用、角色替换 |
| 角色权限 | 角色 CRUD、权限点设置、预留权限拒绝、防提权、内置角色保护、角色占用保护 |
| 审计 | 机构范围列表、拒绝筛选、详情、跨范围拒绝 |
| 组织 | 机构列表、校区/部门只读、机构管理员只能读本机构 |
| 错误处理 | 401/403/404/409/422 关键错误码 |

### 3.2 测试夹具

`src/tests/conftest.py`：

- 为每个测试创建临时 SQLite 数据库；
- 执行 `docs/design/db/script.sql` + `init_data.sql`；
- 创建独立 SQLAlchemy Engine/Session；
- 覆盖 FastAPI `get_db` 依赖；
- 设置 `AUTO_INIT_DB=0`，避免测试触发默认数据库初始化；
- `h(user_id, institution_id)` 生成请求头。

## 4. 测试结果汇总

| 指标 | 结果 |
| --- | --- |
| 测试文件 | 7 |
| 测试用例 | 45 |
| 通过 | 45 |
| 失败 | 0 |
| 错误 | 0 |
| 跳过 | 0 |
| 执行时间 | 约 4.2 秒（不含覆盖率统计开销） |
| 语句覆盖率 | 83%（1629 条语句，282 条未覆盖） |

### 4.1 按测试文件统计

| 测试文件 | 用例数 | 覆盖主题 |
| --- | --- | --- |
| `tests/test_me.py` | 7 | 当前用户、本人权限、本人机构、停用账号 |
| `tests/test_permissions.py` | 4 | 平台全量目录、机构裁剪、平台运营只读、无权访问 |
| `tests/test_institution_users.py` | 10 | 机构/校区列表、学员拒绝、创建用户、重复联系方式、任职停用/启用、角色替换、最后管理员、自我停用、状态筛选 |
| `tests/test_platform_users.py` | 7 | 平台账号列表、平台运营只读、创建平台运营/机构管理员、全局停用/启用、自我停用、平台角色替换、更新 |
| `tests/test_roles.py` | 7 | 角色列表、创建自定义角色、预留权限拒绝、防提权、内置保护、占用保护、角色权限设置、校区负责人拒绝 |
| `tests/test_audit.py` | 5 | 机构审计列表、结果筛选、详情、跨范围拒绝、平台全量 |
| `tests/test_organizations.py` | 5 | 机构列表、校区/部门列表、平台跨机构、机构跨机构拒绝、校区负责人范围 |

### 4.2 关键用例明细

| # | 用例 | 验证点 | 结果 |
| --- | --- | --- | --- |
| 1 | `test_me_returns_current_user` | `/me` 返回当前用户与手机号 | 通过 |
| 2 | `test_me_requires_user_header` | 缺少身份返回 401 `MISSING_USER_ID` | 通过 |
| 3 | `test_me_permissions_for_institution_admin` | 机构管理员有机构权限、无平台权限 | 通过 |
| 4 | `test_me_permissions_for_platform_admin` | 平台管理员 19 项权限 | 通过 |
| 5 | `test_me_permissions_for_learner` | 学员无管理权限、无机构成员关系 | 通过 |
| 6 | `test_disabled_user_is_rejected` | 停用账号 403 `ACCOUNT_DISABLED` | 通过 |
| 7 | `test_me_institutions` | 机构成员关系与校区/部门上下文 | 通过 |
| 8 | `test_platform_admin_sees_full_catalog` | 平台管理员看到 31 个权限点（含预留） | 通过 |
| 9 | `test_institution_admin_catalog_is_cropped` | 机构管理员只看到 12 个可分配权限点 | 通过 |
| 10 | `test_platform_operator_catalog_is_assignable_only` | 平台运营只看到 19 个可分配权限点 | 通过 |
| 11 | `test_campus_admin_cannot_read_catalog` | 校区负责人无权查看目录 | 通过 |
| 12 | `test_institution_admin_lists_own_institution` | 机构管理员看到 10 个本机构用户 | 通过 |
| 13 | `test_campus_admin_only_lists_campus_users_and_masks_contact` | 校区负责人只看到 6 个本校区用户，手机号脱敏 | 通过 |
| 14 | `test_learner_cannot_list_users` | 学员访问机构用户列表 403 `PERMISSION_DENIED` | 通过 |
| 15 | `test_create_user_and_duplicate_contact` | 创建教师用户成功；重复手机号 409 | 通过 |
| 16 | `test_campus_admin_cannot_create_user` | 校区负责人无创建权限 | 通过 |
| 17 | `test_membership_disable_and_enable` | 机构任职停用只影响该机构，账号仍可 `/me` | 通过 |
| 18 | `test_replace_institution_roles` | 整体替换角色、主岗位同步 | 通过 |
| 19 | `test_last_institution_admin_is_protected` | 停用最后机构管理员 403 `LAST_ADMIN_PROTECTED` | 通过 |
| 20 | `test_cannot_disable_self` | 禁止停用自己 | 通过 |
| 21 | `test_user_detail_and_status_filter` | 用户详情、`status=disabled` 过滤 | 通过 |
| 22 | `test_platform_admin_lists_platform_accounts` | 平台账号列表 5 个 | 通过 |
| 23 | `test_platform_operator_is_read_only` | 平台运营不能创建用户 | 通过 |
| 24 | `test_create_platform_operator_and_institution_admin` | 创建平台运营/机构管理员 | 通过 |
| 25 | `test_global_disable_and_enable` | 全局停用后 `/me` 403，启用恢复 | 通过 |
| 26 | `test_replace_platform_roles` | 平台角色整体替换 | 通过 |
| 27 | `test_update_platform_user` | 修改平台用户昵称/邮箱 | 通过 |
| 28 | `test_list_institution_and_platform_roles` | 机构角色 9 个、平台角色 2 个 | 通过 |
| 29 | `test_create_custom_role_and_reject_reserved_permission` | 创建自定义角色；预留权限 422 | 通过 |
| 30 | `test_create_role_rejects_permissions_outside_actor` | 超出自身权限 403 | 通过 |
| 31 | `test_builtin_role_cannot_be_modified_or_deleted` | 内置角色 409 `ROLE_BUILT_IN` | 通过 |
| 32 | `test_role_in_use_cannot_be_deleted` | 有绑定角色 409 `ROLE_IN_USE` | 通过 |
| 33 | `test_set_role_permissions` | 角色权限整体设置 | 通过 |
| 34 | `test_campus_admin_cannot_manage_roles` | 校区负责人无角色管理权限 | 通过 |
| 35 | `test_institution_admin_sees_institution_audit_logs` | 机构管理员看到 9 条本机构审计 | 通过 |
| 36 | `test_audit_result_filter` | `result=denied` 过滤到 2 条 | 通过 |
| 37 | `test_audit_detail_and_cross_scope_denial` | 详情成功；跨机构详情 403 `DATA_SCOPE_DENIED` | 通过 |
| 38 | `test_campus_admin_cannot_read_audit` | 校区负责人无审计权限 | 通过 |
| 39 | `test_platform_admin_sees_all_audit_logs` | 平台管理员看到 12 条 | 通过 |
| 40 | `test_platform_admin_lists_institutions` | 机构列表 3 个 | 通过 |
| 41 | `test_institution_admin_lists_campuses_and_departments` | 本机构 2 个校区、6 个部门 | 通过 |
| 42 | `test_platform_admin_can_cross_institution_read` | 平台管理员跨机构只读 | 通过 |
| 43 | `test_institution_admin_cannot_cross_institution` | 机构管理员跨机构 403 | 通过 |
| 44 | `test_campus_admin_can_read_own_campus_list` | 校区负责人只看到本校区 | 通过 |
| 45 | `test_cannot_disable_self`（平台） | 平台管理员不能停用自己 | 通过 |

## 5. 覆盖率结果

### 5.1 汇总

| 指标 | 值 |
| --- | --- |
| 语句总数 | 1629 |
| 未覆盖语句 | 282 |
| 语句覆盖率 | **83%** |

### 5.2 重点模块覆盖率

| 模块 | 覆盖率 | 说明 |
| --- | --- | --- |
| `api/routers/me.py` | 100% | 本人信息、权限、机构接口 |
| `api/routers/audit.py` | 100% | 审计列表与详情 |
| `api/routers/permissions.py` | 100% | 权限目录 |
| `api/routers/institution_users.py` | 97% | 机构用户接口 |
| `api/routers/platform_users.py` | 97% | 平台用户接口 |
| `api/routers/roles.py` | 97% | 角色接口 |
| `models/*` | 100% | SQLAlchemy 模型 |
| `services/serializers.py` | 88% | 响应序列化 |
| `services/audit.py` | 86% | 审计写入/查询 |
| `services/users.py` | 74% | 用户生命周期 |
| `services/authz.py` | 74% | 权限/范围/最后管理员核心 |
| `services/roles.py` | 67% | 角色管理与权限 |
| `api/routers/organizations.py` | 67% | 组织只读与范围过滤 |
| `api/deps.py` | 77% | 身份/机构上下文依赖 |

### 5.3 未覆盖重点

- 数据库初始化/连接失败分支、MySQL 连接配置分支。
- 部分 404/422 边界：角色不存在、校区/部门不存在、机构级部门与校区组合、职员编号重复。
- 角色更新/删除的部分分支，以及平台角色不存在等异常。
- 日期范围筛选、审计分页边界。
- 权限缓存尚未实现（MVP 每次请求回源 SQL），因此无缓存相关覆盖。
- 最后管理员并发锁：SQLite MVP 依赖单写者/事务，MySQL 迁移后需补 `SELECT ... FOR UPDATE` 并发测试。

## 6. 开发过程中发现并修复的问题

| # | 问题 | 修复 |
| --- | --- | --- |
| 1 | 审计服务引用不存在的 `now_str` | 统一使用 `utils.local_now()` |
| 2 | 学员访问机构接口返回 `MEMBERSHIP_DISABLED`，与 AC-08 的 `PERMISSION_DENIED` 不一致 | 在上下文解析中识别学员并返回 `PERMISSION_DENIED` |
| 3 | 角色替换先软删旧绑定再插入相同角色/节点，触发唯一键冲突 | 角色替换改为事务内物理删除旧绑定后重建 |
| 4 | 校区负责人读取校区/部门列表时返回全机构数据 | 按 `scope_nodes` 过滤校区/部门 |
| 5 | 审计详情跨范围返回 404，容易泄露存在性 | 改为先查存在性，跨范围返回 403 `DATA_SCOPE_DENIED` |
| 6 | Pydantic 多继承校验（联系方式 + 角色主岗位） | 使用 `ContactMixin` / `RoleListMixin` 的 `model_validator` 组合 |

## 7. 已知限制与后续建议

1. **MVP SQLite**：写并发受单写者限制；生产切 MySQL，执行数据库设计文档第 9 章迁移方案。
2. **权限缓存未实现**：当前每次请求回源 SQL 解析有效权限。后续可按 `user_id + institution_id` 缓存，并在用户/角色/绑定变更时失效。
3. **最后管理员并发保护**：SQLite 依赖事务与单写者；MySQL 迁移后需要行锁/串行化事务与并发测试。
4. **身份信任边界**：MVP 使用 `X-User-Id` 演示身份；生产必须由受信网关注入，不能直接暴露 API。
5. **业务接口未实现**：V2 只实现用户、角色、权限目录、审计、组织只读；订单/退款/工单等业务管理接口按 PRD 计划另立阶段。
6. **审计写入范围**：创建、更新、停用、角色变更已写审计；部分拒绝事件仍依赖应用层后续补充。
7. **MySQL 兼容性**：SQLAlchemy 模型使用通用类型，但 SQLite 脚本是 MVP DDL；MySQL 需按设计文档迁移表和触发器。

## 8. 复现方式

```bash
cd edu-data

# 安装后端依赖（独立 venv）
py -3 -m venv src/.venv
src/.venv/Scripts/python.exe -m pip install -r src/requirements.txt

# 运行测试
src/.venv/Scripts/python.exe -m pytest src/tests -q

# 运行覆盖率
src/.venv/Scripts/python.exe -m pytest src/tests -q --cov=src --cov-config=src/.coveragerc --cov-report=term-missing

# 启动后端（默认 SQLite，端口 8001）
src/.venv/Scripts/python.exe -m src.main
```

首次启动会从 `docs/design/db/script.sql` 与 `init_data.sql` 初始化 `edu_mvp.db`。可通过环境变量覆盖：

- `DATABASE_URL`：SQLite 或 MySQL 连接串。
- `AUTO_INIT_DB=0`：禁用自动初始化（测试使用）。
- `CORS_ORIGINS`：允许的前端来源，默认 `http://localhost:3000,http://127.0.0.1:3000`。
- `APP_HOST` / `APP_PORT`：监听地址与端口。

## 9. 结论

- 后端工程位于 `src/`，技术栈为 FastAPI + SQLAlchemy 2.0 + Pydantic v2。
- MVP 使用 SQLite，生产通过 `DATABASE_URL` 切换 MySQL；数据库脚本与迁移文档位于 `docs/design/db/`。
- 7 个测试文件、45 个测试全部通过；语句覆盖率 83%。
- 权限模型、数据范围、用户生命周期、角色权限、审计、组织只读及错误码主路径均已验证。
- 建议在进入下一阶段前补充：MySQL 迁移回归、权限缓存、最后管理员并发测试、业务管理接口与前端真实 API 联调。
