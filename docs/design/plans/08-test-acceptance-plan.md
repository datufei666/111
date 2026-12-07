# 测试与验收模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 V2 权限体系建立跨模块测试策略、测试夹具、权限矩阵驱动测试、PRD AC-01~AC-27 验收自动化、性能测试、迁移回归和质量门禁，证明“新用户从创建起就受权限控制”且现有能力不回归。

**Architecture:** 扩展现有 `tests/conftest.py` 的 `TestClient`、`TransactionalConnection`、`SampleData`，新增权限/组织/多机构夹具；按模块建立测试目录；用表驱动的权限矩阵测试覆盖关键角色×接口组合；单独建立验收套件映射 PRD §13；性能测试使用固定数据集与 10,000 次判定；迁移测试在隔离库上执行。

**Tech Stack:** pytest、FastAPI TestClient、现有事务回滚夹具、MySQL；可选性能计时工具；CI 运行 `ruff`、`pyright`、`pytest`。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §7.1、§13、§11.2、§11.5）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写测试代码。

## Global Constraints

- 测试必须使用现有 `tests/conftest.py` 的事务回滚机制，避免污染数据库。
- 夹具至少覆盖：平台管理员、平台运营、机构管理员、校区负责人、部门负责人、普通员工、学员、多机构用户、停用用户、停用任职。
- 权限矩阵测试以 PRD §7.1 为唯一权威；预留权限点不可分配。
- 验收用例必须按“前置数据 → 请求 → 期望状态码/错误码 → 数据库/审计状态”断言，不能只断言 200/403。
- 现有测试必须全部通过；新增路由必须更新 `EXPECTED_ROUTES`。
- 性能测试使用 PRD §11.2 的数据集和 10,000 次判定口径；p95 ≤ 10ms（缓存命中）。
- 迁移测试必须验证保留现有 ID 和业务数据；回填幂等。
- 本阶段不写任何生产代码或测试代码；计划书只定义测试文件、用例、夹具和验收口径。

## Module Boundary

**负责：**

- 测试夹具设计：权限、角色、组织、多机构、停用状态。
- 权限矩阵驱动测试：角色×权限点×数据范围。
- PRD AC-01~AC-27 自动化验收套件。
- 现有接口回归测试。
- 性能测试方案与基准。
- 迁移/回填回归与对账断言。
- CI 质量门禁与验收报告模板。

**不负责：**

- 生产代码实现（各模块计划）。
- 测试数据生成器本身（迁移与回填模块负责生成器更新）。
- 部署/上线执行（交付与上线计划）。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 全部模块 | 被测接口、服务、错误码、审计 |
| 依赖 | 迁移与回填 | 测试库结构、种子、回填脚本、对账报告 |
| 依赖 | 现有 `tests/conftest.py` | TestClient、事务回滚、SampleData |
| 被消费 | 交付与上线 | 验收报告、质量门禁结果 |

## Review Focus

- 夹具必须能构造“同一用户多机构任职”“机构 A 管理员 + 机构 B 管理员”“最后管理员”“停用任职但仍是学员”等边界状态。
- 权限矩阵测试不能只测成功路径；必须覆盖越权、跨范围、预留权限点、内置角色保护。
- 验收断言必须检查数据库状态（绑定、主岗位、`yn`）和审计事件，不能只看 HTTP 状态。
- 性能测试必须区分缓存命中/未命中，并避免测试库冷启动影响。
- 迁移测试必须在独立库或可回滚事务中执行，不能破坏开发库。
- 现有测试的固定数据可能不足以覆盖多机构/多角色；需要新增夹具而非修改现有业务数据。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Modify | `tests/conftest.py` | 增加权限/组织/多机构夹具；保留现有 `SampleData` |
| Create | `tests/authz/__init__.py` | 鉴权测试包 |
| Create | `tests/authz/test_permission_matrix.py` | 角色×权限点矩阵 |
| Create | `tests/authz/test_data_scope.py` | 数据范围/节点并集 |
| Create | `tests/authz/test_institution_context.py` | 多机构上下文 |
| Create | `tests/test_acceptance_prd_v2.py` | AC-01~AC-27 验收套件 |
| Create | `tests/test_performance_authz.py` | 权限判定性能 |
| Create | `tests/test_migration_regression.py` | 迁移/回填回归 |
| Create | `tests/test_audit_acceptance.py` | 审计事件/原子性/脱敏 |
| Create | `docs/design/plans/08-test-acceptance-plan.md`（本文件） | 验收映射与报告模板 |
| Modify | `tests/test_api_route_coverage.py` | 新路由契约 |
| Create | `docs/operations/v2-acceptance-report.md` | 验收报告模板（实现阶段填写） |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `authz_fixtures` | 测试数据库 | 平台/机构/校区/部门/角色/用户夹具 | 可复用、事务回滚、幂等 |
| `make_platform_admin` | 可选机构 | 用户 ID + 平台角色绑定 | 平台管理员夹具 |
| `make_institution_admin` | 机构 ID、校区/部门可选 | 用户 ID + 机构管理员绑定 | 机构管理员夹具 |
| `make_staff` | 机构/校区/部门/角色 | 用户 ID + staff_profile + 角色绑定 | 普通员工夹具 |
| `make_learner` | 可选订单/报名 | 用户 ID + student_profile | 学员夹具 |
| `make_multi_institution_user` | 机构 A/B | 用户 ID + 两条任职 | 多机构夹具 |
| `make_last_admin` | 机构 ID | 唯一机构管理员 | 最后管理员保护夹具 |
| `assert_permission_matrix` | 角色、接口、期望 | 断言结果 | 表驱动矩阵测试 |
| `assert_audit_event` | 事件类型、目标、结果 | 断言结果 | 审计断言 |
| `measure_permission_p95` | 数据集、请求次数 | p95 毫秒 | 性能基准 |

