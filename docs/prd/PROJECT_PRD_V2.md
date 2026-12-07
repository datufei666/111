# 教育数据平台权限控制与用户创建 PRD V2

| 项目 | 内容 |
| --- | --- |
| 文档版本 | V2.0（自动审核修订版） |
| 文档状态 | 已审核通过（2026-12-07） |
| 编写日期 | 2026-12-07 |
| 适用项目 | `edu-data`（在线教育平台 FastAPI 后端） |
| 关联文档 | 《教育智能客服系统项目实战需求说明》、`README.md`、`CLAUDE.md` |
| 本版主题 | 补齐“新建用户”的权限控制，建立平台级 + 机构级双层用户管理与 RBAC 权限体系 |
| 本版范围 | 仅需求与接口契约，不包含任何代码实现；不包含登录体系、业务管理接口、组织主数据 CRUD |

## 0. 自动审核修订摘要

本文档在初稿完成后经过两轮独立自动审核：一轮从实现者视角检查“制定实现计划前还缺什么”，一轮从需求评审视角检查一致性、可测试性和与现有代码/数据的冲突。以下问题已在本版修订：

| 编号 | 审核发现 | 本版处理 |
| --- | --- | --- |
| R01 | `X-User-Id` 可伪造，仅做授权不构成安全边界 | 新增 1.6 信任边界；明确受信网关前提；列为待确认 Q1 |
| R02 | 现状描述失真：现有本人接口已有归属校验 | 1.1 / 1.2 改为逐类审计，不再声称“所有接口只校验存在” |
| R03 | 本版范围自相矛盾：既说不做业务管理接口，又验收业务数据范围 | 2.2 / 7.2 明确 V2 只做用户、角色、权限目录、审计、组织只读接口；业务权限点仅预留、不可分配 |
| R04 | 负责人任命接口缺失，流程不可执行 | 4.5 / 10.2 明确负责人表是业务事实，不作为授权来源；V2 不提供任命接口，任命属未来组织管理 |
| R05 | 停用语义混淆“账号停用”和“机构任职停用” | 5.8 拆分为全局停用与机构任职停用，新增 `MEMBERSHIP_DISABLED` |
| R06 | 平台管理员无法按矩阵操作机构用户 | 4.6 / 4.7 增加平台范围旁路：平台权限点 + 路径机构即可，不要求机构成员资格 |
| R07 | 最后管理员保护只覆盖停用，角色替换可绕过 | 5.10 定义为不变量，覆盖停用、角色替换、角色停用/删除，并要求事务/锁 |
| R08 | 数据范围模型不足以表达多校区/多部门 | 4.5 改为“范围节点集合”，多角色取并集；V2 范围限定在用户/角色/审计资源 |
| R09 | 机构上下文来源不唯一 | 8.1 增加“上下文来源表”；路径参数为嵌套接口唯一上下文 |
| R10 | 错误码与现有实现冲突 | 4.7 / 12 给出判定顺序与错误码映射；旧码设过渡期 |
| R11 | 权限点编码不规范、审计权限重复、目录无机构侧接口 | 4.2 统一三段式；统一 `audit:log:read`；新增 `permission:catalog:read` 与裁剪规则 |
| R12 | 创建/分配契约无法表达数据范围，主岗位未定义 | 8.3 改为 `roles[]` + `primaryRoleCode`；定义 staffNo 规则与主岗位同步 |
| R13 | 复用 `org_staff_role` 与现有 NOT NULL/唯一键/枚举冲突 | 9.3 明确 `role_category` 可空、软删除、唯一键、scope_node 唯一性 |
| R14 | 内置角色与权限矩阵互相矛盾 | 6.4 / 6.5 用一张权威角色表和可分配白名单取代分散描述 |
| R15 | 验收标准不可执行、口径矛盾 | 13 改为“前置条件 → 请求 → 期望状态码/错误码 → 数据库/审计状态”的可自动化用例 |
| R16 | 存量 10 个 `org_staff_role` 与 PRD 角色编码不一致 | 附录 C 给出逐角色映射；保留旧角色，不重绑 `staff_profile.staff_role_id` |
| R17 | 回填形态不清：重建还是迁移 | 9.5 要求同时支持“新库初始化”和“存量库幂等迁移”，保留现有 ID 与业务数据 |
| R18 | 批量导入接口缺失且与 409 语义冲突 | 批量导入列为非目标；回填由内部迁移脚本完成 |
| R19 | “立即生效”与“60 秒内失效”矛盾 | 4.8 区分敏感操作同步失效与普通变更最长 60 秒 |
| R20 | 401 也写审计会被刷日志 | 4.7 / 11.4 明确 401 只记安全指标，不写业务审计 |
| R21 | 性能目标无测量方法 | 11.2 给出数据集、请求量、p95 测量口径 |
| R22 | 幂等、重试、`X-Request-Id` 语义不清 | 8.6 定义创建/停用/角色替换的幂等与冲突语义 |
| R23 | 未说明与总体需求（智能客服）的关系 | 1.5 增加角色映射与范围声明 |

## 1. 背景与问题定义

### 1.1 项目现状（已核对代码）

`edu-data` 是一个在线教育平台的 FastAPI 后端，包含两套子系统：数据生成器（`generate/`）和 API 服务（`app/`）。当前已经具备课程、班次、订单、支付、退款、学习、工单、优惠券等业务对象的 CRUD/查询能力。

现状应按三类接口分别描述，不能一概而论：

| 类别 | 现有接口示例 | 当前行为 | 缺口 |
| --- | --- | --- | --- |
| 公共查询 | `GET /series`、`GET /series/{id}`、`GET /series/{id}/cohorts`、`GET /cohorts/{id}`、`GET /cohorts/{id}/reviews` | 不传 `X-User-Id` 可访问；传了则附加个人关联信息 | 基本可用；V2 不破坏 |
| 本人自助 | `/me/*`、购物车、收藏、订单、支付、退款申请、优惠券、咨询、学习中心、课次/视频/作业/考试、工单、评价 | 校验 `X-User-Id` 合法且启用；多数接口已通过 `ensure_order_owned`、`ensure_ticket_owned`、`ensure_cohort_rel`、`ensure_session_access` 等做资源归属校验 | 已有归属校验，但无统一权限模型；个别接口的归属校验需在实现阶段逐条审计 |
| 管理操作 | 当前不存在用户管理、角色管理、平台运营管理接口 | 无 | V2 新增，且必须带权限、数据范围、审计 |

身份与组织基础：

- 身份来源是请求头 `X-User-Id`，服务端只校验它是合法数字、用户存在且 `yn = 1`。
- 数据库已有组织与岗位模型：`sys_user`、`org_institution`、`org_campus`、`org_department`、`org_staff_role`、`staff_profile`、`student_profile`，以及机构/校区/部门三级负责人表。
- `org_staff_role.role_category` 只用于业务分类（teacher / academic / sales / operations / service / management），没有和 API 权限绑定。
- 没有权限点、角色-权限关系、用户-角色绑定、数据范围、审计日志。
- 没有“新建用户”接口；现有用户全部由数据生成器批量生成，或直接来自种子数据。

### 1.2 核心问题

| 编号 | 问题 | 影响 |
| --- | --- | --- |
| P1 | 没有角色/权限层：任意启用用户都能调用所有需登录接口 | 学员可以调用管理类操作；机构边界无法保证 |
| P2 | 新建用户没有角色、数据范围和权限绑定 | 新用户要么“什么都能做”，要么无法被正确限制；无法区分平台、机构、校区、部门、学员 |
| P3 | 没有数据范围概念 | 无法限制“本机构 / 本校区 / 本部门 / 仅本人”的用户管理范围 |
| P4 | 没有防提权规则 | 有用户管理权限的人可以把比自己更大的权限授予他人或自己 |
| P5 | 没有审计 | 无法追溯谁创建了用户、谁改了角色、谁停用了账号、谁被拒绝访问 |
| P6 | 身份可伪造 | `X-User-Id` 是明文请求头，直接暴露给外部时任何调用方都能冒充他人 |

### 1.3 本版要解决的问题

本版只解决 **“用户创建 + 权限控制”**：

- 平台管理员、机构管理员、校区/部门负责人能够按权限创建用户、分配角色和数据范围。
- 每个新用户从创建那一刻起就拥有明确、最小化的权限边界。
- 所有用户/角色/权限管理操作可审计。
- 现有学员自助接口和公共课程查询接口不被破坏。

### 1.4 为什么现在做

项目已经具备基本业务 CRUD，下一步必然要在同一套数据上区分“学员自助”“机构员工操作”“平台运营管理”。如果继续只靠 `X-User-Id`，任何知道用户 ID 的调用方都能越权，管理能力无法安全开放。因此需要在进入管理端开发前，先把用户、角色、权限点、数据范围和审计的规则定义清楚。

### 1.5 与总体需求的关系

《教育智能客服系统项目实战需求说明》定义的是智能客服对话系统，角色为学员、客服人员、运营人员；`edu-data` 是其业务数据与接口基础。V2 是 `edu-data` 平台侧的授权能力补齐，不改变智能客服对话需求本身。

角色映射：

| 总体需求角色 | 本 PRD 对应 | 说明 |
| --- | --- | --- |
| 学员 | `learner`（隐式） | 只访问本人自助接口和公共课程接口 |
| 客服人员 | `service` 机构角色 | 处理工单、退款等；对应业务管理接口不在 V2，权限点预留 |
| 运营人员 | `operations` 机构角色 / `platform_operator` 平台角色 | 运营机构内容或平台级只读；业务管理接口不在 V2 |
| 平台支撑角色 | `platform_admin`、`institution_admin`、`campus_admin`、`department_manager` | 为数据平台提供管理能力；属于 V2 新增支撑角色 |

### 1.6 安全前提与信任边界

**这是本版最重要的前提，必须在评审时确认。**

`X-User-Id` 本身不是认证机制：任何能直接访问 API 的调用方都可以把它改成别人的 ID。因此 V2 的授权体系只在以下信任边界内成立：

- API 服务只部署在内网或受信网关之后，不直接暴露给公网/不可信客户端。
- 受信网关负责认证调用方（登录态、Token、mTLS、IP 白名单等由网关实现），并**剥离**客户端自带的 `X-User-Id`，再注入网关注解后的规范身份。
- 应用服务与网关之间应有服务间认证（mTLS 或共享密钥），防止绕过网关直连应用。
- 如果必须直接对外暴露 API，则 V2 不足以构成生产安全边界，需要另立“最小认证”需求（登录/Token/签名头）。

本 PRD 将“受信网关注入身份”作为假设 A1；若评审否决，需先补齐认证再做授权。待确认事项见 Q1。

## 2. 目标、非目标与反目标

### 2.1 目标

| 编号 | 目标 | 衡量方式 |
| --- | --- | --- |
| G1 | 建立平台级 + 机构级双层用户创建能力 | 平台管理员可创建平台运营/机构管理员；机构管理员可在本机构创建员工 |
| G2 | 建立“权限点 + 角色”的 RBAC 模型 | 平台维护权限点目录；机构可组合本机构角色；用户可绑定一个或多个角色 |
| G3 | 建立五级数据范围 | 平台全部 / 本机构 / 本校区 / 本部门 / 仅本人 |
| G4 | 新用户默认最小权限 | 未显式授予的管理能力一律拒绝；学员默认只能访问本人数据 |
| G5 | 防提权与关键保护 | 不能授予超出自身权限的角色；不能停用自己；不能移除最后一个管理员 |
| G6 | 敏感操作可审计 | 用户创建、角色分配、停用、权限拒绝等均有审计记录 |
| G7 | 不破坏现有能力 | 现有学员自助接口和公共课程查询接口的行为保持不变 |

### 2.2 非目标

以下内容明确不在 V2 范围内：

- 登录、密码、Token、JWT、Session、SSO、MFA、短信/邮箱验证；仅接受受信网关注入身份（见 1.6）。
- 学员自助注册、找回密码、账号绑定。
- 字段级权限（例如同一订单中某些金额字段对某角色隐藏）。
- 外部身份提供商（LDAP、OAuth、企业微信、钉钉）集成。
- 数据库行级安全（RLS）；权限在应用层校验。
- 完整的管理端前端页面；V2 只定义接口契约。
- **业务管理接口**：订单管理、退款审批、工单处理、课程/班次/课次管理、优惠券管理、评价管理等接口不在 V2；V2 只定义其权限点作为未来预留，且不允许在 V2 分配给角色。
- **负责人任命/卸任接口**：机构/校区/部门负责人表是业务事实，V2 不提供任命接口；授权以角色绑定为准。任命流程属于未来组织管理需求。
- **组织主数据 CRUD**：机构、校区、部门的新建/编辑/停用不在 V2；V2 只提供组织只读接口供创建用户时选择。
- **批量导入 API**：V2 不提供对外批量导入接口；存量回填由内部迁移脚本完成。
- 用户创建审批流、双人复核、工单式授权。
- 跨机构的数据共享、集团账号、代理登录。

### 2.3 反目标（出现即视为失败）

- 任何机构员工能读到或操作其他机构的用户/角色/审计数据。
- 任何用户能把自己或他人提升到超过自身权限的角色或数据范围。
- 新权限控制导致现有学员自助接口不可用，或公共课程查询需要登录。
- 权限不足时返回成功，或通过错误信息泄露无权访问资源的存在性。
- 最后一个平台管理员/机构管理员被停用或撤角，导致组织失管。
- 权限变更后仍可继续使用旧权限超过约定窗口。
- 把预留的业务权限点分配给角色后，用户获得实际不存在的管理能力（V2 不允许分配）。

### 2.4 假设与依赖

| 编号 | 假设/依赖 | 影响 |
| --- | --- | --- |
| A1 | API 位于受信网关之后，网关注入 `X-User-Id` | 授权体系成立的前提；见 Q1 |
| A2 | 机构、校区、部门主数据已存在且启用 | 创建用户时只做校验，不做组织 CRUD |
| A3 | 现有 `sys_user`、`staff_profile`、`student_profile` 可继续使用 | 不重建账号体系 |
| A4 | 现有 5 万用户数据需要保留 | 回填必须幂等、保留 ID 和业务数据 |
| A5 | 现有本人接口的归属校验大体可用 | 实现阶段逐条审计，补齐遗漏 |
| A6 | 前端/调用方可以按需传 `X-Institution-Id` | 无路径的机构接口需要上下文 |

