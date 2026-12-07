# 数据迁移与回填模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 V2 权限体系落地数据库结构、权限点/角色种子、存量 10 个机构角色映射、约 5 万用户的角色绑定回填、负责人管理角色补绑，并同时支持新库初始化和存量库幂等迁移。

**Architecture:** 新增 `migrations/` 目录承载版本化 DDL 与回填脚本；更新 `sql/edu.sql` 支持全新建库；更新 `generate/layers/layer1.py` 及相关生成器，使 `smoke`/`full` profile 生成权限点、角色和用户角色绑定；回填脚本幂等、可重复执行，输出对账报告。迁移不删除现有用户、档案和业务数据。

**Tech Stack:** MySQL 8、Python 3.12、现有 `generate/` 数据生成器、`init_db.py`、pytest；不引入新的迁移框架，优先使用版本化 SQL + 独立回填脚本。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §9、附录 C、§11.5、§13 AC-19）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写 SQL、脚本和测试。

## Global Constraints

- 必须保留现有 `sys_user.id`、`staff_profile.id` 和全部业务数据；不允许删库重建作为存量迁移方案。
- 新库初始化与存量迁移必须同时支持；`sql/edu.sql` 与迁移脚本的结构最终一致。
- 回填必须幂等、可重复执行；重复执行不产生重复角色、绑定或审计噪声。
- 现有 10 个机构角色编码保留；不重绑 `staff_profile.staff_role_id`；按附录 C 映射权限模板。
- 现有负责人（机构/校区/部门）必须获得对应规范管理角色绑定，确保最后管理员不变量可计数。
- 预留业务权限点写入目录但 `assignable=0`；不分配给任何角色。
- 迁移与回填不改变现有本人接口、公共接口行为。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- V2 新增表结构：`sys_permission`、`sys_platform_role`、`sys_platform_role_permission`、`org_role_permission`、`sys_user_role`、`sys_audit_log`。
- `org_staff_role` 扩展字段：`data_scope_type`、`built_in`、`description`、`role_category` 可空。
- 权限点/角色种子数据。
- 存量 10 个角色映射与权限模板绑定。
- 5 万用户、staff_profile、学生档案、负责人关系回填。
- 回填幂等、对账报告、异常清单。
- `sql/edu.sql` 新库初始化更新。
- 数据生成器角色/权限种子与用户绑定更新。
- 迁移与回填测试。

**不负责：**

- 权限判定逻辑、缓存、上下文（权限核心）。
- 用户/角色管理 API（用户生命周期、角色与权限管理）。
- 审计写入/查询逻辑（审计与安全）。
- 组织主数据 CRUD。
- 生产部署执行（交付与上线模块提供 runbook）。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 被依赖 | 所有 V2 模块 | 表结构、权限点、角色、绑定必须先落地 |
| 依赖 | 现有 `sql/edu.sql` | 表结构基线 |
| 依赖 | `generate/layers/layer1.py` | 现有角色/用户/staff_profile/负责人生成逻辑 |
| 依赖 | `init_db.py` | 新库初始化入口 |
| 依赖 | `tests/conftest.py` | 测试夹具与事务回滚 |
| 被消费 | 权限核心 | 读取权限点/角色/绑定 |
| 被消费 | 用户生命周期 | 创建/更新用户时写入绑定 |
| 被消费 | 测试与验收 | 迁移、回填、对账、回归用例 |

## Review Focus

