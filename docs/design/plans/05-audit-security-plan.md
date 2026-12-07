# 审计与安全模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可追溯、不可篡改的权限审计体系，覆盖用户创建、角色变更、停用、拒绝事件；同时落地信任边界、敏感数据脱敏、安全指标和管理接口限流要求。

**Architecture:** 新增 `app/services/audit_service.py` 承载审计写入与查询，新增 `app/routers/audit_logs.py` 暴露审计查询接口，新增 `app/observability/` 承载指标与安全日志。审计写入分为“敏感操作原子写入”和“拒绝事件 best-effort 写入”；所有模块通过统一接口上报事件，不直接拼 SQL。

**Tech Stack:** Python 3.12、FastAPI、PyMySQL、pytest；沿用现有 `{code,message,data}`、`pageNo/pageSize`、Asia/Shanghai 时间语义。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §1.6、§4.7、§8.3.5、§11.1、§11.3、§11.4、§12）

**Plan Scope:** 本文件只写计划与契约，不包含代码；实现阶段按任务描述编写代码和测试。

## Global Constraints

- `X-User-Id` 由受信网关注入；API 不直接对外；直连不可达。
- 401 只记安全指标/安全日志，不写业务审计；有合法身份的 403 写审计。
- 敏感操作（创建/停用/撤角/角色停用删除）审计写入与业务写入保持原子性；审计失败则业务回滚。
- 拒绝事件审计可 best-effort，但必须有指标/日志兜底。
- 审计日志只追加，不提供修改/删除接口；保留期按部署配置，至少 180 天。
- 手机号/邮箱在列表与审计中按权限脱敏；日志不记录完整敏感信息。
- 管理接口支持可配置速率限制；超限返回 429。
- 本阶段不写任何生产代码或测试代码；计划书只定义文件、接口、任务、用例和验收口径。

## Module Boundary

**负责：**

- `sys_audit_log` 表结构需求、审计事件模型、审计写入策略。
- `GET /api/v1/audit-logs`、`GET /api/v1/audit-logs/{audit_id}`。
- 审计查询的数据范围裁剪：平台/机构/校区。
- 401/403 安全事件策略、拒绝事件采样/限流。
- 敏感数据脱敏。
- 管理接口速率限制。
- 信任边界验证：网关剥离外部 `X-User-Id`、直连不可达。
- 指标与告警：401/403、审计失败、最后管理员保护触发、跨机构访问尝试。

**不负责：**

- 用户/角色/权限业务逻辑（用户生命周期、角色与权限管理）。
- 权限判定核心（权限核心模块）。
- 数据库迁移执行（迁移与回填模块，但审计表结构由其落地）。
- 网关本身的部署实现（交付与上线模块提供配置，运维执行）。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 迁移与回填 | `sys_audit_log` 表结构与索引 |
| 依赖 | 权限核心 | 操作者上下文、范围节点、错误码 |
| 被消费 | 用户生命周期 | 创建/更新/停用/角色替换审计 |
| 被消费 | 角色与权限管理 | 角色创建/修改/停用/删除/权限变更审计 |
| 被消费 | 组织与上下文 | 组织校验失败拒绝事件 |
| 被消费 | 测试与验收 | 审计查询、原子性、脱敏、限流用例 |

## Review Focus

