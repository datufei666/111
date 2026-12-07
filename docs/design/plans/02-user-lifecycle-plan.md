# 用户生命周期模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现平台/机构双层用户创建、更新、全局停用、机构任职停用、角色整体替换、主岗位同步和最后管理员保护，确保新用户从创建起就拥有明确、最小化的权限边界。

**Architecture:** 新增 `app/services/user_service.py` 承载事务编排和业务校验，新增 `app/routers/platform_users.py`、`app/routers/institution_users.py` 暴露管理接口。用户服务复用权限核心模块做防提权/范围判定，复用组织模块做机构/校区/部门校验，复用审计模块写事件。所有多表写入在同一数据库事务内完成。

**Tech Stack:** Python 3.12、FastAPI、PyMySQL、pytest；沿用现有 `{code,message,data}`、`pageNo/pageSize`、Asia/Shanghai 时间语义。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §5、§8.3、§10.1-§10.5、§13.1）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写代码和测试。

## Global Constraints

- V2 只实现用户/角色/权限目录/审计/组织只读接口；不实现订单、退款、工单、课程业务管理接口。
- 新用户创建后立即启用；本期没有登录、密码、Token、审核流。
- 全局停用只允许平台管理员；机构任职停用只影响当前机构，不影响本人自助和其他机构任职。
- 角色整体替换必须恰好一个主岗位角色；主岗位必须同步到 `staff_profile.staff_role_id`。
- 最后管理员不变量：至少一个启用平台管理员；每个机构至少一个启用机构管理员；停用、撤角、角色停用/删除均需校验。
- 所有创建、更新、停用、角色替换写审计；拒绝事件按 PRD §4.7 写审计或安全指标。
- 预留权限点不可分配；机构管理员不能创建/分配 `institution_admin`。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- 平台运营、机构管理员的创建。
- 机构普通员工、校区负责人、部门负责人的创建。
- 用户基础信息更新、校区/部门变更与角色绑定节点同步。
- 全局停用/启用、机构任职停用/启用。
- 机构角色/平台角色整体替换。
- 主岗位角色、职员编号生成、唯一性校验、组织归属校验。
- 最后管理员不变量的事务与行锁。
- 用户管理 API 的请求/响应契约与路由注册。

**不负责：**

- 权限判定核心、数据范围并集、机构上下文解析（权限核心模块）。
- 角色定义、权限点目录、角色权限编辑（角色与权限管理模块）。
- 审计表结构、审计查询、指标（审计与安全模块）。
- 存量回填与迁移（迁移与回填模块）。
- 现有本人接口的归属校验改造（现有接口兼容模块）。
- 登录/Token/SSO、批量导入 API、负责人任命 API、组织 CRUD。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 权限核心 | `get_auth_context`、`require_permission`、`can_grant_role`、`can_assign_scope`、缓存失效 |
| 依赖 | 组织与上下文 | 机构/校区/部门存在性与归属校验、上下文解析 |
| 依赖 | 角色与权限管理 | 角色查询、角色状态、角色权限子集判定、内置角色白名单 |
| 依赖 | 审计与安全 | `write_audit`、敏感操作原子审计 |
| 依赖 | 数据访问层 | `db_cursor` 事务、`fetch_one`、`fetch_all`、`execute` |
| 被消费 | 测试与验收 | 提供创建/更新/停用/角色替换的测试入口与夹具 |
| 被消费 | 现有接口兼容 | 停用后身份解析行为、错误码过渡 |

## Review Focus

