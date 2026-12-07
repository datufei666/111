# EduAuth 数据库设计文档（SQLite MVP）

| 项目 | 内容 |
| --- | --- |
| 项目 | `edu-data` 教育数据平台 · 权限中心 V2 |
| 文档版本 | V1.0 |
| 编写日期 | 2026-12-07 |
| 目标数据库 | 当前 MVP：SQLite 3；生产目标：MySQL 8 |
| 关联需求 | [`docs/prd/PROJECT_PRD_V2.md`](../../prd/PROJECT_PRD_V2.md) |
| 关联计划 | [`docs/design/plans`](../plans) 01-09 模块计划 |
| 建表脚本 | [`script.sql`](./script.sql) |
| 初始化数据 | [`init_data.sql`](./init_data.sql) |

## 1. 设计目标与范围

### 1.1 背景

`edu-data` 现有 MySQL 业务数据库定义在 [`sql/edu.sql`](../../../sql/edu.sql)，覆盖课程、班次、订单、支付、退款、学习、工单、经营等完整业务域。V2 权限中心需要新增：

- 权限点目录
- 平台角色与平台角色权限
- 机构角色权限
- 用户角色绑定
- 审计日志
- `org_staff_role` 的授权扩展字段

当前项目是 MVP，数据库切换为 SQLite；生产上线时切回 MySQL。因此本次交付：

1. 把现有 66 张业务表转换为 SQLite 兼容 DDL；
2. 追加 6 张 V2 权限/审计表；
3. 扩展 `org_staff_role` 为可承载数据范围、内置标记和自定义角色说明的机构角色表；
4. 提供 V2 演示初始化数据；
5. 在 SQLite 中实际执行建库、建表、种子数据和完整性验证。

### 1.2 本版包含

- 72 张表：现有 66 张业务表 + 6 张 V2 新表。
- 4 个触发器：用户角色 `role_id` 校验（插入/更新）、审计日志只追加（更新/删除）。
- 185 个索引：唯一约束、外键索引、V2 高频查询索引。
- V2 演示数据：3 个机构、4 个校区、10 个部门、15 个用户、25 个机构角色、31 个权限点、15 条用户角色绑定、12 条审计日志。
- SQLite 建库/建表/种子脚本。
- SQLite → MySQL 迁移说明。

### 1.3 本版不包含

- 课程、订单、支付、学习等业务演示数据；这些表结构已包含，但 `init_data.sql` 只初始化权限中心所需的组织、用户、角色、权限和审计数据。
- 真实登录、Token、密码字段；身份仍由受信网关注入 `X-User-Id`。
- 数据库层面的最后管理员跨行约束；该不变量由应用层事务 + 行锁保证。
- SQLite → MySQL 的自动迁移工具；只提供设计映射和迁移步骤。

### 1.4 设计决策摘要

| 编号 | 决策 | 理由 |
| --- | --- | --- |
| D1 | SQLite 保留完整 66 张业务表，不只建 V2 表 | 现有 FastAPI 业务路由仍需要这些表；MVP 应是可运行的完整库 |
| D2 | V2 新增 6 张表，`org_staff_role` 做扩展 | 与 PRD §9 的推荐物理落地一致 |
| D3 | `sys_user_role` 使用 `role_type + role_id`，用触发器校验角色表 | 保留 PRD 的逻辑模型，同时避免 SQLite 条件外键限制 |
| D4 | 数据范围使用 `scope_node_type + scope_node_id` | 避免可空 `campus_id/dept_id` 在唯一键中失效；表达范围节点 |
| D5 | 审计日志使用只追加触发器 | 在数据库层防止修改/删除审计记录 |
| D6 | 日期时间在 SQLite 使用 ISO 8601 TEXT | SQLite 无原生 DATETIME；便于跨平台和 MySQL 迁移 |
| D7 | 金额使用 NUMERIC，生产 MySQL 使用 DECIMAL | 保持金额精度语义；SQLite NUMERIC 亲和类型 |
| D8 | 最后管理员不变量放在应用层事务 | 跨行计数不适合用单行 CHECK；触发器并发控制复杂且容易误伤 |
| D9 | 种子数据与前端 Mock 数据对齐 | 前端 `app/frontend/src/lib/mock-data.ts` 与数据库演示口径一致 |

## 2. 技术选型与 SQLite / MySQL 差异

### 2.1 SQLite MVP 参数

`script.sql` 开头设置：

- `PRAGMA journal_mode = WAL`：提升读写并发，适合单机 MVP。
- `PRAGMA synchronous = NORMAL`：在 WAL 下兼顾安全与性能。
- `PRAGMA busy_timeout = 5000`：减少短事务锁冲突。
- `PRAGMA foreign_keys = OFF`：建表/删表期间关闭，脚本末尾恢复 `ON`。
- 应用每个连接必须执行 `PRAGMA foreign_keys = ON`，否则 SQLite 默认不强制外键。