- 敏感操作审计写入失败时，业务必须回滚；不能出现“操作成功但无审计”。
- 拒绝事件不能无限写入；同一用户/IP 高频 401/403 要采样或限流，避免刷爆审计表。
- 机构管理员查询审计时只能看本机构；校区负责人只能看本校区；平台角色可看全部。
- 审计详情不能泄露完整手机号/邮箱；按 `user:sensitive:read` 决定是否脱敏。
- 审计日志不能提供更新/删除接口；数据库层也要只追加。
- 直连应用伪造 `X-User-Id` 必须被网络/网关阻断；应用层不能把明文头当认证。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `app/services/audit_service.py` | 审计事件写入、查询、脱敏、范围裁剪 |
| Create | `app/services/audit_events.py` | 事件类型、动作常量、结果常量、字段模型 |
| Create | `app/routers/audit_logs.py` | 审计日志查询接口 |
| Create | `app/observability/__init__.py` | 指标/安全日志包入口 |
| Create | `app/observability/metrics.py` | 401/403、审计失败、缓存命中、最后管理员保护指标 |
| Create | `app/observability/security_log.py` | 安全日志（不含敏感数据） |
| Create | `app/middleware/rate_limit.py` | 管理接口速率限制（可配置） |
| Modify | `app/main.py` | 注册审计路由、限流中间件；保持异常处理 |
| Modify | `tests/test_api_route_coverage.py` | 增加审计路由 |
| Test | `tests/test_audit_logs.py` | 写入、查询、范围裁剪、脱敏 |
| Test | `tests/test_audit_atomicity.py` | 敏感操作审计失败回滚 |
| Test | `tests/test_rate_limit.py` | 管理接口限流、429 |
| Test | `tests/test_security_events.py` | 401 不写业务审计、403 写审计、采样 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `write_audit` | `AuditEvent`、事务连接、原子标志 | 无或抛出错误 | 敏感操作原子写入；拒绝事件 best-effort |
| `build_audit_event` | 操作者、动作、资源类型、资源 ID、机构/校区/部门、目标用户、结果、错误码、请求 ID、详情 | `AuditEvent` | 统一事件结构；详情脱敏 |
| `list_audit_logs` | 操作者上下文、过滤条件、分页 | 审计分页列表 | 按范围节点裁剪；平台角色可看全部 |
| `get_audit_detail` | 操作者上下文、`audit_id` | 审计详情 | 范围校验；脱敏 |
| `mask_sensitive_value` | 值、操作者上下文、字段类型 | 脱敏值 | 无 `user:sensitive:read` 时手机号/邮箱脱敏 |
| `record_auth_failure` | 请求 ID、IP、原因码 | 无 | 只写安全指标/日志，不写业务审计 |
| `record_permission_denied` | 操作者、请求、错误码 | 无 | 写审计；高频采样/限流 |
| `rate_limit` | 管理接口标识、用户/IP | 允许或 429 | 可配置阈值；只作用于管理接口 |
| `verify_trust_boundary` | 部署配置/网关头 | 通过/告警 | 检查网关注入头、直连不可达 |

## Data Model (Logical)

| 表/实体 | 关键字段 | 说明 |
| --- | --- | --- |
| `sys_audit_log` | `id`、`occurred_at`、`operator_user_id`、`action`、`resource_type`、`resource_id`、`institution_id`、`campus_id`、`dept_id`、`target_user_id`、`result`、`error_code`、`request_id`、`ip`、`user_agent`、`detail_json`、`created_at` | 只追加；索引按时间、操作者、机构、动作、目标用户 |
| 指标 | `auth_failures_total`、`permission_denied_total`、`audit_write_failures_total`、`last_admin_protected_total`、`cross_institution_attempts_total`、`permission_cache_hit_ratio` | 按错误码/机构/接口维度 |
| 安全日志 | 时间、请求 ID、用户 ID（可空）、IP、错误码、路径 | 不含敏感业务数据 |

## Tasks

### Task 1: 定义审计事件模型与事件目录

**Files:**
- Create: `app/services/audit_events.py`
- Reference: PRD §4.7、§11.4

**Interfaces:**
- Produces: 事件类型常量、动作常量、结果常量、字段模型；供用户/角色/组织模块引用。

- [ ] Step 1: 定义事件类型：`USER_CREATED`、`USER_UPDATED`、`USER_DISABLED`、`USER_ENABLED`、`USER_ROLE_GRANTED`、`USER_ROLE_REVOKED`、`ROLE_CREATED`、`ROLE_UPDATED`、`ROLE_DELETED`、`ROLE_PERMISSIONS_UPDATED`、`PERMISSION_DENIED`、`DATA_SCOPE_DENIED`、`INSTITUTION_CONTEXT_ERROR`、`LAST_ADMIN_PROTECTED`。
- [ ] Step 2: 定义结果：`success`、`denied`、`error`。
- [ ] Step 3: 定义必填字段：操作者、动作、资源类型、资源 ID、机构/校区/部门、目标用户、结果、请求 ID、时间。
- [ ] Step 4: 定义详情字段的脱敏规则与禁用字段（密码/Token 不存在；手机号/邮箱按权限）。
- [ ] Step 5: 提交事件目录与测试用例表。