- 创建机构员工时，校区级部门与机构级部门的组合必须正确：机构级部门要求员工校区为空，校区级部门要求员工校区与部门校区一致。
- 角色整体替换只传角色编码、不传主岗位时，必须拒绝；不能留下 `staff_profile.staff_role_id` 指向已移除角色。
- 机构管理员停用用户时，不能误设 `sys_user.yn=0`，否则会连带封禁该用户的学员自助和其他机构任职。
- 最后管理员保护必须覆盖“替换角色”路径，不能只拦截停用。
- 手机号/邮箱/职员编号重复时不得产生部分写入；事务必须回滚。
- 平台管理员通过机构接口创建普通员工时，不能要求其拥有目标机构 `staff_profile`，但必须校验平台权限点。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `app/services/__init__.py` | 服务层包入口 |
| Create | `app/services/user_service.py` | 用户创建、更新、停用、角色替换、主岗位同步、最后管理员保护 |
| Create | `app/services/user_validation.py` | 基础信息、组织归属、职员编号、角色集合校验 |
| Create | `app/routers/platform_users.py` | 平台用户创建/查询/更新/全局停用/平台角色替换 |
| Create | `app/routers/institution_users.py` | 机构用户创建/查询/更新/任职停用/机构角色替换 |
| Modify | `app/main.py` | 注册两个新路由；保持现有路由顺序和异常处理 |
| Modify | `app/errors.py` | 如需新增错误帮助函数，仅复用现有 `AppError` 结构 |
| Modify | `tests/test_api_route_coverage.py` | 增加新路由到 `EXPECTED_ROUTES` |
| Test | `tests/test_platform_users.py` | 平台运营/机构管理员创建、平台角色替换、全局停用 |
| Test | `tests/test_institution_users.py` | 机构员工创建、组织校验、角色集合、主岗位 |
| Test | `tests/test_user_disable.py` | 全局停用 vs 机构任职停用、学员/其他机构不受影响 |
| Test | `tests/test_role_replacement.py` | 整体替换、主岗位同步、最后管理员保护 |
| Test | `tests/test_staff_no.py` | 自动生成、显式传入、冲突重试 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `create_platform_user` | 操作者上下文、`PlatformUserCreateRequest` | `UserSummary` | 创建平台运营或机构管理员；平台运营不建 `staff_profile`；机构管理员建 `staff_profile` 与 `institution_admin` 绑定 |
| `create_institution_user` | 操作者上下文、`institution_id`、`InstitutionUserCreateRequest` | `UserSummary` | 创建机构员工；校验组织/角色/防提权；写主岗位与角色绑定 |
| `update_institution_user` | 操作者上下文、`institution_id`、`user_id`、`InstitutionUserUpdateRequest` | `UserSummary` | 更新基础信息/校区/部门；同步角色绑定节点；不允许改机构归属 |
| `disable_global_user` | 操作者上下文、`user_id`、原因 | `UserStatus` | 仅平台管理员；`sys_user.yn=0`；最后平台管理员保护 |
| `enable_global_user` | 操作者上下文、`user_id` | `UserStatus` | 恢复全局账号；不恢复已撤销角色 |
| `disable_membership` | 操作者上下文、`institution_id`、`user_id`、原因 | `MembershipStatus` | `staff_profile.yn=0` + 停用该机构角色绑定；最后机构管理员保护 |
| `enable_membership` | 操作者上下文、`institution_id`、`user_id` | `MembershipStatus` | 恢复任职；不自动恢复已撤销角色 |
| `replace_institution_roles` | 操作者上下文、`institution_id`、`user_id`、`RoleAssignmentRequest` | `RoleAssignmentResult` | 整体替换机构角色；恰好一个主岗位；事务同步 `staff_role_id` |
| `replace_platform_roles` | 操作者上下文、`user_id`、`PlatformRoleAssignmentRequest` | `RoleAssignmentResult` | 整体替换平台角色；最后平台管理员保护 |
| `assert_last_admin_invariant` | 事务连接、目标范围 | 无或抛出保护错误 | 平台/机构管理员不变量校验；在事务内加锁 |
| `generate_staff_no` | 机构 ID、可选显式编号 | 职员编号 | 显式编号唯一校验；自动生成 `STAFF` + 机构 ID + 6 位序号；冲突重试 |

## Data Model (Logical)