### 2.2 类型映射

| MySQL 类型 / 语法 | SQLite 实现 | 说明 |
| --- | --- | --- |
| `BIGINT PRIMARY KEY AUTO_INCREMENT` | `INTEGER PRIMARY KEY AUTOINCREMENT` | SQLite 主键即 rowid；AUTOINCREMENT 防止 ID 复用 |
| `BIGINT` / `INT` | `INTEGER` | SQLite 动态整数，不区分位宽 |
| `TINYINT` | `INTEGER` + `CHECK (yn IN (0,1))` | 布尔/启用标记用 0/1 |
| `DECIMAL(p,s)` | `NUMERIC` | 金额由应用层按 Decimal 处理 |
| `DATETIME` / `DATE` / `TIME` | `TEXT` | 统一 ISO 8601；应用层负责序列化 |
| `VARCHAR(n)` / `CHAR(n)` | `TEXT` | SQLite 不强制长度；长度约束在应用层 |
| `TEXT` / `MEDIUMTEXT` / `LONGTEXT` | `TEXT` | 无差异 |
| `JSON` | `TEXT` | 需要 JSON 查询时可使用 SQLite JSON1 函数 |
| `ENUM` | `TEXT` + `CHECK` | 现有 DDL 主要用 VARCHAR + 注释；V2 表增加 CHECK |
| `UNIQUE KEY` | `CONSTRAINT ... UNIQUE` | 约束名保留 |
| `KEY` | `CREATE INDEX` | 现有非唯一索引改为独立索引 |
| `ENGINE=InnoDB DEFAULT CHARSET` | 移除 | SQLite 无表引擎/字符集 |
| 列/表 `COMMENT` | 移除，写入本文档 | SQLite 不支持原生 COMMENT |
| `FOREIGN KEY` | 保留 | 运行时由 `PRAGMA foreign_keys=ON` 启用 |
| `ON UPDATE CURRENT_TIMESTAMP` | 移除 | 由应用层维护 `updated_at` |
| 触发器 `RAISE(ABORT)` | 保留 | MySQL 迁移时改为 `SIGNAL SQLSTATE '45000'` |

### 2.3 日期时间约定

- 格式：`YYYY-MM-DD HH:mm:ss`；日期：`YYYY-MM-DD`。
- 时区语义：Asia/Shanghai；数据库不存储时区偏移。
- SQLite 中以 TEXT 存储，排序和比较按字符串字典序成立。
- 迁移 MySQL 时统一转 `DATETIME` / `DATE`，并保留同一字符串值。

### 2.4 金额约定

- SQLite 中声明为 `NUMERIC`；写入时保证两位小数。
- 应用层使用 Python `Decimal` / 前端数值格式化，避免二进制浮点误差。
- MySQL 中迁移为 `DECIMAL(12,2)`。

## 3. 数据库分域与表目录

### 3.1 分域

| 分域 | 表数量 | 说明 |
| --- | --- | --- |
| 基础维度 | 7 | 渠道、课程分类、题型、学习者身份、年级、学历、学习目标 |
| 用户与组织 | 11 | `sys_user`、机构/校区/部门、职员角色、职员/学员档案、负责人、教室 |
| V2 权限与审计 | 6 | 权限点、平台角色、平台角色权限、机构角色权限、用户角色、审计 |
| 课程与题库 | 15 | 课程系列、班次、课次、资源、视频、作业、考试、题库、题目关系 |
| 营销与转化 | 10 | 优惠券、曝光/访问/搜索、收藏、购物车、咨询、领券 |
| 交易与履约 | 5 | 订单、订单明细、支付、退款、报名关系 |
| 学习与互动 | 8 | 考勤、视频播放、作业提交、考试提交、讨论、评价 |
| 服务与经营 | 10 | 工单、跟进、满意度、课酬、返佣、风控、UGC 审核 |

### 3.2 全量表目录（72 张）

| 分域 | 表 |
| --- | --- |
| 基础维度 | `dim_channel`、`dim_course_category`、`dim_question_type`、`dim_learner_identity`、`dim_grade`、`dim_education_level`、`dim_learning_goal` |
| 用户与组织 | `sys_user`、`org_institution`、`org_campus`、`org_department`、`org_staff_role`、`staff_profile`、`org_institution_manager`、`org_campus_manager`、`org_department_manager`、`org_classroom`、`student_profile` |
| V2 权限与审计 | `sys_permission`、`sys_platform_role`、`sys_platform_role_permission`、`org_role_permission`、`sys_user_role`、`sys_audit_log` |
| 课程与题库 | `series`、`series_category_rel`、`series_cohort`、`series_cohort_course`、`series_cohort_session`、`session_teacher_rel`、`session_asset`、`session_video`、`session_video_chapter`、`session_homework`、`session_exam`、`question_bank`、`question`、`session_homework_question_rel`、`session_exam_question_rel` |
| 营销与转化 | `coupon`、`coupon_category_rel`、`coupon_series_rel`、`series_exposure_log`、`series_visit_log`、`series_search_log`、`series_favorite`、`shopping_cart_item`、`consultation_record`、`coupon_receive_record` |
| 交易与履约 | `order`、`order_item`、`payment_record`、`refund_request`、`student_cohort_rel` |
| 学习与互动 | `session_attendance`、`session_video_play`、`session_video_play_event`、`session_homework_submission`、`session_exam_submission`、`cohort_discussion_topic`、`cohort_discussion_post`、`cohort_review` |
| 服务与经营 | `service_ticket`、`service_ticket_follow_record`、`service_ticket_satisfaction_survey`、`teacher_compensation_bill`、`teacher_compensation_item`、`channel_commission_bill`、`channel_commission_item`、`risk_alert_event`、`risk_disposal_record`、`ugc_moderation_task` |