**Verification:** 事件类型覆盖 PRD §11.4 与验收 AC-14；字段足以按机构/校区/用户/动作查询。

### Task 2: 实现审计写入与原子性策略

**Files:**
- Create: `app/services/audit_service.py`（写入部分）
- Test: `tests/test_audit_atomicity.py`

**Interfaces:**
- Consumes: `db_cursor` 事务；`AuditEvent`。
- Produces: `write_audit`、`build_audit_event`。

- [ ] Step 1: 敏感操作使用同一事务写入业务数据与审计；审计失败抛出错误并回滚。
- [ ] Step 2: 拒绝事件使用 best-effort 写入；失败只增加指标/安全日志，不影响原请求响应。
- [ ] Step 3: 统一填充 `request_id`、IP、用户代理；缺失请求 ID 时由服务端生成并回传响应头。
- [ ] Step 4: 详情 JSON 脱敏；不记录完整手机号/邮箱。
- [ ] Step 5: 编写测试：审计失败回滚、拒绝事件失败不影响响应、脱敏、请求 ID 串联。

**Verification:** 敏感操作无审计则业务不提交；拒绝事件失败可观测；详情无敏感明文。

### Task 3: 实现审计查询与范围裁剪

**Files:**
- Modify: `app/services/audit_service.py`（查询部分）
- Create: `app/routers/audit_logs.py`
- Test: `tests/test_audit_logs.py`

**Interfaces:**
- Consumes: `require_permission("audit:log:read")`；操作者范围节点。
- Produces: `GET /api/v1/audit-logs`、`GET /api/v1/audit-logs/{audit_id}`。

- [ ] Step 1: 支持过滤：操作者、动作、资源类型、目标用户、机构、结果、时间范围、分页。
- [ ] Step 2: 平台角色可查全部；机构管理员按机构；校区负责人按校区；越界 403 `DATA_SCOPE_DENIED`。
- [ ] Step 3: `institutionId` 查询参数是过滤器，不是上下文；必须落在调用者范围集合内。
- [ ] Step 4: 审计详情按范围校验；不存在/越界不泄露。
- [ ] Step 5: 返回字段脱敏；不提供修改/删除接口。
- [ ] Step 6: 编写测试：平台全量、机构裁剪、校区裁剪、过滤、脱敏、越界 403。

**Verification:** 机构管理员只看本机构；校区负责人只看本校区；平台运营只读全部；审计无写接口。

### Task 4: 实现 401/403 安全事件与限流

**Files:**
- Create: `app/observability/security_log.py`
- Create: `app/observability/metrics.py`
- Create: `app/middleware/rate_limit.py`
- Modify: `app/main.py`
- Test: `tests/test_security_events.py`
- Test: `tests/test_rate_limit.py`

**Interfaces:**
- Consumes: 请求 ID、IP、用户 ID、错误码、路径。
- Produces: `record_auth_failure`、`record_permission_denied`、指标、限流中间件。

- [ ] Step 1: 401 只记安全指标/日志，不写业务审计；记录原因码与路径。
- [ ] Step 2: 有合法身份的 403 写审计；高频拒绝按用户/IP 采样或限流。
- [ ] Step 3: 管理接口限流：可配置阈值；超限 429；不影响公共/本人接口。
- [ ] Step 4: 指标：401/403 次数、按错误码、审计失败、最后管理员保护、跨机构尝试。
- [ ] Step 5: 编写测试：401 不写审计、403 写审计、限流 429、公共接口不受影响。

**Verification:** 401 不产生业务审计；403 有审计；限流只作用于管理接口；指标可观测。

### Task 5: 实现敏感数据脱敏

**Files:**
- Modify: `app/services/audit_service.py`
- Create: `app/services/masking.py`
- Test: `tests/test_audit_logs.py`