## 3. 术语与角色定义

### 3.1 术语

| 术语 | 定义 |
| --- | --- |
| 平台 | 运营 `edu-data` 的顶层主体，可跨机构管理 |
| 机构 | `org_institution`，一个学校/培训机构/教育品牌/企业培训中心 |
| 校区 | `org_campus`，机构下属办学点 |
| 部门 | `org_department`，机构级或校区级部门 |
| 权限点 | 一个可授予的最小操作能力，例如“创建用户”“查看本机构角色” |
| 角色 | 一组权限点的集合，分平台角色与机构角色 |
| 数据范围 | 角色生效后可访问的数据边界：平台全部 / 本机构 / 本校区 / 本部门 / 仅本人 |
| 范围节点 | 数据范围的具体节点：机构 ID、校区 ID、部门 ID 或用户本人 |
| 机构上下文 | 当前请求以哪个机构身份操作；由路径参数或 `X-Institution-Id` 确定 |
| 负责人关系 | `org_institution_manager`、`org_campus_manager`、`org_department_manager` 中记录的当前负责人事实 |
| 有效权限 | 用户在当前机构上下文下，所有启用角色绑定合并后的权限点集合 |
| 预留权限点 | 为未来业务管理接口定义的权限点，V2 不可分配给角色，也不产生实际接口能力 |

### 3.2 角色清单

| 角色 | 类型 | 默认数据范围 | 职责 | V2 是否有管理接口能力 |
| --- | --- | --- | --- | --- |
| 平台管理员 `platform_admin` | 平台内置 | 平台全部 | 管理平台运营、机构管理员、平台级配置、跨机构审计 | 有（平台用户/角色/审计/组织只读） |
| 平台运营 `platform_operator` | 平台内置 | 平台全部（只读） | 查看机构、用户、角色、审计；辅助运营 | 只读 |
| 机构管理员 `institution_admin` | 机构内置 | 本机构 | 管理本机构员工、角色、审计；组织只读 | 有（机构用户/角色/审计/组织只读） |
| 校区负责人 `campus_admin` | 机构内置 | 本校区 | 查看本校区员工；可按授予创建/修改/停用普通员工 | 有限（默认只读，创建/修改/停用需授予） |
| 部门负责人 `department_manager` | 机构内置 | 本部门 | 查看本部门员工与学习进度 | 仅用户只读 |
| 教师 `teacher` | 机构内置/自定义 | 本人/所授课次 | 业务角色；V2 无业务管理接口 | 无（仅自助） |
| 教务 `academic` | 机构内置/自定义 | 本机构或本校区 | 业务角色；V2 无业务管理接口 | 无（仅自助） |
| 销售 `sales` | 机构内置/自定义 | 本机构或本校区 | 业务角色；V2 无业务管理接口 | 无（仅自助） |
| 运营 `operations` | 机构内置/自定义 | 本机构 | 业务角色；V2 无业务管理接口 | 无（仅自助） |
| 客服 `service` | 机构内置/自定义 | 本机构或本校区 | 业务角色；V2 无业务管理接口 | 无（仅自助） |
| 学员 `learner` | 隐式角色 | 仅本人 | 使用课程浏览、购物车、订单、学习、工单等自助能力 | 无 |

说明：

- 一个自然人可以同时是某机构的职员和另一机构的学员；`sys_user` 是统一账号主体，`staff_profile` 与 `student_profile` 可以并存。
- 平台角色与机构角色可以同时持有；机构角色必须绑定具体机构，平台角色不绑定机构。
- “学员”不写入角色表，作为隐式身份处理：只允许访问本人自助接口，不允许任何管理类接口。
- 教师/教务/销售/运营/客服是业务角色，V2 不实现其业务管理接口；它们可以存在、可被分配，但不授予任何 V2 管理权限点。其业务权限点在附录 A 标记为“预留”。

## 4. 权限模型

### 4.1 方案选择

V2 在三个方案中选择了 **方案二：权限点 + 机构自定义角色**。

| 方案 | 描述 | 优点 | 缺点 | 结论 |
| --- | --- | --- | --- | --- |
| 方案一：岗位大类轻量控制 | 直接按 `role_category` 固定映射权限 | 改动最小、上线快 | 粒度粗；机构不能自定义；新增权限要改代码 | 不采用 |
| 方案二：权限点 + 机构自定义角色 | 平台维护权限点目录；机构组合角色；用户绑定角色和数据范围 | 粒度可控、机构自治、配置化扩展、与现有组织模型兼容 | 需要新增角色-权限、用户-角色绑定和审计 | **采用** |
| 方案三：通用 ABAC 规则引擎 | 按组织、岗位、数据归属等属性动态计算 | 最灵活 | 复杂度和维护成本最高；当前阶段收益不足 | 不采用 |

选择方案二的理由：

- 现有 `org_staff_role` 已经是机构自维护的角色体系，扩展权限点映射比推倒重来更稳妥。
- 教育平台的机构差异大，机构需要自定义“班主任”“学管师”“课程顾问”等角色，固定岗位大类无法满足。
- 权限点目录由平台统一维护，能保证 API 权限语义一致；机构只负责组合，不负责发明权限。
- 数据范围与现有机构/校区/部门/负责人模型天然对齐。

### 4.2 权限点

权限点是授权的最小单位，统一采用 **`领域:资源:动作` 三段式** 编码；不允许四段式。

示例：

| 权限点 | 含义 | V2 状态 |
| --- | --- | --- |
| `platform:user:read` | 查看平台用户 | 已实现 |
| `platform:user:create` | 创建平台用户/机构管理员 | 已实现 |
| `platform:user:update` | 修改平台用户 | 已实现 |
| `platform:user:disable` | 停用/启用平台用户 | 已实现 |
| `platform:role:read` | 查看平台角色 | 已实现 |
| `platform:role:assign` | 分配平台角色 | 已实现 |
| `platform:institution:read` | 查看机构列表/详情 | 已实现（只读） |
| `platform:institution:manage` | 管理机构 | 预留（V2 无接口） |
| `user:account:read` | 查看机构用户 | 已实现 |
| `user:account:create` | 创建机构用户 | 已实现 |
| `user:account:update` | 修改机构用户 | 已实现 |
| `user:account:disable` | 停用/启用机构任职 | 已实现 |
| `user:role:assign` | 分配机构角色 | 已实现 |
| `user:sensitive:read` | 查看完整手机号/邮箱 | 已实现 |
| `role:definition:read` | 查看机构角色 | 已实现 |
| `role:definition:manage` | 管理机构角色及权限 | 已实现 |
| `permission:catalog:read` | 查看可分配权限点目录 | 已实现 |
| `org:campus:read` | 查看校区 | 已实现（只读） |
| `org:department:read` | 查看部门 | 已实现（只读） |
| `org:campus:manage` | 管理校区 | 预留（V2 无接口） |
| `org:department:manage` | 管理部门 | 预留（V2 无接口） |
| `audit:log:read` | 查看审计日志 | 已实现 |
| `course:series:read` 等业务权限点 | 课程/订单/退款/工单等 | 预留（V2 无接口，不可分配） |

权限点属性：

- 编码不可变；发布后不得复用。
- 每个权限点必须归属一个业务领域和一个动作。
- 权限点分为“普通”和“敏感”两级；敏感权限点（用户创建、角色管理、审计查看）在审计中单独标记。
- 权限点只做“允许”语义，不做“拒绝”语义；未授予即拒绝。
- 权限点目录由平台维护；机构不能新增权限点，只能从目录中选择。
- V2 中“预留”权限点不可分配给角色；角色创建/更新接口必须拒绝预留权限点。

### 4.3 角色

角色分为两类：

1. **平台角色**：平台内置，不绑定机构，数据范围为平台全部。V2 只提供内置平台角色，不开放平台自定义角色。
2. **机构角色**：绑定一个机构，分为内置模板和机构自定义角色。机构管理员可以从权限点目录中组合权限，创建本机构角色。

角色属性：

- 角色编码：平台内/机构内唯一，创建后不可修改。
- 角色名称：可修改。
- 角色类别：可选；内置角色使用 `teacher` / `academic` / `sales` / `operations` / `service` / `management`，自定义角色可为空或选择最接近的类别。
- 数据范围类型：`platform` / `institution` / `campus` / `department` / `self`。平台角色使用 `platform`；机构角色使用后四种。
- 是否内置：内置角色不可删除、不可停用、不可修改权限点；平台角色不可由机构修改。
- 状态：启用/停用；V2 只允许停用自定义角色；停用后绑定该角色的用户立即失去对应权限。
- 权限点集合：至少一个 V2 可分配权限点；不允许空角色。
- 角色不能将数据范围设置得比操作者自身范围更宽。

### 4.4 用户与角色绑定

- 一个用户可以同时拥有多个平台角色和多个机构角色。
- 每个机构角色绑定必须记录：机构、角色、范围节点（机构/校区/部门之一；`self` 范围使用用户本人节点）。
- 同一用户在同一机构内可以拥有多个角色；有效权限取并集。
- 机构角色绑定必须与用户的 `staff_profile` 所属机构一致；不能给“不是本机构员工”的用户绑定本机构角色。
- 平台角色绑定不要求 `staff_profile`，但要求用户是启用的平台账号。
- 角色绑定变更立即生效；系统通过缓存失效机制保证下一次请求使用新权限。
- 绑定使用“范围节点”而不是同时存可空的 `campus_id`/`dept_id`：每条绑定记录 `scope_node_type`（`platform`/`institution`/`campus`/`department`/`self`）和 `scope_node_id`（平台/本人范围用 0）。这样同一用户、同一角色、同一节点的重复绑定可以被唯一键约束。

### 4.5 数据范围

数据范围从大到小：

| 范围 | 含义 | 范围节点 |
| --- | --- | --- |
| `platform` | 平台全部机构 | 0 |
| `institution` | 当前机构全部校区/部门 | institution_id |
| `campus` | 当前校区全部部门 | campus_id |
| `department` | 当前部门 | department_id |
| `self` | 仅本人创建/归属/负责的数据 | user_id（或资源归属人） |

规则：

- 机构边界是硬约束：任何机构范围角色都不能跨 `institution_id` 访问数据，即使拥有同名权限点。
- 平台范围角色可以跨机构，但必须显式拥有对应权限点。
- 多角色合并时，权限点取并集；数据范围按**范围节点集合的并集**计算，而不是简单取“最宽”。例如同一用户绑定校区 A 和校区 B 两个角色，可访问 A ∪ B，不能访问校区 C。
- 节点集合判定优先使用层级包含关系：机构节点包含其下所有校区/部门；校区节点包含其下所有部门。
- `self` 范围的判定依据资源归属：`user_id`、`staff_id`、`creator_user_id`、`assignee_user_id` 等字段必须等于当前用户或其档案；具体字段按资源类型定义。
- **V2 的数据范围只作用于本版实现的资源**：机构用户列表/详情、角色定义、审计日志。V2 不实现订单、退款、工单、课程等业务管理接口，因此不对这些资源做数据范围承诺；其归属推导模型（例如订单经 `order_item -> series_cohort` 推导校区、部门）属于未来业务管理需求。
- 负责人关系不单独授予权限。负责人表是业务事实；授权以角色绑定为准。回填时为现有负责人补齐对应管理角色绑定；未来如需任命/卸任负责人，属于组织管理需求，不在 V2。

### 4.6 机构上下文

机构角色必须知道“当前以哪个机构身份操作”。V2 规则：

| 接口组 | 上下文来源 | 是否必需 | 说明 |
| --- | --- | --- | --- |
| `/api/v1/platform/*` | 无机构上下文 | 否 | 平台角色；创建机构管理员时请求体 `institutionId` 是目标机构，不是上下文 |
| `/api/v1/institutions/{institution_id}/*` | 路径参数 | 是 | 路径参数是唯一上下文；若同时传 `X-Institution-Id`，必须一致，否则 403 |
| `/api/v1/me/*` | 无机构上下文 | 否 | 本人自助/本人权限查询 |
| `/api/v1/audit-logs` | `X-Institution-Id` | 机构角色必需；平台角色可省略 | 平台角色省略时查全部；机构角色只传一个机构时允许推断 |
| `/api/v1/permissions` | 无机构上下文 | 否 | 平台角色返回全量；机构管理员返回可分配子集 |

补充规则：

- 用户同时属于多个机构时，调用无路径的机构范围接口必须显式传 `X-Institution-Id`；未传返回 403 `INSTITUTION_CONTEXT_REQUIRED`。
- 用户只属于一个机构时，允许省略 `X-Institution-Id`，服务端自动推断；推断失败返回 `INSTITUTION_CONTEXT_REQUIRED`。
- 路径机构与请求头机构不一致返回 403 `INSTITUTION_CONTEXT_MISMATCH`。
- 请求体/查询参数不能覆盖机构上下文；平台接口的 `institutionId` 是目标对象，不是上下文。
- **平台范围旁路**：拥有平台范围角色和对应权限点的用户（如 `platform_admin`、只读的 `platform_operator`）访问 `/institutions/{institution_id}/*` 时，不要求在该机构有 `staff_profile` 或负责人关系；路径机构即上下文，仍需校验平台权限点和目标资源存在性。
- 机构范围角色访问机构接口时，必须同时满足：在目标机构有启用的 `staff_profile`、有启用的角色绑定、拥有权限点、目标资源在范围节点集合内。

### 4.7 权限判定流程

每次需要授权的请求按以下顺序判定：

1. 解析当前调用者身份 `X-User-Id`：
   - 缺失或非数字 → 401 `MISSING_USER_ID` / `INVALID_USER_ID`。
   - 调用者账号不存在 → 401 `INVALID_USER_ID`（过渡期可保留 404 `USER_NOT_FOUND_OR_DISABLED`，见 Q7）。
   - 调用者 `sys_user.yn = 0` → 403 `ACCOUNT_DISABLED`。
   - 注意：404/403 的“存在性隐藏”规则针对的是**目标资源**，不适用于调用者自身身份解析；目标资源不存在时，只有在调用者有权进入该范围时才返回 404，跨范围统一 403。
