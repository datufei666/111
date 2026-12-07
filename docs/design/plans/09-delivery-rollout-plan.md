# 交付与上线模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 V2 权限体系安全地上线：明确部署拓扑与信任边界，设计功能开关、分阶段发布、监控告警、回滚方案和迁移 runbook，确保现有接口不中断、存量数据可回滚。

**Architecture:** 采用“先迁移、再影子、后强制”的分阶段发布。应用侧通过配置开关控制鉴权强制、审计模式、限流；网关侧完成身份注入和外部头剥离。上线顺序：数据库迁移与回填 → 应用部署（鉴权观察模式）→ 低风险机构灰度 → 全量强制 → 持续监控。任何阶段失败可回滚到上一阶段，数据迁移保留备份与幂等重试。

**Tech Stack:** 现有 FastAPI 应用、MySQL、Docker Compose、受信网关/内网；配置通过环境变量；监控使用现有日志/指标体系。

**Spec:** `docs/prd/PROJECT_PRD_V2.md`（重点 §1.6、§11、§14、§15）

**Plan Scope:** 本文件只写计划与运维契约，不包含代码；实现阶段按任务描述准备配置、脚本和 runbook。

## Global Constraints

- V2 的前提是受信网关注入 `X-User-Id`；应用不直接对公网暴露。
- 上线必须先完成数据库迁移与回填，再启用鉴权强制。
- 回填与迁移必须可重试、可回滚；保留迁移前备份。
- 现有公共课程接口和本人自助接口在发布过程中不能被阻断。
- 功能开关必须可独立控制：鉴权强制、审计模式、限流、回填状态。
- 任何阶段出现跨机构越权、审计失败、最后管理员保护异常，立即停止发布并回滚。
- 本阶段不写任何生产代码或测试代码；计划书只定义配置、步骤、检查表和验收口径。

## Module Boundary

**负责：**

- 部署拓扑与信任边界配置。
- 功能开关清单与默认值。
- 分阶段发布计划与准入/退出条件。
- 监控指标、告警阈值、值班检查表。
- 回滚方案：应用回滚、开关回滚、数据回滚边界。
- 迁移/回填 runbook 与发布前检查表。
- 发布后验证与沟通。

**不负责：**

- 业务代码实现（各模块计划）。
- 数据库结构设计（迁移与回填计划）。
- 网关产品选型/实现（由运维/基础设施负责，本计划给要求）。
- 业务验收用例实现（测试与验收计划）。

## Dependencies & Consumers

| 方向 | 模块 | 说明 |
| --- | --- | --- |
| 依赖 | 迁移与回填 | DDL、种子、回填、对账报告 |
| 依赖 | 权限核心 | 功能开关接入点、缓存失效、fail closed |
| 依赖 | 审计与安全 | 审计模式、限流、指标、信任边界验证 |
| 依赖 | 测试与验收 | 质量门禁、AC 报告、性能基线 |
| 被消费 | 运维/值班 | runbook、监控、回滚 |

## Review Focus

- 如果应用在未完成回填时强制鉴权，现有员工会全部失去管理能力；发布顺序必须禁止。
- 如果网关未剥离外部 `X-User-Id`，攻击者可直接冒充平台管理员；发布前必须验证直连不可达和头剥离。
- 如果功能开关只在前端隐藏，后端仍放行；开关必须作用于后端鉴权依赖。
- 如果回滚只回滚应用、不回滚数据库，可能出现应用不识别新表/字段；需明确“向前兼容”策略。
- 如果灰度只按机构选择但平台管理员跨机构操作，需确保灰度机构的平台操作仍可用。
- 如果审计强制模式导致敏感操作全部失败，需要有降级策略和告警，而不是静默放行。

## File Map

| 动作 | 路径 | 责任 |
| --- | --- | --- |
| Create | `docs/operations/authz-rollout-runbook.md` | 发布步骤、检查表、回滚 |
| Create | `docs/operations/authz-monitoring.md` | 指标、告警、值班检查 |
| Create | `docs/operations/authz-feature-flags.md` | 开关清单、默认值、作用域 |
| Create | `docs/operations/trust-boundary.md` | 网关/网络要求与验证 |
| Modify | `docker/docker-compose.yaml` | 如需增加环境变量/网络配置 |
| Modify | `.env.example`（如存在；当前仓库无则创建） | 开关与部署参数示例，不含真实密钥 |
| Test | `tests/test_feature_flags.py` | 开关行为 |
| Test | `tests/test_deployment_checks.py` | 健康检查/信任边界检查 |

