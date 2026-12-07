# EduAuth 前端 Mock 测试报告

| 项目 | 内容 |
| --- | --- |
| 项目 | `edu-data` 权限中心 Web 前端 |
| 代码目录 | `app/frontend/` |
| 测试框架 | Vitest 5.1.2 + React Testing Library 16.3.3 + jsdom 27.0.0 |
| 测试类型 | 组件渲染测试、用户交互测试、纯函数权限测试、Mock Store 测试 |
| 报告日期 | 2026-12-07 |
| 结论 | **通过**：18 个测试文件、49 个测试全部通过；TypeScript 与 Next.js 生产构建通过 |

## 1. 测试环境

| 项 | 值 |
| --- | --- |
| 操作系统 | Windows 11 Home China 10.0.26100 |
| Node.js | v22.22.0 |
| npm | 10.9.4 |
| Next.js | 16.5.0（Turbopack） |
| React / React DOM | 19.3.1 |
| TypeScript | 5.9.3 |
| Vitest | 5.1.2 |
| jsdom | 27.0.0 |
| @testing-library/react | 16.3.3 |
| @testing-library/user-event | 14.6.14 |
| 覆盖率工具 | @vitest/coverage-v8 5.1.2 |

## 2. 测试命令与结果

| 命令 | 结果 | 摘要 |
| --- | --- | --- |
| `npm run typecheck` | 通过 | `tsc --noEmit` 无错误 |
| `npm run build` | 通过 | Next.js 生产构建成功，15 个路由条目（含 `/_not-found`）生成成功 |
| `npm test` | 通过 | 18 个测试文件，49 个测试，0 失败 |
| `npm run test:coverage` | 通过 | 覆盖率 72.57% statements / 68.11% branches / 67% functions / 75.03% lines |

### 2.1 生产构建路由

构建产物包含以下路由：

- `/` 权限工作台
- `/users`、`/users/new`、`/users/[id]`
- `/roles`、`/roles/new`、`/roles/[id]`
- `/permission-catalog`
- `/platform-users`、`/platform-users/new`
- `/institutions`
- `/audit`
- `/me/permissions`
- `/forbidden`
- `/_not-found`

`/users/[id]` 与 `/roles/[id]` 为动态路由，其余管理页为静态预渲染页面。

## 3. 测试范围

### 3.1 页面与模块

| 模块 | 页面 / 组件 | 覆盖方式 |
| --- | --- | --- |
| 权限工作台 | `DashboardPage` | 平台管理员 / 校区负责人两种身份、统计口径、审计权限裁剪 |
| 我的权限 | `MyPermissionsPage` | 平台管理员权限分组、学员空状态与仅本人范围 |
| 机构用户 | `UsersPage` | 机构 / 校区数据范围、搜索筛选、分页、任职停用抽屉 |
| 新建 / 编辑用户 | `UserForm` | 默认最小角色、必填校验、联系方式校验、添加角色、提交数据 |
| 用户详情 | `UserDetailView` | 任职信息、角色信息、停用确认抽屉 |
| 角色管理 | `RolesPage` | 内置/自定义角色统计、搜索、只读身份、平台全量角色 |
| 角色编辑 | `RoleEditor` | 权限回填、权限子集保存、预留权限禁用、内置角色保护 |
| 权限目录 | `PermissionCatalogPage` | 平台全量目录、机构裁剪、搜索、预留筛选 |
| 平台用户 | `PlatformUsersPage` | 平台运营 + 机构管理员列表、只读身份 |
| 创建平台用户 | `PlatformUserForm` | 平台运营默认角色、机构管理员切换、必填校验 |
| 机构与校区 | `InstitutionsPage` | 机构卡片、组织抽屉、机构管理员单机构视角 |
| 审计日志 | `AuditPage` | 机构范围事件、拒绝筛选、详情抽屉 |
| 权限不足 | `PermissionGuard` / `ForbiddenView` | 无权限渲染 403、路由重定向、缺失权限点展示 |
| 应用外壳 | `AppShell` / `Sidebar` / `Topbar` | 导航裁剪、当前身份、移动端菜单、身份切换 |
| 状态层 | `MockStoreProvider` | 创建用户、任职停用、保存角色、切换身份、localStorage |

### 3.2 测试类型

