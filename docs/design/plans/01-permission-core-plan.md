# 权限核心模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立 V2 的统一鉴权核心：权限点目录、角色与用户角色绑定、数据范围节点集合、机构上下文、有效权限解析、缓存失效和 FastAPI 鉴权依赖。

**Architecture:** 新增 `app/authz/` 包承载鉴权核心，与现有 `app/dependencies.py` 的身份解析解耦但复用 `X-User-Id`。鉴权核心只负责“判断能不能做、能看哪些节点”，不负责用户/角色的增删改查；后者由用户生命周期、角色管理模块实现。所有判定遵循 fail closed，错误码严格按 PRD §12。

**Tech Stack:** Python 3.12、FastAPI、PyMySQL、pytest；沿用现有 `{code,message,data}` 响应、`X-User-Id` 请求头、Asia/Shanghai 时间语义。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §4、§7.1、§9.1-§9.3、§11、§12）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写代码和测试。

## Global Constraints

- V2 只实现用户、角色、权限目录、审计、组织只读接口；订单/退款/工单/课程等业务管理接口不做。
- 本期不做登录、密码、Token、SSO；`X-User-Id` 由受信网关注入，直连不可达（PRD §1.6、Q1）。
- 现有 `sys_user`、`staff_profile`、`student_profile`、`org_staff_role` 和 5 万存量用户必须保留；不删库重建。
- 现有公共课程接口和本人自助接口的响应语义不变。
- 预留业务权限点不可分配给角色。
- 敏感操作（停用、撤角、角色停用/删除）同步失效权限缓存；普通权限配置变更最长 60 秒失效。
- 所有拒绝按 PRD §4.7 的错误码优先级返回；不得用 200 表示失败。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- 权限点编码与目录常量。
- 平台角色、机构角色、角色权限关系、用户角色绑定的读取与判定模型。
- 有效权限解析：平台角色 + 机构角色 + 范围节点集合。
- 机构上下文解析：路径参数、`X-Institution-Id`、单机构推断、平台范围旁路。
- FastAPI 鉴权依赖、权限点校验、数据范围校验、错误码映射。
- 权限缓存与失效接口。
- 防提权判定的公共能力：角色权限子集、数据范围不扩权。

**不负责：**

- 用户创建、更新、停用、角色替换的事务编排（用户生命周期模块）。
- 角色/权限目录的增删改查 API（角色与权限管理模块）。
- 审计日志写入与查询（审计与安全模块）。
- 数据库迁移与存量回填（迁移与回填模块）。
- 现有业务接口的归属校验改造（现有接口兼容模块）。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 迁移与回填 | 需要 `sys_permission`、`sys_platform_role`、`sys_platform_role_permission`、`org_role_permission`、`sys_user_role` 及 `org_staff_role` 扩展字段已存在 |
| 依赖 | 现有数据访问层 | 复用 `app/database.py` 的 `fetch_one`、`fetch_all`、`db_cursor` |
| 依赖 | 现有错误与响应 | 复用 `app/errors.py` 的 `forbidden`/`unauthorized`/`not_found` 与 `app/response.py` 的 `ok`/`fail` |
| 被消费 | 用户生命周期 | 创建/更新/停用/角色替换前调用防提权与范围判定 |
| 被消费 | 角色与权限管理 | 目录裁剪、角色创建/更新、权限点子集校验 |
| 被消费 | 组织与上下文 | 机构/校区/部门只读接口复用上下文解析 |
| 被消费 | 审计与安全 | 拒绝事件、上下文错误、缓存失效事件 |
| 被消费 | 现有接口兼容 | 统一身份依赖与错误码过渡 |

## Review Focus