2. 确定请求类型：公共接口、本人自助接口、平台管理接口、机构管理接口。
3. 公共接口直接放行（可选携带 `X-User-Id` 做个性化）。
4. 本人自助接口只要求用户启用；资源必须属于当前用户。
5. 平台管理接口要求用户拥有对应平台角色和权限点，数据范围为平台全部。
6. 机构管理接口：
   - 平台范围旁路：有平台权限点即可，不要求机构成员资格。
   - 机构范围：必须有目标机构的启用 `staff_profile` 和启用角色绑定；否则 403 `MEMBERSHIP_DISABLED` 或 `PERMISSION_DENIED`。
   - 校验权限点；不满足返回 403 `PERMISSION_DENIED`。
   - 校验范围节点集合；不满足返回 403 `DATA_SCOPE_DENIED`。
7. 判定过程失败时“默认拒绝”（fail closed），不允许降级放行。
8. 写审计：
   - 401 只记安全指标/安全日志，不写业务审计（避免刷日志）。
   - 有合法用户身份的 403 写审计；同一用户/IP 的高频拒绝应限流或采样。
   - 管理类写操作必须写审计。

错误码判定优先级：

| 场景 | 状态码 | 错误码 |
| --- | --- | --- |
| 缺失/非法身份 | 401 | `MISSING_USER_ID` / `INVALID_USER_ID` |
| 全局账号停用 | 403 | `ACCOUNT_DISABLED` |
| 机构任职停用/无成员关系 | 403 | `MEMBERSHIP_DISABLED` |
| 有成员关系但无角色/权限点 | 403 | `PERMISSION_DENIED` |
| 有权限点但目标不在范围节点集合 | 403 | `DATA_SCOPE_DENIED` |
| 缺少/冲突机构上下文 | 403 | `INSTITUTION_CONTEXT_REQUIRED` / `INSTITUTION_CONTEXT_MISMATCH` |
| 越权分配角色/范围 | 403 | `ROLE_SCOPE_EXCEEDED` |
| 目标不存在（在调用者范围内） | 404 | `USER_NOT_FOUND` / `ROLE_NOT_FOUND` |

### 4.8 权限缓存

- 有效权限可以缓存，但必须支持失效。
- 角色、角色权限、用户角色绑定、用户启停、机构任职状态变更时，必须使相关用户缓存失效。
- **敏感操作同步失效**：全局停用、机构任职停用、撤销角色、替换角色、停用/删除角色，必须在同一请求内失效缓存，下一次请求即生效。
- **普通权限配置变更**：角色权限点编辑等，最长 60 秒内失效；可通过事件驱动立即失效。
- 权限缓存不可作为唯一事实来源；缓存不可用时必须回源数据库，回源失败则拒绝请求。
- 验收时以“撤销后下一次请求即拒绝”（敏感操作）和“60 秒窗口内生效”（普通变更）分别定义。

## 5. 用户创建与生命周期

### 5.1 用户类型

| 类型 | 账号主体 | 档案 | 角色 | 默认权限 |
| --- | --- | --- | --- | --- |
| 平台用户 | `sys_user` | 无强制档案 | 平台角色 | 按平台角色 |
| 机构员工 | `sys_user` | `staff_profile` | 机构角色 | 按机构角色，默认无管理权限 |
| 学员 | `sys_user` | `student_profile` | 隐式学员 | 仅本人自助接口 |

补充规则：

- 同一个 `sys_user` 可以同时拥有 `staff_profile` 和 `student_profile`。
- 机构员工也可以作为学员购买课程；其学员能力不受员工角色影响。
- 平台用户不要求 `staff_profile`；如果平台用户同时是某机构员工，则两者并存，权限按上下文分别计算。
- 一个用户可以在多个机构拥有 `staff_profile`；每个机构一个主岗位角色，授权可叠加多个角色绑定。

### 5.2 创建权限矩阵

| 操作者 | 可创建 | 可分配角色 | 数据范围限制 |
| --- | --- | --- | --- |
| 平台管理员 | 平台运营、机构管理员、任意机构普通员工 | 平台角色；任意机构启用角色（含自定义） | 平台全部；可通过平台旁路操作任意机构 |
| 平台运营 | 默认不可创建用户 | 无 | 无（只读） |
| 机构管理员 | 本机构的普通员工、校区负责人、部门负责人 | 本机构启用角色，**不含 `institution_admin`** | 本机构 |
| 校区负责人（被授予 `user:account:create`） | 本校区的普通员工 | 数据范围不超过本校区的普通员工角色；**不得分配任何管理角色** | 本校区 |
| 部门负责人（被授予 `user:account:create`） | 本部门的普通员工 | 数据范围不超过本部门的普通员工角色；**不得分配任何管理角色** | 本部门 |
| 学员 | 不可创建 | 无 | 无 |

关键约束：

- 只有平台管理员可以任命机构管理员；机构管理员不能创建或分配 `institution_admin`。
- 只有机构管理员或平台管理员可以分配校区负责人/部门负责人角色；校区/部门负责人不能任命同级或更高级负责人。
- 任何操作者都不能创建比自己数据范围更宽的用户，也不能分配比自己权限更大的角色。
- 平台运营默认只读；即使被授予某些业务权限，也不自动获得用户创建或角色管理权限。
- 平台管理员通过 `/institutions/{institution_id}/users` 创建普通员工时，走平台范围旁路，不要求机构成员资格。

### 5.3 机构员工创建流程

前置条件：

- 操作者已通过身份校验，拥有 `user:account:create` 权限。
- 目标机构、校区、部门存在且启用。
- 目标角色属于该机构、启用，且权限不超出操作者权限。

主流程：

1. 操作者在机构上下文中提交创建员工请求。
2. 服务端校验机构上下文、操作者权限、数据范围。
3. 校验基础信息：昵称必填；手机号/邮箱至少一个；手机号、邮箱全局唯一；性别、生日合法。
4. 校验组织归属：
   - 校区级员工必须有 `campus_id`；机构级员工 `campus_id` 可为空。
   - 部门为机构级（`campus_id` 为空）时，员工 `campus_id` 必须为空。
   - 部门为校区级时，员工 `campus_id` 必须等于部门的 `campus_id`。
   - 员工 `dept_id` 必须属于目标机构；填写时必须满足上述校区一致规则。
5. 校验角色：
   - `roles[]` 至少一项；每项包含 `roleCode`、`dataScopeType`、`scopeNodeId`（机构/校区/部门 ID；`self` 为 0）。
   - 恰好一项 `primary = true`；主岗位角色写入 `staff_profile.staff_role_id`。
   - 角色属于该机构且启用；角色数据范围不超过操作者数据范围；角色权限点集合是操作者权限点的子集。
   - V2 不允许分配预留业务权限点；角色包含预留权限点时拒绝。
6. 校验防提权：不能分配平台角色；不能分配 `institution_admin`（除非操作者是平台管理员）；不能分配超出自身范围的校区/部门。
7. 生成/校验 `staff_no`：
   - 若传入，机构内唯一；冲突返回 409 `DUPLICATE_STAFF_NO`。
   - 若未传入，按 `STAFF` + 机构 ID + 6 位序号生成；冲突时重试；仍失败返回 500 `STAFF_NO_GENERATION_FAILED`。
8. 创建 `sys_user`，创建 `staff_profile`，写入 `sys_user_role` 绑定（含主岗位角色和其他角色）。
9. 记录审计：操作者、目标用户、机构、校区、部门、角色、请求 ID。
10. 返回用户 ID、职员档案 ID、角色列表、生效的数据范围。

异常：

- 手机号/邮箱重复：409 `DUPLICATE_MOBILE` / `DUPLICATE_EMAIL`。
- 职员编号重复：409 `DUPLICATE_STAFF_NO`。
- 组织归属不一致：422 `ORG_SCOPE_MISMATCH`。
- 角色不存在/停用：404 `ROLE_NOT_FOUND` / 409 `ROLE_DISABLED`。
- 越权分配：403 `ROLE_SCOPE_EXCEEDED`。
- 预留权限点：422 `RESERVED_PERMISSION_NOT_ASSIGNABLE`。
- 机构上下文缺失/不匹配：403 `INSTITUTION_CONTEXT_REQUIRED` / `INSTITUTION_CONTEXT_MISMATCH`。

后置条件：

- 新用户 `sys_user.yn = 1`、`staff_profile.yn = 1`，立即可用。
- 主岗位角色与 `staff_profile.staff_role_id` 一致。
- 新用户只能访问其角色允许的接口和数据范围。
- 审计日志可查到本次创建。

### 5.4 平台用户创建流程

前置条件：

- 操作者是平台管理员，拥有 `platform:user:create`。
- 目标平台角色存在且启用。

主流程：

1. 平台管理员提交创建平台用户请求，选择平台角色（如 `platform_operator`）或机构管理员模式。
2. 校验基础信息与唯一性。
3. 校验平台角色分配权限；平台管理员可以分配所有内置平台角色。
4. 创建 `sys_user`，写入平台角色绑定。
5. 记录审计。
6. 返回用户 ID、平台角色、数据范围（平台全部）。

`userType` 取值：

- `platform_operator`：只创建平台角色，不创建 `staff_profile`。
- `institution_admin`：创建 `sys_user` + `staff_profile`，绑定目标机构的 `institution_admin` 角色；请求体 `institutionId` 是目标机构。
- 普通机构员工不通过该接口创建；平台管理员使用 `/institutions/{institution_id}/users` 创建。

`GET /api/v1/platform/users` 的范围：

- 默认返回平台运营 + 机构管理员（平台直接管理的账号）。
- 支持 `userType` 过滤；普通机构员工只在机构用户列表中返回。
- 支持 `keyword`、`status`、`pageNo`、`pageSize`。

### 5.5 机构管理员创建流程

前置条件：

- 操作者是平台管理员。
- 目标机构存在且启用。
- 目标用户已存在或同时创建。

主流程：

1. 平台管理员选择机构，提交机构管理员任命请求。
2. 服务端校验目标用户未在该机构拥有冲突角色。
3. 绑定机构内置角色 `institution_admin`，范围节点为该机构。
4. 如该机构尚无负责人，可同时写入 `org_institution_manager`；如已有负责人，则只增加管理员角色，不改变负责人事实。
5. 记录审计。
6. 返回结果。

规则：

- 一个机构可以有多个机构管理员角色持有者，但 `org_institution_manager` 只保留一个当前负责人。
- 负责人表是业务事实；V2 不提供负责人任命/卸任接口。平台管理员创建机构管理员时“可同时写入”负责人关系，属于创建流程内的可选动作，不是独立接口。
- 机构管理员不能创建新的机构管理员；需要平台管理员操作。

### 5.6 学员与批量导入

- 学员由数据生成器、内部导入或订单链路创建，不通过管理端“新建用户”接口自助注册。
- 学员默认只有隐式学员身份：可访问公共课程、本人购物车、收藏、订单、支付、学习、工单、评价等自助接口。
- 学员不能访问任何平台/机构管理接口。
- **V2 不提供对外批量导入 API**；存量用户由内部迁移/回填脚本处理，要求幂等（见 9.4/9.5）。
- 数据生成器的 `smoke` / `full` profile 必须能生成角色、权限点、用户角色绑定（见 11.5）。

### 5.7 用户更新

可更新字段：

- 基础信息：昵称、真实姓名、手机号、邮箱、性别、生日、头像。
- 员工信息：校区、部门、职员编号、教师介绍。
- 角色：通过独立接口分配/替换，不通过基础信息更新接口修改。
- 状态：通过停用/启用接口修改。

规则：

- 手机号、邮箱修改后仍需全局唯一。
- 校区/部门变更必须满足组织归属约束；变更后数据范围立即按新组织计算。若用户存在 `campus`/`department` 范围的角色绑定，必须在同一事务内将绑定的 `scope_node_id` 更新到新校区/部门，或拒绝本次变更；不能保留指向旧节点的绑定。
- 机构归属不允许通过普通更新接口修改；跨机构调动的处理：
  - V2 不支持“调动”接口。
  - 同一自然人可在多个机构拥有 `staff_profile`；如需在新机构任职，由有权限的管理员在新机构创建员工档案。
  - 如需结束原机构任职，使用机构任职停用，不删除历史数据。
- V2 不提供本人资料修改接口；本人资料修改属于未来需求。管理端修改受 `user:account:update` 和范围约束。

### 5.8 停用与启用

V2 区分两种停用：

| 类型 | 操作者 | 作用对象 | 效果 | 错误码 |
| --- | --- | --- | --- | --- |
| 全局账号停用 | 平台管理员 | `sys_user.yn = 0` | 该用户所有需登录请求被拒绝，包括学员自助和其他机构任职 | `ACCOUNT_DISABLED` |
| 机构任职停用 | 机构管理员（本机构） | `staff_profile.yn = 0`，并停用该机构的 `sys_user_role` 绑定 | 该用户在本机构的管理访问被拒绝；本人自助和其他机构任职不受影响 | `MEMBERSHIP_DISABLED` |

规则：

- 机构管理接口 `POST /institutions/{institution_id}/users/{user_id}/disable` 只能做“机构任职停用”，不能做全局账号停用。
- 平台管理接口 `POST /platform/users/{user_id}/disable` 做全局账号停用，仅平台管理员可用。
- 启用：
  - 全局启用恢复 `sys_user.yn = 1`。
  - 机构任职启用恢复 `staff_profile.yn = 1`，但**不自动恢复已撤销的角色绑定**；管理员需显式重新分配。
- 禁止停用自己（全局或机构任职均禁止）。
- 禁止全局停用最后一个启用的平台管理员。
- 禁止机构任职停用某机构最后一个启用的机构管理员。
- 停用不删除用户、不删除档案、不删除历史业务数据。
- 停用/启用均写审计，并同步失效权限缓存。
- 重复停用已停用账号：409 `USER_ALREADY_DISABLED`；重复启用已启用账号：409 `USER_ALREADY_ENABLED`。