> 业务表字段、业务约束和枚举语义以 [`README.md`](../../../README.md) 的“数据定义”与 [`sql/edu.sql`](../../../sql/edu.sql) 为准；本文档重点展开 V2 权限域。

## 4. V2 权限域详细设计

### 4.1 关系概览

```text
sys_user 1 ─── n sys_user_role n ─── 1 sys_platform_role
                              └────── 1 org_staff_role
org_staff_role 1 ─── n org_role_permission n ─── 1 sys_permission
sys_platform_role 1 ─── n sys_platform_role_permission n ─── 1 sys_permission
sys_user 1 ─── n sys_audit_log（operator/target）
org_institution 1 ─── n sys_user_role（机构上下文）
org_institution / org_campus / org_department 1 ─── n sys_audit_log
```

关键设计：

- 平台角色与机构角色分表：`sys_platform_role` 只管平台角色；`org_staff_role` 管机构角色。
- `sys_user_role` 通过 `role_type` 区分两套角色表；SQLite 无法做“条件外键”，用触发器校验 `role_id` 是否存在于对应角色表。
- `sys_user_role` 的 `scope_node_type + scope_node_id` 表达数据范围节点；这样唯一键不依赖可空列。
- 审计日志通过触发器只追加，业务层同时做敏感操作原子写入。

### 4.2 `sys_permission` 权限点目录

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | INTEGER | PK AUTOINCREMENT | 权限点 ID |
| `permission_code` | TEXT | NOT NULL, UNIQUE | 三段式编码 `领域:资源:动作`，发布后不可复用 |
| `permission_name` | TEXT | NOT NULL | 中文名称 |
| `domain` | TEXT | NOT NULL | 领域 |
| `resource` | TEXT | NOT NULL | 资源 |
| `action` | TEXT | NOT NULL | 动作 |
| `risk_level` | TEXT | CHECK `normal/sensitive` | 普通/敏感 |
| `assignable` | INTEGER | CHECK 0/1 | 0 表示 V2 预留、不可分配 |
| `description` | TEXT | NULL | 说明 |
| `yn` | INTEGER | CHECK 0/1 | 软删除 |
| `created_at` / `updated_at` | TEXT | NOT NULL | ISO 8601 |

索引：

- `uk_sys_permission_code (permission_code)`
- `idx_sys_permission_domain (domain, yn)`

规则：

- 编码必须为三段式；四段式编码不允许进入目录。
- `assignable=0` 的预留权限点只能出现在目录和审计中，不能被角色编辑器分配。
- 种子数据包含 19 个 V2 可分配权限 + 12 个预留权限。

### 4.3 `sys_platform_role` 平台角色

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | INTEGER | PK AUTOINCREMENT | 角色 ID |
| `role_code` | TEXT | NOT NULL, UNIQUE | `platform_admin` / `platform_operator` |
| `role_name` | TEXT | NOT NULL | 名称 |
| `description` | TEXT | NULL | 职责说明 |
| `built_in` | INTEGER | CHECK 0/1 | 平台角色 V2 全部内置 |
| `yn` | INTEGER | CHECK 0/1 | 软删除 |
| `created_at` / `updated_at` | TEXT | NOT NULL | 时间 |

平台角色不绑定机构；`sys_user_role` 中平台绑定的 `institution_id` 必须为空。

### 4.4 `sys_platform_role_permission` 平台角色权限

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | INTEGER | PK AUTOINCREMENT | 关系 ID |
| `role_id` | INTEGER | NOT NULL, FK `sys_platform_role.id` | 平台角色 |
| `permission_id` | INTEGER | NOT NULL, FK `sys_permission.id` | 权限点 |
| `yn` | INTEGER | CHECK 0/1 | 关系启用 |
| `created_at` | TEXT | NOT NULL | 时间 |

约束：

- `UNIQUE (role_id, permission_id)` 防止重复授予。
- 外键索引 `idx_sys_platform_role_permission_role (role_id)`。

### 4.5 `org_staff_role` 机构角色（扩展）

