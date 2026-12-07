# 组织与机构上下文模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 提供机构、校区、部门的只读查询接口，以及创建用户时所需的组织归属校验和机构上下文解析，保证平台管理员跨机构操作与机构管理员单机构操作都有明确边界。

**Architecture:** 新增 `app/services/organization_service.py` 承载组织只读查询与归属校验；新增 `app/routers/organizations.py` 暴露接口。机构上下文解析的通用能力由权限核心模块的 `app/authz/context.py` 提供，本模块只负责组织数据查询、组织归属规则和接口契约。

**Tech Stack:** Python 3.12、FastAPI、PyMySQL、pytest；沿用现有 `{code,message,data}`、`pageNo/pageSize`。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §4.6、§5.3、§8.2、§8.3.4、§9.2、§10.8）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写代码和测试。

## Global Constraints

- V2 只提供组织只读接口；机构/校区/部门 CRUD 不在本版。
- 机构上下文来源：嵌套接口路径参数优先；无路径接口用 `X-Institution-Id`；单机构可推断；平台角色可旁路成员校验。
- 组织归属必须与现有 `org_institution`、`org_campus`、`org_department` 约束一致。
- 机构级部门 `campus_id` 为空；校区级部门 `campus_id` 非空；员工校区必须与部门校区一致。
- 停用的机构/校区/部门不能用于创建用户。
- 现有组织数据和 5 万用户必须保留；不重建组织表。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- `GET /api/v1/platform/institutions`、`GET /api/v1/platform/institutions/{institution_id}`。
- `GET /api/v1/institutions/{institution_id}/campuses`。
- `GET /api/v1/institutions/{institution_id}/departments`。
- 机构/校区/部门存在性、启用状态、归属关系校验。
- 创建用户时的组织归属校验函数。
- 机构上下文与组织查询的集成测试。
- 多机构用户上下文规则在接口层的落地。

**不负责：**

- 机构上下文解析算法本身（权限核心模块）。
- 用户创建/更新事务（用户生命周期模块）。
- 机构/校区/部门 CRUD（未来组织管理）。
- 负责人任命/卸任（未来组织管理）。
- 权限核心的有效权限解析。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 权限核心 | `get_auth_context`、`require_permission`、上下文解析、范围判定 |
| 依赖 | 现有数据库 | `org_institution`、`org_campus`、`org_department` |
| 被消费 | 用户生命周期 | 创建/更新用户时的组织校验与组织列表 |
| 被消费 | 角色与权限管理 | 机构范围校验 |
| 被消费 | 测试与验收 | 组织夹具、跨机构/多校区用例 |

## Review Focus

- 机构级部门（`campus_id` 为空）不能分配给有校区的员工；校区级部门必须与员工校区一致。
- 平台管理员没有目标机构 `staff_profile` 时，机构只读接口必须通过平台旁路访问，不能返回 `MEMBERSHIP_DISABLED`。
- 机构管理员只能读取本机构校区/部门；跨机构必须 403，不能通过查询参数绕过。
- 多机构用户访问无路径接口时，必须要求 `X-Institution-Id`；不能默认选第一个机构。
- 停用的校区/部门不能被用于创建用户；查询接口默认只返回启用数据。
- 机构列表分页与现有分页约定一致；不能一次返回全量机构。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `app/services/organization_service.py` | 机构/校区/部门查询、启用状态过滤、组织归属校验 |
| Create | `app/services/org_validation.py` | 机构-校区-部门层级与员工归属规则 |
| Create | `app/routers/organizations.py` | 平台机构只读、机构校区/部门只读 |
| Modify | `app/main.py` | 注册组织路由 |
| Modify | `tests/test_api_route_coverage.py` | 增加组织只读路由 |
| Test | `tests/test_organizations.py` | 机构列表/详情、校区列表、部门列表、跨机构 |
| Test | `tests/test_org_assignment.py` | 机构级/校区级部门、员工校区匹配、停用组织 |
| Test | `tests/test_context_resolution.py` | 单机构推断、多机构缺失、路径/请求头冲突、平台旁路 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `list_institutions` | 操作者上下文、分页/关键词/状态 | 机构分页列表 | 平台角色可读；机构角色无权；默认启用 |
| `get_institution` | 操作者上下文、`institution_id` | 机构详情 | 平台角色可读；不存在 404 |
| `list_campuses` | 操作者上下文、`institution_id`、启用过滤 | 校区列表 | 机构角色只能读本机构；平台角色可读任意机构 |
| `list_departments` | 操作者上下文、`institution_id`、可选 `campus_id` | 部门列表 | 支持按校区过滤；机构级/校区级部门都返回 |
| `validate_org_assignment` | `institution_id`、`campus_id`、`dept_id` | `OrgAssignment` | 校验机构/校区/部门存在、启用、归属一致；返回规范化节点 |
| `resolve_org_scope_node` | 组织节点 | 范围节点 | 把机构/校区/部门转换为 `institution`/`campus`/`department` 范围节点 |
| `assert_actor_can_access_org` | 操作者上下文、组织节点 | 无或抛出错误 | 机构角色只能访问范围节点内组织；平台角色旁路 |