- **纯函数测试**：`can()`、`permissionCodesForPersona()`、`visibleUsers()`、`visibleRoles()`、`visibleAudit()`、`canSeeSensitive()`、角色用户数计算。
- **组件渲染测试**：用 `renderWithStore` 注入不同 Persona，验证导航、统计、列表和空状态。
- **交互测试**：使用 `@testing-library/user-event` 模拟搜索、筛选、分页、身份切换、停用确认、权限勾选、表单提交。
- **路由守卫测试**：验证授权身份渲染子内容，未授权身份渲染 403 并调用 `router.replace`。
- **状态层测试**：验证 Mock Store 的创建用户、任职停用、角色权限保存、Persona 持久化。

## 4. 测试用例清单

| # | 测试文件 | 用例 | 结果 |
| --- | --- | --- | --- |
| 1 | `tests/permissions.test.ts` | 平台管理员可调用敏感权限，机构管理员不能调用平台权限 | 通过 |
| 2 | `tests/permissions.test.ts` | 各身份的有效权限点数量符合预期 | 通过 |
| 3 | `tests/permissions.test.ts` | 用户按机构、校区、部门范围裁剪 | 通过 |
| 4 | `tests/permissions.test.ts` | 角色与审计日志按机构上下文裁剪 | 通过 |
| 5 | `tests/permissions.test.ts` | 敏感字段权限按身份区分 | 通过 |
| 6 | `tests/permissions.test.ts` | 角色用户数与用户状态键计算正确 | 通过 |
| 7 | `tests/sidebar.test.tsx` | 机构管理员只看到机构侧导航 | 通过 |
| 8 | `tests/sidebar.test.tsx` | 平台管理员看到平台/组织导航 | 通过 |
| 9 | `tests/sidebar.test.tsx` | 学员只看到工作台与我的权限 | 通过 |
| 10 | `tests/users-page.test.tsx` | 机构管理员看到 10 个用户并按 8 条分页 | 通过 |
| 11 | `tests/users-page.test.tsx` | 关键词搜索过滤到许安然 | 通过 |
| 12 | `tests/users-page.test.tsx` | 校区负责人只看到 6 个用户且敏感字段脱敏 | 通过 |
| 13 | `tests/users-page.test.tsx` | 机构任职停用抽屉确认后状态变为任职停用 | 通过 |
| 14 | `tests/user-form.test.tsx` | 默认最小角色为主讲教师，提交生成有效用户 | 通过 |
| 15 | `tests/user-form.test.tsx` | 昵称为空时阻止提交并提示 | 通过 |
| 16 | `tests/user-form.test.tsx` | 手机号/邮箱均为空时阻止提交 | 通过 |
| 17 | `tests/user-form.test.tsx` | 可添加第二个角色行 | 通过 |
| 18 | `tests/role-editor.test.tsx` | 回填已有权限并保存修改后的权限子集 | 通过 |
| 19 | `tests/role-editor.test.tsx` | 平台管理员视角下预留权限禁用 | 通过 |
| 20 | `tests/role-editor.test.tsx` | 内置角色只读且无保存按钮 | 通过 |
| 21 | `tests/audit-page.test.tsx` | 机构管理员看到 9 条机构范围审计 | 通过 |
| 22 | `tests/audit-page.test.tsx` | 拒绝筛选得到 2 条并打开详情抽屉 | 通过 |
| 23 | `tests/dashboard.test.tsx` | 平台管理员统计与审计可见 | 通过 |
| 24 | `tests/dashboard.test.tsx` | 校区负责人统计裁剪且无审计权限 | 通过 |
| 25 | `tests/topbar-forbidden.test.tsx` | 身份切换菜单可切换到机构管理员 | 通过 |
| 26 | `tests/topbar-forbidden.test.tsx` | 403 页面展示缺失权限与恢复入口 | 通过 |
| 27 | `tests/roles-page.test.tsx` | 机构角色统计与新建入口 | 通过 |
| 28 | `tests/roles-page.test.tsx` | 角色名称搜索过滤 | 通过 |
| 29 | `tests/roles-page.test.tsx` | 校区负责人角色管理为只读 | 通过 |
| 30 | `tests/roles-page.test.tsx` | 平台管理员看到全部 27 个角色 | 通过 |
| 31 | `tests/platform-users.test.tsx` | 平台管理员看到平台运营 + 机构管理员 5 个账号 | 通过 |
| 32 | `tests/platform-users.test.tsx` | 平台运营为只读身份，无创建入口 | 通过 |
| 33 | `tests/permission-catalog.test.tsx` | 平台管理员看到 31 个权限点 | 通过 |
| 34 | `tests/permission-catalog.test.tsx` | 机构管理员目录裁剪到 12 个可分配权限点 | 通过 |
| 35 | `tests/permission-catalog.test.tsx` | 搜索与预留筛选组合正确 | 通过 |
| 36 | `tests/my-permissions.test.tsx` | 平台管理员权限分组与 19 项权限 | 通过 |
| 37 | `tests/my-permissions.test.tsx` | 学员展示无管理权限点与仅本人范围 | 通过 |
| 38 | `tests/institutions.test.tsx` | 机构卡片与组织抽屉展示校区/部门 | 通过 |
| 39 | `tests/institutions.test.tsx` | 机构管理员只看到本机构 | 通过 |
| 40 | `tests/user-detail.test.tsx` | 用户详情展示档案、任职与角色 | 通过 |
| 41 | `tests/user-detail.test.tsx` | 详情页停用确认触发回调 | 通过 |
| 42 | `tests/platform-user-form.test.tsx` | 默认创建平台运营并提交正确角色 | 通过 |
| 43 | `tests/platform-user-form.test.tsx` | 切换机构管理员并提交目标机构 | 通过 |
| 44 | `tests/platform-user-form.test.tsx` | 昵称为空时阻止提交 | 通过 |
| 45 | `tests/permission-guard.test.tsx` | 授权身份渲染受保护内容 | 通过 |
| 46 | `tests/permission-guard.test.tsx` | 学员渲染 403 并重定向 | 通过 |
| 47 | `tests/store.test.tsx` | 创建用户、任职停用、保存角色、切换身份 | 通过 |
| 48 | `tests/app-shell.test.tsx` | 应用外壳渲染导航、顶栏与内容 | 通过 |
| 49 | `tests/app-shell.test.tsx` | 移动端导航按钮展开侧边栏 | 通过 |