原 `org_staff_role` 保留 `institution_id`、`role_code`、`role_name`、`role_category`、`sort_no`、`yn`、时间字段；V2 增加：

| 新字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `data_scope_type` | TEXT | NOT NULL, CHECK `institution/campus/department/self` | 角色允许的最大数据范围 |
| `built_in` | INTEGER | NOT NULL DEFAULT 0, CHECK 0/1 | 内置角色不可删除/停用/改权限 |
| `description` | TEXT | NULL | 角色说明 |

变更：

- `role_category` 改为可空；自定义角色可以为空或选择最接近的类别。
- 保留 `UNIQUE (institution_id, role_code)`；角色编码在机构内唯一。
- 软删除 `yn=0`；删除后编码不可复用。
- 内置角色由种子数据创建；自定义角色由机构管理员创建。

### 4.6 `org_role_permission` 机构角色权限

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | INTEGER | PK AUTOINCREMENT | 关系 ID |
| `role_id` | INTEGER | NOT NULL, FK `org_staff_role.id` | 机构角色 |
| `permission_id` | INTEGER | NOT NULL, FK `sys_permission.id` | 权限点 |
| `yn` | INTEGER | CHECK 0/1 | 关系启用 |
| `created_at` / `updated_at` | TEXT | NOT NULL | 时间 |

约束：

- `UNIQUE (role_id, permission_id)`。
- 外键索引 `idx_org_role_permission_role (role_id)`。
- 角色权限点必须是 V2 可分配且属于操作者权限子集；该规则由应用层事务校验。

### 4.7 `sys_user_role` 用户角色绑定

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | INTEGER | PK AUTOINCREMENT | 绑定 ID |
| `user_id` | INTEGER | NOT NULL, FK `sys_user.id` | 用户 |
| `role_type` | TEXT | CHECK `platform/institution` | 角色类型 |
| `role_id` | INTEGER | NOT NULL | 平台角色或机构角色 ID |
| `institution_id` | INTEGER | NULL, FK `org_institution.id` | 平台角色为空；机构角色必填 |
| `scope_node_type` | TEXT | CHECK `platform/institution/campus/department/self` | 数据范围节点类型 |
| `scope_node_id` | INTEGER | NOT NULL DEFAULT 0 | 平台/本人为 0；机构/校区/部门为对应 ID |
| `yn` | INTEGER | CHECK 0/1 | 绑定启用 |
| `granted_by` | INTEGER | NULL, FK `sys_user.id` | 授权人 |
| `granted_at` | TEXT | NOT NULL | 授权时间 |
| `created_at` / `updated_at` | TEXT | NOT NULL | 时间 |

约束：

- `UNIQUE (user_id, role_type, role_id, scope_node_type, scope_node_id)`：同一用户、同一角色、同一节点不重复绑定。
- `CHECK`：平台角色 `institution_id IS NULL`；机构角色 `institution_id IS NOT NULL`。
- `CHECK`：平台/本人节点 `scope_node_id=0`；机构/校区/部门节点 `scope_node_id>0`。
- 触发器 `trg_sys_user_role_validate_insert/update`：根据 `role_type` 校验 `role_id` 是否存在于对应角色表且 `yn=1`。

为什么不用两个可空外键列：

- PRD 逻辑模型是 `role_type + role_id`；保留这个形状便于 API/领域模型映射。
- SQLite 不支持条件外键（`CHECK` 引用另一表需要触发器），触发器在插入/更新时提供完整性。
- MySQL 迁移时可保留 `role_id`，也可拆成 `platform_role_id` + `org_staff_role_id` 两列；迁移文档给出映射建议。

### 4.8 `sys_audit_log` 审计日志

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | INTEGER | PK AUTOINCREMENT | 审计 ID |
| `occurred_at` | TEXT | NOT NULL | 事件时间 |
| `operator_user_id` | INTEGER | NULL, FK `sys_user.id` ON DELETE SET NULL | 操作者 |
| `action` | TEXT | NOT NULL | 事件动作，如 `USER_CREATED` |
| `resource_type` | TEXT | NOT NULL | 资源类型 |
| `resource_id` | INTEGER | NULL | 资源 ID |
| `institution_id` | INTEGER | NULL, FK `org_institution.id` | 机构上下文 |
| `campus_id` | INTEGER | NULL, FK `org_campus.id` | 校区上下文 |
| `dept_id` | INTEGER | NULL, FK `org_department.id` | 部门上下文 |
| `target_user_id` | INTEGER | NULL, FK `sys_user.id` ON DELETE SET NULL | 目标用户 |
| `result` | TEXT | CHECK `success/denied/error` | 结果 |
| `error_code` | TEXT | NULL | 拒绝/失败错误码 |
| `request_id` | TEXT | NULL | 请求串联 |
| `ip` | TEXT | NULL | 来源 IP |
| `user_agent` | TEXT | NULL | 客户端 |
| `detail_json` | TEXT | NULL | 脱敏后的详情 JSON |
| `created_at` | TEXT | NOT NULL | 入库时间 |