### 5.9 角色分配与撤销

- 角色分配必须指定机构上下文（平台角色除外）和范围节点。
- 分配前校验：角色启用、属于目标机构、权限点是操作者权限子集、数据范围不超过操作者范围。
- `PUT /institutions/{institution_id}/users/{user_id}/roles` 是**整体替换**：
  - 请求必须包含完整的 `roles[]`，恰好一个 `primary = true`。
  - 服务端在事务内删除/停用旧绑定、写入新绑定，并同步 `staff_profile.staff_role_id = primaryRoleCode`。
  - 不允许移除主岗位角色而不提供新的主岗位角色；否则 422 `PRIMARY_ROLE_REQUIRED`。
  - 不允许把 `institution_admin` 从最后一个机构管理员身上移除；否则 403 `LAST_ADMIN_PROTECTED`。
- 撤销角色后，如果用户在该机构不再有任何角色，则只能使用学员自助能力（如果同时是学员）或被拒绝访问机构管理接口。
- 角色分配/撤销立即生效，写审计。
- 平台角色分配 `PUT /platform/users/{user_id}/platform-roles` 同样是整体替换；不能移除最后一个平台管理员角色。

### 5.10 安全保护规则汇总

| 规则 | 说明 |
| --- | --- |
| 禁止自我提权 | 不能给自己分配超出当前有效权限的角色或数据范围 |
| 禁止越权授予 | 不能给他人分配超出自己权限的角色或数据范围 |
| 禁止跨机构 | 机构角色只能绑定本机构；机构管理员不能操作其他机构 |
| 禁止停用自己 | 任何管理员不能停用自己的账号或本机构任职 |
| 最后平台管理员保护 | 任意时刻至少一个启用的 `platform_admin` 绑定 |
| 最后机构管理员保护 | 每个机构任意时刻至少一个启用的 `institution_admin` 绑定 |
| 保护覆盖范围 | 全局停用、机构任职停用、角色整体替换、角色停用/删除、负责人关系变更（如未来实现）均需校验 |
| 并发安全 | 校验与写入必须在同一事务内，并对管理员绑定加行锁；防止两个管理员并发互相停用/撤角导致归零 |
| 内置角色保护 | 内置角色不可删除、不可停用、不可修改权限点 |
| 角色占用保护 | 有用户绑定或作为主岗位的角色不可删除 |
| 审计不可篡改 | 审计日志只追加，不提供修改/删除接口 |
| 平台范围旁路 | 平台管理员/运营可跨机构，但仍受权限点约束；不要求机构成员资格 |

最后管理员不变量的定义：

- 平台管理员：`sys_user_role` 中引用 `platform_admin` 角色、`yn = 1`，且对应用户 `sys_user.yn = 1` 的绑定数量 ≥ 1。
- 机构管理员：某机构下 `sys_user_role` 中引用 `institution_admin` 角色、`yn = 1`，且对应 `staff_profile.yn = 1`、`sys_user.yn = 1` 的绑定数量 ≥ 1。
- 事务内先 `SELECT ... FOR UPDATE` 锁定相关管理员绑定，再做变更；并发请求只允许一个成功，或两个都失败但保留至少一个管理员。

## 6. 角色与权限管理

### 6.1 权限点目录管理

- 平台管理员维护权限点目录；V2 不开放运行时新增权限点，权限点随平台版本发布预置。
- 权限点编码、名称、领域、动作、风险级别、状态、是否 V2 可分配构成目录项。
- 权限点停用后，已绑定该权限点的角色立即失去该权限；停用前必须提示影响范围。
- 机构管理员可以读取“可分配权限点”子集，用于创建本机构角色；不能新增或修改权限点。
- 权限目录接口按调用者裁剪：
  - 平台管理员/平台运营：返回全量目录，含预留权限点。
  - 机构管理员：只返回 V2 可分配的机构侧权限点（用户、角色、组织只读、审计），且只返回操作者自身拥有的权限点；预留权限点不返回或标记 `assignable = false`。
- 角色创建/更新接口必须再次校验：所选权限点必须是 V2 可分配、且在操作者权限子集内。

### 6.2 机构角色管理

机构管理员可以：

- 查看本机构角色列表（含内置角色和自定义角色）。
- 创建自定义角色：角色编码、名称、类别（可空）、数据范围类型、权限点集合、排序号。
- 修改自定义角色的名称、类别、排序号、权限点集合。
- 停用/启用自定义角色。
- 删除未被使用的自定义角色；已绑定用户的角色只能停用，不能删除。

限制：

- 内置角色的编码、数据范围类型、权限点集合不可修改；只允许平台管理员在版本升级时调整模板。
- 自定义角色的权限点集合必须是操作者权限点的子集；数据范围类型不能超过操作者数据范围。
- 角色编码在机构内唯一；不能与内置角色编码冲突。
- 角色停用后，绑定用户立即失去该角色权限；重新启用后恢复。
- 角色权限变更必须使所有绑定用户的权限缓存失效。
- 所有角色变更写审计。
- 删除采用软删除（`yn = 0`），不物理删除；删除后角色编码不可复用。
- 角色仍被 `sys_user_role` 引用或作为 `staff_profile.staff_role_id` 时，拒绝删除，返回 409 `ROLE_IN_USE`。
- `role_category` 对自定义角色可为空；数据库需允许 NULL 或增加 `other` 枚举值。内置角色保留原类别。

### 6.3 平台角色管理

- V2 平台角色为内置角色，不由业务人员创建。
- 平台管理员可以查看平台角色及其权限点。
- 平台角色分配只能由平台管理员执行。
- 平台角色权限模板由平台版本维护；变更需走发布流程。
- 平台角色不可删除、不可停用。

### 6.4 内置角色权威表

以下表是 V2 唯一权威的角色-权限定义；第 7 章矩阵和附录 A 仅作展开，若与本节冲突，以本节为准。

| 角色 | 范围 | V2 默认权限点 | V2 可分配角色白名单 | 备注 |
| --- | --- | --- | --- | --- |
| `platform_admin` | 平台全部 | `platform:user:read/create/update/disable`、`platform:role:read/assign`、`platform:institution:read`、`user:account:read/create/update/disable`、`user:role:assign`、`user:sensitive:read`、`role:definition:read/manage`、`permission:catalog:read`、`org:campus:read`、`org:department:read`、`audit:log:read` | 任意启用平台角色；任意启用机构角色 | 拥有全部 V2 权限；可通过平台旁路操作任意机构；不能停用/撤角最后一个平台管理员 |
| `platform_operator` | 平台全部（只读） | `platform:user:read`、`platform:role:read`、`platform:institution:read`、`user:account:read`、`role:definition:read`、`permission:catalog:read`、`org:campus:read`、`org:department:read`、`audit:log:read` | 无 | 可跨机构只读机构用户/角色/组织/审计；不含创建/修改/停用/分配；业务只读权限点为预留 |
| `institution_admin` | 本机构 | `user:account:read/create/update/disable`、`user:role:assign`、`user:sensitive:read`、`role:definition:read/manage`、`permission:catalog:read`、`org:campus:read`、`org:department:read`、`audit:log:read` | 本机构启用角色，**不含 `institution_admin`** | 不能创建/分配机构管理员；不能操作其他机构 |
| `campus_admin` | 本校区 | `user:account:read`、`role:definition:read`、`org:campus:read`、`org:department:read`、`audit:log:read`（可选） | 数据范围不超过本校区的普通员工角色；不含管理角色 | `user:account:create/update/disable`、`user:role:assign` 默认不授予，可由机构管理员通过自定义角色授予 |
| `department_manager` | 本部门 | `user:account:read`、`role:definition:read`、`org:campus:read`、`org:department:read` | 无 | 默认只读；不授予创建/停用/角色分配 |
| `teacher` / `academic` / `sales` / `operations` / `service` | 按模板 | 无管理权限点；自助接口不依赖角色 | 无 | 业务管理权限点为预留；待业务管理接口上线后启用 |
| `learner` | 仅本人 | 无管理权限点 | 无 | 隐式角色，只访问本人自助接口 |

说明：

- `campus_admin` 的默认模板按 Q3 采用“默认不创建用户”；如机构需要，机构管理员可创建自定义角色授予 `user:account:create`，但数据范围仍不得超过本校区。
- `platform_operator` 的业务只读权限点（订单、退款、工单、课程）为未来预留，V2 无对应接口，因此不列入默认权限；未来业务管理接口上线时再启用。
- `teacher` 等业务角色在 V2 中不授予任何管理权限点，避免“有角色但无接口”的误解。

### 6.5 可分配角色白名单

| 操作者 | 可分配角色 |
| --- | --- |
| 平台管理员 | 任意启用平台角色；任意启用机构角色 |
| 机构管理员 | 本机构启用角色，排除 `institution_admin` |
| 校区负责人（被授予 `user:role:assign`） | 数据范围不超过本校区的普通员工角色；排除所有管理角色 |
| 部门负责人 | 无角色分配权限 |
| 其他角色 | 无 |

“管理角色”指 `institution_admin`、`campus_admin`、`department_manager` 以及任何包含 `user:account:create`、`user:account:disable`、`user:role:assign`、`role:definition:manage` 的自定义角色。校区/部门负责人不得分配管理角色。

## 7. 权限矩阵

### 7.1 V2 已实现权限矩阵

| 权限点 | 平台管理员 | 平台运营 | 机构管理员 | 校区负责人 | 部门负责人 | 学员 |
| --- | --- | --- | --- | --- | --- | --- |
| `platform:institution:read` | ✓ | ✓ | — | — | — | — |
| `platform:user:read` | ✓ | ✓ | — | — | — | — |
| `platform:user:create` | ✓ | — | — | — | — | — |
| `platform:user:update` | ✓ | — | — | — | — | — |
| `platform:user:disable` | ✓ | — | — | — | — | — |
| `platform:role:read` | ✓ | ✓ | — | — | — | — |
| `platform:role:assign` | ✓ | — | — | — | — | — |
| `user:account:read` | ✓ | ✓（只读） | ✓ | ✓（本校区） | ✓（本部门） | — |
| `user:account:create` | ✓ | — | ✓ | △（需授予） | △（需授予） | — |
| `user:account:update` | ✓ | — | ✓ | △（需授予） | — | — |
| `user:account:disable` | ✓ | — | ✓ | △（需授予） | — | — |
| `user:role:assign` | ✓ | — | ✓ | △（需授予，不得分配管理角色） | — | — |
| `user:sensitive:read` | ✓ | — | ✓ | — | — | — |
| `role:definition:read` | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| `role:definition:manage` | ✓ | — | ✓ | — | — | — |
| `permission:catalog:read` | ✓ | ✓ | ✓ | — | — | — |
| `org:campus:read` | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| `org:department:read` | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| `audit:log:read` | ✓（全部） | ✓（全部，只读） | ✓（本机构） | △（本校区，需授予） | — | — |

图例：✓ = 默认授予；△ = 默认不授予，可由上级管理员通过自定义角色授予；— = 不可授予。

### 7.2 预留业务权限矩阵（V2 不可分配）

以下权限点为未来业务管理接口预留，V2 无对应接口，**不能分配给任何角色**。列出仅用于未来扩展和总体设计参考。

| 领域 | 权限点 | 未来消费接口 |
| --- | --- | --- |
| 课程 | `course:series:read/manage`、`course:cohort:read/manage`、`course:session:read/manage`、`course:asset:manage` | 课程/班次/课次管理接口 |
| 学习 | `study:progress:read`、`study:homework:manage`、`study:exam:manage`、`study:attendance:manage` | 学习管理接口 |
| 交易 | `order:order:read/manage`、`payment:record:read/manage`、`refund:request:read/approve` | 订单/支付/退款管理接口 |
| 营销 | `coupon:coupon:read/manage`、`consultation:record:read/manage` | 营销管理接口 |
| 服务 | `ticket:ticket:read/handle/assign`、`review:review:read/manage` | 工单/评价管理接口 |
| 组织 | `platform:institution:manage`、`org:campus:manage`、`org:department:manage` | 组织主数据 CRUD |
| 报名 | `enrollment:record:read/manage` | 报名关系管理接口 |

这些权限点可以出现在权限目录中并标记 `assignable = false`，但角色创建/更新必须拒绝。

### 7.3 现有接口的授权处理（已核对）

| 类别 | 现有接口 | 当前行为 | V2 处理 |
| --- | --- | --- | --- |
| 公共查询 | `GET /series`、`GET /series/{id}`、`GET /series/{id}/cohorts`、`GET /cohorts/{id}`、`GET /cohorts/{id}/reviews` | 不传 `X-User-Id` 可访问 | 保持公开；`X-User-Id` 可选，仅用于个人关联信息 |
| 本人自助 | `/me/*`、购物车、收藏、订单、支付、退款申请、优惠券、咨询、学习中心、课次/视频/作业/考试、工单、评价 | 校验启用用户；多数接口已有归属校验 | 保持本人语义；实现阶段逐条审计归属校验，补齐遗漏；不因角色放宽 |
| 系统回调 | `POST /payment-notifications/mock` | 校验 `X-Demo-Payment-Signature` | 保持签名校验；不读取 `X-User-Id` |
| 管理操作 | V2 新增平台/机构用户、角色、权限目录、审计、组织只读接口 | 无 | 按第 7.1 权限矩阵和数据范围校验 |

重要原则：

- 不把现有 `/orders`、`/refund-requests`、`/service-tickets` 等本人接口改成“管理员可以看到全部”的接口；管理员使用未来新增的管理端接口。
- 这样既保持现有测试和客户端兼容，又避免同一接口因角色不同而返回完全不同语义。
- 新增 `GET /me/permissions` 供前端做菜单/按钮级展示；前端隐藏不等于后端放行，后端仍必须校验。
- 现有归属校验函数（如 `ensure_order_owned`、`ensure_ticket_owned`、`ensure_cohort_rel`、`ensure_session_access`）应保留，并在实现阶段做一次覆盖审计。

## 8. 接口需求

### 8.1 公共约定