## Interfaces

| 名称 | 输入 | 输出 | 语义 |
| --- | --- | --- | --- |
| `AUTHZ_ENFORCE_MODE` | 环境变量 | `off` / `shadow` / `enforce` | 鉴权模式；shadow 记录拒绝但不阻断，enforce 阻断 |
| `AUTHZ_AUDIT_MODE` | 环境变量 | `best_effort` / `strict` | 审计写入模式；strict 下敏感操作审计失败回滚 |
| `AUTHZ_RATE_LIMIT_ENABLED` | 环境变量 | 布尔 | 管理接口限流开关 |
| `AUTHZ_BACKFILL_REQUIRED` | 环境变量/启动检查 | 布尔 | 未回填时拒绝进入 enforce |
| `AUTHZ_ROLLOUT_INSTITUTIONS` | 环境变量/配置 | 机构 ID 列表 | 灰度机构；空表示全量 |
| `health_authz` | 无 | 状态 | 数据库、权限种子、回填状态、缓存健康 |
| `verify_gateway_trust` | 网关配置/请求头 | 通过/失败 | 外部头剥离、直连不可达、服务间认证 |

## Tasks

### Task 1: 明确部署拓扑与信任边界

**Files:**
- Create: `docs/operations/trust-boundary.md`
- Modify: `docker/docker-compose.yaml`（如需网络配置）
- Test: `tests/test_deployment_checks.py`

**Interfaces:**
- Produces: 网关/应用/数据库拓扑图；外部头剥离规则；直连验证步骤。

- [ ] Step 1: 定义网关职责：认证、剥离外部 `X-User-Id`、注入规范身份、服务间认证。
- [ ] Step 2: 定义应用网络：只监听内网；数据库不暴露公网；管理接口与业务接口同一应用但受网关保护。
- [ ] Step 3: 定义直连验证：从非受信网络访问应用端口必须失败；伪造头不能提权。
- [ ] Step 4: 定义服务间认证方式（mTLS 或共享密钥）与轮换策略。
- [ ] Step 5: 编写部署检查表与验证命令（运维执行）。

**Verification:** 直连不可达；网关注入头生效；外部伪造头被剥离；检查表可执行。

### Task 2: 设计功能开关

**Files:**
- Create: `docs/operations/authz-feature-flags.md`
- Modify: `.env.example`（如不存在则创建）
- Test: `tests/test_feature_flags.py`

**Interfaces:**
- Produces: 开关清单、默认值、作用域、组合规则。

- [ ] Step 1: 定义 `AUTHZ_ENFORCE_MODE`：`off` 保持现有行为；`shadow` 记录拒绝但不阻断；`enforce` 阻断。
- [ ] Step 2: 定义 `AUTHZ_AUDIT_MODE`：`best_effort` / `strict`；strict 仅用于敏感操作。
- [ ] Step 3: 定义限流开关与阈值；只作用于管理接口。
- [ ] Step 4: 定义回填状态开关/健康检查：未回填禁止 enforce。
- [ ] Step 5: 定义灰度机构列表；空表示全量。
- [ ] Step 6: 编写开关组合测试：off/shadow/enforce、审计模式、限流、灰度。

**Verification:** 开关后端生效；off 不改变现有行为；shadow 不阻断但记录；enforce 阻断越权。

### Task 3: 制定分阶段发布计划

**Files:**
- Create: `docs/operations/authz-rollout-runbook.md`
- Reference: PRD §15

**Interfaces:**
- Produces: 阶段、准入条件、操作步骤、退出条件、负责人。

- [ ] Step 1: 阶段 0：备份数据库、记录基线指标、准备回滚。
- [ ] Step 2: 阶段 1：执行 DDL + 种子 + 回填 + 对账；不启用 enforce。
- [ ] Step 3: 阶段 2：部署应用，`AUTHZ_ENFORCE_MODE=shadow`；观察拒绝日志与指标。
- [ ] Step 4: 阶段 3：灰度机构 enforce；验证平台/机构/校区/部门操作。
- [ ] Step 5: 阶段 4：全量 enforce；持续观察 403、审计失败、性能。
- [ ] Step 6: 定义每阶段准入/退出条件与停止条件。

**Verification:** 每阶段有明确检查项；未回填不能进入 enforce；灰度可回退。

### Task 4: 监控、告警与值班检查

**Files:**
- Create: `docs/operations/authz-monitoring.md`
- Test: `tests/test_deployment_checks.py`

**Interfaces:**
- Produces: 指标清单、告警阈值、值班检查表。