索引：

- `idx_sys_audit_log_time (occurred_at)`
- `idx_sys_audit_log_operator (operator_user_id)`
- `idx_sys_audit_log_institution (institution_id, occurred_at)`
- `idx_sys_audit_log_action (action)`
- `idx_sys_audit_log_target (target_user_id)`

触发器：

- `trg_sys_audit_log_no_update`：拒绝 UPDATE。
- `trg_sys_audit_log_no_delete`：拒绝 DELETE。

审计写入策略：

- 敏感操作（创建用户、停用、撤角、角色停用/删除）与业务写入同事务；审计失败业务回滚。
- 拒绝事件可以 best-effort，但必须有指标/日志兜底。
- 详情 JSON 不记录密码/Token（本版没有），手机号/邮箱按权限脱敏。

### 4.9 与既有用户/组织表的关系

- `sys_user`：统一账号主体；全局启用状态 `yn`。
- `staff_profile`：机构任职关系；`yn` 表示机构任职状态；`staff_role_id` 是主岗位。
- `student_profile`：学员档案；学员不写入 `sys_user_role`，按隐式学员处理。
- `org_institution` / `org_campus` / `org_department`：机构上下文与范围节点。
- `org_institution_manager` / `org_campus_manager` / `org_department_manager`：负责人业务事实；V2 不提供任命 API，回填/种子时补管理角色绑定。

## 5. 关键业务规则与不变量

| 规则 | 数据库实现 | 应用层责任 |
| --- | --- | --- |
| 权限点编码唯一且三段式 | `UNIQUE(permission_code)` | 编码校验、发布后不可复用 |
| 预留权限不可分配 | `assignable=0` | 角色创建/更新接口拒绝 |
| 平台/机构角色分表 | 两套角色表 | `role_type` 与角色归属校验 |
| 平台角色不绑机构 | `CHECK` + `institution_id` 空 | 请求校验 |
| 机构角色必须绑机构 | `CHECK` | 请求校验 |
| 同一用户同角色同节点不重复 | 唯一键 | 幂等/冲突处理 |
| `role_id` 必须存在于对应角色表 | 触发器 | 事务内校验 + 清晰错误码 |
| 机构边界 | `institution_id` 外键 | 所有查询强制机构过滤 |
| 数据范围节点集合 | `scope_node_type/id` | 范围节点并集/包含判定 |
| 审计只追加 | 触发器 | 敏感操作原子审计；拒绝事件限流 |
| 软删除 | `yn` 0/1 | 查询过滤 |
| 角色编码不可复用 | `UNIQUE(institution_id, role_code)` + 软删除 | 新建时提示使用新编码 |
| 最后管理员保护 | 无单行约束 | 应用事务 + 行锁；停用/撤角/角色停用删除统一校验 |
| 内置角色保护 | `built_in` 标记 | 应用层拒绝删除/停用/改权限 |

> 最后管理员不变量是“至少一个启用平台管理员 + 每机构至少一个启用机构管理员”。这是跨行、跨表计数，不适合用 SQLite 单行 CHECK 表达；应用层必须在同一事务内锁定相关绑定并校验。

## 6. 索引与查询设计

### 6.1 索引策略

- 所有主键自动索引。
- 所有 `UNIQUE KEY` 转换为 `CONSTRAINT ... UNIQUE`，自动创建唯一索引。
- 所有外键列生成 `idx_<table>_<column>`；SQLite 不自动为外键建索引。
- V2 高频查询补充组合索引：
  - `sys_user_role(user_id, yn)`
  - `sys_user_role(institution_id, yn)`
  - `sys_user_role(role_type, role_id)`
  - `sys_audit_log(institution_id, occurred_at)`
  - `sys_permission(domain, yn)`
  - `org_staff_role(institution_id, yn)`
- 现有非唯一 `KEY` 转为独立索引（例如 `idx_coupon_receive_record_user_coupon`）。

### 6.2 典型查询

| 场景 | 查询路径 |
| --- | --- |
| 登录/身份解析 | `sys_user(id)`，`sys_user(mobile/email)` 唯一索引 |
| 用户可见列表 | `staff_profile(institution_id, campus_id, dept_id)` + `sys_user_role(user_id, institution_id)` |
| 角色列表 | `org_staff_role(institution_id, yn)` |
| 角色权限 | `org_role_permission(role_id)` + `sys_permission(permission_code)` |
| 有效权限 | `sys_user_role(user_id, yn)` -> 角色 -> 角色权限 |
| 审计日志 | `sys_audit_log(institution_id, occurred_at)`、`idx_sys_audit_log_action` |
| 平台用户 | `sys_user_role(role_type, role_id)` + `sys_platform_role(role_code)` |

### 6.3 性能注意事项