- 请求头：
  - `X-User-Id`：必填（公共接口可选），值为 `sys_user.id`；必须由受信网关注入。
  - `X-Institution-Id`：仅用于无路径的机构范围接口；嵌套接口使用路径参数。
  - `X-Request-Id`：可选；客户端传入时用于审计串联；缺失时服务端生成，并在响应头 `X-Request-Id` 返回。
- 响应格式保持 `{code, message, data}`。
- 分页保持 `pageNo` / `pageSize`，默认 20，最大 100。
- 时间格式保持 `YYYY-MM-DD HH:mm:ss`，时区语义为 Asia/Shanghai。
- 错误码见第 12 章。
- 所有管理接口必须做权限校验、数据范围校验、审计记录。
- 所有写接口必须做参数校验和唯一性校验。
- 管理接口应支持可配置速率限制；默认阈值由部署配置，验收以“配置生效、超限返回 429”为准。

### 8.2 上下文来源表

| 接口 | 机构上下文来源 | 必需性 |
| --- | --- | --- |
| `/api/v1/platform/*` | 无 | 否；请求体 `institutionId` 是目标对象 |
| `/api/v1/institutions/{institution_id}/*` | 路径参数 | 是；若同时传 `X-Institution-Id` 必须一致 |
| `/api/v1/me/*` | 无 | 否 |
| `/api/v1/audit-logs` | `X-Institution-Id` | 平台角色可省略（查全部）；机构角色多机构时必须传，单机构可推断 |
| `/api/v1/permissions` | 无 | 否；按角色裁剪返回 |

### 8.3 新增接口清单（V2）

#### 8.3.1 当前身份与权限

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/v1/me/permissions` | 查询当前用户的有效角色、数据范围、权限点、机构列表 | 仅需启用用户 |
| GET | `/api/v1/me/institutions` | 查询当前用户可用的机构上下文列表 | 仅需启用用户 |

`GET /me/permissions` 返回要求：

- `userId`
- `isLearner`：是否拥有学员档案
- `platformRoles[]`：平台角色编码、名称
- `institutionMemberships[]`：机构 ID、机构名称、校区/部门节点、角色列表、数据范围、权限点列表
- `contextRequired`：用户属于多个机构且未传 `X-Institution-Id` 时为 `true`
- `permissions[]`：当前上下文的权限点；无上下文且多机构时返回平台权限点或空列表
- 不返回手机号、邮箱等敏感信息

上下文规则：

- 传 `X-Institution-Id` 时，必须是当前用户的启用成员关系，否则 403 `MEMBERSHIP_DISABLED`。
- 未传且只有一个机构成员关系时，自动使用该机构。
- 未传且有多个机构成员关系时，返回全部成员关系，`contextRequired = true`，`permissions` 只返回平台权限点（如有）。

#### 8.3.2 平台用户管理

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/v1/platform/users` | 分页查询平台运营 + 机构管理员 | `platform:user:read` |
| POST | `/api/v1/platform/users` | 创建平台运营或机构管理员 | `platform:user:create` |
| GET | `/api/v1/platform/users/{user_id}` | 查询平台用户详情 | `platform:user:read` |
| PATCH | `/api/v1/platform/users/{user_id}` | 修改平台用户基础信息 | `platform:user:update` |
| POST | `/api/v1/platform/users/{user_id}/disable` | 全局停用平台用户 | `platform:user:disable` |
| POST | `/api/v1/platform/users/{user_id}/enable` | 全局启用平台用户 | `platform:user:disable` |
| PUT | `/api/v1/platform/users/{user_id}/platform-roles` | 整体替换平台角色 | `platform:role:assign` |
| GET | `/api/v1/platform/roles` | 查询平台角色与权限 | `platform:role:read` |
| GET | `/api/v1/permissions` | 查询权限点目录（按角色裁剪） | `permission:catalog:read` |

创建平台用户请求字段：

- `userType`：`platform_operator` / `institution_admin`
- `nickname`：必填
- `realName`：可选
- `mobile` / `email`：至少一个，全局唯一
- `gender`：可选
- `birthday`：可选，必须早于当前日期
- `platformRoleCodes[]`：创建平台运营时必填
- `institutionId` + `roleCode`：创建机构管理员时必填；角色必须是目标机构的 `institution_admin`
- `remark`：可选

行为要求：

- 创建机构管理员时，同时创建/校验 `staff_profile`，绑定机构管理员角色。
- 创建平台运营时，不创建 `staff_profile`，只写入平台角色绑定。
- 不能通过该接口直接创建学员或普通机构员工。
- 平台管理员不能创建超出自身权限的角色；平台管理员默认拥有全部平台权限，但仍受“最后一个平台管理员”保护。
- `PUT platform-roles` 整体替换平台角色；不能移除最后一个 `platform_admin`，否则 403 `LAST_ADMIN_PROTECTED`。
- `GET /platform/users` 默认只包含平台运营 + 机构管理员；支持 `userType` 过滤；普通机构员工不在该列表。

#### 8.3.3 机构用户与角色管理

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/v1/institutions/{institution_id}/users` | 分页查询本机构用户 | `user:account:read` |
| POST | `/api/v1/institutions/{institution_id}/users` | 创建本机构员工 | `user:account:create` |
| GET | `/api/v1/institutions/{institution_id}/users/{user_id}` | 查询本机构用户详情 | `user:account:read` |
| PATCH | `/api/v1/institutions/{institution_id}/users/{user_id}` | 修改本机构用户 | `user:account:update` |
| POST | `/api/v1/institutions/{institution_id}/users/{user_id}/disable` | 机构任职停用 | `user:account:disable` |
| POST | `/api/v1/institutions/{institution_id}/users/{user_id}/enable` | 机构任职启用 | `user:account:disable` |
| PUT | `/api/v1/institutions/{institution_id}/users/{user_id}/roles` | 整体替换本机构角色 | `user:role:assign` |
| GET | `/api/v1/institutions/{institution_id}/roles` | 查询本机构角色 | `role:definition:read` |
| POST | `/api/v1/institutions/{institution_id}/roles` | 创建本机构自定义角色 | `role:definition:manage` |
| PATCH | `/api/v1/institutions/{institution_id}/roles/{role_id}` | 修改本机构自定义角色 | `role:definition:manage` |
| DELETE | `/api/v1/institutions/{institution_id}/roles/{role_id}` | 软删除本机构自定义角色 | `role:definition:manage` |
| PUT | `/api/v1/institutions/{institution_id}/roles/{role_id}/permissions` | 设置角色权限点 | `role:definition:manage` |

创建机构员工请求字段：

- `nickname`：必填
- `realName`：可选
- `mobile` / `email`：至少一个，全局唯一
- `gender`：可选
- `birthday`：可选
- `campusId`：校区级员工必填；机构级员工可为空
- `deptId`：可选；填写时必须满足 5.3 的部门-校区规则
- `staffNo`：可选；为空时按规则生成；机构内唯一
- `roles[]`：必填，至少一项。每项包含：
  - `roleCode`：角色编码
  - `dataScopeType`：`institution` / `campus` / `department` / `self`
  - `scopeNodeId`：机构/校区/部门 ID；`self` 传 0
  - `primary`：布尔；恰好一项为 `true`
- `teacherIntro`：仅教师类角色可填
- `remark`：可选

角色整体替换请求：

- `roles[]`：结构与创建一致，必须是完整集合
- 恰好一个 `primary = true`
- 服务端事务内更新 `sys_user_role` 和 `staff_profile.staff_role_id`
- 不能移除最后一个机构管理员角色；不能移除主岗位角色而不提供新的主岗位
- 不能分配预留权限点角色

列表查询要求：

- 支持 `keyword`（昵称/姓名/手机号/邮箱/职员编号）、`roleCode`、`status`（`active` / `disabled`）、`campusId`、`deptId`、`pageNo`、`pageSize`。
- 机构管理员可看本机构全部；校区负责人只看本校区；部门负责人只看本部门。
- 无 `user:sensitive:read` 权限时，手机号/邮箱脱敏返回。
- 默认只返回 `staff_profile.yn = 1` 的任职记录；`status=disabled` 可查已停用任职。
- 同一个 `sys_user` 在多个机构任职时，按机构上下文只返回当前机构的那条任职记录。
- 更新机构用户时，若变更 `campusId`/`deptId`，服务端必须同步更新该用户在当前机构内 `campus`/`department` 范围的角色绑定节点；无法同步时拒绝更新（422 `ORG_SCOPE_MISMATCH` 或 409 `ROLE_SCOPE_EXCEEDED`），不得留下旧节点绑定。

#### 8.3.4 组织只读接口

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/v1/platform/institutions` | 分页查询机构列表 | `platform:institution:read` |
| GET | `/api/v1/platform/institutions/{institution_id}` | 查询机构详情 | `platform:institution:read` |
| GET | `/api/v1/institutions/{institution_id}/campuses` | 查询本机构校区列表 | `org:campus:read` |
| GET | `/api/v1/institutions/{institution_id}/departments` | 查询本机构部门列表 | `org:department:read` |

要求：

- 只读，不提供创建/修改/删除。
- 机构角色只能查本机构；平台角色可查任意机构。
- 校区列表支持 `yn=1` 过滤；部门列表支持 `campusId` 过滤。
- 返回字段至少包含 ID、编码、名称、启用状态、所属机构/校区/父部门。