- 多机构用户未传 `X-Institution-Id` 时，必须返回 `INSTITUTION_CONTEXT_REQUIRED`，不能默认取任意机构。
- 平台管理员没有目标机构 `staff_profile` 时，访问机构接口必须走平台范围旁路，仍校验权限点。
- 同一用户绑定校区 A、校区 B 两个角色时，范围必须是节点并集，不能简单取“最宽”的单一节点。
- 角色被停用或软删除后，已绑定用户必须立即失去对应权限；不能继续命中旧缓存。
- 权限数据回源失败时必须 fail closed，返回 503 或 500，不能放行。
- 同一权限点同时由平台角色和机构角色授予时，数据范围取并集；机构边界仍是硬约束。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `app/authz/__init__.py` | 包入口，导出公共接口 |
| Create | `app/authz/constants.py` | 权限点编码、范围类型、角色类型、错误码常量 |
| Create | `app/authz/models.py` | `AuthUser`、`AuthContext`、`EffectivePermissions`、`ScopeNode`、`RoleGrant` 等领域模型 |
| Create | `app/authz/repository.py` | 权限目录、角色、角色权限、用户角色绑定、职员档案的只读查询 |
| Create | `app/authz/evaluator.py` | 有效权限合并、范围节点并集、权限点/范围判定 |
| Create | `app/authz/context.py` | 机构上下文解析与平台范围旁路 |
| Create | `app/authz/cache.py` | 权限缓存、失效接口、fail closed 回源策略 |
| Create | `app/authz/dependencies.py` | FastAPI 依赖：身份、上下文、权限点、范围校验 |
| Create | `app/routers/me_permissions.py` | `GET /me/permissions`、`GET /me/institutions` |
| Modify | `app/dependencies.py` | 保留现有身份依赖；必要时把身份解析委托给 `app/authz` |
| Modify | `app/main.py` | 注册本人权限/机构查询路由 |
| Modify | `app/errors.py` | 如需 503，增加 `service_unavailable` 帮助函数；不改变现有错误结构 |
| Modify | `app/main.py` | 无新增路由；确保鉴权异常被现有 `AppError` 处理器捕获 |
| Test | `tests/authz/test_permission_resolver.py` | 有效权限、角色停用、平台/机构角色合并 |
| Test | `tests/authz/test_context.py` | 单机构推断、多机构缺失、路径/请求头冲突、平台旁路 |
| Test | `tests/authz/test_scope_nodes.py` | 范围节点集合、并集、机构边界 |
| Test | `tests/authz/test_cache.py` | 同步失效、60 秒窗口、回源失败 fail closed |
| Test | `tests/authz/test_error_priority.py` | 401/403/404 优先级与错误码 |
| Test | `tests/authz/test_me_permissions.py` | 本人权限/机构查询、多机构上下文、敏感字段不返回 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `get_authenticated_user` | `X-User-Id` | `AuthUser` | 校验数字、存在、`sys_user.yn=1`；缺失/非法 401，停用 403 `ACCOUNT_DISABLED` |
| `get_auth_context` | `AuthUser`、路径 `institution_id` 或 `X-Institution-Id` | `AuthContext` | 解析机构上下文；平台角色可旁路成员校验；机构角色必须有启用 `staff_profile` 与角色绑定 |
| `require_permission` | 权限点编码 | FastAPI 依赖 | 校验当前上下文拥有权限点；失败 403 `PERMISSION_DENIED` |
| `require_scope` | 资源范围节点或节点集合 | FastAPI 依赖/判定函数 | 校验目标资源在上下文范围节点集合内；失败 403 `DATA_SCOPE_DENIED` |
| `resolve_effective_permissions` | `user_id`、可选 `institution_id` | `EffectivePermissions` | 合并平台角色、机构角色、负责人补绑角色；输出权限点集合、角色、范围节点 |
| `resolve_institution_context` | `user_id`、路径机构、请求头机构 | `InstitutionContext` | 单机构推断；多机构未指定报错；路径/请求头冲突报错；平台角色旁路 |
| `can_grant_role` | 操作者上下文、目标角色、目标范围节点 | 布尔值与原因码 | 判断角色权限是否子集、范围是否不扩权；供用户/角色模块复用 |
| `can_assign_scope` | 操作者上下文、目标范围节点 | 布尔值与原因码 | 判断数据范围是否超过操作者 |
| `invalidate_user_permissions` | `user_id`、可选 `institution_id` | 无 | 同步失效缓存；供停用、撤角、角色变更调用 |
| `invalidate_role_permissions` | `role_id` | 无 | 角色权限或角色状态变化时失效所有绑定用户缓存 |
| `list_permissions` | 操作者上下文、可选裁剪模式 | 权限点列表 | 平台返回全量；机构管理员返回可分配子集；预留权限点标记不可分配 |
| `get_me_permissions` | 当前用户、可选 `X-Institution-Id` | 成员关系、角色、权限点、数据范围 | 多机构未指定时 `contextRequired=true`；不返回手机号/邮箱 |
| `get_me_institutions` | 当前用户 | 可用机构列表 | 仅返回启用成员关系；供前端选择机构上下文 |

## Data Model (Logical)

