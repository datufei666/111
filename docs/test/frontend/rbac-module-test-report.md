# RBAC 模块前端 Mock 测试报告

| 项目 | 内容 |
| --- | --- |
| 项目 | `edu-data` 权限中心 Web 前端 |
| 模块 | RBAC 权限矩阵 / 有效权限模拟器 / 角色分配 |
| 代码目录 | `app/frontend/` |
| 技术栈 | Next.js 16.5 + React 19 + TypeScript 5.9 + Vitest 5 + React Testing Library |
| 测试类型 | 组件渲染、用户交互、Mock Store、权限矩阵与防提权校验 |
| 报告日期 | 2026-12-10 |
| 结论 | **通过**：全量 22 个测试文件、64 个测试全部通过；RBAC 新增 15 个测试全部通过 |

## 1. 本次新增范围

在现有 `app/frontend` 前端工程内新增 RBAC 专项模块，不改变既有 React/Next.js 架构，不重写已有用户/角色页面。

### 1.1 新增页面

| 页面 | 路由 | 权限 | 说明 |
| --- | --- | --- | --- |
| RBAC 权限矩阵 | `/rbac/matrix` | `role:definition:read` | 选择最多 4 个角色，按权限点对比授予、数据范围、内置/自定义与预留边界 |
| 有效权限模拟器 | `/rbac/simulator` | `role:definition:read` | 选择用户，模拟角色并集、数据范围、权限点判定和接口 ALLOW/DENY |
| RBAC 角色分配 | `/rbac/assign` | `user:role:assign` | 为用户勾选角色、指定主岗位与数据范围，执行防提权拦截后保存 Mock 数据 |

### 1.2 新增导航

侧边栏新增“RBAC 模块”分组：

- 权限矩阵
- 权限模拟器
- 角色分配
- 权限不足的演示身份看不到无权限入口；学员看不到全部 RBAC 入口。

### 1.3 复用能力

- `MockStoreProvider`：用户、角色、审计、Toast、Persona 切换。
- `PermissionGuard`：页面级 403 与重定向。
- `PermissionMatrixPage`：使用 `PERMISSIONS`、`ROLE`、`SCOPE_LABELS` 与 `MockStore`。
- 防提权：角色权限子集、管理角色白名单、校区/部门范围限制。

## 2. 测试环境

| 项 | 值 |
| --- | --- |
| 操作系统 | Windows 11 Home China 10.0.26100 |
| Node.js | v22.22.0 |
| npm | 10.9.4 |
| Next.js | 16.5.0 |
| React / React DOM | 19.3.1 |
| TypeScript | 5.9.3 |
| Vitest | 5.1.2 |
| jsdom | 27.0.0 |
| @testing-library/react | 16.3.3 |
| @testing-library/user-event | 14.6.14 |

## 3. 测试命令与结果

| 命令 | 结果 | 摘要 |
| --- | --- | --- |
| `npm run typecheck` | 通过 | `tsc --noEmit` 无错误 |
| `npm test` | 通过 | 22 个测试文件、64 个测试全部通过 |
| `npm run test:coverage` | 通过 | 全量 75.77% statements / 78.55% lines |
| `npm run build` | 通过 | Next.js 生产构建成功，17 个页面路由生成 |

### 3.1 RBAC 专项测试

| 测试文件 | 用例数 | 结果 |
| --- | --- | --- |
| `tests/rbac-matrix.test.tsx` | 4 | 通过 |
| `tests/rbac-simulator.test.tsx` | 4 | 通过 |
| `tests/rbac-role-assignment.test.tsx` | 4 | 通过 |
| `tests/rbac-navigation.test.tsx` | 3 | 通过 |
| **合计** | **15** | **全部通过** |

全量测试：原有 49 个前端测试 + 新增 15 个 = **64 个全部通过**。

## 4. RBAC 测试用例明细

### 4.1 权限矩阵

| # | 用例 | 验证点 | 结果 |
| --- | --- | --- | --- |
| 1 | 默认机构管理员角色对比 | 默认选中机构管理员/校区负责人/部门负责人，授予/未授予单元格正确 | 通过 |
| 2 | 预留权限展示 | `platform:institution:manage` 单元格显示“预留”，不可分配 | 通过 |
| 3 | 权限点搜索与领域过滤 | 搜索 `user:account` 得到 4 行；领域筛选到“审计”生效 | 通过 |
| 4 | 角色对比上限 | 添加班主任后达到 4 个角色，其他未选角色被禁用 | 通过 |

### 4.2 有效权限模拟器

| # | 用例 | 验证点 | 结果 |
| --- | --- | --- | --- |
| 5 | 机构管理员权限模拟 | 林岚有效权限 12 项；`user:account:create` 允许，来源机构管理员 | 通过 |
| 6 | 教师权限拒绝 | 选择许安然，有效权限 0；创建用户接口 DENY | 通过 |
| 7 | 学员权限模拟 | 平台管理员选择学员，有效权限 0；平台用户接口 DENY | 通过 |
| 8 | 平台权限来源 | 平台管理员 `platform:user:create` 允许，来源平台管理员 | 通过 |