- 回填重复执行时不能重复创建 `sys_user_role` 绑定或角色；唯一键与应用层幂等都要保证。
- 现有 `institution_manager` / `campus_manager` 用户即使主岗位是 academic 等类别，也必须补规范管理角色绑定。
- 现有 10 个角色编码不能被新的 `teacher`/`academic` 等同义角色覆盖或重复创建；只补 `campus_admin`、`institution_admin`、`department_manager` 规范管理角色。
- 角色软删除后 `(institution_id, role_code)` 唯一键仍阻止复用；回填不能依赖“先删后建”。
- 新库初始化与存量迁移后的表结构、索引、种子数据必须一致。
- 迁移失败时可回滚；不能留下半套表或半套绑定。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `migrations/README.md` | 迁移目录说明、执行顺序、回滚策略 |
| Create | `migrations/2026xxxx_01_authz_schema.sql` | V2 表结构、索引、扩展字段 |
| Create | `migrations/2026xxxx_02_authz_seed.sql` | 权限点、平台角色、内置机构角色模板种子 |
| Create | `migrations/backfill_authz_v2.py` | 幂等回填脚本：角色映射、用户绑定、负责人补绑、对账报告 |
| Create | `migrations/reconcile_authz_v2.py` | 对账报告生成/校验脚本 |
| Modify | `sql/edu.sql` | 新库初始化包含 V2 表和种子 |
| Modify | `init_db.py` | 如需在初始化后执行种子，明确调用顺序 |
| Modify | `generate/layers/layer1.py` | 生成角色、权限点、用户角色绑定 |
| Modify | `generate/config.py` | 如需新增权限/角色生成配置 |
| Test | `tests/test_migration_schema.py` | 表结构、索引、唯一键、扩展字段 |
| Test | `tests/test_backfill_roles.py` | 10 角色映射、负责人补绑、幂等 |
| Test | `tests/test_backfill_users.py` | 5 万用户抽样、学员不受影响、异常清单 |
| Test | `tests/test_generator_authz_seed.py` | smoke/full 生成权限与绑定 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `apply_schema` | 数据库连接 | 无 | 创建 V2 表、索引、扩展字段；幂等（IF NOT EXISTS / 迁移版本表） |
| `seed_permissions` | 数据库连接 | 权限点数量 | 写入 V2 已实现/预留权限点；编码幂等 |
| `seed_builtin_roles` | 数据库连接 | 角色数量 | 每机构补齐 `campus_admin`、`institution_admin`、`department_manager`；平台角色 |
| `map_existing_roles` | 数据库连接 | 映射报告 | 按附录 C 把 10 个现有角色映射到权限模板；不重绑主岗位 |
| `backfill_user_roles` | 数据库连接、批次大小 | 回填报告 | 为 staff_profile 创建 `sys_user_role`；按校区/部门设置范围节点 |
| `backfill_manager_roles` | 数据库连接 | 回填报告 | 为三级负责人补规范管理角色绑定 |
| `backfill_students` | 数据库连接 | 统计 | 学员不创建管理角色；保留隐式学员 |
| `reconcile` | 数据库连接 | 对账报告 | 用户数、角色数、绑定数、异常清单、重复绑定检查 |
| `run_backfill` | 数据库连接、参数 | 回填报告 | 编排上述步骤；支持 dry-run、批次、重试 |

## Data Model (Logical)

| 表/字段 | 变更 | 说明 |
| --- | --- | --- |
| `sys_permission` | 新建 | 权限点目录；`permission_code` 唯一；`assignable` |
| `sys_platform_role` | 新建 | 平台角色；`role_code` 唯一；`built_in` |
| `sys_platform_role_permission` | 新建 | 平台角色-权限点；唯一键 |
| `org_staff_role` | 扩展 | 增加 `data_scope_type`、`built_in`、`description`；`role_category` 改为可空或增加 `other` |
| `org_role_permission` | 新建 | 机构角色-权限点；唯一键 |
| `sys_user_role` | 新建 | 用户角色绑定；唯一键 `(user_id, role_type, role_id, scope_node_type, scope_node_id)` |
| `sys_audit_log` | 新建 | 审计只追加；索引按时间/机构/操作者/动作 |
| 现有表 | 不变 | `sys_user`、`staff_profile`、`student_profile`、`org_*`、业务表 |

## Tasks

### Task 1: 设计并落地 V2 表结构与索引

