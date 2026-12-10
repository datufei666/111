# RBAC 后端模块单元测试报告

| 项目 | 内容 |
| --- | --- |
| 项目 | `edu-data` 权限中心后端 V2 |
| 模块 | `rbac`（独立模块包） |
| 代码目录 | `src/rbac/` |
| 技术栈 | Python + FastAPI + SQLAlchemy 2.0 + Pydantic v2 |
| 当前数据库 | SQLite（MVP） |
| 生产目标数据库 | MySQL 8 |
| 测试框架 | pytest 9.2.0 + pytest-cov 7.1.0 + FastAPI TestClient |
| 报告日期 | 2026-12-10 |
| 结论 | **通过**：RBAC 专项 10 个测试全部通过；全量后端 55 个测试全部通过；RBAC 包语句覆盖率 83% |

## 1. 模块定位

`rbac` 是本次新增的独立 Python 包，根目录为 `src/rbac/`。它不替换现有 `src/api` 下的业务接口，而是在统一数据库与模型层之上提供独立的 RBAC 能力接口。

### 1.1 包内结构

```text
src/rbac/
├─ __init__.py       模块入口，导出 router
├─ models.py         RBAC 相关模型 re-export（复用共享 SQLAlchemy 模型）
├─ schemas.py        Pydantic 请求校验：检查、角色分配、主岗位
├─ authz.py          有效权限、机构上下文、数据范围、防提权、最后管理员
├─ service.py        矩阵、用户权限、权限检查、角色分配、审计写入
├─ dependencies.py   X-User-Id / X-Institution-Id / 权限依赖
└─ router.py         /api/v1/rbac/* 路由
```

### 1.2 独立路由

