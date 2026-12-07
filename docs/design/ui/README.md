# EduAuth · 权限控制 UI 原型

基于 [`docs/prd/PROJECT_PRD_V2.md`](../../prd/PROJECT_PRD_V2.md) 与 [`docs/design/plans`](../plans) 实现的深色权限管理后台原型。纯静态 HTML + CSS + JavaScript，无后端、无外部依赖。

## 打开方式

直接双击 `index.html` 即可在 Edge / Chrome 中打开。建议窗口宽度 1440px 以上。

如果需要本地静态服务器，也可以在 `docs/design/ui` 目录启动任意静态文件服务器后访问 `index.html`。

## 演示身份

右上角身份切换器可实时切换 6 个演示身份：

| 身份 | 数据范围 | 能看到什么 |
| --- | --- | --- |
| 平台管理员 · 沈知远 | 平台全部 | 全部页面：平台用户、机构管理员、机构用户、角色、权限目录、审计、组织 |
| 平台运营 · 顾清和 | 平台全部（只读） | 平台用户/机构/角色/审计只读；无创建、修改、停用、分配 |
| 机构管理员 · 林岚 | 星河教育集团 | 本机构用户、角色、审计；不能访问平台页或其他机构 |
| 校区负责人 · 周启明 | 浦东校区 | 本校区用户只读、角色只读；无创建/编辑/停用；无审计 |
| 部门负责人 · 陈曦 | 浦东校区 / 教学部 | 本部门用户只读、角色只读 |
| 学员 · 苏晚 | 仅本人 | 只能看工作台和我的权限；管理页跳 403 |

也可以用 URL 参数指定身份，例如：

- `users.html?persona=institution_admin`
- `roles.html?persona=campus_admin`
- `403.html?need=platform%3Ainstitution%3Aread&persona=institution_admin`

## 页面清单

| 页面 | 文件 | 截图 | 说明 |
| --- | --- | --- | --- |
| 权限工作台 | `index.html` | `screenshots/dashboard.png` | 统计、最近审计、当前权限边界、鉴权链路 |
| 校区视角工作台 | `index.html?persona=campus_admin` | `screenshots/dashboard-campus.png` | 校区负责人视角：7 个可见用户、无审计权限、范围自动裁剪 |
| 机构用户 | `users.html` | `screenshots/users.png` | 搜索/角色/校区/状态筛选、分页、查看/编辑/停用 |
| 新建机构用户 | `user-create.html` | `screenshots/user-create.png` | 基础信息、组织归属、角色与范围、实时预览、提交 |
| 用户详情 | `user-detail.html` | `screenshots/user-detail.png` | 基础信息、任职、角色权限、审计时间线 |
| 角色管理 | `roles.html` | `screenshots/roles.png` | 内置/自定义角色、权限数、绑定人数、新建角色 |
| 角色编辑 | `role-edit.html` | `screenshots/role-edit.png` | 角色定义、数据范围、权限点分组、全选、预留禁用 |
| 权限目录 | `permission-catalog.html` | `screenshots/permission-catalog.png` | 可分配/预留权限点、搜索、分组过滤 |
| 平台用户 | `platform-users.html` | `screenshots/platform-users.png` | 平台运营 + 机构管理员统一入口 |
| 创建平台用户 | `platform-user-create.html` | `screenshots/platform-user-create.png` | 平台运营/机构管理员、平台角色、账号预览 |
| 机构与校区 | `platform-institutions.html` | `screenshots/platform-institutions.png` | 机构卡片、校区/部门抽屉、只读组织视图 |
| 审计日志 | `audit-logs.html` | `screenshots/audit-logs.png` | 动作/结果/关键词筛选、行点击详情抽屉 |
| 我的权限 | `permissions.html` | `screenshots/permissions.png` | 当前身份、角色、数据范围、权限点分组 |
| 权限不足 | `403.html` | `screenshots/403.png` | 缺失权限点、返回工作台、切换身份 |
| 校区只读态 | `users.html?persona=campus_admin` | `screenshots/users-readonly.png` | 校区负责人只读列表、脱敏、无创建/停用 |

## 已实现的交互

- 页面间跳转：侧边导航、面包屑、表格行、快捷操作、返回按钮、403 返回。
- 身份切换：右上角切换后按新权限重新渲染导航和页面；无权限页面自动跳 403。
- 用户创建：表单校验、机构/校区/部门联动、角色行增删、主岗位单选、实时预览、提交后跳转并显示新用户。
- 用户编辑：回填已有用户、角色行回填、保存后更新列表。
- 停用：抽屉二次确认、状态更新、Toast 提示。
- 角色编辑：权限点分组、全选、预留权限禁用、防提权禁用、保存后返回角色列表。
- 审计：筛选、分页、点击行打开详情抽屉、导出演示 Toast。
- 组织：机构卡片打开校区/部门抽屉。
- 我的权限：角色、数据范围、权限点分组、切换身份。
- 动画：页面淡入、数字增长、卡片 hover、Toast 滑入、抽屉滑入；`?static=1` 可关闭动画用于截图。

## 模拟数据

数据位于 `assets/js/data.js`：

- 3 个机构、4 个校区、10 个部门
- 24 个用户（平台管理员/平台运营/机构管理员/校区负责人/部门负责人/教师/教务/销售/运营/客服/学员）
- 每个机构 8 个内置角色模板；平台 2 个内置角色；星河教育集团另含 1 个自定义角色“班主任”
- 31 个权限点（19 个 V2 可分配 + 12 个预留）
- 15 条审计事件

新建/编辑的用户、角色覆盖会保存在浏览器 `localStorage`：

- `eduauth_user_records`
- `eduauth_created_roles`
- `eduauth_role_overrides`
- `eduauth_persona`

清除站点数据即可恢复初始模拟数据。

## 与 PRD V2 的对应

- 平台/机构双层视角：平台管理员可跨机构，机构管理员只能看本机构，校区/部门负责人按节点裁剪。
- 全局停用 vs 机构任职停用：用户列表状态展示“账号停用/任职停用”两种语义。
- 平台旁路：平台管理员没有机构 `staff_profile` 也能进入机构用户页。
- 角色权限点：V2 可分配与预留权限点区分；预留权限点在角色编辑器中禁用。
- 防提权：机构管理员/校区负责人的可选权限被裁剪，超出自身权限的权限点禁用。
- 最后管理员保护：角色编辑/停用文案与 403 页面提示；原型不执行真实后端事务。
- 审计：创建、分配角色、停用、权限拒绝、最后管理员保护等事件均可在审计页查看。

## 截图生成

截图使用本机 Edge 无头模式生成，统一 1440 × 1000，URL 带 `static=1` 关闭入场动画，保证统计数字与布局处于最终态。

## 说明

这是 UI 原型，不是生产前端：

- 身份来自演示切换器/URL，不是真实认证；生产环境应由受信网关注入。
- 新建/编辑/停用只修改浏览器本地模拟数据，不会调用后端。
- 分页与筛选在内存中完成，用于展示交互，不代表后端查询实现。
- 权限点、角色、用户、审计均为模拟数据，具体字段以 PRD V2 为准。