| 表/实体 | 关键字段 | 说明 |
| --- | --- | --- |
| `sys_permission` | `permission_code`、`permission_name`、`domain`、`action`、`risk_level`、`assignable`、`yn` | 权限点目录；编码三段式，发布后不可复用 |
| `sys_platform_role` | `role_code`、`role_name`、`built_in`、`yn` | 平台内置角色 |
| `sys_platform_role_permission` | `role_id`、`permission_id`、`yn` | 平台角色权限关系 |
| `org_staff_role` | 现有字段 + `data_scope_type`、`built_in`、`description`、`role_category` 可空 | 机构角色；兼容现有 10 个角色 |
| `org_role_permission` | `role_id`、`permission_id`、`yn` | 机构角色权限关系 |
| `sys_user_role` | `user_id`、`role_type`、`role_id`、`institution_id`、`scope_node_type`、`scope_node_id`、`yn`、`granted_by`、`granted_at` | 用户角色绑定；范围节点用于唯一键与并集判定 |
| `sys_user` | 现有字段 | 全局账号状态 |
| `staff_profile` | 现有字段 | 机构任职状态、校区、部门、主岗位角色 |
| 负责人表 | 现有三张表 | 回填时补管理角色；V2 不作为实时授权来源 |

## Tasks

### Task 1: 固化权限点与范围常量

**Files:**
- Create: `app/authz/constants.py`
- Reference: PRD 附录 A、附录 C

**Interfaces:**
- Produces: 权限点编码常量、范围类型常量、角色类型常量、错误码常量；供 repository、evaluator、路由模块引用。

- [ ] Step 1: 按 PRD 附录 A 列出 V2 已实现权限点、预留权限点及 `assignable` 标记。
- [ ] Step 2: 定义范围类型：`platform`、`institution`、`campus`、`department`、`self`。
- [ ] Step 3: 定义角色类型：`platform`、`institution`；定义内置角色编码白名单。
- [ ] Step 4: 定义错误码常量，覆盖 PRD §12 的 401/403/404/409/422/503。
- [ ] Step 5: 提交常量文件与对应文档说明。

**Verification:** 权限点编码与 PRD 附录 A 逐项一致；无四段式编码；预留权限点标记为不可分配。

### Task 2: 实现权限数据只读访问层

**Files:**
- Create: `app/authz/repository.py`
- Test: `tests/authz/test_permission_repository.py`

**Interfaces:**
- Consumes: `app/database.py` 的查询函数；`app/authz/models.py` 的领域模型。
- Produces: 按用户读取平台角色、机构角色、角色权限、职员档案、负责人关系、角色状态的方法。

- [ ] Step 1: 定义查询契约：按 `user_id` 读取启用平台角色与机构角色绑定；按 `user_id + institution_id` 读取启用任职档案。
- [ ] Step 2: 定义角色权限查询契约：给定角色 ID 集合，批量返回权限点编码，避免 N+1。
- [ ] Step 3: 定义角色状态与软删除过滤规则：`yn=1`、角色启用、机构匹配。
- [ ] Step 4: 定义负责人关系补绑查询：仅在回填或迁移场景使用，运行时授权以 `sys_user_role` 为准。
- [ ] Step 5: 实现查询并编写 repository 单元测试，覆盖空角色、停用角色、跨机构过滤。

**Verification:** 单次判定查询次数固定；停用角色不返回权限；跨机构绑定被过滤。

### Task 3: 实现有效权限解析

**Files:**
- Create: `app/authz/evaluator.py`
- Create: `app/authz/models.py`
- Test: `tests/authz/test_permission_resolver.py`
- Test: `tests/authz/test_scope_nodes.py`

**Interfaces:**
- Consumes: repository 查询结果。
- Produces: `resolve_effective_permissions`、`has_permission`、`scope_allows`、`merge_scope_nodes`。

- [ ] Step 1: 定义 `EffectivePermissions`：权限点集合、角色列表、平台范围标记、机构范围节点集合。
- [ ] Step 2: 实现平台角色与机构角色权限并集；平台范围角色标记 `platform` 范围。
- [ ] Step 3: 实现范围节点并集：机构节点、校区节点、部门节点、本人节点；机构边界为硬约束。
- [ ] Step 4: 实现节点包含判定：机构包含校区/部门，校区包含部门，本人只匹配归属资源。
- [ ] Step 5: 实现角色停用/软删除过滤；角色无权限点时不产生授权。
- [ ] Step 6: 编写单元测试：单角色、多角色、跨机构、平台旁路、范围并集、停用角色。

**Verification:** 多校区绑定返回 A∪B；不能访问 C；平台角色可跨机构但仍需权限点；停用角色立即无权限。

### Task 4: 实现机构上下文解析

**Files:**
- Create: `app/authz/context.py`
- Test: `tests/authz/test_context.py`

**Interfaces:**
- Consumes: `AuthUser`、repository 的成员关系查询、路径/请求头机构。
- Produces: `resolve_institution_context`，输出 `InstitutionContext` 或抛出上下文错误。