**Files:**
- Create: `migrations/2026xxxx_01_authz_schema.sql`
- Modify: `sql/edu.sql`
- Create: `migrations/README.md`
- Test: `tests/test_migration_schema.py`

**Interfaces:**
- Produces: V2 表结构、索引、唯一键、扩展字段；供所有模块使用。

- [ ] Step 1: 设计 `sys_permission`：编码、名称、领域、动作、风险级别、`assignable`、`yn`、时间字段；唯一键 `permission_code`。
- [ ] Step 2: 设计平台角色与角色权限表：`role_code` 唯一、`built_in`、`yn`；角色权限唯一键。
- [ ] Step 3: 扩展 `org_staff_role`：`data_scope_type`、`built_in`、`description`；`role_category` 可空或增加 `other`。
- [ ] Step 4: 设计 `org_role_permission`：机构角色-权限点唯一键。
- [ ] Step 5: 设计 `sys_user_role`：`role_type`、`role_id`、`institution_id`、`scope_node_type`、`scope_node_id`、`yn`、`granted_by`、`granted_at`；唯一键覆盖范围节点。
- [ ] Step 6: 设计 `sys_audit_log`：只追加字段与索引；不提供更新/删除。
- [ ] Step 7: 把相同结构写入 `sql/edu.sql`，保证新库初始化一致。
- [ ] Step 8: 编写结构测试：表存在、字段类型、唯一键、索引、扩展字段。

**Verification:** 新库初始化与迁移脚本结构一致；唯一键/索引存在；不破坏现有外键。

### Task 2: 设计权限点与角色种子

**Files:**
- Create: `migrations/2026xxxx_02_authz_seed.sql`
- Modify: `sql/edu.sql`
- Test: `tests/test_migration_schema.py`

**Interfaces:**
- Produces: V2 已实现权限点、预留权限点、平台角色、内置机构角色模板。

- [ ] Step 1: 按 PRD 附录 A 写入 V2 已实现权限点，`assignable=1`。
- [ ] Step 2: 按 PRD 附录 A.2 写入预留权限点，`assignable=0`。
- [ ] Step 3: 写入平台角色 `platform_admin`、`platform_operator` 及权限关系。
- [ ] Step 4: 为每个机构补齐 `institution_admin`、`campus_admin`、`department_manager` 规范管理角色；已存在同编码则跳过。
- [ ] Step 5: 为现有 10 个机构角色映射权限模板；业务权限点保持预留，不授予 V2 管理权限。
- [ ] Step 6: 编写种子测试：数量、编码、`assignable`、平台角色权限、机构角色模板。

**Verification:** 权限点无四段式；预留权限点不可分配；平台/机构角色模板与 PRD §6.4 一致。

### Task 3: 实现存量 10 个角色映射

**Files:**
- Create: `migrations/backfill_authz_v2.py`（角色映射部分）
- Test: `tests/test_backfill_roles.py`

**Interfaces:**
- Consumes: `org_staff_role` 现有 10 个角色、附录 C。
- Produces: 角色到权限模板的映射；`sys_user_role` 绑定依据。

- [ ] Step 1: 读取每机构 `org_staff_role`，按 `role_code` 识别 10 个现有角色。
- [ ] Step 2: 按附录 C 映射：teacher/academic/sales/operations/service 仅自助，不授予 V2 管理权限；campus_manager/institution_manager 映射到对应管理模板。
- [ ] Step 3: 为每机构补齐 `campus_admin`、`institution_admin`、`department_manager` 规范角色；不重复创建。
- [ ] Step 4: 保留 `staff_profile.staff_role_id` 原值；不重绑主岗位。
- [ ] Step 5: 记录映射报告：角色编码、模板、绑定数、异常。
- [ ] Step 6: 编写测试：10 角色映射、规范角色补齐、不重绑、重复执行幂等。

**Verification:** 现有角色编码保留；规范管理角色存在；映射报告无未解释异常。

