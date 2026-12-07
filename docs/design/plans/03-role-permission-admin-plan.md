# 角色与权限管理模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现权限点目录查询、平台角色只读、机构自定义角色的创建/修改/停用/软删除、角色权限点设置、防提权校验和预留权限点拒绝。

**Architecture:** 新增 `app/services/role_service.py` 承载角色与权限目录业务规则，新增 `app/routers/roles.py`、`app/routers/permissions.py` 暴露接口。角色与权限管理复用权限核心的有效权限/范围判定；所有角色变更写审计并使绑定用户缓存失效。

**Tech Stack:** Python 3.12、FastAPI、PyMySQL、pytest；沿用现有 `{code,message,data}`、`pageNo/pageSize`。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §4.2、§4.3、§6、§7.1、§8.3.2-8.3.3、§9.3、§12）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写代码和测试。

## Global Constraints

- 平台角色内置，V2 不开放平台自定义角色；机构角色可自定义。
- 权限点编码三段式；预留业务权限点 `assignable=false`，角色创建/更新必须拒绝。
- 内置角色不可删除、不可停用、不可修改权限点；自定义角色可停用、可软删除。
- 角色删除为软删除，删除后编码不可复用；有绑定或作为主岗位时返回 `ROLE_IN_USE`。
- 机构管理员不能创建或分配 `institution_admin`；不能创建超出自身权限/范围的角色。
- 角色权限变更必须使所有绑定用户缓存失效。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- `GET /api/v1/permissions` 权限点目录查询与按角色裁剪。
- `GET /api/v1/platform/roles` 平台角色只读。
- `GET/POST/PATCH/DELETE /api/v1/institutions/{institution_id}/roles` 机构角色管理。
- `PUT /api/v1/institutions/{institution_id}/roles/{role_id}/permissions` 角色权限点设置。
- 角色权限子集校验、数据范围不扩权、预留权限点拒绝、可分配白名单。
- 角色状态/软删除/内置保护/角色占用保护。

**不负责：**

- 用户创建、更新、停用、角色绑定替换（用户生命周期模块）。
- 权限判定核心、范围节点并集、缓存实现（权限核心模块）。
- 审计表结构与查询（审计与安全模块）。
- 存量角色回填与映射（迁移与回填模块）。
- 平台角色权限模板的发布流程。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 权限核心 | `get_auth_context`、`require_permission`、`can_grant_role`、`can_assign_scope`、缓存失效 |
| 依赖 | 迁移与回填 | `sys_permission`、`org_role_permission`、`org_staff_role` 扩展字段已存在 |
| 依赖 | 审计与安全 | 角色创建/修改/停用/删除/权限变更审计 |
| 被消费 | 用户生命周期 | 角色查询、角色状态、权限子集判定、可分配角色白名单 |
| 被消费 | 权限核心 | 角色权限变更后失效缓存 |
| 被消费 | 测试与验收 | 角色矩阵、防提权用例、权限目录裁剪用例 |

## Review Focus