新增 9 个 OpenAPI 路径，统一前缀 `/api/v1/rbac`：

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/v1/rbac/health` | 模块健康检查 | 无 |
| GET | `/api/v1/rbac/me` | 当前用户有效 RBAC 上下文 | 启用用户 |
| GET | `/api/v1/rbac/context` | 当前请求上下文（调试） | 启用用户 |
| GET | `/api/v1/rbac/permissions` | 权限点目录裁剪 | `permission:catalog:read` |
| GET | `/api/v1/rbac/roles` | 机构角色列表 | `role:definition:read` |
| GET | `/api/v1/rbac/matrix` | 角色-权限矩阵 | `role:definition:read` |
| GET | `/api/v1/rbac/users/{user_id}/permissions` | 目标用户有效权限 | `role:definition:read` |
| POST | `/api/v1/rbac/check` | 权限点/范围判定 | `role:definition:read` |
| PUT | `/api/v1/rbac/users/{user_id}/roles` | 机构角色整体替换 | `user:role:assign` |

### 1.3 与基础后端的关系

- 复用 `src/database.py` 的 SQLAlchemy Engine、Session 与 SQLite/MySQL 配置。
- 复用 `src/models` 的 `sys_permission`、`sys_platform_role`、`org_staff_role`、`sys_user_role` 等模型。
- 复用 `src/errors.py`、`src/utils.py` 的统一响应和错误封装。
- 业务逻辑、Pydantic 契约、路由与测试均在 `src/rbac/` 内独立组织。
- 现有 `/api/v1/permissions`、`/api/v1/platform/users` 等基础接口保持不变。

## 2. 测试环境

| 项 | 值 |
| --- | --- |
| 操作系统 | Windows 11 Home China 10.0.26100 |
| Python | 3.13.17 |
| FastAPI | 0.165.2 |
| SQLAlchemy | 2.1.10 |
| Pydantic | 2.14.4 |
| pytest | 9.2.0 |
| SQLite | 3.50.4 |
| 虚拟环境 | `src/.venv` |

## 3. 测试命令与结果

| 命令 | 结果 | 摘要 |
| --- | --- | --- |
| `src/.venv/Scripts/python.exe -m pytest src/tests/test_rbac_module.py -q` | 通过 | 10 个 RBAC 专项测试全部通过 |
| `src/.venv/Scripts/python.exe -m pytest src/tests -q` | 通过 | 全量 55 个后端测试全部通过 |
| `src/.venv/Scripts/python.exe -m pytest src/tests -q --cov=src/rbac --cov-config=src/.coveragerc --cov-report=term-missing` | 通过 | RBAC 包语句覆盖率 83% |
| `src/.venv/Scripts/python.exe -c "from src.main import app; ..."` | 通过 | 应用加载成功，RBAC 路由已注册 |

> 仅有一条 StarletteDeprecationWarning（TestClient 的 httpx 兼容提示），不影响测试结果。

## 4. 测试用例明细

| # | 用例 | 验证点 | 结果 |
| --- | --- | --- | --- |
| 1 | `test_rbac_health` | `/api/v1/rbac/health` 返回模块名与健康状态 | 通过 |
| 2 | `test_rbac_me_for_platform_and_institution_admin` | 平台管理员 19 项权限；机构管理员 12 项；学员 0 项且 `isLearner=true` | 通过 |
| 3 | `test_rbac_permissions_catalog_is_cropped` | 平台管理员 31 项；机构管理员 12 项；校区负责人 403 | 通过 |
| 4 | `test_rbac_roles_and_matrix` | 机构管理员 9 个角色；平台管理员跨机构矩阵 8 个角色；机构管理员角色包含 `user:account:create` | 通过 |
| 5 | `test_rbac_user_permissions_and_scope` | 目标用户 3 有效权限 12；目标用户 6 为 0；校区负责人跨机构查看 403 | 通过 |
| 6 | `test_rbac_check_allowed_denied_and_disabled` | 允许/无权限/停用账号/未知权限四种判定 | 通过 |
| 7 | `test_rbac_check_learner_with_platform_admin` | 平台管理员检查学员：无权限且权限列表为空 | 通过 |
| 8 | `test_rbac_assign_roles_and_resolve` | 机构管理员给用户 6 分配班主任，主岗位同步，权限变为 2 项 | 通过 |
| 9 | `test_rbac_assignment_blocks_escalation_and_last_admin` | 机构管理员分配 `institution_admin` 403；移除最后机构管理员 403 | 通过 |
| 10 | `test_rbac_context_endpoint` | 平台管理员上下文 `platformScope=true`，权限 19 项 | 通过 |

## 5. 覆盖率

### 5.1 RBAC 包

| 文件 | 语句数 | 覆盖率 |
| --- | --- | --- |
| `src/rbac/authz.py` | 213 | 80% |
| `src/rbac/service.py` | 154 | 81% |
| `src/rbac/dependencies.py` | 33 | 88% |
| `src/rbac/schemas.py` | 32 | 91% |
| `src/rbac/router.py` | 38 | 100% |
| `src/rbac/models.py` / `__init__.py` | 4 | 100% |
| **合计** | **474** | **83%** |

### 5.2 未覆盖重点

- `authz.py` 中部分错误分支：未知机构、校区/部门不匹配、角色不存在、平台角色缺失等。
- `service.py` 中角色分配冲突、目标用户无档案、目标用户多机构未指定上下文等分支。
- Pydantic 校验失败的详细分支。
- MySQL 连接与生产迁移路径未在本轮 SQLite 测试中执行。

## 6. 开发中修复的问题

| # | 问题 | 修复 |
| --- | --- | --- |
| 1 | 角色分配校验误用了不存在的 `role_id_for_institution` 帮助方法 | 改为读取调用者 `institution_bindings` 中的角色编码，判断是否为机构管理员 |
| 2 | 目标用户有多个机构时机构上下文缺失 | 返回 `INSTITUTION_CONTEXT_REQUIRED`，要求通过 `institutionId` 指定 |
| 3 | 角色替换旧绑定与唯一键冲突 | 事务内先删除目标用户在该机构的旧绑定，再写入新绑定 |
| 4 | 学员访问 RBAC 检查时错误码不准确 | 区分学员无权限 `PERMISSION_DENIED` 与机构任职停用 `MEMBERSHIP_DISABLED` |

## 7. 模块能力与边界

### 已实现

- 当前用户 RBAC 上下文（平台角色、机构成员关系、权限、范围节点）。
- 权限目录按身份裁剪。
- 机构角色列表与角色-权限矩阵。
- 目标用户有效权限查询（含数据范围校验）。
- 权限点 + 可选校区/部门范围判定。
- 机构角色整体替换：主岗位同步、防提权、最后机构管理员保护、审计写入。
- Mock/SQLite 环境完整可运行。

### 未包含

- 平台角色分配接口；由基础后端的 `/api/v1/platform/users/{user_id}/platform-roles` 提供。
- 独立登录/Token/SSO；身份仍来自受信网关的 `X-User-Id`。
- 权限缓存；当前每次请求回源 SQL 解析。
- MySQL 实测；生产切换与迁移按数据库设计文档执行。
- 业务管理接口（订单/退款/工单等）。

## 8. 复现方式

```bash
cd edu-data

src/.venv/Scripts/python.exe -m pytest src/tests/test_rbac_module.py -q

src/.venv/Scripts/python.exe -m pytest src/tests -q

src/.venv/Scripts/python.exe -m pytest src/tests -q \
  --cov=src/rbac --cov-config=src/.coveragerc --cov-report=term-missing

src/.venv/Scripts/python.exe -m src.main
```

RBAC 接口在线调试：`http://127.0.0.1:8001/docs`，标签为 `rbac`。

## 9. 结论

- `src/rbac/` 独立包已完成并接入 FastAPI 应用。
- 9 个 RBAC 路由、10 个专项测试、55 个全量后端测试全部通过。
- RBAC 包语句覆盖率 83%，核心权限解析、矩阵、用户权限、检查、角色分配与防提权主路径均已验证。
- 建议后续补充：平台角色分配接口、权限缓存、MySQL 迁移回归、最后管理员并发测试，以及与前端 RBAC 页面的真实 API 联调。