## Test Layers

| 层 | 范围 | 工具 | 目标 |
| --- | --- | --- | --- |
| 单元测试 | evaluator、context、cache、validation | pytest | 纯逻辑正确性、边界 |
| 集成测试 | 路由 + 服务 + 数据库 + 审计 | TestClient + MySQL | 端到端行为、错误码、事务 |
| 契约测试 | 路由注册、响应结构 | `EXPECTED_ROUTES` | 路由无遗漏 |
| 回归测试 | 现有公共/本人接口 | 现有测试套件 | 行为不变 |
| 迁移测试 | DDL/种子/回填/对账 | 隔离库/事务 | 数据保留、幂等 |
| 性能测试 | 权限判定 | 固定数据集/计时 | p95 ≤ 10ms |
| 安全测试 | 伪造头、越权、脱敏 | 集成测试 | 信任边界、无泄露 |

## Tasks

### Task 1: 扩展测试夹具

**Files:**
- Modify: `tests/conftest.py`
- Create: `tests/authz/__init__.py`
- Test: `tests/authz/test_fixtures.py`

**Interfaces:**
- Produces: 平台管理员、平台运营、机构管理员、校区/部门负责人、普通员工、学员、多机构用户、停用用户/任职、最后管理员夹具。

- [ ] Step 1: 定义夹具数据模型：用户、档案、角色绑定、范围节点。
- [ ] Step 2: 实现平台管理员/平台运营夹具；平台运营无机构成员关系。
- [ ] Step 3: 实现机构管理员/校区负责人/部门负责人/普通员工夹具；支持不同校区/部门。
- [ ] Step 4: 实现学员、多机构用户、停用用户、停用任职夹具。
- [ ] Step 5: 确保所有夹具在事务回滚内创建，不污染数据库。
- [ ] Step 6: 编写夹具自检测试：角色、绑定、范围节点、主岗位一致。

**Verification:** 夹具可重复使用；事务回滚；多机构/停用状态可构造。

### Task 2: 权限矩阵驱动测试

**Files:**
- Create: `tests/authz/test_permission_matrix.py`
- Reference: PRD §7.1、§6.4、§6.5

**Interfaces:**
- Consumes: 夹具、权限核心、管理接口。
- Produces: 角色×权限点×范围矩阵测试；越权/预留/内置保护用例。

- [ ] Step 1: 把 PRD §7.1 矩阵转成表驱动用例：角色、权限点、期望允许/拒绝。
- [ ] Step 2: 覆盖平台管理员、平台运营、机构管理员、校区负责人、部门负责人、学员。
- [ ] Step 3: 覆盖越权分配、范围超集、预留权限点、内置角色保护、最后管理员保护。
- [ ] Step 4: 覆盖平台旁路与机构成员校验。
- [ ] Step 5: 断言 HTTP 状态码 + 错误码 + 数据库状态。
- [ ] Step 6: 提交矩阵测试与覆盖报告。

**Verification:** 矩阵关键单元格全覆盖；失败信息可定位角色/接口/范围。

### Task 3: 数据范围与机构上下文测试

**Files:**
- Create: `tests/authz/test_data_scope.py`
- Create: `tests/authz/test_institution_context.py`
- Reference: PRD §4.5、§4.6、§8.2、§10.8

**Interfaces:**
- Consumes: 多机构夹具、校区/部门夹具。
- Produces: 节点并集、机构边界、上下文缺失/冲突、平台旁路用例。