- 机构管理员创建角色时，选择的权限点必须是自己拥有的子集；不能通过新建角色绕过自身权限。
- 预留业务权限点必须被角色创建/更新接口拒绝，不能只在前端隐藏。
- 删除角色时既要检查 `sys_user_role` 绑定，也要检查 `staff_profile.staff_role_id` 主岗位引用。
- 内置角色的删除/停用/权限修改必须拒绝；平台角色不能被机构修改。
- 角色权限点变更后，绑定用户的缓存必须失效；不能出现“改了角色但用户仍用旧权限”。
- 权限目录对机构管理员必须裁剪：只返回 V2 可分配且属于操作者权限子集的权限点。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `app/services/role_service.py` | 角色查询、创建、更新、停用、软删除、权限点设置、防提权 |
| Create | `app/services/role_validation.py` | 角色编码/名称/类别/范围/权限点校验，内置保护，预留权限点拒绝 |
| Create | `app/routers/roles.py` | 平台角色只读、机构角色 CRUD、角色权限点设置 |
| Create | `app/routers/permissions.py` | 权限点目录查询与裁剪 |
| Modify | `app/main.py` | 注册新路由 |
| Modify | `tests/test_api_route_coverage.py` | 增加新路由到 `EXPECTED_ROUTES` |
| Test | `tests/test_permission_catalog.py` | 平台全量目录、机构裁剪、预留权限点标记 |
| Test | `tests/test_institution_roles.py` | 创建/修改/停用/软删除、编码冲突、内置保护 |
| Test | `tests/test_role_anti_escalation.py` | 权限子集、范围不扩权、预留权限点、管理角色分配 |
| Test | `tests/test_role_permissions.py` | 角色权限设置、缓存失效、角色占用保护 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `list_permissions` | 操作者上下文 | 权限点列表 | 平台管理员/运营返回全量；机构管理员返回可分配子集；标记 `assignable`、`reserved` |
| `list_platform_roles` | 操作者上下文 | 平台角色列表 | 平台管理员/运营只读；含角色权限点摘要 |
| `list_institution_roles` | 操作者上下文、`institution_id` | 机构角色列表 | 机构管理员/校区负责人可读；含内置/自定义、状态、范围类型 |
| `create_institution_role` | 操作者上下文、`institution_id`、`InstitutionRoleCreateRequest` | `RoleSummary` | 创建自定义角色；校验编码唯一、权限子集、范围不扩权、预留权限点拒绝 |
| `update_institution_role` | 操作者上下文、`institution_id`、`role_id`、`InstitutionRoleUpdateRequest` | `RoleSummary` | 修改名称/类别/排序/权限点；内置角色只允许名称/排序 |
| `delete_institution_role` | 操作者上下文、`institution_id`、`role_id` | 无 | 软删除；内置拒绝；有绑定/主岗位引用拒绝 |
| `set_role_permissions` | 操作者上下文、`institution_id`、`role_id`、权限点编码集合 | `RoleSummary` | 整体设置权限点；校验子集/可分配；失效缓存 |
| `validate_role_definition` | 操作者上下文、角色字段、权限点集合 | 无或抛出错误 | 统一的角色创建/更新校验 |
| `validate_role_not_in_use` | `role_id` | 无或抛出错误 | 检查 `sys_user_role` 与 `staff_profile.staff_role_id` |

## Data Model (Logical)

| 表 | 使用方式 |
| --- | --- |
| `sys_permission` | 权限点目录；`assignable` 标记 V2 可分配/预留 |
| `sys_platform_role` | 平台角色只读 |
| `sys_platform_role_permission` | 平台角色权限点 |
| `org_staff_role` | 机构角色；扩展 `data_scope_type`、`built_in`、`description`；`role_category` 可空 |
| `org_role_permission` | 机构角色权限点关系 |
| `sys_user_role` | 角色占用检查；权限变更后失效绑定用户缓存 |
| `staff_profile` | 主岗位引用检查；删除角色前必须确认无启用档案引用 |
| `sys_audit_log` | 角色创建/修改/停用/删除/权限变更审计 |

## Tasks

### Task 1: 实现权限点目录查询与裁剪

**Files:**
- Create: `app/services/role_service.py`（目录部分）
- Create: `app/routers/permissions.py`
- Test: `tests/test_permission_catalog.py`

**Interfaces:**
- Consumes: `require_permission("permission:catalog:read")`；`sys_permission` 查询；操作者有效权限。
- Produces: `GET /api/v1/permissions`；`list_permissions`。

- [ ] Step 1: 平台管理员/平台运营返回全量目录，包含预留权限点与 `assignable` 标记。
- [ ] Step 2: 机构管理员只返回 V2 可分配权限点，且属于操作者有效权限子集；预留权限点不返回或标记 `assignable=false`。
- [ ] Step 3: 目录项包含编码、名称、领域、动作、风险级别、状态、`assignable`、`reserved`。
- [ ] Step 4: 校验无四段式编码；编码不可复用。
- [ ] Step 5: 编写测试：平台全量、机构裁剪、预留标记、无权限 403。

**Verification:** 机构管理员看不到预留权限点；平台管理员看到全量；目录编码与 PRD 附录 A 一致。

### Task 2: 实现平台角色只读接口

**Files:**
- Modify: `app/services/role_service.py`
- Modify: `app/routers/roles.py`
- Test: `tests/test_institution_roles.py`

**Interfaces:**
- Consumes: `require_permission("platform:role:read")`。
- Produces: `GET /api/v1/platform/roles`；`list_platform_roles`。