**Interfaces:**
- Consumes: 操作者权限 `user:sensitive:read`。
- Produces: `mask_sensitive_value`、`mask_user_payload`。

- [ ] Step 1: 手机号脱敏规则：保留前 3 后 4，中间掩码；邮箱保留首字符与域名。
- [ ] Step 2: 平台管理员/机构管理员有 `user:sensitive:read` 时可看完整；其他角色脱敏。
- [ ] Step 3: 审计详情、用户列表、错误消息统一使用脱敏函数。
- [ ] Step 4: 日志与指标不记录完整敏感值。
- [ ] Step 5: 编写测试：有权限/无权限、手机号/邮箱、审计详情、列表。

**Verification:** 无权限角色看不到完整手机号/邮箱；平台/机构管理员按权限可见；日志无明文。

### Task 6: 实现信任边界验证与安全配置

**Files:**
- Create: `docs/design/plans/05-audit-security-plan.md`（本文件记录要求）
- Modify: `docker/docker-compose.yaml`（仅部署配置，不写代码）
- Create: `docs/operations/trust-boundary.md`（运维配置说明）
- Test: `tests/test_security_events.py`

**Interfaces:**
- Consumes: 网关配置、应用配置。
- Produces: 信任边界检查清单、部署验证步骤。

- [ ] Step 1: 明确网关必须剥离外部 `X-User-Id` 并注入规范身份。
- [ ] Step 2: 明确应用只监听内网/受信网络；直连端口不对公网开放。
- [ ] Step 3: 定义应用与网关的服务间认证（mTLS 或共享密钥）。
- [ ] Step 4: 定义直连/伪造头的验证步骤与告警。
- [ ] Step 5: 编写验收用例：非受信网络直连不可达；伪造头被阻断；安全日志记录。

**Verification:** 直连不可达；网关注入头生效；伪造头不能提权；部署文档可执行。

## Test Matrix

| 用例 | 前置 | 期望 |
| --- | --- | --- |
| AS-01 | 创建用户成功 | 审计 `USER_CREATED` + `USER_ROLE_GRANTED` |
| AS-02 | 审计写入失败 | 业务回滚，用户未创建 |
| AS-03 | 拒绝事件写入失败 | 原 403 响应正常，指标/日志记录 |
| AS-04 | 机构管理员查审计 | 只返回本机构 |
| AS-05 | 校区负责人查审计 | 只返回本校区 |
| AS-06 | 平台运营查审计 | 全部只读 |
| AS-07 | 审计详情含手机号 | 无权限时脱敏 |
| AS-08 | 401 高频请求 | 不写业务审计；安全指标/日志；限流 |
| AS-09 | 403 合法用户 | 写审计；高频采样/限流 |
| AS-10 | 管理接口超限 | 429；公共/本人接口不受影响 |
| AS-11 | 直连伪造 `X-User-Id` | 连接不可达/被网关阻断；不能提权 |
| AS-12 | 审计日志更新/删除请求 | 路由不存在或 405；数据库只追加 |

## Definition of Done

- 审计事件目录、写入策略、查询接口、范围裁剪、脱敏全部可用。
- 敏感操作审计原子性、拒绝事件 best-effort、401/403 策略有测试。
- 管理接口限流与指标可观测。
- 信任边界部署要求文档化并有验证用例。
- 新路由加入 `EXPECTED_ROUTES`；现有测试通过。
- 不实现审计修改/删除接口；不记录敏感明文。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 审计表增长快 | 保留期、归档、索引、拒绝事件采样 |
| 审计写失败影响业务 | 敏感操作原子回滚；拒绝事件 best-effort |
| 机构/校区审计范围复杂 | 写入时记录机构/校区/部门；查询按范围节点 |
| 网关配置缺失导致伪造头 | 部署检查清单；直连不可达验证；Q1 确认 |
| 限流误伤管理端 | 可配置阈值；只作用于管理接口；监控 429 |
| 脱敏遗漏 | 统一脱敏函数；测试覆盖列表/详情/日志 |