- MVP 单机 SQLite 使用 WAL，读多写少场景表现良好；写并发仍受单写者限制。
- 列表接口必须分页，避免一次性加载全量用户/审计。
- 权限判定建议应用层缓存，但缓存失效必须与角色/绑定变更同步。
- 种子脚本使用显式 ID 和批量 INSERT；生产数据导入应分批。

## 7. 初始化数据设计

### 7.1 种子范围

`init_data.sql` 只初始化 V2 演示所需的组织、用户、角色、权限、绑定、审计，不初始化课程/订单等业务数据。这样：

- 前端 Mock 页面可以直接对应数据库演示数据；
- MVP 可先验证权限中心闭环；
- 业务演示数据仍可由现有 `generate/` 生成器或 `seeds/` 导入。

### 7.2 数据量

| 表 | 行数 | 说明 |
| --- | --- | --- |
| `org_institution` | 3 | 星河教育集团、明德在线学校、未来职业教育 |
| `org_campus` | 4 | 浦东、徐汇、海淀、南山 |
| `org_department` | 10 | 含机构级与校区级部门 |
| `sys_user` | 15 | 平台管理员/运营、机构/校区/部门负责人、员工、学员 |
| `org_staff_role` | 25 | 每机构 8 个内置角色 + 星河 1 个自定义“班主任” |
| `sys_permission` | 31 | 19 个 V2 可分配 + 12 个预留 |
| `sys_platform_role` | 2 | 平台管理员、平台运营 |
| `sys_platform_role_permission` | 28 | 平台管理员 19 + 平台运营 9 |
| `org_role_permission` | 62 | 3 个机构管理员 + 校区/部门 + 自定义角色 |
| `staff_profile` | 12 | 机构员工任职档案 |
| `student_profile` | 1 | 学员苏晚 |
| `sys_user_role` | 15 | 平台 2 + 机构 13，陈曦拥有两个机构角色 |
| `sys_audit_log` | 12 | 创建、角色变更、停用、拒绝、最后管理员保护 |
| `org_institution_manager` | 3 | 三个机构负责人 |
| `org_campus_manager` | 1 | 浦东校区负责人 |
| `org_department_manager` | 1 | 教学部负责人 |

### 7.3 ID 映射

- 机构：`1` 星河，`2` 明德，`3` 未来。
- 校区：`1` 浦东，`2` 徐汇，`3` 海淀，`4` 南山。
- 部门：`1`-`6` 星河，`7`-`8` 明德，`9`-`10` 未来。
- 用户：`1`-`15` 依次对应前端 `u-001`-`u-015`。
- 机构角色：星河 `101`-`109`，明德 `201`-`208`，未来 `301`-`308`。
- 权限：`1`-`19` 可分配，`20`-`31` 预留。

### 7.4 幂等性

- 种子使用 `INSERT OR IGNORE`；重复执行不会重复插入。
- `sys_user_role` 唯一键防止重复绑定。
- 角色权限唯一键防止重复授权。
- 审计日志使用显式 `id`；重复执行忽略。

## 8. 执行与验证

### 8.1 执行顺序

```bash
# 1. 创建 SQLite 数据库
sqlite3 edu_mvp.db < docs/design/db/script.sql

# 2. 导入 V2 初始化数据
sqlite3 edu_mvp.db < docs/design/db/init_data.sql

# 3. 检查
sqlite3 edu_mvp.db "PRAGMA foreign_key_check;"
```

如果本机没有 `sqlite3` CLI，也可以使用 Python 3 的 `sqlite3` 模块分别执行两个脚本。

### 8.2 本次验证结果

使用 `script.sql` + `init_data.sql` 在临时 SQLite 数据库中实际执行：

| 检查项 | 结果 |
| --- | --- |
| 建表 | 72 张表成功创建 |
| V2 表 | 6 张（`sys_permission`、`sys_platform_role`、`sys_platform_role_permission`、`org_role_permission`、`sys_user_role`、`sys_audit_log`） |
| 触发器 | 4 个（用户角色校验 2 个、审计只追加 2 个） |
| 外键检查 | `PRAGMA foreign_key_check` 返回空 |
| 种子数据 | 15 用户、3 机构、4 校区、10 部门、25 角色、31 权限、15 绑定、12 审计 |
| 种子幂等 | 重复执行 `init_data.sql` 后关键表行数不变 |
| 审计防篡改 | `UPDATE` / `DELETE sys_audit_log` 被触发器拒绝 |
| 角色校验 | 插入不存在的 `role_id` 被触发器拒绝 |

## 9. SQLite → MySQL 迁移方案

### 9.1 类型与语法映射