### 4.3 角色分配

| # | 用例 | 验证点 | 结果 |
| --- | --- | --- | --- |
| 9 | 机构管理员分配普通角色 | 机构管理员角色被禁用；班主任可选；保存成功 | 通过 |
| 10 | 平台管理员分配机构管理员 | 平台管理员可选择 `institution_admin` | 通过 |
| 11 | 至少一个角色 | 全部取消后保存，显示“至少选择一个角色” | 通过 |
| 12 | 切换目标用户 | 切换陈曦后角色列表重置并显示部门负责人 | 通过 |

### 4.4 导航与权限

| # | 用例 | 验证点 | 结果 |
| --- | --- | --- | --- |
| 13 | 机构管理员导航 | 权限矩阵/模拟器/角色分配全部可见；矩阵高亮 | 通过 |
| 14 | 校区负责人导航 | 矩阵/模拟器可见，角色分配隐藏 | 通过 |
| 15 | 学员导航 | 全部 RBAC 入口隐藏 | 通过 |

## 5. 覆盖率

### 5.1 全量

| 指标 | 覆盖率 |
| --- | --- |
| Statements | 75.77%（885 / 1168） |
| Branches | 69.72%（723 / 1037） |
| Functions | 72.21%（356 / 493） |
| Lines | 78.55%（707 / 900） |

### 5.2 RBAC 模块

| 文件 | 行覆盖率 | 说明 |
| --- | --- | --- |
| `features/rbac/PermissionMatrixPage.tsx` | 95.65% | 角色选择、权限矩阵、搜索/领域筛选、预留权限 |
| `features/rbac/PermissionSimulatorPage.tsx` | 94.44% | 用户切换、权限判定、接口模拟、来源角色 |
| `features/rbac/RoleAssignmentPage.tsx` | 91.11% | 角色勾选、主岗位、范围、防提权、保存 |
| `features/rbac` 汇总 | 93.02% | Statements 87.71% / Branches 75.11% / Functions 91.91% |

## 6. 开发中发现并修复的问题

| # | 问题 | 修复 |
| --- | --- | --- |
| 1 | `ScopeType` 增加 `platform` 后，角色分配页的 `SCOPE_ORDER` 类型不完整 | 补 `platform: 4` |
| 2 | 权限矩阵测试误以为 `teacher_primary` 默认被选中 | 改为验证默认选中的 `campus_admin` 未授予单元格 |
| 3 | 角色分配保存后，Store 更新触发用户对象变化，重置逻辑清空成功提示 | 重置 effect 改为只依赖 `selectedUserId`，不在 Store 更新时重跑 |
| 4 | 权限矩阵使用 Fragment 包裹分组行时缺少 key | 使用带 key 的 `Fragment`，消除 React 警告 |

## 7. 与 PRD / 计划的对应

| 主题 | 测试证据 |
| --- | --- |
| 权限点目录与角色权限 | 矩阵页默认角色、权限点搜索、预留权限展示 |
| 角色权限并集 | 模拟器按用户角色合并权限，机构管理员 12 项、教师 0 项 |
| 数据范围 | 模拟器展示 `platform/institution/campus/department/self`；角色分配限制范围 |
| 防提权 | 机构管理员不能分配 `institution_admin`；校区/部门负责人不能分配管理角色 |
| 主岗位 | 角色分配要求恰好一个主岗位，保存后写入 Mock Store |
| 权限感知导航 | 机构管理员/校区负责人/学员的 RBAC 导航裁剪 |
| 403 边界 | 现有 `PermissionGuard` 继续生效；RBAC 页面使用对应权限守卫 |

## 8. 已知限制

1. **Mock 数据**：RBAC 模块基于 `MockStoreProvider`，不调用 `src/` 后端真实 API；真实联调需接入 API。
2. **矩阵对比上限**：一次最多对比 4 个角色，超过时禁用未选角色，避免横向过宽。
3. **范围模拟**：模拟器验证权限点与角色来源，不完整模拟后端机构/校区/部门资源归属判定；后端仍为最终判定方。
4. **无 E2E / 视觉回归**：本次为 jsdom + RTL 单元/交互测试，未运行 Playwright 浏览器 E2E。
5. **角色分配持久化**：保存写入前端 Mock Store/本地状态，不写数据库；权限缓存失效仅做文案演示。

## 9. 复现方式

```bash
cd edu-data/app/frontend
npm install
npm run typecheck
npm test
npm run test:coverage
npm run build
```

覆盖率 HTML 报告生成在 `app/frontend/coverage/`；Mock 测试不依赖后端服务或数据库。

## 10. 结论

- RBAC 模块已扩展进现有 `app/frontend`，未改变 React/Next.js 架构。
- 新增权限矩阵、有效权限模拟器、角色分配三个页面，并接入权限感知导航。
- RBAC 专项 15 个测试全部通过；全量 64 个前端测试全部通过；生产构建通过。
- RBAC 模块行覆盖率 93.02%，满足本阶段 Mock 验收要求。
- 后续建议：接入真实后端 API、增加浏览器 E2E、补充角色分配并发/最后管理员场景。