## 5. 覆盖率结果

### 5.1 汇总

| 指标 | 覆盖率 |
| --- | --- |
| Statements | 72.57%（680 / 937） |
| Branches | 68.11%（564 / 828） |
| Functions | 67.00%（262 / 391） |
| Lines | 75.03%（544 / 725） |

### 5.2 重点模块

| 模块 / 文件 | 行覆盖率 | 说明 |
| --- | --- | --- |
| `features/dashboard/DashboardPage.tsx` | 100% | 统计、审计裁剪、权限边界 |
| `features/institutions/InstitutionsPage.tsx` | 93.75% | 机构卡片与组织抽屉 |
| `features/me/MyPermissionsPage.tsx` | 100% | 权限分组与学员空状态 |
| `features/permissions/PermissionCatalogPage.tsx` | 100% | 目录、裁剪、搜索与筛选 |
| `features/platform-users/PlatformUsersPage.tsx` | 88.23% | 平台账号列表 |
| `features/roles/RolesPage.tsx` | 94.73% | 角色统计、搜索、只读身份 |
| `components/Sidebar.tsx` | 100% | 导航裁剪 |
| `lib/mock-data.ts` | 88.31% | Mock 数据与范围函数 |
| `lib/store.tsx` | 83.11% | 状态操作与派生数据 |
| `features/users/UsersPage.tsx` | 78.94% | 列表、筛选、分页、停用 |
| `features/roles/RoleEditorPage.tsx` | 53.73% | 权限编辑器核心路径已覆盖，长表单分支仍有提升空间 |
| `features/users/UserFormPage.tsx` | 58.41% | 表单核心路径已覆盖，编辑态分支仍有提升空间 |

> 路由入口文件 `src/app/**/page.tsx` 是声明式包装，主要由 Next.js 构建与路由清单验证；单元测试聚焦业务组件与状态层。

## 6. 缺陷与修复记录