- [ ] Step 1: 指标：401/403 按错误码、审计写入失败、缓存命中率、管理接口 p95、最后管理员保护、跨机构尝试。
- [ ] Step 2: 告警阈值：403 激增、审计失败、缓存回源失败、5xx、迁移/回填异常。
- [ ] Step 3: 值班检查表：健康检查、回填状态、灰度机构、错误码分布。
- [ ] Step 4: 定义发布期间观察窗口与升级路径。
- [ ] Step 5: 编写监控文档与检查表。

**Verification:** 指标可采集；告警可触发；值班检查表覆盖发布关键点。

### Task 5: 回滚方案

**Files:**
- Create: `docs/operations/authz-rollback.md`
- Reference: 迁移与回填 plan

**Interfaces:**
- Produces: 应用回滚、开关回滚、数据回滚边界、回滚后验证。

- [ ] Step 1: 应用回滚：恢复到上一版本；保留新增表/字段向前兼容。
- [ ] Step 2: 开关回滚：`AUTHZ_ENFORCE_MODE=off` 立即恢复旧行为；审计/限流独立关闭。
- [ ] Step 3: 数据回滚边界：新增表/绑定可保留；不删除现有数据；如需回滚 DDL，使用备份/迁移版本。
- [ ] Step 4: 回滚触发条件：跨机构越权、审计失败率超阈值、5xx 激增、性能严重下降。
- [ ] Step 5: 回滚后验证：现有接口恢复、数据完整、审计/监控正常。
- [ ] Step 6: 编写回滚 runbook 与演练计划。

**Verification:** 开关回滚秒级生效；应用回滚不影响旧数据；回滚演练通过。

### Task 6: 发布后验证与沟通

**Files:**
- Create: `docs/operations/authz-post-launch-verification.md`
- Reference: 测试与验收 plan

**Interfaces:**
- Produces: 发布后验证清单、验收报告、沟通模板。

- [ ] Step 1: 验证 AC-01~AC-27 关键项（生产只读检查/受控测试账号）。
- [ ] Step 2: 验证现有公共/本人接口无回归。
- [ ] Step 3: 验证审计、指标、告警正常。
- [ ] Step 4: 验证回填对账报告无异常。
- [ ] Step 5: 输出发布报告与遗留风险。
- [ ] Step 6: 通知相关团队：新权限模型、管理入口、支持流程。

**Verification:** 关键 AC 通过；无回归；监控正常；报告完整。

## Test Matrix

| 用例 | 前置 | 期望 |
| --- | --- | --- |
| DR-01 | `AUTHZ_ENFORCE_MODE=off` | 现有行为不变；越权不阻断 |
| DR-02 | `shadow` | 记录拒绝指标但不阻断 |
| DR-03 | `enforce` | 越权 403；合法请求通过 |
| DR-04 | 未回填 | 禁止 enforce；健康检查失败/告警 |
| DR-05 | 灰度机构 A | 机构 A enforce；机构 B 仍 shadow/off |
| DR-06 | 网关外部伪造头 | 被剥离/阻断；不能提权 |
| DR-07 | 直连应用 | 不可达 |
| DR-08 | 审计 strict 失败 | 敏感操作回滚；告警 |
| DR-09 | 开关回滚 off | 秒级恢复旧行为 |
| DR-10 | 应用回滚 | 新表/字段向前兼容；旧接口正常 |
| DR-11 | 发布后公共接口 | 无身份仍 200 |
| DR-12 | 发布后本人接口 | 归属校验正常；无越权 |

## Definition of Done

- 部署拓扑与信任边界文档完成；直连/伪造头验证通过。
- 功能开关后端生效；off/shadow/enforce 可切换。
- 分阶段发布 runbook 可执行；每阶段有准入/退出条件。
- 监控、告警、值班检查表完成。
- 回滚方案可演练；开关回滚秒级生效。
- 发布后验证与沟通模板完成。
- 本计划书不含任何代码。

## Risks & Open Questions

| 风险/问题 | 处理 |
| --- | --- |
| 未回填就 enforce | 健康检查阻断；发布顺序强制 |
| 网关未剥离外部头 | 发布前验证；直连不可达；Q1 确认 |
| 开关只在前端 | 开关接入后端鉴权依赖；测试覆盖 |
| 应用回滚不识别新表 | 向前兼容；新增表/字段保留 |
| 灰度遗漏平台管理员 | 灰度机构仅限制机构范围；平台操作单独验证 |
| 审计 strict 导致业务不可用 | 监控告警；必要时降级 best_effort 并记录 |