| 表 | 使用方式 |
| --- | --- |
| `sys_user` | 创建/更新基础信息；全局启用状态 |
| `staff_profile` | 创建/更新机构任职；`yn` 表示机构任职状态；`staff_role_id` 为主岗位 |
| `sys_user_role` | 写入/替换机构角色与平台角色绑定；范围节点；`yn` |
| `org_staff_role` | 校验角色存在、启用、机构归属、内置/自定义 |
| `org_institution` / `org_campus` / `org_department` | 组织存在性与归属校验 |
| `org_institution_manager` / `org_campus_manager` / `org_department_manager` | 创建机构管理员时可选写入负责人；V2 不提供独立任命接口 |
| `sys_audit_log` | 创建、更新、停用、角色替换、拒绝事件 |

## Tasks

### Task 1: 固化用户管理契约与校验矩阵

**Files:**
- Create: `app/services/user_validation.py`
- Reference: PRD §5.2、§5.3、§8.3

**Interfaces:**
- Produces: 字段校验、组织归属校验、角色集合校验、职员编号规则、错误码映射，供服务层与路由层复用。

- [ ] Step 1: 列出平台用户与机构用户的请求字段、必填性、唯一性和格式规则。
- [ ] Step 2: 固化组织归属规则：机构级/校区级部门与员工校区的组合；跨机构拒绝。
- [ ] Step 3: 固化角色集合规则：至少一项、恰好一个主岗位、角色启用/同机构、预留权限点拒绝。
- [ ] Step 4: 固化职员编号规则：显式唯一、自动生成格式、冲突重试与失败码。
- [ ] Step 5: 定义错误码映射：`DUPLICATE_MOBILE`、`DUPLICATE_EMAIL`、`DUPLICATE_STAFF_NO`、`ORG_SCOPE_MISMATCH`、`ROLE_SCOPE_EXCEEDED`、`PRIMARY_ROLE_REQUIRED`、`RESERVED_PERMISSION_NOT_ASSIGNABLE`。
- [ ] Step 6: 提交校验契约文档和对应测试用例表。

**Verification:** 校验矩阵覆盖 PRD §5.3 全部异常；字段名与 API 契约一致。

### Task 2: 实现平台用户查询、创建与更新

**Files:**
- Create: `app/services/user_service.py`（平台部分）
- Create: `app/routers/platform_users.py`
- Test: `tests/test_platform_users.py`

**Interfaces:**
- Consumes: 权限核心 `require_permission("platform:user:read/create/update")`；角色管理查询；审计写入。
- Produces: `GET /api/v1/platform/users`、`GET /api/v1/platform/users/{user_id}`、`POST /api/v1/platform/users`、`PATCH /api/v1/platform/users/{user_id}`；`list_platform_users`、`get_platform_user`、`create_platform_user`、`update_platform_user`。

- [ ] Step 1: 实现列表：默认返回平台运营 + 机构管理员；支持 `userType`、`keyword`、`status`、分页；无 `user:sensitive:read` 时脱敏。
- [ ] Step 2: 实现详情：返回基础信息、平台角色、机构管理员绑定/机构信息；做范围校验。
- [ ] Step 3: 实现 `userType=platform_operator`：创建 `sys_user`，写入平台角色绑定，不创建 `staff_profile`。
- [ ] Step 4: 实现 `userType=institution_admin`：创建 `sys_user` + `staff_profile`，绑定目标机构 `institution_admin`；机构必须存在且启用；如机构无负责人，可同时写入 `org_institution_manager`（可选动作，不是独立接口）。
- [ ] Step 5: 实现 PATCH 基础信息更新；不允许修改角色/机构归属；手机号/邮箱唯一性校验。
- [ ] Step 6: 校验昵称必填、生日早于当前日期；平台角色只能由平台管理员分配；不能创建超出自身权限的平台角色。
- [ ] Step 7: 写审计 `USER_CREATED` / `USER_UPDATED` + `USER_ROLE_GRANTED`；返回用户摘要。
- [ ] Step 8: 编写测试：列表/详情/脱敏、创建平台运营、创建机构管理员、更新基础信息、重复手机号、机构不存在、无权限。

**Verification:** 列表只含平台运营 + 机构管理员；平台运营无 `staff_profile`；机构管理员有 `staff_profile` 与 `institution_admin` 绑定；重复唯一字段 409；无权限 403。

### Task 3: 实现机构用户查询与创建