## Data Model (Logical)

| 表 | 使用方式 |
| --- | --- |
| `org_institution` | 机构列表/详情；`yn=1` 过滤 |
| `org_campus` | 校区列表；`institution_id` 过滤；`yn=1` |
| `org_department` | 部门列表；`institution_id`、`campus_id` 过滤；`yn=1` |
| `sys_user_role` / `staff_profile` | 机构范围校验、平台旁路判定 |
| `sys_audit_log` | 组织查询不写审计；组织校验失败按策略写拒绝事件 |

## Tasks

### Task 1: 固化组织查询与归属规则

**Files:**
- Create: `app/services/org_validation.py`
- Reference: PRD §5.3、§9.3

**Interfaces:**
- Produces: 组织存在性/启用/层级校验；员工与部门校区匹配规则；范围节点转换。

- [ ] Step 1: 定义机构级/校区级部门规则：`campus_id` 为空 vs 非空；员工校区匹配。
- [ ] Step 2: 定义停用机构/校区/部门的拒绝规则。
- [ ] Step 3: 定义跨机构校区/部门拒绝规则。
- [ ] Step 4: 定义组织节点到范围节点的转换：机构节点、校区节点、部门节点。
- [ ] Step 5: 定义错误码：`ORG_SCOPE_MISMATCH`、`INSTITUTION_NOT_FOUND`、`CAMPUS_NOT_FOUND`、`DEPARTMENT_NOT_FOUND`、`ORG_DISABLED`。
- [ ] Step 6: 提交规则表与测试用例表。

**Verification:** 规则覆盖 PRD §5.3 的组织校验；错误码与 PRD §12 一致或补充文档。

### Task 2: 实现平台机构只读接口

**Files:**
- Create: `app/services/organization_service.py`（机构部分）
- Create: `app/routers/organizations.py`
- Test: `tests/test_organizations.py`

**Interfaces:**
- Consumes: `require_permission("platform:institution:read")`。
- Produces: `GET /api/v1/platform/institutions`、`GET /api/v1/platform/institutions/{institution_id}`。

- [ ] Step 1: 机构列表分页，支持关键词、启用状态；默认 `yn=1`。
- [ ] Step 2: 机构详情返回编码、名称、类型、省市区、地址、启用状态。
- [ ] Step 3: 平台运营只读；机构管理员无权访问。
- [ ] Step 4: 不存在返回 404；停用机构仍可查询但标记状态。
- [ ] Step 5: 编写测试：平台管理员/运营可读、机构管理员 403、分页、关键词、404。

**Verification:** 平台角色可读；机构角色 403；分页/过滤正确。

### Task 3: 实现机构校区/部门只读接口

**Files:**
- Modify: `app/services/organization_service.py`
- Modify: `app/routers/organizations.py`
- Test: `tests/test_organizations.py`

**Interfaces:**
- Consumes: `require_permission("org:campus:read")`、`require_permission("org:department:read")`。
- Produces: `GET /api/v1/institutions/{institution_id}/campuses`、`GET /api/v1/institutions/{institution_id}/departments`。

- [ ] Step 1: 校区列表按机构过滤，默认启用；支持分页或全量（校区数量有限，按 PRD 约定）。
- [ ] Step 2: 部门列表按机构过滤，支持 `campusId` 过滤；返回父部门、校区、启用状态。
- [ ] Step 3: 机构角色只能读本机构；平台角色可读任意机构。
- [ ] Step 4: 跨机构访问 403；不存在机构 404。
- [ ] Step 5: 编写测试：本机构、跨机构、按校区过滤、停用过滤、平台旁路。

**Verification:** 机构管理员只能读本机构；平台管理员可读任意；部门校区过滤正确。

### Task 4: 实现组织归属校验

**Files:**
- Modify: `app/services/org_validation.py`
- Test: `tests/test_org_assignment.py`

**Interfaces:**
- Consumes: 组织查询；`validate_org_assignment`。
- Produces: 创建/更新用户可复用的组织校验结果。