- [ ] Step 1: 返回平台角色编码、名称、内置标记、权限点摘要。
- [ ] Step 2: 平台运营只读；机构角色无权访问。
- [ ] Step 3: 平台角色不可创建/修改/删除；接口不提供写方法。
- [ ] Step 4: 编写测试：平台管理员/运营可读；机构管理员 403。

**Verification:** 平台角色列表只读；机构管理员无法访问；返回字段完整。

### Task 3: 实现机构角色列表与创建

**Files:**
- Modify: `app/services/role_service.py`
- Modify: `app/services/role_validation.py`
- Modify: `app/routers/roles.py`
- Test: `tests/test_institution_roles.py`

**Interfaces:**
- Consumes: `require_permission("role:definition:read/manage")`；权限核心 `can_grant_role`。
- Produces: `GET/POST /api/v1/institutions/{institution_id}/roles`；`list_institution_roles`、`create_institution_role`。

- [ ] Step 1: 机构角色列表包含内置/自定义、角色编码、名称、类别、数据范围类型、状态、绑定数。
- [ ] Step 2: 创建角色校验：编码机构内唯一、名称必填、类别可空、数据范围类型合法、权限点至少一个。
- [ ] Step 3: 权限点必须是 V2 可分配、属于操作者权限子集；数据范围不超过操作者范围。
- [ ] Step 4: 拒绝预留权限点；拒绝 `institution_admin` 编码冲突；拒绝平台角色编码。
- [ ] Step 5: 写审计 `ROLE_CREATED`；返回角色摘要。
- [ ] Step 6: 编写测试：合法创建、编码冲突、权限超集、范围超集、预留权限点、空权限点。

**Verification:** 合法角色创建成功；越权/预留/空权限点被拒绝；编码冲突 409。

### Task 4: 实现机构角色修改与停用

**Files:**
- Modify: `app/services/role_service.py`
- Modify: `app/routers/roles.py`
- Test: `tests/test_institution_roles.py`

**Interfaces:**
- Consumes: `require_permission("role:definition:manage")`；角色校验。
- Produces: `PATCH /api/v1/institutions/{institution_id}/roles/{role_id}`。

- [ ] Step 1: 自定义角色可修改名称、类别、排序、数据范围类型、权限点集合。
- [ ] Step 2: 内置角色只允许修改名称/排序；权限点和范围类型不可变。
- [ ] Step 3: 修改权限点走与创建相同的子集/可分配/预留校验。
- [ ] Step 4: 停用自定义角色：设置 `yn=0`；绑定用户立即失去权限；失效缓存。
- [ ] Step 5: 写审计 `ROLE_UPDATED`；返回角色摘要。
- [ ] Step 6: 编写测试：修改名称/权限、内置保护、停用后权限失效、重新启用。

**Verification:** 内置角色权限不可改；停用后绑定用户无权限；重新启用恢复。

### Task 5: 实现角色权限点整体设置

**Files:**
- Modify: `app/services/role_service.py`
- Modify: `app/routers/roles.py`
- Test: `tests/test_role_permissions.py`

**Interfaces:**
- Consumes: `require_permission("role:definition:manage")`；权限目录；`can_grant_role`。
- Produces: `PUT /api/v1/institutions/{institution_id}/roles/{role_id}/permissions`。

- [ ] Step 1: 请求携带完整权限点编码集合；服务端整体替换 `org_role_permission`。
- [ ] Step 2: 校验每个权限点存在、启用、V2 可分配、属于操作者权限子集。
- [ ] Step 3: 拒绝预留权限点；拒绝空集合（角色至少一个权限点）。
- [ ] Step 4: 事务内替换权限点；失效所有绑定用户缓存；写审计 `ROLE_PERMISSIONS_UPDATED`。
- [ ] Step 5: 编写测试：合法设置、预留权限点、权限超集、空集合、缓存失效。

**Verification:** 权限点整体替换；绑定用户权限立即/60 秒内更新；预留权限点 422。

### Task 6: 实现角色软删除与占用保护

**Files:**
- Modify: `app/services/role_service.py`
- Modify: `app/services/role_validation.py`
- Modify: `app/routers/roles.py`
- Test: `tests/test_role_permissions.py`