**Files:**
- Create: `app/services/user_service.py`（机构部分）
- Create: `app/routers/institution_users.py`
- Test: `tests/test_institution_users.py`

**Interfaces:**
- Consumes: `require_permission("user:account:read/create")`；组织校验；角色子集/范围判定；审计。
- Produces: `GET /api/v1/institutions/{institution_id}/users`、`GET /api/v1/institutions/{institution_id}/users/{user_id}`、`POST /api/v1/institutions/{institution_id}/users`；`list_institution_users`、`get_institution_user`、`create_institution_user`。

- [ ] Step 1: 实现列表：按机构上下文与范围节点过滤；支持 `keyword`、`roleCode`、`status`、`campusId`、`deptId`、分页；默认只返回 `staff_profile.yn=1`。
- [ ] Step 2: 实现详情：返回基础信息、staff_profile、角色绑定、范围；无 `user:sensitive:read` 时脱敏。
- [ ] Step 3: 创建前校验机构上下文与操作者范围；平台管理员走平台旁路，不要求成员资格。
- [ ] Step 4: 校验基础信息与唯一性；事务内创建 `sys_user` 与 `staff_profile`。
- [ ] Step 5: 校验 `roles[]`：至少一项、恰好一个 `primary`、角色同机构且启用、权限子集、数据范围不扩权、预留权限点拒绝；机构管理员不得分配 `institution_admin`。
- [ ] Step 6: 写入 `sys_user_role` 绑定；主岗位同步到 `staff_profile.staff_role_id`。
- [ ] Step 7: 生成/校验 `staff_no`；写审计；返回用户摘要与生效范围。
- [ ] Step 8: 编写测试：列表/详情/脱敏、机构级员工、校区级员工、机构级部门、校区级部门、跨机构校区、主岗位缺失、预留权限点、机构管理员分配 `institution_admin`。

**Verification:** 列表受机构/校区/部门范围限制；组织组合合法；主岗位一致；越权/预留权限点 403/422；重复唯一字段 409；无部分写入。

### Task 4: 实现机构用户更新

**Files:**
- Modify: `app/services/user_service.py`
- Modify: `app/routers/institution_users.py`
- Test: `tests/test_institution_users.py`

**Interfaces:**
- Consumes: `require_permission("user:account:update")`；组织校验；角色绑定查询。
- Produces: `PATCH /api/v1/institutions/{institution_id}/users/{user_id}`；`update_institution_user`。

- [ ] Step 1: 支持更新昵称、真实姓名、手机号、邮箱、性别、生日、头像、校区、部门、职员编号、教师介绍。
- [ ] Step 2: 手机号/邮箱/职员编号唯一性校验；不允许修改机构归属。
- [ ] Step 3: 校区/部门变更时，校验组织归属；在同一事务内更新 `campus`/`department` 范围的角色绑定节点。
- [ ] Step 4: 无法同步绑定节点时拒绝更新，返回 `ORG_SCOPE_MISMATCH` 或 `ROLE_SCOPE_EXCEEDED`。
- [ ] Step 5: 写审计 `USER_UPDATED`；返回更新后的用户摘要。
- [ ] Step 6: 编写测试：基础信息更新、校区变更同步、跨机构拒绝、重复唯一字段。

**Verification:** 更新后角色绑定节点与新校区/部门一致；不存在旧节点绑定；重复字段 409。

### Task 5: 实现全局停用/启用

**Files:**
- Modify: `app/services/user_service.py`
- Modify: `app/routers/platform_users.py`
- Test: `tests/test_user_disable.py`

**Interfaces:**
- Consumes: `require_permission("platform:user:disable")`；最后管理员校验；缓存失效。
- Produces: `POST /api/v1/platform/users/{user_id}/disable|enable`。

- [ ] Step 1: 禁止停用自己，返回 `CANNOT_DISABLE_SELF`。
- [ ] Step 2: 全局停用时校验最后平台管理员不变量；事务内加锁。
- [ ] Step 3: 设置 `sys_user.yn=0`；所有需登录请求 403 `ACCOUNT_DISABLED`；同步失效缓存。
- [ ] Step 4: 启用时恢复 `sys_user.yn=1`；不恢复已撤销角色。
- [ ] Step 5: 重复停用/启用返回 409 `USER_ALREADY_DISABLED` / `USER_ALREADY_ENABLED`。
- [ ] Step 6: 编写测试：停用自己、停用最后平台管理员、停用普通用户、启用、重复操作、学员自助被拒绝。