| SQLite | MySQL 8 |
| --- | --- |
| `INTEGER PRIMARY KEY AUTOINCREMENT` | `BIGINT PRIMARY KEY AUTO_INCREMENT` |
| `INTEGER`（布尔） | `TINYINT NOT NULL DEFAULT 1` |
| `NUMERIC` | `DECIMAL(12,2)` |
| `TEXT`（日期时间） | `DATETIME` / `DATE` / `TIME` |
| `TEXT`（短字符串） | `VARCHAR(n)` |
| `TEXT`（JSON） | `JSON` |
| `CHECK (...)` | `CHECK (...)`（MySQL 8 强制） |
| 触发器 `RAISE(ABORT, ...)` | `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = ...` |
| `PRAGMA ...` | 移除；使用 `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4` |
| `CREATE INDEX IF NOT EXISTS` | `CREATE INDEX` / `ALTER TABLE ADD INDEX` |
| `INSERT OR IGNORE` | `INSERT ... ON DUPLICATE KEY UPDATE` 或先查后插 |

### 9.2 迁移步骤

1. **备份与冻结写入**：备份 SQLite 文件，停止写入。
2. **导出数据**：按依赖顺序导出，保留显式主键。
3. **创建 MySQL 库表**：使用映射后的 DDL；将 `TEXT` 日期列转 `DATETIME`，`NUMERIC` 转 `DECIMAL(12,2)`，`yn` 转 `TINYINT`。
4. **重建索引与约束**：保留唯一键、外键、CHECK；MySQL 会自动为外键创建索引，但保留显式索引也可。
5. **迁移触发器**：`RAISE(ABORT)` 改为 `SIGNAL`；审计只追加触发器保留。
6. **导入种子/业务数据**：按 `org_institution -> org_campus -> org_department -> sys_user -> staff_profile -> sys_user_role -> sys_audit_log` 顺序导入。
7. **调整自增序列**：`ALTER TABLE ... AUTO_INCREMENT = max(id)+1`。
8. **验证**：`CHECK TABLE`、外键检查、行数对账、应用权限回归。
9. **切换连接**：应用配置从 SQLite 切换到 MySQL；保留 SQLite 只读备份。

### 9.3 迁移风险

- SQLite 动态类型可能掩盖脏数据；迁移前需做类型/长度/枚举清洗。
- SQLite `TEXT` 日期排序与 MySQL `DATETIME` 排序语义不同；迁移后统一 DATETIME。
- SQLite 触发器 `RAISE` 与 MySQL `SIGNAL` 语法不同，需逐条改写。
- MySQL 的 `CHECK` 在 8.0 才强制；低版本需应用层校验。
- `AUTOINCREMENT` 与 `AUTO_INCREMENT` 的 ID 复用行为不同；迁移后保留显式 ID。
- SQLite 单写者模型与 MySQL 并发模型不同；迁移后重新做并发/性能测试。

## 10. 安全、审计与运维

### 10.1 数据库账号

- MVP SQLite 文件权限由操作系统控制；生产 MySQL 使用最小权限账号。
- 应用账号只授予所需库的 `SELECT/INSERT/UPDATE/DELETE`，不授予 DDL。
- 迁移/建库使用单独的管理账号。

### 10.2 审计

- 审计日志只追加；数据库触发器兜底。
- 敏感操作审计与业务写入同事务；审计失败业务回滚。
- 拒绝事件写审计或安全指标；高频 401/403 需限流/采样。
- `detail_json` 不写入密码/Token；手机号/邮箱按 `user:sensitive:read` 脱敏。

### 10.3 备份与恢复

- SQLite MVP：定期备份 `.db` 文件（WAL 模式下同时备份 `-wal`/`-shm` 或先 checkpoint）。
- MySQL 生产：每日全量 + binlog 增量；审计表保留至少 180 天。
- 恢复演练：验证外键、触发器、角色绑定和最后管理员不变量。

## 11. 风险与待确认事项

| 编号 | 风险/问题 | 建议 |
| --- | --- | --- |
| R1 | SQLite 写并发有限 | MVP 单机可接受；上线切 MySQL |
| R2 | 日期时间以 TEXT 存储 | 应用层统一 ISO 8601；迁移时转 DATETIME |
| R3 | 最后管理员不变量仅应用层 | 事务 + 行锁 + 并发测试；不在数据库层做跨行 CHECK |
| R4 | 66 张业务表只建结构、不初始化业务数据 | 需要业务演示时用现有生成器/种子导入 |
| R5 | `role_id` 触发器校验与 MySQL 迁移差异 | 迁移时改写为 `SIGNAL`；可改为两列外键 |
| R6 | 预留权限不可分配只靠应用层 | 角色创建/更新接口强制校验 `assignable=0` |
| R7 | 种子数据为演示数据 | 生产初始化需替换机构/用户/联系人信息 |
| R8 | SQLite 文件级备份 | 生产使用 MySQL 备份策略；MVP 需 checkpoint |

## 12. 附录

### A. V2 权限点目录（31）

