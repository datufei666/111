# 现有接口兼容与授权加固模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不破坏现有公共课程接口和本人自助接口的前提下，完成现有接口的归属校验审计、统一身份/错误码过渡、路由契约更新和回归测试，确保 V2 的鉴权改造不产生行为回归或数据泄露。

**Architecture:** 不新增业务接口；在 `app/dependencies.py`、`app/routers/*`、`tests/test_api_route_coverage.py` 范围内做兼容性改造。新增“现有接口授权审计清单”作为实现约束：公共接口保持公开，本人接口保持本人语义，管理接口走新模块。错误码采用过渡策略，旧码在新接口中不再使用。

**Tech Stack:** Python 3.12、FastAPI、PyMySQL、pytest；沿用现有 `{code,message,data}`、`pageNo/pageSize`。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §1.1、§4.7、§7.3、§8.4、§12、附录 B、Q7）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写代码和测试。

## Global Constraints

- 公共课程接口不传 `X-User-Id` 仍可访问；传合法用户时保留个人关联信息。
- 本人自助接口保持“资源属于当前用户”的语义，不因角色不同而放宽。
- 管理端使用 V2 新增接口，不把现有 `/orders`、`/refund-requests`、`/service-tickets` 改成管理员全量接口。
- 现有测试中“缺少 `X-User-Id` 返回 401”的行为保持。
- 旧错误码 `USER_NOT_FOUND_OR_DISABLED` 设过渡期；新接口使用 PRD §12 新错误码。
- 现有路由契约测试 `EXPECTED_ROUTES` 必须与注册路由完全一致。
- 不改变金额、时间、分页约定。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- 现有接口分类：公共、本人自助、系统回调。
- 现有归属校验函数覆盖审计：订单、支付、退款、学习中心、课次/视频/作业/考试、工单、评价、购物车、收藏、优惠券。
- 统一身份依赖接入：保留 `get_current_user_id` / `get_optional_current_user_id`，新增鉴权依赖按需接入。
- 错误码过渡：停用用户 403 `ACCOUNT_DISABLED`、机构任职停用 `MEMBERSHIP_DISABLED`、旧码兼容策略。
- 路由契约测试更新。
- 回归测试与行为变更说明。

**不负责：**

- 用户/角色/审计管理接口（其他模块）。
- 权限判定核心（权限核心）。
- 业务管理接口（V2 不做）。
- 现有业务逻辑重构。
- 数据迁移（迁移与回填）。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 权限核心 | 统一身份依赖、错误码、机构上下文（仅管理接口） |
| 依赖 | 审计与安全 | 拒绝事件、401/403 策略 |
| 依赖 | 用户生命周期 | 停用后的身份解析行为 |
| 被消费 | 测试与验收 | 现有接口回归、路由契约、错误码兼容 |

## Review Focus

- 公共课程接口在无 `X-User-Id`、非法 `X-User-Id`、停用用户三种情况下行为必须明确；不能因鉴权改造意外要求登录。
- 本人接口的资源归属校验不能被角色权限绕过；管理员也不能通过现有本人接口读取他人数据。
- 停用用户与机构任职停用的错误码不能混淆；学员被机构任职停用后仍可访问本人自助。
- 旧错误码过渡不能无限期保留；需要明确兼容窗口和测试更新点。
- 新增路由必须全部登记到 `EXPECTED_ROUTES`；遗漏会被契约测试捕获。
- 现有 `ensure_order_owned`、`ensure_ticket_owned`、`ensure_cohort_rel`、`ensure_session_access` 等归属校验必须逐条核对，不能假设已覆盖全部接口。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `docs/design/plans/07-existing-api-hardening-plan.md`（本文件） | 兼容策略与审计清单 |
| Modify | `app/dependencies.py` | 保留旧身份依赖；新增/转接统一鉴权依赖 |
| Modify | `app/errors.py` | 如需错误码映射帮助，仅复用现有结构 |
| Modify | `app/routers/*.py` | 按审计清单补齐归属校验/统一依赖；不改变成功响应 |
| Modify | `tests/test_api_route_coverage.py` | 更新 `EXPECTED_ROUTES` |
| Test | `tests/test_api_compatibility.py` | 公共/本人/系统接口行为回归 |
| Test | `tests/test_users_and_courses.py` | 现有用户/课程测试回归 |
| Test | `tests/test_orders_and_payments.py` | 订单/支付/退款归属回归 |
| Test | `tests/test_learning_and_interactions.py` | 学习/互动归属回归 |
| Test | `tests/test_tickets.py` | 工单归属回归 |
| Test | `tests/test_conversion.py` | 转化/优惠券/购物车回归 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `get_current_user_id` | `X-User-Id` | `int` | 保持现有行为；缺失/非法 401；不存在/停用过渡期兼容 |
| `get_optional_current_user_id` | `X-User-Id` 可选 | `int \| None` | 公共接口保持可选；传入时校验 |
| `get_authenticated_user` | `X-User-Id` | `AuthUser` | 新管理接口使用；区分 401/403 |
| `require_owned_resource` | 当前用户、资源类型、资源 ID | 资源或错误 | 本人接口统一归属校验；不因角色放宽 |
| `map_legacy_error` | 旧错误码/新错误码 | 对外错误码 | 过渡期兼容策略；新接口不使用旧码 |
| `classify_endpoint` | 方法、路径 | `public` / `self` / `system` | 现有接口分类清单；用于回归测试 |