**Verification:** 全局停用后学员自助也被拒绝；最后平台管理员保护生效；重复操作 409。

### Task 6: 实现机构任职停用/启用

**Files:**
- Modify: `app/services/user_service.py`
- Modify: `app/routers/institution_users.py`
- Test: `tests/test_user_disable.py`

**Interfaces:**
- Consumes: `require_permission("user:account:disable")`；最后机构管理员校验；缓存失效。
- Produces: `POST /api/v1/institutions/{institution_id}/users/{user_id}/disable|enable`。

- [ ] Step 1: 校验目标用户在操作者范围节点内；禁止停用自己。
- [ ] Step 2: 校验最后机构管理员不变量；事务内加锁。
- [ ] Step 3: 设置 `staff_profile.yn=0`，停用该机构 `sys_user_role` 绑定；同步失效缓存。
- [ ] Step 4: 不修改 `sys_user.yn`；本人自助和其他机构任职保持可用。
- [ ] Step 5: 启用恢复 `staff_profile.yn=1`，不自动恢复已撤销角色；重复操作 409。
- [ ] Step 6: 编写测试：机构 A 停用不影响机构 B；学员自助仍可用；最后机构管理员保护；重复操作。

**Verification:** 仅当前机构管理访问返回 `MEMBERSHIP_DISABLED`；`sys_user.yn` 不变；其他机构与学员自助不受影响。

### Task 7: 实现角色整体替换与主岗位同步

**Files:**
- Modify: `app/services/user_service.py`
- Modify: `app/routers/institution_users.py`
- Modify: `app/routers/platform_users.py`
- Test: `tests/test_role_replacement.py`

**Interfaces:**
- Consumes: `require_permission("user:role:assign")` / `platform:role:assign`；`can_grant_role`；最后管理员校验；缓存失效。
- Produces: `PUT /institutions/{id}/users/{user_id}/roles`、`PUT /platform/users/{user_id}/platform-roles`。

- [ ] Step 1: 校验 `roles[]` 完整集合、恰好一个 `primary`；缺失主岗位返回 `PRIMARY_ROLE_REQUIRED`。
- [ ] Step 2: 校验每个角色同机构、启用、权限子集、范围不扩权、预留权限点拒绝、可分配白名单。
- [ ] Step 3: 事务内停用旧绑定、写入新绑定、同步 `staff_profile.staff_role_id`。
- [ ] Step 4: 在事务内加锁校验最后管理员不变量；不能移除最后一个 `platform_admin` / `institution_admin`。
- [ ] Step 5: 写审计 `USER_ROLE_GRANTED` / `USER_ROLE_REVOKED`；同步失效缓存。
- [ ] Step 6: 编写测试：整体替换、主岗位同步、移除最后管理员、越权分配、重复提交幂等。

**Verification:** 替换后绑定集合与主岗位一致；最后管理员保护覆盖替换路径；重复提交结果幂等。

### Task 8: 补路由契约、错误码与回归测试

**Files:**
- Modify: `tests/test_api_route_coverage.py`
- Modify: `app/errors.py`（如需）
- Test: `tests/test_user_management_regression.py`

**Interfaces:**
- Consumes: 所有用户管理路由。
- Produces: 路由契约、错误码一致性、回归测试。

- [ ] Step 1: 把新增平台/机构用户路由加入 `EXPECTED_ROUTES`。
- [ ] Step 2: 校验所有错误码与 PRD §12 一致；不得用 200 表示失败。
- [ ] Step 3: 回归测试现有本人接口、公共接口、现有测试。
- [ ] Step 4: 校验审计事件与拒绝事件。
- [ ] Step 5: 提交路由契约与回归测试变更。

**Verification:** 路由注册与 `EXPECTED_ROUTES` 完全一致；现有测试全部通过；错误码无遗漏。