- [ ] Step 1: 校区 A+B 绑定：可访问 A∪B，不可访问 C。
- [ ] Step 2: 机构边界：机构 A 管理员不能访问机构 B。
- [ ] Step 3: 多机构用户无上下文：`INSTITUTION_CONTEXT_REQUIRED`。
- [ ] Step 4: 路径/请求头冲突：`INSTITUTION_CONTEXT_MISMATCH`。
- [ ] Step 5: 平台管理员无成员关系：平台旁路通过。
- [ ] Step 6: 停用任职：`MEMBERSHIP_DISABLED`；学员自助不受影响。

**Verification:** 节点并集正确；机构边界不可突破；上下文错误码正确。

### Task 4: PRD 验收用例 AC-01~AC-27

**Files:**
- Create: `tests/test_acceptance_prd_v2.py`
- Reference: PRD §13.1

**Interfaces:**
- Consumes: 全部夹具、管理接口、审计接口。
- Produces: 每个 AC 一个或多个自动化用例；验收报告数据。

- [ ] Step 1: 把 AC-01~AC-27 逐条映射到测试函数名称与断言。
- [ ] Step 2: 每条用例包含前置数据、请求、期望状态码/错误码、数据库/审计断言。
- [ ] Step 3: 覆盖全局停用 vs 机构任职停用、最后管理员、角色替换、权限目录裁剪、平台旁路。
- [ ] Step 4: 覆盖迁移/回填 AC-19（可在迁移测试中实现）。
- [ ] Step 5: 生成验收覆盖报告：AC 编号、测试名称、结果。
- [ ] Step 6: 提交验收套件与报告模板。

**Verification:** AC-01~AC-27 每条都有可执行测试或明确关联测试；无“只断言 200”的空洞用例。

### Task 5: 现有接口回归测试

**Files:**
- Modify: `tests/test_users_and_courses.py`
- Modify: `tests/test_orders_and_payments.py`
- Modify: `tests/test_learning_and_interactions.py`
- Modify: `tests/test_tickets.py`
- Modify: `tests/test_conversion.py`
- Create: `tests/test_api_compatibility.py`

**Interfaces:**
- Consumes: 现有测试套件、公共/本人接口。
- Produces: 行为不变回归证据；跨用户拒绝用例。

- [ ] Step 1: 运行现有测试，记录基线。
- [ ] Step 2: 增加公共接口无身份、合法身份、非法/停用身份用例。
- [ ] Step 3: 增加本人接口跨用户访问用例。
- [ ] Step 4: 增加机构任职停用学员的自助接口用例。
- [ ] Step 5: 增加系统回调签名用例。
- [ ] Step 6: 对比基线，确认无行为回归。

**Verification:** 现有测试通过；公共/本人接口行为与 PRD 附录 B 一致。

### Task 6: 性能测试

**Files:**
- Create: `tests/test_performance_authz.py`
- Create: `docs/operations/authz-performance-baseline.md`

**Interfaces:**
- Consumes: 权限核心；固定数据集。
- Produces: p95 指标、缓存命中/未命中对比、性能基线。

- [ ] Step 1: 构造 1,000 用户、20 角色、200 权限点的数据集。
- [ ] Step 2: 预热缓存，执行 10,000 次权限判定，统计 p95。
- [ ] Step 3: 对比缓存未命中/回源路径。
- [ ] Step 4: 记录数据集、硬件/环境、结果、是否达标（≤10ms 命中、≤50ms 回源）。
- [ ] Step 5: 如不达标，输出瓶颈分析（查询次数、索引、缓存）。
- [ ] Step 6: 提交性能基线文档。

**Verification:** 性能口径可复现；结果记录完整；不达标有分析。

### Task 7: 迁移/回填回归

**Files:**
- Create: `tests/test_migration_regression.py`
- Reference: 迁移与回填计划

**Interfaces:**
- Consumes: `sql/edu.sql`、迁移脚本、回填脚本、对账脚本。
- Produces: 新库/存量库一致性、ID/业务数据保留、幂等断言。

- [ ] Step 1: 在隔离库执行全新建库，校验表/索引/种子。
- [ ] Step 2: 在存量库快照执行迁移+回填，校验 ID/业务数据保留。
- [ ] Step 3: 重复执行回填，校验绑定数/角色数无变化。
- [ ] Step 4: 校验 10 个现有角色映射、负责人管理角色、学员无管理绑定。
- [ ] Step 5: 校验对账报告无未解释异常。
- [ ] Step 6: 迁移后运行现有接口回归。