## Tasks

### Task 1: 建立现有接口分类与归属校验清单

**Files:**
- Create: `docs/design/plans/07-existing-api-hardening-plan.md`（本文件补充清单）
- Reference: PRD 附录 B

**Interfaces:**
- Produces: 每个现有接口的分类、当前归属校验函数、缺口、回归用例。

- [ ] Step 1: 列出全部现有路由（来自 `tests/test_api_route_coverage.py`），按公共/本人/系统分类。
- [ ] Step 2: 为每个本人接口标注现有归属校验函数或缺失。
- [ ] Step 3: 标注公共接口的可选 `X-User-Id` 行为。
- [ ] Step 4: 标注系统回调的签名校验。
- [ ] Step 5: 输出缺口清单，作为后续任务输入。
- [ ] Step 6: 提交清单与回归测试映射。

**Verification:** 清单覆盖所有现有路由；每个本人接口有归属校验结论；缺口可追踪。

### Task 2: 统一身份依赖与错误码过渡

**Files:**
- Modify: `app/dependencies.py`
- Modify: `app/errors.py`
- Test: `tests/test_api_compatibility.py`

**Interfaces:**
- Consumes: 权限核心 `get_authenticated_user`。
- Produces: 旧依赖兼容、新依赖接入、错误码映射。

- [ ] Step 1: 保留 `get_current_user_id` 现有行为，避免破坏现有路由。
- [ ] Step 2: 新管理接口使用 `get_authenticated_user` / `get_auth_context`，区分 401/403。
- [ ] Step 3: 定义旧 `USER_NOT_FOUND_OR_DISABLED` 的过渡策略：现有本人接口保留，新接口使用新码。
- [ ] Step 4: 全局停用返回 403 `ACCOUNT_DISABLED`；机构任职停用返回 403 `MEMBERSHIP_DISABLED`。
- [ ] Step 5: 更新文档，明确兼容窗口和移除条件。
- [ ] Step 6: 编写测试：缺失头 401、非法头 401、停用 403、旧码兼容。

**Verification:** 现有测试行为不变；新接口错误码正确；过渡策略有文档。

### Task 3: 审计并补齐本人接口归属校验

**Files:**
- Modify: `app/routers/orders.py`、`payments.py`、`tickets.py`、`study.py`、`enrollments.py`、`cart.py`、`favorites.py`、`coupons.py`、`consultations.py`、`interactions.py`（按清单）
- Test: `tests/test_api_compatibility.py`
- Test: `tests/test_orders_and_payments.py`
- Test: `tests/test_learning_and_interactions.py`
- Test: `tests/test_tickets.py`
- Test: `tests/test_conversion.py`

**Interfaces:**
- Consumes: `require_owned_resource` / 现有 `ensure_*` 函数。
- Produces: 每个本人接口的归属校验覆盖。