#### 8.3.5 审计日志

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/v1/audit-logs` | 分页查询审计日志 | `audit:log:read` |
| GET | `/api/v1/audit-logs/{audit_id}` | 查询审计详情 | `audit:log:read` |

查询条件：`operatorUserId`、`action`、`resourceType`、`targetUserId`、`institutionId`、`result`、`from`、`to`、`pageNo`、`pageSize`。

要求：

- 平台管理员/平台运营可查全部；机构管理员只能查本机构；校区负责人只能查本校区（需授予权限）。
- `institutionId` 查询参数只是过滤器，不是上下文；必须落在调用者范围节点集合内，否则 403 `DATA_SCOPE_DENIED`。
- 机构角色调用时必须按 8.2 提供上下文；平台角色可省略。
- 审计日志只读，不提供修改/删除接口。
- 返回内容不得包含密码、Token（本版没有），手机号/邮箱按权限脱敏。

### 8.4 现有接口变更要求

| 变更 | 要求 |
| --- | --- |
| 身份校验 | 保持 `X-User-Id` 规则；全局停用返回 403 `ACCOUNT_DISABLED`；过渡期可保留旧 `USER_NOT_FOUND_OR_DISABLED`，见 Q7 |
| 本人接口 | 保留并审计“资源属于当前用户”的校验；不得因角色不同而放宽 |
| 公共接口 | 保持公开；可选 `X-User-Id` 行为不变 |
| 新增管理接口 | 必须登记到路由契约测试 `EXPECTED_ROUTES` |
| 错误码 | 新增权限/范围/机构上下文/任职停用错误码；不得用 200 表示失败 |
| 审计 | 管理类写操作必须写审计；有合法身份的拒绝事件写审计 |

### 8.5 错误响应要求

- 权限不足：403 `PERMISSION_DENIED`，消息不包含具体缺失的权限点（可记录在审计/日志中，不回传给调用方）。
- 数据范围不足：403 `DATA_SCOPE_DENIED`，不返回目标资源是否存在。
- 机构上下文问题：403 `INSTITUTION_CONTEXT_REQUIRED` / `INSTITUTION_CONTEXT_MISMATCH`。
- 全局停用：403 `ACCOUNT_DISABLED`；机构任职停用：403 `MEMBERSHIP_DISABLED`。
- 资源不存在：404，仅在调用者有权进入该范围时返回；跨范围访问统一用 403，避免探测。
- 唯一性冲突：409。
- 参数校验：422。

### 8.6 幂等与并发

| 操作 | 幂等/冲突语义 |
| --- | --- |
| 创建用户 | 手机号/邮箱/职员编号重复 → 409；不提供幂等键；客户端重试前应查询 |
| 全局停用/启用 | 已停用再停用 → 409 `USER_ALREADY_DISABLED`；已启用再启用 → 409 `USER_ALREADY_ENABLED` |
| 机构任职停用/启用 | 同上，错误码分别为 `MEMBERSHIP_ALREADY_DISABLED` / `MEMBERSHIP_ALREADY_ENABLED` |
| 角色整体替换 | 相同角色集合重复提交 → 200，结果幂等；事务内同步主岗位 |
| 角色删除 | 已删除角色再次删除 → 404 `ROLE_NOT_FOUND`；有引用 → 409 `ROLE_IN_USE` |
| 最后管理员校验 | 事务 + 行锁；并发请求不得同时成功导致归零 |
| `X-Request-Id` | 可选；服务端缺失时生成并在响应头返回；审计使用该值 |

## 9. 数据模型需求

本节只定义逻辑实体与约束，不包含建表 SQL；具体表名、字段类型、索引和迁移脚本在实现计划中确定。

### 9.1 逻辑实体

| 实体 | 作用 | 关键属性 |
| --- | --- | --- |
| 权限点 `Permission` | 平台级权限目录 | 编码、名称、领域、动作、风险级别、状态、是否 V2 可分配 |
| 角色 `Role` | 平台/机构角色定义 | 角色范围、所属机构、编码、名称、类别、最大数据范围、是否内置、状态 |
| 角色权限关系 `RolePermission` | 角色包含哪些权限点 | 角色 ID、权限点 ID |
| 用户角色绑定 `UserRole` | 用户在哪个节点拥有哪个角色 | 用户 ID、角色 ID、角色类型、机构 ID、范围节点类型、范围节点 ID、授权人、授权时间、状态 |
| 审计日志 `AuditLog` | 敏感操作与拒绝事件 | 操作者、动作、资源类型、资源 ID、机构/校区/部门、目标用户、结果、错误码、请求 ID、时间、IP、详情 |
| 用户 `User` | 现有 `sys_user` | 账号主体、全局启用状态 |
| 职员档案 `StaffProfile` | 现有 `staff_profile` | 用户与机构的任职关系、校区、部门、主岗位角色、机构任职状态 |
| 学员档案 `StudentProfile` | 现有 `student_profile` | 学员身份 |
| 组织 `Institution/Campus/Department` | 现有组织主数据 | 机构、校区、部门层级 |
| 负责人关系 `Manager` | 现有三级负责人表 | 当前负责人事实；V2 不作为授权来源 |

### 9.2 推荐物理落地方式

为减少对现有表和外键的破坏，建议：

- 复用并扩展 `org_staff_role` 作为“机构角色”表：增加 `data_scope_type`、`built_in`、`description`；`role_category` 允许 NULL；已有 `yn`。
- 新增 `sys_permission` 权限点目录表。
- 新增 `sys_user_role` 用户角色绑定表：
  - `user_id`
  - `role_type`：`platform` / `institution`
  - `role_id`：平台角色 ID 或机构角色 ID
  - `institution_id`：平台角色为空/0，机构角色必填
  - `scope_node_type`：`platform` / `institution` / `campus` / `department` / `self`
  - `scope_node_id`：平台/本人为 0，其余为对应 ID
  - `yn`、`granted_by`、`granted_at`、`created_at`、`updated_at`
  - 唯一键：`(user_id, role_type, role_id, scope_node_type, scope_node_id)`，避免可空列导致的唯一性失效。
- 新增 `org_role_permission` 机构角色-权限点关系表。
- 新增 `sys_platform_role`、`sys_platform_role_permission` 平台角色表；平台角色不放进 `org_staff_role`。
- 新增 `sys_audit_log` 审计表，只追加。
- `staff_profile.staff_role_id` 继续表示“主岗位角色”，用于业务展示；授权以 `sys_user_role` 为准。创建员工时必须同时写入主岗位角色和至少一条用户角色绑定，且主岗位角色必须在绑定集合中。
- 机构/校区/部门仍使用现有表，不新增组织 CRUD。

如果实现阶段选择统一角色表（`sys_role` 替代 `org_staff_role`），必须提供一次性迁移方案，并保证 `staff_profile`、`session_teacher_rel` 等现有外键不受影响；不允许长期双写两套角色。

### 9.3 约束

- 角色编码：平台角色全局唯一；机构角色在机构内唯一。
- `sys_user_role.institution_id` 必须与机构角色所属机构一致；平台角色绑定的 `institution_id` 为 0/空。
- `sys_user_role` 的范围节点必须属于该机构；范围类型必须与角色允许的最大范围兼容。
- 同一用户同一角色同一节点不允许重复绑定（由唯一键保证）。
- 角色权限点必须存在于启用的权限点目录，且 V2 中必须是可分配权限点。
- 审计日志不允许更新/删除；只允许插入和查询。
- 业务表保留 `yn` 软删除约定；审计表只追加，不使用软删除。
- `org_staff_role.role_category` 需允许 NULL 或增加 `other` 枚举，以支持自定义角色；内置角色保留原类别。
- `(institution_id, role_code)` 唯一键在软删除后仍会阻止复用编码；文档明确“删除后编码不可复用”。
- `staff_profile.staff_role_id` 为 NOT NULL；角色软删除/停用前必须确保它不是任何启用职员档案的主岗位，否则拒绝。
- `sys_user_role` 的唯一键必须覆盖范围节点；不能依赖可空 `campus_id`/`dept_id` 的联合唯一（MySQL 下 NULL 可重复）。
- 审计日志记录 `institution_id`、`campus_id`、`dept_id`，以支持数据范围查询。

### 9.4 数据回填与迁移

现有约 5 万用户由生成器创建，V2 上线前必须回填权限数据，否则现有员工会失去管理能力或出现越权。

回填要求：

1. 为每个机构创建/补齐 V2 管理角色：`campus_admin`、`institution_admin`、`department_manager`。已有同编码角色不重复创建。教师/教务/销售/运营/客服沿用现有 10 个 `org_staff_role` 编码（如 `teacher_primary`、`academic_advisor`），不额外创建 `teacher`/`academic` 等重复角色；其权限模板按附录 C 映射。
2. 为每个权限点写入 `sys_permission`，标记 V2 是否可分配；预留业务权限点 `assignable = 0`。
3. 根据现有 `staff_profile.staff_role_id` 的角色类别，为用户创建至少一条 `sys_user_role` 绑定；数据范围按 `staff_profile` 的校区/部门推断。
4. 根据三级负责人表，为当前机构/校区/部门负责人补充对应管理角色绑定；同时，凡现有角色（如 `institution_manager`、`campus_manager`）映射到管理角色模板的用户，都应写入对应的规范管理角色绑定（`institution_admin` / `campus_admin` / `department_manager`），确保最后管理员不变量可计数。
5. 现有学员保持不变：不创建管理角色，按隐式学员处理。
6. 现有 `sys_user` 中没有 `staff_profile` 也没有 `student_profile` 的用户：只保留基础账号，默认无管理权限；如需使用，由管理员补角色。
7. 回填必须幂等、可重复执行；回填结果生成对账报告（用户数、角色数、绑定数、异常清单）。
8. 回填后运行权限回归测试，确保现有本人接口和公共接口行为不变。

存量 10 个 `org_staff_role` 的映射建议见附录 C。核心原则：

- 保留旧角色，不重绑 `staff_profile.staff_role_id`。
- 按角色类别映射到权限模板；管理岗位通过 `sys_user_role` 追加管理角色绑定。
- 现有负责人即使主岗位是 `academic` 类角色，也必须追加 `institution_admin` / `campus_admin` / `department_manager` 绑定。
- `department_manager` 角色在现有生成器中没有独立角色行，回填时按机构补齐。

### 9.5 新库初始化与存量迁移

V2 必须同时支持两种交付形态：

| 形态 | 要求 |
| --- | --- |
| 新库初始化 | 更新 `sql/edu.sql`，包含权限点、角色、绑定、审计表结构；`init_db.py` 可全新建库 |
| 存量库迁移 | 提供独立、幂等的迁移 + 回填方案，保留现有 `sys_user.id`、`staff_profile.id` 和业务数据；不得要求删库重建 |
| 生成器 | `generate/` 的 `smoke` / `full` profile 必须补充角色、权限点、用户角色绑定；现有数据生成顺序不破坏 |
| 测试数据 | 测试夹具需提供平台管理员、机构管理员、校区负责人、部门负责人、普通员工、学员各至少一个 |
| 对账 | 迁移后输出对账报告；验收以报告和自动化断言为准 |

## 10. 关键业务流程

### 10.1 平台管理员创建机构管理员

1. 平台管理员（受信网关注入身份）调用 `POST /platform/users`，`userType = institution_admin`，指定 `institutionId`、基础信息、机构管理员角色。
2. 服务端校验平台管理员权限、机构存在、手机号/邮箱唯一。
3. 创建 `sys_user`、`staff_profile`、`institution_admin` 角色绑定；如机构无负责人，可同时写入 `org_institution_manager`（可选动作，不是独立接口）。
4. 写审计 `USER_CREATED` + `USER_ROLE_GRANTED`。
5. 返回用户 ID、职员档案 ID、角色、数据范围。
6. 新机构管理员可进入本机构管理端，只能看到本机构数据。

异常：机构不存在 404；手机号/邮箱重复 409；角色不合法 422；无权限 403。

### 10.2 机构管理员创建校区负责人

1. 机构管理员在 `/institutions/{institution_id}/users` 提交创建请求，选择校区、部门、校区负责人角色。
2. 服务端校验机构管理员有 `user:account:create` 和 `user:role:assign`，且目标校区在本机构。
3. 校验角色权限是操作者权限子集、数据范围不超过本机构。
4. 创建用户、职员档案、角色绑定；写审计。
5. 如需维护负责人关系，由未来组织管理流程处理；V2 不提供任命接口。授权本身通过 `campus_admin` 角色完成。
6. 新校区负责人只能管理本校区用户；默认只读，创建/修改/停用需机构管理员授予。

### 10.3 机构管理员创建普通员工

1. 机构管理员选择校区/部门、普通员工角色（教师/教务/销售/运营/客服或自定义角色）。
2. 服务端校验组织归属、角色归属、防提权、预留权限点。
3. 创建用户、职员档案、角色绑定；写审计。
4. 新员工只能使用自助接口；V2 不授予业务管理权限；默认不能创建用户、不能改角色。

### 10.4 机构自定义角色

1. 机构管理员进入角色管理，选择“新建角色”。
2. 填写角色编码、名称、类别（可空）、数据范围类型，勾选 V2 可分配权限点。
3. 服务端校验权限点是操作者权限子集、V2 可分配、数据范围不超过操作者范围、编码不冲突。
4. 保存角色并写审计。
5. 机构管理员可将新角色分配给本机构员工；分配时仍做防提权和数据范围校验。

### 10.5 停用用户

**全局停用：**

1. 平台管理员选择用户，执行 `POST /platform/users/{id}/disable`。
2. 服务端校验：不是自己；不是最后一个平台管理员；目标存在。
3. 设置 `sys_user.yn = 0`，同步失效权限缓存，写审计。
4. 目标用户后续所有需登录请求返回 403 `ACCOUNT_DISABLED`。

**机构任职停用：**

1. 机构管理员或校区负责人（有权限）执行 `POST /institutions/{id}/users/{user_id}/disable`。
2. 服务端校验：目标在本机构范围内；不是自己；不是最后一个机构管理员。
3. 设置 `staff_profile.yn = 0`，停用该机构的 `sys_user_role` 绑定，同步失效缓存，写审计。
4. 目标用户在本机构的管理访问返回 403 `MEMBERSHIP_DISABLED`；本人自助和其他机构任职不受影响。

### 10.6 权限拒绝

1. 用户请求管理接口。
2. 服务端解析身份、机构上下文、角色、权限点、范围节点集合。
3. 任一步失败：返回对应 403 错误码；有合法身份的拒绝写审计。
4. 不返回目标资源是否存在、不返回缺失的权限点明细。
5. 401 不写业务审计，只记安全指标/日志。

### 10.7 学员访问

1. 学员通过 `X-User-Id` 访问公共课程或本人自助接口。
2. 公共接口直接返回；本人接口校验资源归属。
3. 学员访问任何 `/platform/*` 或 `/institutions/*` 管理接口返回 403 `PERMISSION_DENIED`。
4. 学员不能通过任何参数提升为员工或管理员。

### 10.8 多机构用户上下文

1. 用户同时在机构 A、B 任职。
2. 调用 `/institutions/{id}/*` 时，路径参数决定上下文；用户必须在目标机构有启用成员关系和角色。
3. 调用 `/audit-logs` 时，必须传 `X-Institution-Id`；未传返回 403 `INSTITUTION_CONTEXT_REQUIRED`。
4. 调用 `/me/permissions` 未传上下文时，返回两个成员关系，`contextRequired = true`。
5. 路径机构与 `X-Institution-Id` 冲突返回 403 `INSTITUTION_CONTEXT_MISMATCH`。

## 11. 非功能需求

### 11.1 安全与信任边界

- 默认拒绝：没有明确授予的权限点一律拒绝。
- 最小权限：新建用户默认不授予管理权限；机构角色默认模板保守。
- 防提权：角色分配、角色创建、数据范围设置都必须做“子集”校验。
- 机构隔离：机构范围角色永远不能跨机构；平台范围角色必须显式授权。
- 防枚举：跨范围访问不泄露资源存在性。
- 敏感数据：手机号/邮箱在列表和审计中按权限脱敏；日志不记录完整敏感信息。
- 审计：用户创建、更新、停用、角色变更、权限拒绝均记录；审计日志只追加。
- 信任边界：必须按 1.6 部署；直接暴露 API 时 V2 不构成生产安全边界。
- 管理接口应支持可配置速率限制和请求大小限制；验收以配置生效为准。

### 11.2 性能

- 单次权限判定在缓存命中时 p95 不超过 10ms；缓存未命中回源不超过 50ms。
- 测量口径：使用至少 1,000 个启用用户、20 个角色、200 个权限点的数据集；预热缓存后执行 10,000 次权限判定；取 p95。由实现阶段的性能测试验证。
- 列表接口必须分页，禁止一次返回全量用户。
- 权限判定不得引入 N+1 查询；批量列表按页批量加载角色/权限。
- 敏感操作同步失效；普通权限变更最长 60 秒失效。

### 11.3 可靠性

- 权限数据不可用时 fail closed，返回 503/500，不允许放行。
- 审计写入与敏感写操作保持原子性；审计写入失败时敏感操作失败并回滚。
- 拒绝事件审计可采用 best-effort，但必须有指标和日志兜底。
- 角色变更、用户停用等操作需支持重试幂等。
- 数据库唯一约束兜底手机号/邮箱/职员编号重复。
- 最后管理员校验与写入必须事务化并加锁。

### 11.4 可观测性

- 指标：401/403 次数、按错误码分布、权限缓存命中率、管理接口 p95 延迟、审计写入失败次数、最后管理员保护触发次数。
- 日志：结构化日志，包含 `request_id`、`user_id`、`institution_id`、`permission_code`、`result`。
- 告警：403 激增、审计写入失败、最后管理员保护触发、跨机构访问尝试。
- 审计查询支持按操作者、动作、目标用户、时间范围过滤。
- 401 只记安全指标/安全日志，不写业务审计；高频 401/403 应限流或采样。

### 11.5 兼容性

- 现有公共接口和本人自助接口的响应结构不变。
- 现有测试中“缺少 `X-User-Id` 返回 401”的行为保持。
- 现有 `EXPECTED_ROUTES` 契约测试必须更新，新增路由全部登记。
- 数据生成器必须补充角色/权限种子和用户角色绑定；`smoke` 与 `full` 两种 profile 都要可运行。
- 不改变现有金额、时间、分页约定。
- 旧错误码 `USER_NOT_FOUND_OR_DISABLED` 的兼容策略见 Q7。

### 11.6 可扩展性

- 新增权限点以目录数据为主，不需要改角色表结构。
- 新增管理接口必须声明权限点编码，并纳入权限矩阵。
- 机构可自定义角色，不需要平台发版。
- 未来可扩展业务管理接口、字段级权限、ABAC、外部 IdP；V2 不实现。
- 预留权限点在业务接口上线前不可分配，避免“有权限无接口”。

## 12. 错误码

| HTTP | 错误码 | 含义 | 触发场景 |
| --- | --- | --- | --- |
| 401 | `MISSING_USER_ID` | 缺少身份 | 未传 `X-User-Id` |
| 401 | `INVALID_USER_ID` | 身份非法 | `X-User-Id` 非数字 |
| 403 | `ACCOUNT_DISABLED` | 全局账号停用 | `sys_user.yn = 0` |
| 403 | `MEMBERSHIP_DISABLED` | 机构任职停用/无成员关系 | 目标机构 `staff_profile.yn = 0` 或不存在 |
| 403 | `PERMISSION_DENIED` | 权限不足 | 缺少角色/权限点 |
| 403 | `DATA_SCOPE_DENIED` | 数据范围不足 | 目标不在范围节点集合 |
| 403 | `INSTITUTION_CONTEXT_REQUIRED` | 缺少机构上下文 | 多机构用户未指定机构 |
| 403 | `INSTITUTION_CONTEXT_MISMATCH` | 机构上下文冲突 | 路径与请求头机构不一致 |
| 403 | `ROLE_SCOPE_EXCEEDED` | 角色越权分配 | 分配的角色/范围超过操作者 |
| 403 | `CANNOT_DISABLE_SELF` | 不能停用自己 | 停用当前登录用户 |
| 403 | `LAST_ADMIN_PROTECTED` | 最后管理员保护 | 停用/撤角/删角色导致管理员归零 |
| 403 | `PLATFORM_ROLE_REQUIRED` | 需要平台角色 | 访问平台管理接口但无平台角色 |
| 404 | `USER_NOT_FOUND` | 用户不存在 | 目标用户不存在（在调用者范围内） |
| 404 | `ROLE_NOT_FOUND` | 角色不存在 | 角色 ID/编码不存在 |
| 409 | `DUPLICATE_MOBILE` | 手机号重复 | 创建/更新手机号冲突 |
| 409 | `DUPLICATE_EMAIL` | 邮箱重复 | 创建/更新邮箱冲突 |
| 409 | `DUPLICATE_STAFF_NO` | 职员编号重复 | 机构内职员编号冲突 |
| 409 | `ROLE_DISABLED` | 角色已停用 | 分配停用角色 |
| 409 | `ROLE_IN_USE` | 角色仍被使用 | 删除有绑定的角色 |
| 409 | `ROLE_BUILT_IN` | 内置角色不可删除/停用 | 删除/停用内置角色 |
| 409 | `USER_ALREADY_DISABLED` | 用户已全局停用 | 重复全局停用 |
| 409 | `USER_ALREADY_ENABLED` | 用户已全局启用 | 重复全局启用 |
| 409 | `MEMBERSHIP_ALREADY_DISABLED` | 机构任职已停用 | 重复机构任职停用 |
| 409 | `MEMBERSHIP_ALREADY_ENABLED` | 机构任职已启用 | 重复机构任职启用 |
| 422 | `VALIDATION_ERROR` | 参数校验失败 | 字段缺失/格式错误 |
| 422 | `ORG_SCOPE_MISMATCH` | 组织归属不一致 | 校区/部门/机构不匹配 |
| 422 | `PRIMARY_ROLE_REQUIRED` | 缺少主岗位角色 | 角色替换未指定 primary |
| 422 | `RESERVED_PERMISSION_NOT_ASSIGNABLE` | 预留权限点不可分配 | 角色包含预留业务权限点 |
| 500 | `INTERNAL_ERROR` | 服务内部错误 | 未预期异常 |
| 500 | `STAFF_NO_GENERATION_FAILED` | 职员编号生成失败 | 自动生成重试耗尽 |
| 503 | `PERMISSION_SERVICE_UNAVAILABLE` | 权限数据不可用 | 权限回源失败，fail closed |

说明：

- `USER_NOT_FOUND` 表示目标用户不存在；跨范围访问统一返回 403，不使用 404 泄露存在性。
- 现有 `USER_NOT_FOUND_OR_DISABLED` 可在过渡期保留；目标语义建议拆分为 404 `USER_NOT_FOUND` 与 403 `ACCOUNT_DISABLED`，兼容策略见 Q7。

## 13. 验收标准

### 13.1 功能验收

每条用例按“前置数据 → 请求 → 期望状态码/错误码 → 数据库/审计状态”执行。

| 编号 | 前置 | 请求 | 期望 | 验证点 |
| --- | --- | --- | --- | --- |
| AC-01 | 平台管理员存在；机构 A 存在 | 创建机构管理员 | 200；返回 userId/staffId | `sys_user`、`staff_profile`、`sys_user_role` 各一条；审计 `USER_CREATED` + `USER_ROLE_GRANTED` |
| AC-02 | 机构管理员 A | 在机构 A 创建教师用户 | 200 | 新用户可访问本人接口；访问机构 A 用户管理返回 403 `PERMISSION_DENIED` |
| AC-03 | 校区负责人 A1 | 查询机构 A 用户列表 | 200 | 只返回 A1 校区用户；查询 A2 校区用户详情返回 403 `DATA_SCOPE_DENIED` |
| AC-04 | 部门负责人 A1-D1 | 查询机构 A 用户列表 | 200 | 只返回 D1 部门用户；查询 D2 部门用户返回 403 `DATA_SCOPE_DENIED` |
| AC-05 | 仅在机构 A 任职的机构管理员 | 查询机构 B 用户 | 403 `PERMISSION_DENIED` | 不泄露用户是否存在；审计记录拒绝事件 |
| AC-06 | 机构管理员 A | 给用户分配 `platform_admin` 或平台角色 | 403 `ROLE_SCOPE_EXCEEDED` | 无绑定写入 |
| AC-07 | 校区负责人 A1（有 `user:role:assign`） | 分配机构级范围角色 | 403 `ROLE_SCOPE_EXCEEDED` | 无绑定写入 |
| AC-08 | 学员 | 访问 `/institutions/{id}/users` | 403 `PERMISSION_DENIED` | 本人订单/学习接口仍 200 |
| AC-09a | 平台管理员 | 全局停用用户 | 200 | 该用户所有需登录接口 403 `ACCOUNT_DISABLED` |
| AC-09b | 机构管理员 A | 机构任职停用用户 | 200 | 该用户机构 A 管理接口 403 `MEMBERSHIP_DISABLED`；本人自助、机构 B 任职不受影响 |
| AC-10 | 任一管理员 | 停用自己 | 403 `CANNOT_DISABLE_SELF` | 状态未变 |
| AC-11 | 机构 A 仅剩一个机构管理员 | 停用该管理员 / 替换其角色移除 `institution_admin` | 403 `LAST_ADMIN_PROTECTED` | 角色绑定仍存在；并发测试至少保留一个管理员 |
| AC-12 | 机构管理员 A | 创建自定义角色，权限点是自身子集 | 200 | 可分配给员工；权限生效 |
| AC-12b | 机构管理员 A | 创建包含超出自身权限或预留权限点的角色 | 403 `ROLE_SCOPE_EXCEEDED` / 422 `RESERVED_PERMISSION_NOT_ASSIGNABLE` | 角色未创建 |
| AC-13 | 某自定义角色已绑定用户 | 删除该角色 | 409 `ROLE_IN_USE` | 角色仍存在 |
| AC-13b | 内置角色 | 删除/停用 | 409 `ROLE_BUILT_IN` | 角色仍存在 |
| AC-14 | 已产生创建/分配/停用/拒绝事件 | 查询审计日志 | 200 | 平台管理员看全部；机构管理员只看本机构；审计只读 |
| AC-15 | 未传 `X-User-Id` | GET 公共课程接口 | 200 | 行为与现状一致 |
| AC-16 | 学员/员工 | 访问本人订单、工单、学习接口 | 200 | 跨用户访问仍返回 403/404，归属校验未放宽 |
| AC-17 | 多机构用户 | 不传 `X-Institution-Id` 调用 `/audit-logs` | 403 `INSTITUTION_CONTEXT_REQUIRED` | 传合法值后 200；传冲突值 403 `INSTITUTION_CONTEXT_MISMATCH` |
| AC-18 | 用户有角色 | 撤销角色后立即请求 | 403 `PERMISSION_DENIED` | 敏感操作同步失效，不等待 60 秒 |
| AC-18b | 角色权限点编辑 | 修改后请求 | 60 秒内生效 | 记录生效时间 |
| AC-19 | 存量 5 万用户数据 | 执行回填脚本 | 成功 | 现有 10 角色按附录 C 映射；现有负责人获得管理角色；学员不受影响；重复执行结果一致；对账报告无未解释异常 |
| AC-20 | 受信网关部署 | 从非受信网络直连应用并伪造 `X-User-Id` | 连接被拒绝/401 | 网关剥离外部头；直连不可达；记录安全日志 |
| AC-21 | 机构管理员 A | GET `/permissions` | 200 | 只返回 V2 可分配且属于自身权限子集的权限点；预留权限点不可见或 `assignable=false` |
| AC-22 | 机构管理员 A | 替换用户角色，恰好一个 primary | 200 | `staff_profile.staff_role_id` 与 primary 一致；角色集合完整替换 |
| AC-22b | 机构管理员 A | 替换角色但未提供 primary | 422 `PRIMARY_ROLE_REQUIRED` | 旧绑定不变 |
| AC-23 | 平台管理员 | 通过 `/institutions/{id}/users` 创建普通员工，且平台管理员无该机构 staff_profile | 200 | 平台范围旁路生效；审计记录平台操作者 |
| AC-24 | 平台管理员 | 创建 `institution_admin` | 200 | 目标机构出现管理员绑定；平台用户列表可见；机构用户列表可见 |
| AC-25 | 机构管理员 A | 创建跨机构手机号重复用户 | 409 `DUPLICATE_MOBILE` | 无新用户；无部分写入 |
| AC-26 | 校区负责人有 `user:account:create` | 创建普通员工 | 200 | 只能创建本校区、非管理角色；跨校区创建 403/422 |
| AC-27 | 平台运营 | 调用任何创建/修改/停用/分配接口 | 403 `PERMISSION_DENIED` | 只读接口 200 |

### 13.2 非功能验收

- 权限判定在缓存命中时 p95 ≤ 10ms；按 11.2 的数据集和 10,000 次请求测量。
- 管理接口列表分页正常，最大 100 条。
- 审计日志只追加，无修改/删除接口。
- 权限数据不可用时 fail closed。
- 现有测试全部通过；新增权限测试覆盖第 7.1 矩阵的关键单元格。
- `EXPECTED_ROUTES` 更新后与注册路由完全一致。
- 数据生成器 `smoke` 和 `full` profile 均可运行，且有角色/权限绑定。
- 存量库迁移保留现有 `sys_user.id` 和业务数据；对账报告通过。

### 13.3 验收口径

- “可用”不等于“有权限”：前端隐藏按钮只影响展示，后端必须独立校验。
- “拒绝”必须返回 4xx 和稳定错误码，不允许 200 空数据。
- “跨范围”统一按无权处理，不通过 404/403 的差异泄露目标是否存在。
- 审计记录必须包含操作者、目标、动作、结果、时间、请求 ID。
- 敏感操作以“下一次请求即拒绝”验收；普通权限变更以 60 秒窗口验收。

## 14. 交付物与下一步

### 14.1 本阶段交付物（仅需求）

- 本 PRD V2。
- 附录 A 权限点目录（区分 V2 已实现/预留）。
- 附录 B 现有接口与权限映射。
- 附录 C 存量 10 个角色映射。
- 待确认决策清单（第 15.3 节）。

### 14.2 不在本阶段交付

- 数据库迁移脚本、建表 SQL。
- Python 代码、路由实现、测试代码。
- 管理端前端页面。
- 登录/Token/SSO。
- 业务管理接口、负责人任命接口、组织 CRUD、批量导入 API。

### 14.3 评审与提交

1. 本文档已完成自动审核（两轮独立代理）并修订。
2. 用户已于 2026-12-07 审核通过，按本文建议执行；Q1 信任边界与 Q2 接口范围按文档建议确认。
3. PRD 及关联文档已提交到本地 git 仓库，并推送到 GitHub 远程仓库。
4. 后续如进入实现阶段，另行编写实现计划、迁移方案和测试计划。

## 15. 风险、决策与待确认事项

### 15.1 风险

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| `X-User-Id` 被伪造 | 授权失效 | 受信网关/内网部署；Q1 确认；直连不可达 |
| 现有 5 万用户回填复杂 | 员工权限缺失或越权 | 幂等回填脚本 + 对账报告 + 附录 C 映射 + 回归测试 |
| 多机构上下文增加调用复杂度 | 客户端需传 `X-Institution-Id` | 单机构自动推断；路径参数优先；清晰错误码 |
| 角色数量膨胀 | 权限难维护 | 内置模板 + 权限点目录 + 角色审计 + 定期清理 |
| 权限缓存不一致 | 撤销权限后仍可访问 | 敏感操作同步失效；普通变更 60 秒上限 |
| 现有错误码语义变化 | 旧客户端/测试受影响 | 过渡期保留旧码；分阶段切换 |
| 范围膨胀到业务管理接口 | 本版失控 | 2.2 明确非目标；7.2 预留权限点不可分配；AC 只覆盖 V2 接口 |
| 组织/负责人流程缺失 | 新机构无法通过界面换负责人 | V2 不承诺任命接口；平台管理员创建机构管理员时可写负责人；后续单独立项 |

### 15.2 本版已确定的决策

| 编号 | 决策 | 理由 |
| --- | --- | --- |
| D1 | 本期只做授权，不做登录/Token/SSO；依赖受信网关注入身份 | 控制范围；安全前提见 1.6，待 Q1 确认 |
| D2 | 采用权限点 + 机构自定义角色 | 兼顾粒度、机构自治和扩展性 |
| D3 | 平台角色内置，机构角色可自定义 | 平台保证权限语义一致，机构保留灵活性 |
| D4 | 现有本人接口保持“本人”语义，管理端另开接口 | 兼容现有客户端和测试，避免接口语义分裂 |
| D5 | 机构管理员不能创建/分配机构管理员，只有平台管理员可以 | 防止机构内无限扩权 |
| D6 | 新用户创建后立即启用 | 本版无登录/审核流程，管理员创建即生效 |
| D7 | 全局停用与机构任职停用分离 | 保护多机构用户和学员自助能力，符合机构隔离 |
| D8 | 审计日志只追加、不删除 | 满足追溯要求 |
| D9 | 平台范围角色可旁路机构成员校验 | 平台管理员需要跨机构运维；仍受权限点约束 |
| D10 | V2 只做用户/角色/权限目录/审计/组织只读接口 | 聚焦“新建用户权限控制”；业务管理接口另立需求 |
| D11 | 负责人表不作为授权来源，V2 不提供任命接口 | 避免未定义接口；授权以角色绑定为准 |
| D12 | 保留存量 10 个 `org_staff_role`，按类别映射模板，不重绑主岗位 | 降低迁移风险，保留现有数据 |
| D13 | 机构上下文以路径参数为准；`X-Institution-Id` 只用于无路径接口 | 避免双重来源和客户端歧义 |
| D14 | 机构管理员可读取裁剪后的可分配权限点目录 | 支持自定义角色；不能看到超出自身权限的权限点 |
| D15 | 数据范围按范围节点集合取并集 | 正确表达多校区/多部门；V2 限定在用户/角色/审计 |
| D16 | 同时支持新库初始化和存量库幂等迁移 | 保留现有 5 万用户和业务数据 |
| D17 | 角色删除为软删除，删除后编码不可复用 | 避免外键和唯一键问题；保留审计可追溯 |
| D18 | `staff_profile.staff_role_id` 为主岗位角色，必须在 `sys_user_role` 集合中 | 兼容现有表；角色替换事务内同步 |
| D19 | 最后管理员不变量覆盖停用、撤角、角色停用/删除，事务加锁 | 防止通过角色替换绕过保护 |
| D20 | 敏感操作同步失效，普通权限变更最长 60 秒 | 兼顾安全与性能 |
| D21 | 预留业务权限点 V2 不可分配 | 避免“有权限无接口”的虚假能力 |
| D22 | 批量导入 API 不在 V2；回填由内部迁移脚本完成 | 缩小接口面，避免导入幂等语义争议 |

### 15.3 评审确认事项（2026-12-07 已审核通过，按建议执行）

以下 Q1-Q8 已随文档审核通过，按“建议”列执行；如需调整，重新评审。

| 编号 | 问题 | 建议 | 影响 |
| --- | --- | --- | --- |
| Q1 | 是否接受“受信网关注入 `X-User-Id`”的安全前提？如果 API 必须直接对外，是否在本期增加最小认证？ | 建议接受网关前提；直接对外则另立认证需求 | 决定整个授权体系是否成立；影响范围和工作量 |
| Q2 | V2 是否只做用户/角色/权限目录/审计/组织只读接口，不做订单、退款、工单等业务管理接口？ | 建议是；业务权限点仅预留 | 决定本版接口清单、验收范围和工作量 |
| Q3 | 是否保留存量 10 个 `org_staff_role` 并按附录 C 映射，不重绑主岗位？ | 建议保留 | 决定回填复杂度和现有数据兼容性 |
| Q4 | 机构管理员是否可以任命另一个机构管理员？ | 不建议；仅平台管理员可任命 | 影响创建权限矩阵和防提权规则 |
| Q5 | 平台运营是否默认拥有跨机构只读权限？ | 建议是，但不得创建/修改/停用/分配 | 影响平台角色模板 |
| Q6 | 校区/部门负责人是否默认可以创建用户？ | 建议默认不可以，由机构管理员通过权限点授予 | 影响内置角色模板和 AC-26 |
| Q7 | 现有 `USER_NOT_FOUND_OR_DISABLED` 是否立即拆分？ | 建议过渡期保留，新增接口使用新错误码 | 影响现有测试和客户端兼容 |
| Q8 | 存量库迁移是否必须保留现有 `sys_user.id` 和业务数据？ | 建议必须保留；不允许删库重建 | 决定迁移脚本和验收方式 |

## 附录 A：V2 权限点目录

### A.1 V2 已实现、可分配

| 领域 | 权限点 | 名称 | 风险 | 消费接口 |
| --- | --- | --- | --- | --- |
| 平台 | `platform:institution:read` | 查看机构 | 普通 | `GET /platform/institutions`、`GET /platform/institutions/{id}` |
| 平台 | `platform:user:read` | 查看平台用户 | 普通 | `GET /platform/users`、`GET /platform/users/{id}` |
| 平台 | `platform:user:create` | 创建平台用户/机构管理员 | 敏感 | `POST /platform/users` |
| 平台 | `platform:user:update` | 修改平台用户 | 敏感 | `PATCH /platform/users/{id}` |
| 平台 | `platform:user:disable` | 全局停用/启用平台用户 | 敏感 | `POST /platform/users/{id}/disable|enable` |
| 平台 | `platform:role:read` | 查看平台角色 | 普通 | `GET /platform/roles` |
| 平台 | `platform:role:assign` | 分配平台角色 | 敏感 | `PUT /platform/users/{id}/platform-roles` |
| 权限 | `permission:catalog:read` | 查看可分配权限点目录 | 普通 | `GET /permissions` |
| 用户 | `user:account:read` | 查看机构用户 | 普通 | `GET /institutions/{id}/users`、详情 |
| 用户 | `user:account:create` | 创建机构用户 | 敏感 | `POST /institutions/{id}/users` |
| 用户 | `user:account:update` | 修改机构用户 | 敏感 | `PATCH /institutions/{id}/users/{user_id}` |
| 用户 | `user:account:disable` | 机构任职停用/启用 | 敏感 | `POST .../disable|enable` |
| 用户 | `user:role:assign` | 分配机构角色 | 敏感 | `PUT .../roles` |
| 用户 | `user:sensitive:read` | 查看完整手机号/邮箱 | 敏感 | 用户列表/详情脱敏开关 |
| 角色 | `role:definition:read` | 查看机构角色 | 普通 | `GET /institutions/{id}/roles` |
| 角色 | `role:definition:manage` | 管理角色及权限 | 敏感 | `POST/PATCH/DELETE .../roles`、`PUT .../permissions` |
| 组织 | `org:campus:read` | 查看校区 | 普通 | `GET /institutions/{id}/campuses` |
| 组织 | `org:department:read` | 查看部门 | 普通 | `GET /institutions/{id}/departments` |
| 审计 | `audit:log:read` | 查看审计日志 | 敏感 | `GET /audit-logs`、详情 |

### A.2 V2 预留、不可分配

| 领域 | 权限点 | 名称 | 未来消费接口 |
| --- | --- | --- | --- |
| 平台 | `platform:institution:manage` | 管理机构 | 机构 CRUD |
| 组织 | `org:campus:manage` | 管理校区 | 校区 CRUD |
| 组织 | `org:department:manage` | 管理部门 | 部门 CRUD |
| 课程 | `course:series:read/manage` | 课程系列 | 课程管理 |
| 课程 | `course:cohort:read/manage` | 班次 | 班次管理 |
| 课程 | `course:session:read/manage` | 课次 | 课次管理 |
| 课程 | `course:asset:manage` | 课次资源 | 资源管理 |
| 学习 | `study:progress:read` | 学习进度 | 学习管理 |
| 学习 | `study:homework:manage` | 作业 | 作业管理 |
| 学习 | `study:exam:manage` | 考试 | 考试管理 |
| 学习 | `study:attendance:manage` | 考勤 | 考勤管理 |
| 交易 | `order:order:read/manage` | 订单 | 订单管理 |
| 交易 | `payment:record:read/manage` | 支付 | 支付管理 |
| 交易 | `refund:request:read/approve` | 退款 | 退款审批 |
| 营销 | `coupon:coupon:read/manage` | 优惠券 | 优惠券管理 |
| 营销 | `consultation:record:read/manage` | 咨询 | 咨询管理 |
| 服务 | `ticket:ticket:read/handle/assign` | 工单 | 工单管理 |
| 服务 | `review:review:read/manage` | 评价 | 评价管理 |
| 报名 | `enrollment:record:read/manage` | 报名关系 | 报名管理 |

预留权限点在目录中标记 `assignable = false`；角色创建/更新接口拒绝。

## 附录 B：现有接口与 V2 授权映射

| 模块 | 现有接口 | V2 类别 | V2 授权要求 |
| --- | --- | --- | --- |
| 用户 | `GET /me`、`GET /me/student-profile`、`GET /me/learning-summary` | 本人 | 启用用户；资源属于本人 |
| 课程 | `GET /series`、`GET /series/{id}`、`GET /series/{id}/cohorts`、`GET /cohorts/{id}` | 公共 | 无需登录；可选 `X-User-Id` |
| 收藏 | `GET/POST/DELETE /me/favorites`、`POST/DELETE /series/{id}/favorite` | 本人 | 启用用户；资源属于本人 |
| 咨询 | `POST /cohorts/{id}/consultations`、`GET /me/consultations` | 本人 | 启用用户；资源属于本人 |
| 优惠券 | `GET /coupons/available`、`POST /coupons/{id}/receive`、`GET /me/coupons` | 本人 | 启用用户；可领取列表也要求用户身份，资源属于本人 |
| 购物车 | `GET/POST/DELETE /cart/items` | 本人 | 启用用户；资源属于本人 |
| 订单 | `POST /orders/quote`、`POST /orders`、`GET /orders`、`GET /orders/{id}`、`POST /orders/{id}/cancel` | 本人 | 启用用户；订单属于本人 |
| 支付 | `POST /orders/{id}/payments`、`GET /orders/{id}/payments`、`GET /payments/{id}`、`POST /payments/{id}/close`、`POST /payment-notifications/mock` | 本人/系统 | 本人支付要求订单属于本人；回调走签名校验 |
| 退款 | `POST /order-items/{id}/refund-requests`、`GET /refund-requests`、`GET /refund-requests/{id}` | 本人 | 启用用户；退款属于本人 |
| 学习中心 | `GET /me/cohorts`、`GET /me/cohorts/{id}`、`GET /me/cohorts/{id}/sessions`、`GET /me/cohorts/{id}/progress` | 本人 | 启用用户；报名关系属于本人 |
| 学习 | `GET /sessions/{id}`、`GET /videos/{id}`、`GET /videos/{id}/chapters`、`GET /me/video-history`、`GET /me/homeworks`、`GET /homeworks/{id}`、`GET /me/homework-submissions`、`GET /me/exams`、`GET /exams/{id}`、`GET /me/exam-submissions` | 本人 | 启用用户；课次/视频/作业/考试访问需通过归属校验 |
| 互动 | `POST /cohorts/{id}/reviews`、`GET /cohorts/{id}/reviews` | 本人/公共 | 发表评价要求本人已报名；评价列表公开 |
| 工单 | `GET /service-tickets`、`POST /service-tickets`、`GET /service-tickets/{id}`、`GET /service-tickets/{id}/follow-records`、`POST /service-tickets/{id}/satisfaction-surveys` | 本人 | 启用用户；工单属于本人 |
| 管理端 | V2 新增平台/机构用户、角色、权限目录、审计、组织只读接口 | 管理 | 按第 7.1 权限矩阵和数据范围 |

## 附录 C：存量 10 个机构角色映射

现有生成器每机构固定生成 10 个 `org_staff_role`。V2 保留这些角色，不重绑 `staff_profile.staff_role_id`，按以下方式映射权限模板并补充绑定。

| 现有角色编码 | 名称 | 类别 | V2 权限模板 | 说明 |
| --- | --- | --- | --- | --- |
| `teacher_primary` | 主讲教师 | teacher | teacher（仅自助，业务权限预留） | 不授予 V2 管理权限 |
| `teacher_assistant` | 助教 | teacher | teacher（仅自助，业务权限预留） | 不授予 V2 管理权限 |
| `academic_advisor` | 教务老师 | academic | academic（仅自助，业务权限预留） | 不授予 V2 管理权限 |
| `academic_manager` | 教务主管 | academic | academic（仅自助，业务权限预留） | 如同时是机构/校区/部门负责人，追加对应管理角色 |
| `sales_consultant` | 课程顾问 | sales | sales（仅自助，业务权限预留） | 不授予 V2 管理权限 |
| `sales_manager` | 销售主管 | sales | sales（仅自助，业务权限预留） | 如同时是负责人，追加对应管理角色 |
| `operations_specialist` | 运营专员 | operations | operations（仅自助，业务权限预留） | 不授予 V2 管理权限 |
| `service_specialist` | 客服专员 | service | service（仅自助，业务权限预留） | 不授予 V2 管理权限 |
| `campus_manager` | 校区负责人 | management | campus_admin（V2 只读；创建/修改/停用需授予） | 若在 `org_campus_manager` 中，确保 `campus_admin` 绑定 |
| `institution_manager` | 机构负责人 | management | institution_admin（V2 完整机构管理） | 若在 `org_institution_manager` 中，确保 `institution_admin` 绑定 |

补充：

- 现有 `org_institution_manager` / `org_campus_manager` / `org_department_manager` 中的当前负责人，即使主岗位是 `academic` 等其他类别，也必须追加对应的管理角色绑定。
- 现有数据没有独立 `department_manager` 角色行；回填时为每个机构创建该内置角色，并给当前部门负责人追加绑定。
- 非负责人的 `academic_manager` / `sales_manager` 不自动获得机构管理员权限；是否需要更细的主管权限，由机构管理员通过自定义角色处理。

## 附录 D：术语表

| 术语 | 说明 |
| --- | --- |
| RBAC | 基于角色的访问控制 |
| ABAC | 基于属性的访问控制 |
| 权限点 | 最小授权单位，编码为 `领域:资源:动作` |
| 数据范围 | 角色可访问的数据边界 |
| 范围节点 | 数据范围的具体节点：机构/校区/部门/本人 |
| 机构上下文 | 当前请求代表的机构 |
| 防提权 | 禁止授予超出自身权限的角色或数据范围 |
| Fail closed | 权限判定失败时默认拒绝 |
| 幂等回填 | 重复执行不会产生重复数据的迁移 |
| 预留权限点 | 为未来接口定义、V2 不可分配的权限点 |