**Verification:** 新库/存量库一致；幂等；5 万用户数据保留；回归通过。

### Task 8: CI 质量门禁与验收报告

**Files:**
- Modify: `pyproject.toml`（如需测试配置）
- Create: `docs/operations/v2-acceptance-report.md`
- Create: `docs/operations/v2-quality-gates.md`

**Interfaces:**
- Consumes: 全部测试、lint、类型检查。
- Produces: 质量门禁清单、验收报告模板、发布前检查表。

- [ ] Step 1: 定义门禁：`ruff check`、`pyright`、`pytest`、路由契约、迁移测试、性能基准。
- [ ] Step 2: 定义验收报告字段：AC 编号、结果、证据、未通过项、风险。
- [ ] Step 3: 定义发布前检查表：迁移已执行、回填对账、权限矩阵通过、信任边界验证。
- [ ] Step 4: 定义失败处理：阻断发布、回滚、补测。
- [ ] Step 5: 提交验收报告模板与质量门禁文档。

**Verification:** 门禁可执行；报告模板覆盖 AC-01~AC-27；发布前检查表完整。

## Test Matrix (Acceptance Mapping)

| AC | 测试重点 | 所属测试文件 |
| --- | --- | --- |
| AC-01 | 平台管理员创建机构管理员 | `test_acceptance_prd_v2.py` |
| AC-02 | 机构管理员创建教师；教师管理接口 403 | `test_acceptance_prd_v2.py` |
| AC-03 | 校区负责人只看本校区 | `test_acceptance_prd_v2.py` |
| AC-04 | 部门负责人只看本部门 | `test_acceptance_prd_v2.py` |
| AC-05 | 机构 A 管理员查机构 B 用户 403 | `test_acceptance_prd_v2.py` |
| AC-06 | 机构管理员分配平台角色 403 | `test_acceptance_prd_v2.py` |
| AC-07 | 校区负责人分配机构范围 403 | `test_acceptance_prd_v2.py` |
| AC-08 | 学员管理接口 403；自助正常 | `test_acceptance_prd_v2.py` |
| AC-09 | 全局停用/机构任职停用 | `test_acceptance_prd_v2.py` |
| AC-10 | 停用自己 403 | `test_acceptance_prd_v2.py` |
| AC-11 | 最后管理员保护 | `test_acceptance_prd_v2.py` |
| AC-12 | 自定义角色创建/分配 | `test_acceptance_prd_v2.py` |
| AC-13 | 角色占用/内置保护 | `test_acceptance_prd_v2.py` |
| AC-14 | 审计查询与范围 | `test_audit_acceptance.py` |
| AC-15 | 公共接口不变 | `test_api_compatibility.py` |
| AC-16 | 本人接口归属不变 | `test_api_compatibility.py` |
| AC-17 | 多机构上下文 | `test_institution_context.py` |
| AC-18 | 撤角同步失效/60 秒窗口 | `tests/authz/test_cache.py` |
| AC-19 | 存量回填 | `test_migration_regression.py` |
| AC-20 | 信任边界 | `test_security_events.py` |
| AC-21 | 权限目录裁剪 | `tests/test_permission_catalog.py` |
| AC-22 | 角色替换/主岗位 | `test_acceptance_prd_v2.py` |
| AC-23 | 平台旁路创建员工 | `test_acceptance_prd_v2.py` |
| AC-24 | 创建机构管理员 | `test_acceptance_prd_v2.py` |
| AC-25 | 重复手机号 | `test_acceptance_prd_v2.py` |
| AC-26 | 校区负责人创建员工 | `test_acceptance_prd_v2.py` |
| AC-27 | 平台运营只读 | `test_acceptance_prd_v2.py` |

## Definition of Done

- 测试夹具有多机构、停用、最后管理员等边界状态。
- 权限矩阵、数据范围、机构上下文测试覆盖关键组合。
- AC-01~AC-27 每条有可执行测试或明确关联测试。
- 现有接口回归通过；公共/本人接口行为不变。
- 性能测试有可复现基线；迁移回归验证幂等和数据保留。
- CI 门禁与验收报告模板可执行。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 夹具与现有 SampleData 冲突 | 新增夹具，不改现有业务数据；事务回滚 |
| 测试库数据不足 | 夹具显式创建必要组织/角色/绑定 |
| 性能测试受环境影响 | 记录环境、预热、固定数据集 |
| 迁移测试破坏开发库 | 隔离库/快照/事务；不直接跑生产库 |
| 验收用例只断言状态码 | 强制断言数据库/审计状态 |
| AC-19 依赖迁移脚本 | 迁移模块先完成；测试在其后 |