- [ ] Step 1: 逐接口核对现有 `ensure_order_owned`、`ensure_ticket_owned`、`ensure_cohort_rel`、`ensure_session_access` 等覆盖。
- [ ] Step 2: 补齐缺失的归属校验；不改变成功响应结构。
- [ ] Step 3: 确保管理员角色不能通过本人接口读取他人数据。
- [ ] Step 4: 确保机构任职停用不影响学员本人自助。
- [ ] Step 5: 编写跨用户访问测试：订单、支付、退款、工单、学习、购物车、收藏、优惠券、咨询、评价。
- [ ] Step 6: 提交逐接口测试矩阵。

**Verification:** 每个本人接口都有跨用户拒绝用例；成功响应不变；管理员不能绕过。

### Task 4: 公共接口行为回归

**Files:**
- Test: `tests/test_api_compatibility.py`
- Test: `tests/test_users_and_courses.py`

**Interfaces:**
- Consumes: 公共课程接口、可选身份依赖。
- Produces: 公共接口行为回归用例。

- [ ] Step 1: 无 `X-User-Id` 访问课程列表/详情/班次/评价列表，保持 200。
- [ ] Step 2: 传合法 `X-User-Id` 时保留 `myEnrollment(s)` 个人关联信息。
- [ ] Step 3: 传非法/停用用户时行为明确：可选接口不因身份失败而阻断公共数据，或按 PRD 约定返回 401/403；需在清单中固化。
- [ ] Step 4: 验证分页、金额、时间格式不变。
- [ ] Step 5: 编写回归测试并更新文档。

**Verification:** 公共接口无需登录；个人关联信息保留；非法/停用行为与约定一致。

### Task 5: 更新路由契约与回归测试

**Files:**
- Modify: `tests/test_api_route_coverage.py`
- Create: `tests/test_api_compatibility.py`
- Test: 现有全部测试

**Interfaces:**
- Consumes: `app.main.app` 注册路由。
- Produces: `EXPECTED_ROUTES` 与注册路由一致；回归测试通过。

- [ ] Step 1: 把 V2 新增路由加入 `EXPECTED_ROUTES`。
- [ ] Step 2: 运行路由契约测试，确认无遗漏/多余。
- [ ] Step 3: 运行现有全部测试。
- [ ] Step 4: 记录行为变更（如有）与兼容窗口。
- [ ] Step 5: 提交测试与文档变更。

**Verification:** 路由契约完全一致；现有测试全部通过；行为变更可追溯。

## Test Matrix

| 用例 | 前置 | 请求 | 期望 |
| --- | --- | --- | --- |
| EC-01 | 无 `X-User-Id` | GET `/series` | 200；公共数据 |
| EC-02 | 合法用户 | GET `/series` | 200；含个人关联信息 |
| EC-03 | 非法 `X-User-Id` | GET `/me` | 401 `INVALID_USER_ID` |
| EC-04 | 停用用户 | GET `/me` | 403 `ACCOUNT_DISABLED`（或过渡旧码） |
| EC-05 | 学员 A | GET 学员 B 订单详情 | 403/404，不返回数据 |
| EC-06 | 管理员 | GET 学员 B 订单详情 | 403/404（本人接口不放宽） |
| EC-07 | 学员 A | 提交学员 B 的退款/工单 | 403/404 |
| EC-08 | 机构任职停用学员 | GET `/me/learning-summary` | 200（本人自助不受影响） |
| EC-09 | 系统回调 | 错误签名 | 401/403 |
| EC-10 | 路由契约 | 注册路由 | 与 `EXPECTED_ROUTES` 完全一致 |

## Definition of Done

- 现有接口分类与归属校验清单完成。
- 本人接口逐条有跨用户拒绝测试；公共接口行为不变。
- 身份依赖与错误码过渡策略落地并有文档。
- 新路由全部登记到 `EXPECTED_ROUTES`。
- 现有测试全部通过；行为变更可追溯。
- 不新增业务管理接口；不改变成功响应结构。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 现有归属校验覆盖不全 | 逐接口清单 + 跨用户测试；不假设已覆盖 |
| 公共接口被误要求登录 | 可选身份依赖保持；回归测试 |
| 旧错误码移除破坏客户端 | 过渡期保留；新接口新码；文档化 |
| 管理员通过本人接口越权 | 本人接口不放宽；管理端另开接口 |
| 路由契约遗漏 | `EXPECTED_ROUTES` 强制一致 |
| 机构任职停用误伤学员自助 | 只停机构角色绑定；本人接口仅看全局账号状态 |