### Task 4: 回填用户角色绑定

**Files:**
- Create: `migrations/backfill_authz_v2.py`（用户回填部分）
- Test: `tests/test_backfill_users.py`

**Interfaces:**
- Consumes: `staff_profile`、`org_staff_role`、`sys_user_role`。
- Produces: 每个启用 staff_profile 至少一条启用角色绑定；范围节点按校区/部门推断。

- [ ] Step 1: 分批读取启用 `staff_profile`，按机构/角色分组。
- [ ] Step 2: 为每人生成一条主岗位角色绑定：`role_type=institution`、`role_id=staff_role_id`、`scope_node_type` 按机构/校区/部门。
- [ ] Step 3: 若角色映射到管理模板（campus_manager/institution_manager），补对应规范管理角色绑定。
- [ ] Step 4: 使用唯一键/幂等检查避免重复绑定。
- [ ] Step 5: 学员不创建管理角色；现有 `sys_user` 无档案者不创建绑定。
- [ ] Step 6: 编写测试：普通员工、校区级员工、机构级员工、学员、无档案用户、重复执行。

**Verification:** 启用员工均有绑定；学员无管理绑定；重复执行不新增重复行。

### Task 5: 回填负责人管理角色

**Files:**
- Create: `migrations/backfill_authz_v2.py`（负责人部分）
- Test: `tests/test_backfill_roles.py`

**Interfaces:**
- Consumes: `org_institution_manager`、`org_campus_manager`、`org_department_manager`。
- Produces: 当前负责人持有对应规范管理角色绑定。

- [ ] Step 1: 读取三张负责人表的当前 `yn=1` 记录。
- [ ] Step 2: 机构负责人补 `institution_admin` 绑定；校区负责人补 `campus_admin`；部门负责人补 `department_manager`。
- [ ] Step 3: 校验负责人 staff_profile 属于对应机构/校区/部门；不匹配记录进异常清单。
- [ ] Step 4: 负责人即使主岗位是 academic 等类别，也补管理绑定。
- [ ] Step 5: 幂等：已有绑定则跳过。
- [ ] Step 6: 编写测试：三类负责人、跨机构异常、重复执行。

**Verification:** 当前负责人均持有对应管理角色；最后管理员不变量可计数；异常清单完整。

### Task 6: 实现对账报告与幂等控制

**Files:**
- Create: `migrations/reconcile_authz_v2.py`
- Modify: `migrations/backfill_authz_v2.py`
- Test: `tests/test_backfill_users.py`

**Interfaces:**
- Consumes: 回填前后数据。
- Produces: 对账报告：用户数、staff_profile 数、角色数、绑定数、重复绑定、异常清单、幂等重复执行差异。

- [ ] Step 1: 统计回填前后 `sys_user`、`staff_profile`、`org_staff_role`、`sys_user_role` 数量。
- [ ] Step 2: 检查每个启用 staff_profile 至少一条启用主岗位绑定。
- [ ] Step 3: 检查每个机构至少一个启用 institution_admin（若原数据有负责人）。
- [ ] Step 4: 检查重复绑定、跨机构绑定、无效角色引用。
- [ ] Step 5: 支持 dry-run；输出 JSON/CSV 报告；异常必须有可读原因。
- [ ] Step 6: 编写测试：对账通过、异常检出、重复执行差异为零。

**Verification:** 报告可读；异常可定位；重复执行无新增绑定。

### Task 7: 更新数据生成器

**Files:**
- Modify: `generate/layers/layer1.py`
- Modify: `generate/config.py`
- Test: `tests/test_generator_authz_seed.py`

**Interfaces:**
- Consumes: 现有 `ROLE_SPECS`、用户/staff_profile/负责人生成逻辑。
- Produces: `smoke`/`full` profile 生成权限点、角色、用户角色绑定。