**Interfaces:**
- Consumes: `require_permission("role:definition:manage")`；`validate_role_not_in_use`。
- Produces: `DELETE /api/v1/institutions/{institution_id}/roles/{role_id}`。

- [ ] Step 1: 内置角色删除返回 `ROLE_BUILT_IN`。
- [ ] Step 2: 检查 `sys_user_role` 是否有绑定；有则 `ROLE_IN_USE`。
- [ ] Step 3: 检查 `staff_profile.staff_role_id` 是否引用；有则 `ROLE_IN_USE`。
- [ ] Step 4: 软删除 `org_staff_role.yn=0`；编码不可复用；失效缓存；写审计 `ROLE_DELETED`。
- [ ] Step 5: 已删除角色再次删除返回 404 `ROLE_NOT_FOUND`。
- [ ] Step 6: 编写测试：内置删除、有绑定删除、主岗位引用、成功软删除、重复删除。

**Verification:** 删除不物理移除；有引用拒绝；编码不可复用；审计记录。

### Task 7: 补路由契约、审计与回归

**Files:**
- Modify: `app/main.py`
- Modify: `tests/test_api_route_coverage.py`
- Test: `tests/test_role_management_regression.py`

**Interfaces:**
- Consumes: 所有角色/权限目录路由。
- Produces: 路由契约、审计事件、回归测试。

- [ ] Step 1: 注册 `roles.py`、`permissions.py` 路由。
- [ ] Step 2: 更新 `EXPECTED_ROUTES`。
- [ ] Step 3: 校验角色变更审计事件与拒绝事件。
- [ ] Step 4: 回归现有测试与权限核心测试。
- [ ] Step 5: 提交路由与测试变更。

**Verification:** 路由契约一致；审计事件完整；现有测试通过。

## Test Matrix

| 用例 | 前置 | 期望 |
| --- | --- | --- |
| RP-01 | 平台管理员 | 权限目录返回全量，含预留权限点 |
| RP-02 | 机构管理员 | 权限目录只返回可分配子集；预留不可见 |
| RP-03 | 机构管理员 | 创建权限点为自身子集的自定义角色成功 |
| RP-04 | 机构管理员 | 创建权限点超集角色 403 `ROLE_SCOPE_EXCEEDED` |
| RP-05 | 机构管理员 | 创建包含预留权限点角色 422 `RESERVED_PERMISSION_NOT_ASSIGNABLE` |
| RP-06 | 机构管理员 | 创建空权限点角色 422 |
| RP-07 | 机构管理员 | 修改内置角色权限点 409 `ROLE_BUILT_IN` |
| RP-08 | 机构管理员 | 停用自定义角色后绑定用户无权限 |
| RP-09 | 机构管理员 | 删除有绑定角色 409 `ROLE_IN_USE` |
| RP-10 | 机构管理员 | 删除被主岗位引用角色 409 `ROLE_IN_USE` |
| RP-11 | 机构管理员 | 软删除角色后再次删除 404 |
| RP-12 | 机构管理员 | 编辑角色权限点后缓存失效 |
| RP-13 | 机构管理员 | 读取本机构角色列表；跨机构 403 |
| RP-14 | 平台运营 | 平台角色只读；无写权限 |

## Definition of Done

- 权限目录、平台角色只读、机构角色 CRUD、角色权限设置全部可用。
- 预留权限点、防提权、内置保护、占用保护、软删除均有自动化测试。
- 角色变更写审计；绑定用户缓存失效。
- 新路由加入 `EXPECTED_ROUTES`；现有测试通过。
- 不实现平台自定义角色、不实现业务管理接口。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| `role_category` 现有 NOT NULL 与自定义角色冲突 | 迁移到可空或增加 `other`；附录 C 映射 |
| 软删除后唯一键阻止同编码重建 | 明确编码不可复用；前端提示新建编码 |
| 角色权限变更缓存失效遗漏 | 角色变更统一调用失效接口；测试覆盖 |
| 机构管理员通过自定义角色绕过自身权限 | 权限子集 + 范围不扩权双重校验 |
| 预留权限点在前端可见 | 后端拒绝为准；目录裁剪标记 `assignable=false` |
| 删除角色与主岗位引用竞态 | 事务内检查 + 行锁；测试覆盖 |