## Test Matrix

| 用例 | 前置 | 请求 | 期望 |
| --- | --- | --- | --- |
| UL-01 | 平台管理员 | 创建平台运营 | 200；无 `staff_profile`；平台角色绑定 |
| UL-01b | 平台管理员 | 查询平台用户列表 | 200；只含平台运营 + 机构管理员；敏感字段脱敏 |
| UL-01c | 平台管理员 | 查询/修改平台用户详情 | 200；基础信息更新；角色不变 |
| UL-02 | 平台管理员 | 创建机构管理员 | 200；有 `staff_profile`；`institution_admin` 绑定 |
| UL-03 | 机构管理员 A | 创建机构 A 教师 | 200；主岗位一致；自助可用；管理接口 403 |
| UL-03b | 机构管理员 A | 查询机构 A 用户列表 | 200；只返回本机构；按范围；敏感字段脱敏 |
| UL-03c | 校区负责人 A1 | 查询机构 A 用户列表 | 200；只返回 A1 校区用户 |
| UL-04 | 机构管理员 A | 创建机构 B 员工 | 403 `PERMISSION_DENIED` / `DATA_SCOPE_DENIED` |
| UL-05 | 机构管理员 A | 校区级员工使用机构级部门 | 422 `ORG_SCOPE_MISMATCH` |
| UL-06 | 机构管理员 A | 重复手机号 | 409 `DUPLICATE_MOBILE`；无部分写入 |
| UL-07 | 机构管理员 A | 角色集合无 primary | 422 `PRIMARY_ROLE_REQUIRED` |
| UL-08 | 校区负责人 | 创建本校区普通员工 | 200；只能本校区、非管理角色 |
| UL-09 | 平台管理员 | 全局停用普通用户 | 200；学员自助 403 `ACCOUNT_DISABLED` |
| UL-10 | 机构管理员 A | 机构任职停用用户 | 200；机构 A 403 `MEMBERSHIP_DISABLED`；机构 B/自助正常 |
| UL-11 | 仅剩一个机构管理员 | 停用/替换其角色 | 403 `LAST_ADMIN_PROTECTED` |
| UL-12 | 机构管理员 A | 替换角色并指定 primary | 200；`staff_role_id` 同步；旧绑定停用 |
| UL-13 | 机构管理员 A | 更新校区 | 200；校区范围绑定节点同步 |
| UL-14 | 任一管理员 | 停用自己 | 403 `CANNOT_DISABLE_SELF` |
| UL-15 | 平台管理员 | 机构无 staff_profile 时创建员工 | 200；平台旁路生效 |
| UL-16 | 机构管理员 A | 分配 `institution_admin` | 403 `ROLE_SCOPE_EXCEEDED` |
| UL-17 | 机构管理员 A | 分配预留权限点角色 | 422 `RESERVED_PERMISSION_NOT_ASSIGNABLE` |

## Definition of Done

- 平台/机构用户创建、更新、全局停用、机构任职停用、角色整体替换全部可用。
- 主岗位同步、最后管理员保护、组织归属校验、唯一性校验均有自动化测试。
- 所有管理接口写审计；拒绝事件按策略记录。
- 新路由加入 `EXPECTED_ROUTES`；现有测试全部通过。
- 全局停用与机构任职停用语义严格分离。
- 无登录/Token、无业务管理接口、无负责人任命接口、无批量导入 API。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 现有 `staff_profile.staff_role_id` 与多角色绑定双源 | 约定主岗位必须在绑定集合中；替换事务同步；测试覆盖 |
| 机构管理员误用全局停用 | 机构接口只做任职停用；全局停用仅平台接口 |
| 最后管理员并发竞态 | 事务 + 行锁；并发测试 |
| 校区/部门变更遗留旧绑定节点 | 同事务更新或拒绝；测试覆盖 |
| 平台旁路被机构管理员利用 | 旁路只对平台范围角色生效；机构管理员无平台角色 |
| 现有测试依赖旧错误码 | 过渡期保留旧码；新增接口使用新码；Q7 确认 |