| # | 问题 | 影响 | 修复 |
| --- | --- | --- | --- |
| 1 | `/forbidden` 使用 `useSearchParams()` 未包 Suspense，Next 生产构建预渲染失败 | 构建失败 | 在 `/forbidden` 与 `/users/new` 页面外层增加 `<Suspense>` |
| 2 | 首页快捷操作数组的 `icon` 被推断为 `string` | TypeScript 失败 | 显式标注 `as IconName` |
| 3 | `PERSONA_MAP` 键被推断为 `PersonaId`，`getPersona(string)` 类型不兼容 | TypeScript 失败 | 使用 `Map<string, Persona>` |
| 4 | Vitest 配置中的 `esbuild.jsx` 在 Vite 8 类型中不存在 | 配置类型失败 | 移除该配置，依赖 tsconfig 的 `react-jsx`；配置改为 `.mts` |
| 5 | jsdom 31 要求 Node `^22.22.2`，当前为 `22.22.0` | 引擎警告 | 降级到 jsdom 27.0.0 |
| 6 | 审计详情抽屉同时渲染结果徽章和错误码徽章，测试命中多个相同文本 | 测试失败 | 去掉重复的错误码徽章，保留结果徽章 |
| 7 | Next 构建扫描到仓库外 `package-lock.json` | 构建警告 | 删除误生成的根目录 package-lock，并设置 `turbopack.root` |
| 8 | 机构抽屉中的“浦东校区”被拆分在多个文本节点 | 测试查询失败 | 使用 `getAllByText` / 正则匹配 |

## 7. 与 PRD V2 / 模块计划的对应

| 验收主题 | 测试证据 |
| --- | --- |
| 平台 / 机构 / 校区 / 部门数据范围 | `permissions.test.ts`、`users-page.test.tsx`、`dashboard.test.tsx`、`sidebar.test.tsx` |
| 全局停用 vs 机构任职停用 | `users-page.test.tsx`、`user-detail.test.tsx`；UI 状态展示“任职停用” |
| 新建用户的角色与主岗位 | `user-form.test.tsx`、`store.test.tsx` |
| 角色权限编辑与防提权 | `role-editor.test.tsx`、`roles-page.test.tsx`、`permission-catalog.test.tsx` |
| 预留权限不可分配 | `role-editor.test.tsx`、`permission-catalog.test.tsx` |
| 审计查询与拒绝事件 | `audit-page.test.tsx`、`dashboard.test.tsx` |
| 平台用户 / 机构管理员 | `platform-users.test.tsx`、`platform-user-form.test.tsx` |
| 无权限页面 403 | `permission-guard.test.tsx`、`topbar-forbidden.test.tsx` |
| 身份切换与导航裁剪 | `topbar-forbidden.test.tsx`、`sidebar.test.tsx`、`app-shell.test.tsx` |

## 8. 已知限制与后续建议

1. **仅 Mock 测试**：当前没有连接 FastAPI 后端，所有数据来自 `src/lib/mock-data.ts` 与 `MockStoreProvider`；真实接口联调需在下一阶段补充。
2. **无真实浏览器 E2E**：本次使用 jsdom + RTL，未运行 Playwright/Cypress；建议后续补充登录、页面跳转、SSR 渲染和移动端视口的 E2E。
3. **路由包装文件覆盖率低**：`src/app/**/page.tsx` 只做权限守卫与组件挂载，主要由 `next build` 的路由清单验证；业务逻辑在 `src/features/**` 与 `src/components/**`。
4. **编辑态分支**：`UserFormPage` 与 `RoleEditorPage` 的部分编辑/新建分支未完全覆盖，建议补充“编辑用户保存”“新建角色成功/编码冲突”用例。
5. **可访问性**：已使用语义化标签与 `aria-label`，但未执行 axe 自动审计；建议后续加入 `vitest-axe`。
6. **视觉回归**：未做截图对比；如需保证深色主题一致性，建议加入 Playwright 视觉快照。

## 9. 复现方式

```bash
cd app/frontend
npm install
npm run typecheck
npm test
npm run test:coverage
npm run build
```

覆盖率 HTML 报告生成在 `app/frontend/coverage/`（本地生成，不提交）。Mock 测试不依赖数据库、网络或后端服务。

## 10. 结论

- 18 个测试文件、49 个测试全部通过。
- TypeScript 类型检查通过；Next.js 生产构建通过，15 个路由条目（含 `/_not-found`）全部生成。
- 核心权限模型、数据范围、用户生命周期、角色权限、审计、平台用户、403 守卫和 Mock Store 均有自动化测试覆盖。
- 当前前端工程位于 `app/frontend/`，未改变现有 FastAPI 后端结构；测试报告满足 `docs/test/frontend/` 的交付要求。
- 建议在真实接口接入后补充 API Mock Server（如 MSW）与浏览器 E2E 测试，再进入发布验收。