- [ ] Step 1: 定义上下文来源优先级：嵌套接口路径参数 > `X-Institution-Id` > 单机构推断。
- [ ] Step 2: 实现单机构自动推断；多机构未指定返回 `INSTITUTION_CONTEXT_REQUIRED`。
- [ ] Step 3: 实现路径与请求头一致性校验；不一致返回 `INSTITUTION_CONTEXT_MISMATCH`。
- [ ] Step 4: 实现平台范围旁路：平台角色不要求 `staff_profile`，但目标机构必须存在。
- [ ] Step 5: 实现机构范围成员校验：`staff_profile.yn=1`、角色绑定启用；否则 `MEMBERSHIP_DISABLED` 或 `PERMISSION_DENIED`。
- [ ] Step 6: 编写测试：单机构、多机构、冲突、平台旁路、停用任职。

**Verification:** 多机构无上下文 403；平台管理员无成员关系可操作；冲突头/路径 403；停用任职 403 `MEMBERSHIP_DISABLED`。

### Task 5: 实现 FastAPI 鉴权依赖与错误映射

**Files:**
- Create: `app/authz/dependencies.py`
- Modify: `app/dependencies.py`
- Modify: `app/errors.py`
- Test: `tests/authz/test_error_priority.py`

**Interfaces:**
- Consumes: evaluator、context、现有 `AppError`。
- Produces: `get_authenticated_user`、`get_auth_context`、`require_permission`、`require_scope`。

- [ ] Step 1: 保留现有 `get_current_user_id` 行为；新增鉴权依赖不破坏现有路由。
- [ ] Step 2: 实现 401 与 403 的优先级：缺失/非法身份 401；全局停用 403 `ACCOUNT_DISABLED`；无权限点 403 `PERMISSION_DENIED`；范围不足 403 `DATA_SCOPE_DENIED`。
- [ ] Step 3: 实现目标资源 404 的边界：仅在调用者有权进入该范围时返回 404；跨范围统一 403。
- [ ] Step 4: 确保 FastAPI 异常处理沿用 `app/main.py` 的 `AppError` 处理器；如需 503 增加帮助函数。
- [ ] Step 5: 编写错误优先级测试，覆盖 401/403/404 的组合。

**Verification:** 错误码与 PRD §4.7/§12 一致；现有 `/me` 缺少头仍返回 401；跨范围不泄露存在性。

### Task 6: 实现权限缓存与失效

**Files:**
- Create: `app/authz/cache.py`
- Modify: `app/authz/evaluator.py`
- Test: `tests/authz/test_cache.py`

**Interfaces:**
- Consumes: evaluator 回源函数。
- Produces: `get_or_load_permissions`、`invalidate_user_permissions`、`invalidate_role_permissions`。

- [ ] Step 1: 定义缓存键：用户 + 机构上下文；平台权限与机构权限分开缓存。
- [ ] Step 2: 实现缓存命中与回源；回源失败 fail closed。
- [ ] Step 3: 实现敏感操作同步失效：全局停用、机构任职停用、撤角、角色停用/删除。
- [ ] Step 4: 实现普通权限变更最长 60 秒失效；提供事件驱动立即失效入口。
- [ ] Step 5: 编写测试：撤销后下一次请求即拒绝；角色权限编辑 60 秒内生效；回源失败返回 503。

**Verification:** 敏感操作无缓存窗口；普通变更不超过 60 秒；缓存不可用时不放行。

### Task 7: 实现防提权公共判定

**Files:**
- Create: `app/authz/evaluator.py`（扩展）
- Test: `tests/authz/test_anti_escalation.py`

**Interfaces:**
- Consumes: 操作者 `EffectivePermissions`、目标角色权限、目标范围节点。
- Produces: `can_grant_role`、`can_assign_scope`，返回允许/拒绝与原因码。

- [ ] Step 1: 定义“角色权限子集”判定：目标角色权限点全部在操作者权限点内。
- [ ] Step 2: 定义“数据范围不扩权”判定：目标节点在操作者节点集合内；机构边界不可突破。
- [ ] Step 3: 定义平台角色分配规则：只有平台管理员可分配平台角色；机构管理员不能分配 `institution_admin`。
- [ ] Step 4: 定义预留权限点拒绝：目标角色包含 `assignable=false` 权限点时拒绝。
- [ ] Step 5: 编写测试：机构管理员分配平台角色、校区负责人分配机构范围、预留权限点、合法子集。

**Verification:** 越权分配返回 `ROLE_SCOPE_EXCEEDED` 或 `RESERVED_PERMISSION_NOT_ASSIGNABLE`；合法子集通过。