- [ ] Step 1: 校验机构存在且启用。
- [ ] Step 2: 校验校区存在、启用、属于目标机构。
- [ ] Step 3: 校验部门存在、启用、属于目标机构；按 `campus_id` 判断机构级/校区级。
- [ ] Step 4: 校验员工校区与部门校区一致；机构级部门要求员工校区为空。
- [ ] Step 5: 返回规范化 `OrgAssignment`，供用户服务写入 `staff_profile` 和范围节点。
- [ ] Step 6: 编写测试：合法组合、错机构、错校区、停用、机构级/校区级部门。

**Verification:** 组织组合合法；错误返回 `ORG_SCOPE_MISMATCH`/`ORG_DISABLED`；无部分写入。

### Task 5: 机构上下文与组织查询集成

**Files:**
- Modify: `app/routers/organizations.py`
- Test: `tests/test_context_resolution.py`

**Interfaces:**
- Consumes: 权限核心 `get_auth_context`。
- Produces: 组织只读接口的上下文校验；多机构用户行为。

- [ ] Step 1: 嵌套接口以路径 `institution_id` 为上下文；`X-Institution-Id` 可选且必须一致。
- [ ] Step 2: 平台角色旁路成员校验；机构角色必须有目标机构启用任职与角色绑定。
- [ ] Step 3: 多机构用户访问无路径接口（如未来审计）时，必须传 `X-Institution-Id`。
- [ ] Step 4: 冲突/缺失返回 `INSTITUTION_CONTEXT_MISMATCH` / `INSTITUTION_CONTEXT_REQUIRED`。
- [ ] Step 5: 编写测试：平台旁路、机构成员、多机构、冲突、停用任职。

**Verification:** 上下文规则与 PRD §4.6/§8.2 一致；平台管理员无成员关系可读；机构管理员跨机构 403。

### Task 6: 补路由契约与回归

**Files:**
- Modify: `app/main.py`
- Modify: `tests/test_api_route_coverage.py`
- Test: `tests/test_organization_regression.py`

**Interfaces:**
- Consumes: 组织只读路由。
- Produces: 路由契约、回归测试。

- [ ] Step 1: 注册组织路由。
- [ ] Step 2: 更新 `EXPECTED_ROUTES`。
- [ ] Step 3: 回归现有测试，确保组织表查询不影响现有接口。
- [ ] Step 4: 校验停用组织数据不影响历史业务查询。
- [ ] Step 5: 提交路由与测试变更。

**Verification:** 路由契约一致；现有测试通过；组织查询无副作用。

## Test Matrix

| 用例 | 前置 | 请求 | 期望 |
| --- | --- | --- | --- |
| OC-01 | 平台管理员 | 查询机构列表 | 200；分页；默认启用 |
| OC-02 | 平台运营 | 查询机构详情 | 200；只读 |
| OC-03 | 机构管理员 A | 查询机构列表 | 403 `PERMISSION_DENIED` |
| OC-04 | 机构管理员 A | 查询机构 A 校区 | 200；只返回本机构 |
| OC-05 | 机构管理员 A | 查询机构 B 校区 | 403 `DATA_SCOPE_DENIED`/`PERMISSION_DENIED` |
| OC-06 | 平台管理员 | 查询机构 B 校区（无成员关系） | 200；平台旁路 |
| OC-07 | 机构管理员 A | 按校区过滤部门 | 200；只返回该校区部门 |
| OC-08 | 用户创建 | 校区级部门 + 错校区员工 | 422 `ORG_SCOPE_MISMATCH` |
| OC-09 | 用户创建 | 机构级部门 + 有校区员工 | 422 `ORG_SCOPE_MISMATCH` |
| OC-10 | 用户创建 | 停用校区 | 422/409 `ORG_DISABLED` |
| OC-11 | 多机构用户 | 无路径接口未传 `X-Institution-Id` | 403 `INSTITUTION_CONTEXT_REQUIRED` |
| OC-12 | 任何用户 | 路径机构与请求头冲突 | 403 `INSTITUTION_CONTEXT_MISMATCH` |

## Definition of Done

- 机构、校区、部门只读接口全部可用。
- 组织归属校验可被用户生命周期复用。
- 平台旁路、机构范围、多机构上下文均有测试。
- 新路由加入 `EXPECTED_ROUTES`；现有测试通过。
- 不实现组织 CRUD、负责人任命。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 机构/校区/部门数据量大 | 分页；校区/部门按机构过滤 |
| 停用组织影响历史用户 | 只校验新建/变更；历史数据保留 |
| 多机构上下文规则复杂 | 路径优先；无路径接口要求请求头；清晰错误码 |
| 平台旁路被滥用 | 仅平台角色；权限点校验；审计 |
| 组织表现有约束 | 复用现有外键/唯一键；不新增组织 CRUD |