- [ ] Step 1: 在 Layer1 中补齐 V2 管理角色：`institution_admin`、`campus_admin`、`department_manager`。
- [ ] Step 2: 为现有 10 个角色写入权限模板关系（或通过种子导入）。
- [ ] Step 3: 为生成的 staff_profile 写 `sys_user_role` 绑定；主岗位角色与 `staff_role_id` 一致。
- [ ] Step 4: 为负责人补管理角色绑定。
- [ ] Step 5: 确保生成顺序：权限点/角色 → 用户/staff_profile → 绑定。
- [ ] Step 6: 编写测试：`smoke`/`full` 可运行；绑定数量、主岗位一致、学员无管理绑定。

**Verification:** 两种 profile 均可生成；权限/角色/绑定完整；现有生成逻辑不破坏。

### Task 8: 新库初始化与存量迁移验收

**Files:**
- Modify: `init_db.py`（如需）
- Create: `docs/operations/authz-migration-runbook.md`
- Test: `tests/test_migration_schema.py`
- Test: `tests/test_backfill_users.py`

**Interfaces:**
- Consumes: 迁移脚本、回填脚本、对账脚本。
- Produces: 可重复执行的迁移 runbook 与验收报告。

- [ ] Step 1: 验证 `sql/edu.sql` 全新建库后结构、种子、索引完整。
- [ ] Step 2: 验证存量库迁移：备份 → DDL → 种子 → 回填 → 对账。
- [ ] Step 3: 验证迁移失败可回滚；不留下半套表/绑定。
- [ ] Step 4: 验证迁移后现有 5 万用户 ID、业务数据不变。
- [ ] Step 5: 验证现有本人接口/公共接口回归通过。
- [ ] Step 6: 编写 runbook：执行顺序、耗时、批次、回滚、异常处理。

**Verification:** 新库/存量库结果一致；ID 与业务数据保留；runbook 可执行。

## Test Matrix

| 用例 | 前置 | 期望 |
| --- | --- | --- |
| MG-01 | 全新建库 | V2 表、索引、种子完整 |
| MG-02 | 存量库迁移 | 保留 `sys_user.id`、`staff_profile.id`、业务数据 |
| MG-03 | 10 个现有角色 | 按附录 C 映射；不重绑主岗位 |
| MG-04 | 机构/校区/部门负责人 | 补对应管理角色绑定 |
| MG-05 | 重复执行回填 | 无重复角色/绑定；对账差异为零 |
| MG-06 | 学员 | 无管理角色绑定 |
| MG-07 | 无档案用户 | 无管理绑定；账号保留 |
| MG-08 | 角色编码冲突 | 不重复创建；规范角色幂等 |
| MG-09 | 回填中断 | 可重试；无半套绑定 |
| MG-10 | 生成器 smoke/full | 均生成权限/角色/绑定 |
| MG-11 | 迁移后现有接口 | 本人/公共接口回归通过 |
| MG-12 | 对账异常 | 报告可定位机构/用户/角色 |

## Definition of Done

- V2 表结构、索引、扩展字段、种子数据落地。
- 新库初始化与存量迁移结果一致；5 万用户和业务数据保留。
- 10 个现有角色按附录 C 映射；负责人补管理角色。
- 回填幂等、可重试、有对账报告。
- 生成器 `smoke`/`full` 可生成权限/角色/绑定。
- 迁移 runbook 可执行；现有接口回归通过。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 5 万用户回填耗时 | 分批、索引、可重试、dry-run |
| 角色编码冲突/软删除唯一键 | 不重复创建；编码不可复用；对账检出 |
| 负责人主岗位与规范角色不一致 | 追加规范角色绑定；不重绑主岗位 |
| 迁移失败留下半套数据 | 版本化迁移、事务/可回滚、runbook |
| 新库与存量结构漂移 | 同一结构写入 `sql/edu.sql` 和迁移脚本；结构测试 |
| 生成器与回填逻辑重复 | 抽取共享规则模块；测试一致性 |