### Task 8: 实现当前用户权限与机构查询接口

**Files:**
- Create: `app/routers/me_permissions.py`
- Modify: `app/main.py`
- Test: `tests/authz/test_me_permissions.py`

**Interfaces:**
- Consumes: `get_authenticated_user`、`resolve_effective_permissions`、成员关系查询。
- Produces: `GET /api/v1/me/permissions`、`GET /api/v1/me/institutions`。

- [ ] Step 1: 实现 `/me/permissions`：返回 `userId`、`isLearner`、`platformRoles`、`institutionMemberships`、`contextRequired`、`permissions`。
- [ ] Step 2: 多机构且未传 `X-Institution-Id` 时，返回全部成员关系并设置 `contextRequired=true`；`permissions` 只返回平台权限点或空列表。
- [ ] Step 3: 传 `X-Institution-Id` 时，校验必须是启用成员关系；否则 403 `MEMBERSHIP_DISABLED`。
- [ ] Step 4: 实现 `/me/institutions`：只返回启用成员关系的机构 ID、名称、校区/部门节点。
- [ ] Step 5: 不返回手机号、邮箱等敏感信息；不返回其他机构数据。
- [ ] Step 6: 编写测试：平台管理员、机构管理员、学员、多机构用户、停用任职、无权限。

**Verification:** 多机构返回 `contextRequired=true`；指定上下文后权限正确；敏感字段不出现。

## Test Matrix

| 用例 | 前置 | 期望 |
| --- | --- | --- |
| PC-01 | 平台管理员无机构 staff_profile | 机构接口平台旁路通过；仍校验权限点 |
| PC-02 | 多机构用户未传上下文 | 403 `INSTITUTION_CONTEXT_REQUIRED` |
| PC-03 | 路径机构与请求头不一致 | 403 `INSTITUTION_CONTEXT_MISMATCH` |
| PC-04 | 用户绑定校区 A、B | 可访问 A∪B；访问 C 403 `DATA_SCOPE_DENIED` |
| PC-05 | 角色停用/软删除 | 绑定用户立即失去权限 |
| PC-06 | 撤销角色后立即请求 | 403 `PERMISSION_DENIED`，不等待 60 秒 |
| PC-07 | 普通角色权限编辑 | 60 秒内生效 |
| PC-08 | 权限回源失败 | 503 `PERMISSION_SERVICE_UNAVAILABLE` |
| PC-09 | 机构管理员分配平台角色 | 403 `ROLE_SCOPE_EXCEEDED` |
| PC-10 | 目标角色包含预留权限点 | 422 `RESERVED_PERMISSION_NOT_ASSIGNABLE` |
| PC-11 | 401/403/404 组合 | 错误码优先级符合 PRD §4.7 |
| PC-12 | 现有 `/me` 缺少 `X-User-Id` | 401 `MISSING_USER_ID`，行为不变 |
| PC-13 | 多机构用户查 `/me/permissions` 未传上下文 | 200；`contextRequired=true`；返回全部成员关系 |
| PC-14 | 传合法/非法 `X-Institution-Id` | 合法返回该机构权限；非法 403 `MEMBERSHIP_DISABLED` |
| PC-15 | 查 `/me/institutions` | 只返回启用成员关系；不含敏感字段 |

## Definition of Done

- `app/authz/` 包完成，鉴权依赖可被各管理路由复用。
- 权限点编码、范围类型、角色类型与 PRD 附录 A/C 一致。
- `/me/permissions`、`/me/institutions` 可用，多机构上下文行为符合 PRD §8.3.1。
- 有效权限解析、范围并集、机构上下文、缓存失效、防提权均有自动化测试。
- 现有 `/me` 和公共接口行为不变；新增鉴权不破坏现有测试。
- 无业务管理接口、无登录/Token、无代码写入本计划书。
- PRD §4、§7.1、§9.1-§9.3、§11、§12 的相关条款均有对应实现或测试。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 现有 5 万用户回填前鉴权核心无数据 | 迁移与回填模块先落地；核心模块测试使用夹具数据 |
| 负责人表与角色绑定双源 | 运行时只认 `sys_user_role`；负责人表仅在回填时补绑 |
| 缓存一致性 | 敏感操作同步失效；普通变更 60 秒窗口；测试明确区分 |
| 平台旁路被滥用 | 仅平台范围角色 + 权限点；平台运营只读；审计记录平台操作者 |
| 现有 `get_current_user_id` 与新依赖并存 | 保持旧行为，新增依赖逐步接入；路由契约测试防止遗漏 |