| ID | 编码 | 名称 | 可分配 |
| --- | --- | --- | --- |
| 1 | `platform:institution:read` | 查看机构 | 是 |
| 2 | `platform:user:read` | 查看平台用户 | 是 |
| 3 | `platform:user:create` | 创建平台用户 | 是 |
| 4 | `platform:user:update` | 修改平台用户 | 是 |
| 5 | `platform:user:disable` | 全局停用平台用户 | 是 |
| 6 | `platform:role:read` | 查看平台角色 | 是 |
| 7 | `platform:role:assign` | 分配平台角色 | 是 |
| 8 | `user:account:read` | 查看机构用户 | 是 |
| 9 | `user:account:create` | 创建机构用户 | 是 |
| 10 | `user:account:update` | 修改机构用户 | 是 |
| 11 | `user:account:disable` | 机构任职停用 | 是 |
| 12 | `user:role:assign` | 分配机构角色 | 是 |
| 13 | `user:sensitive:read` | 查看敏感信息 | 是 |
| 14 | `role:definition:read` | 查看机构角色 | 是 |
| 15 | `role:definition:manage` | 管理角色与权限 | 是 |
| 16 | `permission:catalog:read` | 查看权限目录 | 是 |
| 17 | `org:campus:read` | 查看校区 | 是 |
| 18 | `org:department:read` | 查看部门 | 是 |
| 19 | `audit:log:read` | 查看审计日志 | 是 |
| 20 | `platform:institution:manage` | 管理机构 | 否（预留） |
| 21 | `org:campus:manage` | 管理校区 | 否（预留） |
| 22 | `org:department:manage` | 管理部门 | 否（预留） |
| 23 | `course:series:manage` | 管理课程系列 | 否（预留） |
| 24 | `course:cohort:manage` | 管理班次 | 否（预留） |
| 25 | `course:session:manage` | 管理课次 | 否（预留） |
| 26 | `order:order:read` | 查看订单 | 否（预留） |
| 27 | `order:order:manage` | 管理订单 | 否（预留） |
| 28 | `refund:request:approve` | 审批退款 | 否（预留） |
| 29 | `ticket:ticket:handle` | 处理工单 | 否（预留） |
| 30 | `study:progress:read` | 查看学习进度 | 否（预留） |
| 31 | `coupon:coupon:manage` | 管理优惠券 | 否（预留） |

### B. 机构角色模板

| 角色编码 | 名称 | 数据范围 | 内置 | V2 权限 |
| --- | --- | --- | --- | --- |
| `institution_admin` | 机构管理员 | 本机构 | 是 | 8-19（12 项） |
| `campus_admin` | 校区负责人 | 本校区 | 是 | 8、14、17、18（4 项） |
| `department_manager` | 部门负责人 | 本部门 | 是 | 8、14、17、18（4 项） |
| `teacher_primary` | 主讲教师 | 本人 | 是 | 无（业务权限预留） |
| `academic_advisor` | 教务老师 | 本人 | 是 | 无（业务权限预留） |
| `sales_consultant` | 课程顾问 | 本人 | 是 | 无（业务权限预留） |
| `operations_specialist` | 运营专员 | 本人 | 是 | 无（业务权限预留） |
| `service_specialist` | 客服专员 | 本人 | 是 | 无（业务权限预留） |
| `class_teacher` | 班主任 | 本校区 | 否（星河自定义） | 8、14（2 项） |

### C. 种子用户与绑定

| 用户 ID | 昵称 | 类型 | 主要绑定 |
| --- | --- | --- | --- |
| 1 | 沈知远 | 平台管理员 | `platform_admin` |
| 2 | 顾清和 | 平台运营 | `platform_operator` |
| 3 | 林岚 | 机构管理员 | 星河 `institution_admin` |
| 4 | 周启明 | 校区负责人 | 星河 `campus_admin`，浦东校区 |
| 5 | 陈曦 | 部门负责人 | 星河 `department_manager` + 班主任 |
| 6 | 许安然 | 教师 | 星河 `teacher_primary` |
| 7 | 赵一鸣 | 教务 | 星河 `academic_advisor` |
| 8 | 唐棠 | 销售 | 星河 `sales_consultant` |
| 9 | 陆星河 | 运营 | 星河 `operations_specialist` |
| 10 | 程远 | 客服 | 星河 `service_specialist`（任职停用） |
| 11 | 林小满 | 班主任 | 星河 `class_teacher` |
| 12 | 江砚 | 机构管理员 | 明德 `institution_admin` |
| 13 | 韩越 | 机构管理员 | 未来 `institution_admin` |
| 14 | 苏晚 | 学员 | 学员档案，无管理角色 |
| 15 | 沈墨 | 教师 | 星河 `teacher_primary`（全局账号停用） |

## 13. 结论

- SQLite MVP schema 已生成并通过实际建库验证：72 张表、4 个触发器、外键检查为空。
- V2 权限模型、数据范围节点、审计只追加和角色校验均落到数据库结构/触发器。
- `init_data.sql` 提供与前端 Mock 一致的演示数据，可支撑权限中心 MVP 的前后端联调。
- 生产迁移 MySQL 时，按第 9 章的类型映射、触发器和数据迁移步骤执行；最后管理员不变量仍由应用层事务保证。
