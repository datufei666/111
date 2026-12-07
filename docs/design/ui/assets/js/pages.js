/* 教育数据平台 · 权限控制原型 · 页面渲染 */
(function () {
  "use strict";

  var M = window.MOCK;
  function A() { return window.APP; }

  var AVATAR_COLORS = ["#2dd4bf", "#8b5cf6", "#f59e0b", "#38bdf8", "#fb7185", "#a3e635", "#f472b6", "#22d3ee"];

  function roleNamesForPersona(p) {
    if (p.id === "platform_admin") return ["平台管理员"];
    if (p.id === "platform_operator") return ["平台运营"];
    if (p.id === "institution_admin") return ["机构管理员"];
    if (p.id === "campus_admin") return ["校区负责人"];
    if (p.id === "department_manager") return ["部门负责人", "班主任"];
    if (p.id === "learner") return ["学员"];
    return [];
  }

  function personaPermissionCodes(p) {
    if (!p) return [];
    if (p.permissions.indexOf("*") >= 0) {
      return M.PERMISSIONS.filter(function (item) { return item.assignable; }).map(function (item) { return item.code; });
    }
    return p.permissions.slice();
  }

  function permissionName(code) {
    var p = M.getPermission(code);
    return p ? p.name : code;
  }

  function orgLine(user) {
    if (!user.institutionId) return "平台账号";
    var parts = [M.getInstitutionName(user.institutionId)];
    if (user.campusId) parts.push(M.getCampusName(user.campusId));
    if (user.deptId) parts.push(M.getDepartmentName(user.deptId));
    return parts.join(" / ");
  }

  function resultBadge(log) {
    var app = A();
    if (log.result === "denied") return app.badge(log.errorCode || "拒绝", "danger");
    if (log.result === "error") return app.badge("失败", "warning");
    return app.badge("成功", "success");
  }

  function actionBadge(log) {
    var app = A();
    return app.badge(log.actionLabel, log.result === "denied" ? "danger" : "info");
  }

  function auditRow(log) {
    var app = A();
    return '<tr class="audit-row" data-audit-id="' + log.id + '" style="cursor:pointer">' +
      '<td class="nowrap">' + actionBadge(log) + '</td>' +
      '<td><span class="user-name">' + app.escapeHtml(log.operator) + '</span><div class="user-sub">' + app.escapeHtml(log.operatorRole) + '</div></td>' +
      '<td>' + app.escapeHtml(log.target) + '</td>' +
      '<td class="muted">' + app.escapeHtml(M.getInstitutionName(log.institutionId)) + '</td>' +
      '<td>' + resultBadge(log) + '</td>' +
      '<td class="muted nowrap">' + app.escapeHtml(log.time) + '</td>' +
      '</tr>';
  }

  function userRow(user) {
    var app = A();
    var p = app.persona;
    var primary = M.getPrimaryRole(user);
    var appUser = app.getCurrentPersona();
    var sensitive = M.canSeeSensitive(appUser);
    var mobile = sensitive ? user.mobile : app.maskMobile(user.mobile);
    var email = sensitive ? user.email : app.maskEmail(user.email);
    var actions = '<a class="btn btn-sm btn-ghost" href="' + app.navUrl("user-detail.html?id=" + encodeURIComponent(user.id)) + '">' + app.svg("eye") + '查看</a>';
    if (app.can("user:account:update")) {
      actions += '<a class="btn btn-sm btn-ghost" href="' + app.navUrl("user-create.html?edit=" + encodeURIComponent(user.id)) + '">' + app.svg("edit") + '编辑</a>';
    }
    if (app.can("user:account:disable") && user.userType !== "learner" && user.nickname !== p.name) {
      actions += '<button class="btn btn-sm btn-danger" data-disable-user="' + user.id + '">' + app.svg("power") + '停用</button>';
    }
    return '<tr>' +
      '<td><div class="user-cell">' + app.avatar(user.nickname, user.avatarColor) +
        '<div class="user-meta"><div class="user-name">' + app.escapeHtml(user.nickname) + (user.userType === "learner" ? ' <span class="badge badge-neutral">学员</span>' : "") + '</div>' +
        '<div class="user-sub">' + app.escapeHtml(user.mobile ? mobile : email) + ' · ' + app.escapeHtml(user.id) + '</div></div></div></td>' +
      '<td><div class="user-name" style="font-weight:550">' + app.escapeHtml(orgLine(user)) + '</div><div class="user-sub">' + app.escapeHtml(user.staffNo || "—") + '</div></td>' +
      '<td>' + (primary ? '<span class="chip"><strong>' + app.escapeHtml(M.getRoleName(user, primary)) + '</strong>' + (primary.primary ? " · 主岗位" : "") + '</span>' : '<span class="muted">学员</span>') + '</td>' +
      '<td>' + (primary ? app.scopePill(primary.scopeType, primary.scopeLabel) : '<span class="muted">仅本人</span>') + '</td>' +
      '<td>' + app.statusBadge(user) + '</td>' +
      '<td class="muted nowrap">' + app.escapeHtml(user.lastLoginAt || "—") + '</td>' +
      '<td><div class="table-actions">' + actions + '</div></td>' +
      '</tr>';
  }

  function pagination(total, pageNo, pageSize, basePath, params) {
    var app = A();
    var totalPages = Math.max(1, Math.ceil(total / pageSize));
    var current = Math.min(Math.max(1, pageNo), totalPages);
    var start = Math.max(1, current - 2);
    var end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    var buttons = "";
    for (var i = start; i <= end; i++) {
      var p = Object.assign({}, params || {}, { page: i });
      buttons += '<a class="page-btn' + (i === current ? " active" : "") + '" href="' + app.buildUrl(basePath, p) + '">' + i + '</a>';
    }
    var prevParams = Object.assign({}, params || {}, { page: Math.max(1, current - 1) });
    var nextParams = Object.assign({}, params || {}, { page: Math.min(totalPages, current + 1) });
    return '<div class="pagination"><span>共 ' + total + ' 条 · 第 ' + current + ' / ' + totalPages + ' 页</span><div class="page-btns">' +
      '<a class="page-btn' + (current <= 1 ? " disabled" : "") + '" href="' + app.buildUrl(basePath, prevParams) + '">上一页</a>' +
      buttons +
      '<a class="page-btn' + (current >= totalPages ? " disabled" : "") + '" href="' + app.buildUrl(basePath, nextParams) + '">下一页</a>' +
      '</div></div>';
  }

  function rerender(pageName) {
    var container = document.getElementById("page-content");
    if (!container || !PAGES[pageName]) return;
    container.innerHTML = PAGES[pageName]();
    if (PAGES[pageName + "After"]) PAGES[pageName + "After"]();
  }

  function saveUserRecord(user) {
    try {
      var records = JSON.parse(localStorage.getItem("eduauth_user_records") || "{}");
      records[user.id] = user;
      localStorage.setItem("eduauth_user_records", JSON.stringify(records));
    } catch (e) { /* ignore */ }
  }

  function saveCreatedRole(role) {
    try {
      var roles = JSON.parse(localStorage.getItem("eduauth_created_roles") || "[]");
      var index = roles.findIndex(function (item) { return item.id === role.id; });
      if (index >= 0) roles[index] = role; else roles.push(role);
      localStorage.setItem("eduauth_created_roles", JSON.stringify(roles));
    } catch (e) { /* ignore */ }
  }

  function saveRoleOverride(role) {
    try {
      var overrides = JSON.parse(localStorage.getItem("eduauth_role_overrides") || "{}");
      overrides[role.id] = {
        name: role.name,
        category: role.category,
        scopeType: role.scopeType,
        permissionCodes: role.permissionCodes,
        description: role.description
      };
      localStorage.setItem("eduauth_role_overrides", JSON.stringify(overrides));
    } catch (e) { /* ignore */ }
  }

  function personaRoleDetails(p) {
    var names = roleNamesForPersona(p);
    var instId = p.institutionId || "inst-1";
    return names.map(function (name) {
      var role = M.ROLES.find(function (r) {
        return r.name === name && (r.institutionId === instId || (!r.institutionId && p.id.indexOf("platform") === 0));
      });
      return role || { name: name, scopeType: p.id === "learner" ? "self" : "institution", permissionCodes: [] };
    });
  }

  var PAGES = {};

  /* =========================================================
     工作台
     ========================================================= */
  PAGES.dashboard = function () {
    var app = A();
    var p = app.persona;
    var users = M.visibleUsers(p);
    var roles = M.visibleRoles(p);
    var logs = app.can("audit:log:read") ? M.visibleAudit(p) : [];
    var denied = logs.filter(function (log) { return log.result === "denied"; }).length;
    var myPerms = personaPermissionCodes(p);
    var activeRoles = roles.filter(function (role) { return role.status === "active"; }).length;
    var quick = [];
    if (app.can("user:account:create")) quick.push({ href: "user-create.html", icon: "users", title: "创建机构用户", sub: "绑定校区、部门、角色与数据范围" });
    if (app.can("platform:user:create")) quick.push({ href: "platform-user-create.html", icon: "user", title: "创建平台用户", sub: "平台运营或机构管理员账号" });
    if (app.can("role:definition:manage")) quick.push({ href: "roles.html", icon: "shield", title: "管理角色权限", sub: "机构自定义角色与权限点组合" });
    if (app.can("audit:log:read")) quick.push({ href: "audit-logs.html", icon: "scroll", title: "查看审计日志", sub: "追踪创建、撤角、停用与拒绝事件" });
    var recent = logs.slice(0, 6);
    var roleList = personaRoleDetails(p);

    return '<div class="page-enter">' +
      '<div class="hero-band">' +
        '<div class="eyebrow">Permission Center</div>' +
        '<h1>权限工作台</h1>' +
        '<p>以 <strong style="color:var(--text)">' + app.escapeHtml(p.title) + '</strong> 身份进入。每个新用户从创建起就受角色、数据范围与最后管理员保护约束；前端隐藏只影响展示，后端仍会独立校验。</p>' +
        '<div class="hero-actions">' +
          '<a class="btn btn-primary" href="' + app.navUrl("permissions.html") + '">' + app.svg("key") + '查看我的权限</a>' +
          '<button class="btn" id="switch-persona">' + app.svg("refresh") + '切换演示身份</button>' +
          (app.can("audit:log:read") ? '<a class="btn btn-ghost" href="' + app.navUrl("audit-logs.html") + '">' + app.svg("scroll") + '审计动态</a>' : "") +
        '</div>' +
      '</div>' +
      '<div class="grid grid-4">' +
        statCard(app, "用户可见范围", users.length, "users", "teal", "按当前身份与数据范围过滤") +
        statCard(app, "启用角色", activeRoles, "shield", "violet", "平台角色 + 机构角色") +
        statCard(app, "可分配权限", myPerms.length, "key", "blue", "V2 已实现、可分配的权限点") +
        statCard(app, "拒绝事件", denied, "lock", "red", "当前范围内审计记录") +
      '</div>' +
      '<div class="grid grid-main" style="margin-top:16px">' +
        '<div class="card card-hover">' +
          '<div class="card-head"><div><h2 class="card-title">最近审计动态</h2><p class="card-sub">创建、角色变更、停用与权限拒绝</p></div>' + (app.can("audit:log:read") ? '<a class="btn btn-sm btn-ghost" href="' + app.navUrl("audit-logs.html") + '">全部日志 ' + app.svg("arrowRight") + '</a>' : '<span class="badge badge-neutral">无审计权限</span>') + '</div>' +
          '<div class="table-wrap" style="margin-top:12px">' +
            '<table class="data"><thead><tr><th>动作</th><th>操作者</th><th>目标</th><th>机构</th><th>结果</th><th>时间</th></tr></thead><tbody>' +
            (recent.length ? recent.map(auditRow).join("") : '<tr><td colspan="6">' + app.emptyState("暂无审计事件", app.can("audit:log:read") ? "当前身份的数据范围内还没有可展示记录。" : "当前身份没有审计查看权限。") + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
        '<div class="grid" style="gap:16px">' +
          '<div class="card card-hover"><div class="card-head"><div><h2 class="card-title">当前权限边界</h2><p class="card-sub">身份、角色与数据范围</p></div></div><div class="card-body tight">' +
            '<div class="user-cell" style="margin-bottom:14px">' + app.avatar(p.name, p.avatarColor, "avatar-lg") +
              '<div class="user-meta"><div class="user-name" style="font-size:15px">' + app.escapeHtml(p.name) + '</div><div class="user-sub">' + app.escapeHtml(p.title) + ' · ' + app.escapeHtml(p.scope) + '</div><div class="chip-row" style="margin-top:7px">' + roleList.map(function (r) { return '<span class="chip">' + app.escapeHtml(r.name) + '</span>'; }).join("") + '</div></div></div>' +
            '<div class="summary-line"><span class="k">数据范围</span><span class="v">' + app.escapeHtml(p.scope) + '</span></div>' +
            '<div class="summary-line"><span class="k">权限点</span><span class="v">' + myPerms.length + ' 项</span></div>' +
            '<div class="summary-line"><span class="k">机构上下文</span><span class="v">' + (p.institutionId ? app.escapeHtml(M.getInstitutionName(p.institutionId)) : p.id === "learner" ? "本人" : "全部机构") + '</span></div>' +
            '<div class="summary-line"><span class="k">预留业务能力</span><span class="v" style="color:var(--amber)">V2 不可分配</span></div>' +
          '</div></div>' +
          '<div class="card card-hover"><div class="card-head"><div><h2 class="card-title">鉴权链路</h2><p class="card-sub">从身份到数据范围</p></div></div><div class="card-body tight">' +
            '<div class="map-flow">' +
              '<span class="map-node"><strong>身份</strong>受信网关</span><span class="map-arrow">→</span>' +
              '<span class="map-node"><strong>角色</strong>平台 + 机构</span><span class="map-arrow">→</span>' +
              '<span class="map-node"><strong>范围</strong>节点并集</span><span class="map-arrow">→</span>' +
              '<span class="map-node"><strong>接口</strong>权限点校验</span>' +
            '</div>' +
            '<div style="margin-top:14px;color:var(--faint);font-size:11px;line-height:1.6">请求先校验 <span class="mono">X-User-Id</span>，再解析机构上下文、角色绑定与范围节点；任何一步失败都默认拒绝，并写入审计或安全指标。</div>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
      (quick.length ? '<div class="grid grid-4" style="margin-top:16px">' + quick.map(function (item) {
        return '<a class="card card-hover" style="display:block;padding:17px 18px" href="' + app.navUrl(item.href) + '">' +
          '<div class="stat-icon" style="margin-bottom:12px">' + app.svg(item.icon) + '</div>' +
          '<div class="role-name">' + app.escapeHtml(item.title) + '</div>' +
          '<div class="role-desc" style="min-height:0;margin:5px 0 0">' + app.escapeHtml(item.sub) + '</div>' +
          '<div class="role-foot" style="margin-top:13px"><span>进入</span><span>' + app.svg("arrowRight") + '</span></div></a>';
      }).join("") + '</div>' : "") +
      '</div>';
  };

  PAGES.dashboardAfter = function () {
    var app = A();
    var switchBtn = document.getElementById("switch-persona");
    if (switchBtn) switchBtn.addEventListener("click", function () {
      var personaBtn = document.getElementById("persona-btn");
      if (personaBtn) personaBtn.click();
    });
  };

  function statCard(app, label, value, icon, tone, foot) {
    return '<div class="card stat card-hover"><div class="stat-top"><span class="stat-label">' + app.escapeHtml(label) + '</span><span class="stat-icon ' + tone + '">' + app.svg(icon) + '</span></div>' +
      '<div class="stat-value" data-count="' + value + '">0</div>' +
      '<div class="stat-foot"><span class="live-dot"></span>' + app.escapeHtml(foot) + '</div></div>';
  }

  /* =========================================================
     机构用户列表
     ========================================================= */
  PAGES.users = function () {
    var app = A();
    var p = app.persona;
    var q = (app.getQuery("q") || "").toLowerCase();
    var roleFilter = app.getQuery("role") || "";
    var campusFilter = app.getQuery("campus") || "";
    var statusFilter = app.getQuery("status") || "";
    var instFilter = app.getQuery("inst") || "";
    var pageNo = parseInt(app.getQuery("page") || "1", 10) || 1;
    var pageSize = 8;

    var users = M.visibleUsers(p).slice();
    if (instFilter) users = users.filter(function (u) { return u.institutionId === instFilter; });
    if (q) users = users.filter(function (u) {
      return [u.nickname, u.realName, u.mobile, u.email, u.staffNo, u.id].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (roleFilter) users = users.filter(function (u) {
      return (u.roles || []).some(function (r) { return r.roleCode === roleFilter; });
    });
    if (campusFilter) users = users.filter(function (u) { return u.campusId === campusFilter; });
    if (statusFilter) users = users.filter(function (u) { return u.statusKey === statusFilter; });

    var totalPages = Math.max(1, Math.ceil(users.length / pageSize));
    pageNo = Math.min(Math.max(1, pageNo), totalPages);
    var pageUsers = users.slice((pageNo - 1) * pageSize, pageNo * pageSize);

    var roleOptions = uniqueRoles(M.visibleUsers(p)).map(function (role) {
      return '<option value="' + role.code + '"' + (roleFilter === role.code ? " selected" : "") + '>' + app.escapeHtml(role.name) + '</option>';
    }).join("");
    var campusOptions = M.CAMPUSES.filter(function (c) { return !p.institutionId || c.institutionId === p.institutionId; })
      .map(function (c) { return '<option value="' + c.id + '"' + (campusFilter === c.id ? " selected" : "") + '>' + app.escapeHtml(c.name) + '</option>'; }).join("");
    var instOptions = (p.id === "platform_admin" || p.id === "platform_operator")
      ? '<select class="select" name="inst" style="width:180px"><option value="">全部机构</option>' + M.INSTITUTIONS.map(function (inst) {
        return '<option value="' + inst.id + '"' + (instFilter === inst.id ? " selected" : "") + '>' + app.escapeHtml(inst.name) + '</option>';
      }).join("") + '</select>' : "";
    var params = { q: q, role: roleFilter, campus: campusFilter, status: statusFilter, inst: instFilter };

    var filterForm = '<form class="toolbar" id="user-filters">' +
      '<div class="search">' + app.svg("search") + '<input class="input" name="q" value="' + app.escapeHtml(q) + '" placeholder="搜索姓名、手机号、职员编号…"></div>' +
      instOptions +
      '<select class="select" name="role" style="width:150px"><option value="">全部角色</option>' + roleOptions + '</select>' +
      '<select class="select" name="campus" style="width:140px"><option value="">全部校区</option>' + campusOptions + '</select>' +
      '<select class="select" name="status" style="width:130px"><option value="">全部状态</option><option value="active"' + (statusFilter === "active" ? " selected" : "") + '>启用</option><option value="membership"' + (statusFilter === "membership" ? " selected" : "") + '>任职停用</option><option value="disabled"' + (statusFilter === "disabled" ? " selected" : "") + '>账号停用</option></select>' +
      '<button class="btn" type="submit">' + app.svg("filter") + '筛选</button>' +
      '<a class="btn btn-ghost" href="' + app.buildUrl("users.html", {}) + '">重置</a>' +
      '<span class="spacer"></span>' +
      (app.can("user:account:create") ? '<a class="btn btn-primary" href="' + app.navUrl("user-create.html") + '">' + app.svg("plus") + '新建用户</a>' : '<span class="chip">只读身份</span>') +
      '</form>';

    return '<div class="page-enter">' +
      pageHead(app, "机构用户", "在当前机构上下文中管理员工、角色与数据范围；列表按权限自动裁剪。",
        '<a class="btn" href="' + app.navUrl("roles.html") + '">' + app.svg("shield") + '角色管理</a>' +
        (app.can("audit:log:read") ? '<a class="btn btn-ghost" href="' + app.navUrl("audit-logs.html") + '">' + app.svg("scroll") + '审计</a>' : "")) +
      '<div class="card">' + filterForm +
        '<div class="table-wrap"><table class="data users-table"><thead><tr><th>用户</th><th>机构 / 任职</th><th>主岗位</th><th>数据范围</th><th>状态</th><th>最近登录</th><th>操作</th></tr></thead><tbody>' +
        (pageUsers.length ? pageUsers.map(userRow).join("") : '<tr><td colspan="7">' + app.emptyState("没有匹配的用户", "调整筛选条件，或切换到有数据范围的演示身份。") + '</td></tr>') +
        '</tbody></table></div>' +
        pagination(users.length, pageNo, pageSize, "users.html", params) +
      '</div>' +
      '<div class="grid grid-3" style="margin-top:16px">' +
        '<div class="card card-hover"><div class="card-body"><div class="stat-label">范围说明</div><div class="role-name" style="margin-top:6px">' + (p.id === "platform_admin" || p.id === "platform_operator" ? "平台全部机构" : app.escapeHtml(p.scope)) + '</div><div class="role-desc">列表只包含当前身份范围节点内的任职记录；不会因为前端筛选而扩大后端数据范围。</div></div></div>' +
        '<div class="card card-hover"><div class="card-body"><div class="stat-label">敏感字段</div><div class="role-name" style="margin-top:6px">' + (M.canSeeSensitive(p) ? "完整显示" : "已脱敏") + '</div><div class="role-desc">手机号与邮箱按 <span class="mono">user:sensitive:read</span> 权限决定是否脱敏；无权限角色只能看到掩码。</div></div></div>' +
        '<div class="card card-hover"><div class="card-body"><div class="stat-label">停用语义</div><div class="role-name" style="margin-top:6px">任职停用 ≠ 账号停用</div><div class="role-desc">机构接口只停用本机构任职；全局账号停用由平台管理员执行，会影响本人自助和其他机构任职。</div></div></div>' +
      '</div>' +
      '</div>';
  };

  PAGES.usersAfter = function () {
    var app = A();
    var form = document.getElementById("user-filters");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(form);
        var params = {};
        ["q", "role", "campus", "status", "inst"].forEach(function (key) { params[key] = data.get(key) || ""; });
        window.location.href = app.buildUrl("users.html", params);
      });
      form.querySelectorAll("select").forEach(function (select) {
        select.addEventListener("change", function () { form.requestSubmit(); });
      });
    }
    document.querySelectorAll("[data-disable-user]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var user = M.USERS.find(function (u) { return u.id === btn.getAttribute("data-disable-user"); });
        if (!user) return;
        app.openDrawer("停用机构任职", "仅停用 " + user.nickname + " 在当前机构的任职，不影响本人自助与其他机构任职。",
          '<div class="detail-list"><div class="k">目标用户</div><div class="v">' + app.escapeHtml(user.nickname) + '（' + app.escapeHtml(user.id) + '）</div>' +
          '<div class="k">机构</div><div class="v">' + app.escapeHtml(M.getInstitutionName(user.institutionId)) + '</div>' +
          '<div class="k">影响</div><div class="v">本机构管理访问返回 <span class="mono">MEMBERSHIP_DISABLED</span></div>' +
          '<div class="k">不受影响</div><div class="v">本人自助、其他机构任职</div></div>' +
          '<div style="display:flex;gap:8px;margin-top:18px"><button class="btn btn-danger" id="confirm-disable">确认停用</button><button class="btn btn-ghost" id="cancel-disable">取消</button></div>');
        document.getElementById("cancel-disable").addEventListener("click", app.closeDrawer);
        document.getElementById("confirm-disable").addEventListener("click", function () {
          user.membershipStatus = "disabled";
          user.statusKey = "membership";
          user.statusLabel = "任职停用";
          saveUserRecord(user);
          app.closeDrawer();
          app.showToast("机构任职已停用，列表已更新。", "warn");
          rerender("users");
        });
      });
    });
  };

  function uniqueRoles(users) {
    var seen = {};
    var roles = [];
    users.forEach(function (user) {
      (user.roles || []).forEach(function (ref) {
        if (seen[ref.roleCode]) return;
        seen[ref.roleCode] = true;
        var role = M.getRole(user.institutionId, ref.roleCode);
        roles.push({ code: ref.roleCode, name: role ? role.name : ref.roleCode });
      });
    });
    return roles;
  }

  function pageHead(app, title, sub, actions) {
    return '<div class="page-head"><div><div class="eyebrow">EduAuth Console</div><h1 class="page-title">' + app.escapeHtml(title) + '</h1><p class="page-sub">' + app.escapeHtml(sub) + '</p></div><div class="page-actions">' + (actions || "") + '</div></div>';
  }

  /* =========================================================
     新建 / 编辑机构用户
     ========================================================= */
  PAGES["user-create"] = function () {
    var app = A();
    var p = app.persona;
    var editId = app.getQuery("edit");
    var editing = editId ? M.USERS.find(function (u) { return u.id === editId; }) : null;
    if (editing && !M.visibleUsers(p).some(function (u) { return u.id === editing.id; })) {
      return '<div class="page-enter">' + app.emptyState("无权编辑该用户", "目标用户不在当前身份的数据范围内。") + '</div>';
    }
    var instId = editing ? editing.institutionId : (p.institutionId || "inst-1");
    var instOptions = (p.id === "platform_admin" || p.id === "platform_operator")
      ? M.INSTITUTIONS.map(function (inst) { return '<option value="' + inst.id + '"' + (instId === inst.id ? " selected" : "") + '>' + app.escapeHtml(inst.name) + '</option>'; }).join("")
      : '<option value="' + instId + '" selected>' + app.escapeHtml(M.getInstitutionName(instId)) + '</option>';
    var campuses = M.CAMPUSES.filter(function (c) { return c.institutionId === instId; });
    var campusOptions = '<option value="">机构级（不选校区）</option>' + campuses.map(function (c) {
      return '<option value="' + c.id + '"' + (editing && editing.campusId === c.id ? " selected" : "") + '>' + app.escapeHtml(c.name) + '</option>';
    }).join("");
    var depts = M.DEPARTMENTS.filter(function (d) { return d.institutionId === instId; });
    var deptOptions = '<option value="">不指定部门</option>' + depts.map(function (d) {
      return '<option value="' + d.id + '" data-campus="' + (d.campusId || "") + '"' + (editing && editing.deptId === d.id ? " selected" : "") + '>' + app.escapeHtml(d.name) + (d.campusId ? "" : "（机构级）") + '</option>';
    }).join("");
    var roleRows = editing && editing.roles.length ? editing.roles.map(function (ref, index) {
      return buildRoleRow(app, instId, ref.roleCode, ref.scopeType, ref.primary, index);
    }).join("") : buildRoleRow(app, instId, "", "", true, 0);

    var form = '<div class="grid grid-form">' +
      '<div class="grid" style="gap:16px">' +
        '<div class="card"><div class="form-section">' +
          '<div class="form-section-head"><div><h2 class="form-section-title">基础信息</h2><p class="form-section-sub">手机号与邮箱至少填写一个，且全局唯一</p></div><span class="badge badge-info">新用户立即启用</span></div>' +
          '<div class="form-grid">' +
            field("昵称", '<input class="input" id="f-nickname" value="' + attr(editing, "nickname") + '" placeholder="例如：许安然">', true) +
            field("真实姓名", '<input class="input" id="f-realname" value="' + attr(editing, "realName") + '" placeholder="用于职员档案">') +
            field("手机号", '<input class="input" id="f-mobile" value="' + attr(editing, "mobile") + '" placeholder="13800000000">') +
            field("邮箱", '<input class="input" id="f-email" value="' + attr(editing, "email") + '" placeholder="name@xinghe.edu">') +
            field("性别", '<select class="select" id="f-gender"><option value="">未填写</option><option value="female"' + selected(editing, "gender", "female") + '>女</option><option value="male"' + selected(editing, "gender", "male") + '>男</option></select>') +
            field("生日", '<input class="input" id="f-birthday" type="date" value="' + attr(editing, "birthday") + '">') +
          '</div></div>' +
          '<div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">组织归属</h2><p class="form-section-sub">机构级部门要求不选校区；校区级部门必须与员工校区一致</p></div></div>' +
          '<div class="form-grid">' +
            field("所属机构", '<select class="select" id="f-institution"' + (p.id === "platform_admin" ? "" : " disabled") + '>' + instOptions + '</select>') +
            field("校区", '<select class="select" id="f-campus">' + campusOptions + '</select>') +
            field("部门", '<select class="select" id="f-dept">' + deptOptions + '</select>') +
            field("职员编号", '<input class="input" id="f-staffno" value="' + attr(editing, "staffNo") + '" placeholder="留空自动生成">') +
          '</div></div>' +
          '<div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">角色与数据范围</h2><p class="form-section-sub">至少一个角色，且恰好一个主岗位；权限不能超过当前身份</p></div><button class="btn btn-sm" type="button" id="add-role">' + app.svg("plus") + '添加角色</button></div>' +
          '<div id="role-rows">' + roleRows + '</div>' +
          '<div class="divider"></div>' +
          field("备注", '<textarea class="textarea" id="f-remark" placeholder="可选：入职说明、岗位补充…"></textarea>') +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-body" style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div><div class="role-name">' + (editing ? "保存修改" : "创建用户") + '</div><div class="role-desc" style="min-height:0;margin:4px 0 0">提交后会写入主岗位、角色绑定和范围节点。</div></div><div style="display:flex;gap:8px"><a class="btn btn-ghost" href="' + app.navUrl("users.html") + '">取消</a><button class="btn btn-primary" id="submit-user">' + app.svg("check") + (editing ? "保存修改" : "创建用户") + '</button></div></div></div>' +
      '</div>' +
      '<div class="sticky" id="user-preview"></div>' +
      '</div>';

    return '<div class="page-enter">' + pageHead(app, editing ? "编辑机构用户" : "新建机构用户", "为员工绑定机构、校区、部门、角色与数据范围；创建后立即生效。", '<a class="btn btn-ghost" href="' + app.navUrl("users.html") + '">' + app.svg("arrowLeft") + '返回列表</a>') + form + '</div>';
  };

  function attr(obj, key) {
    return obj && obj[key] ? String(obj[key]).replace(/"/g, "&quot;") : "";
  }
  function selected(obj, key, value) {
    return obj && obj[key] === value ? " selected" : "";
  }
  function field(label, inputHtml, required) {
    return '<div class="field"><label class="field-label">' + label + (required ? '<span class="req">*</span>' : "") + '</label>' + inputHtml + '</div>';
  }

  function buildRoleRow(app, instId, roleCode, scopeType, primary, index) {
    var roles = M.ROLES.filter(function (role) {
      return role.institutionId === instId && role.status === "active" && role.code !== "institution_admin";
    });
    var fallback = roles.find(function (role) { return role.code === "teacher_primary"; }) || roles.find(function (role) { return role.scopeType === "self"; }) || roles[0];
    var selectedCode = roleCode || (fallback ? fallback.code : "");
    var selectedScope = scopeType || (fallback ? fallback.scopeType : "campus");
    var options = roles.map(function (role) {
      return '<option value="' + role.code + '"' + (role.code === selectedCode ? " selected" : "") + '>' + app.escapeHtml(role.name) + ' · ' + app.escapeHtml(M.SCOPE_LABELS[role.scopeType]) + '</option>';
    }).join("");
    var scopeOptions = ["institution", "campus", "department", "self"].map(function (scope) {
      return '<option value="' + scope + '"' + (scope === selectedScope ? " selected" : "") + '>' + app.escapeHtml(M.SCOPE_LABELS[scope]) + '</option>';
    }).join("");
    return '<div class="role-row" data-role-row style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,0.9fr) 86px 36px;gap:8px;align-items:center;margin-bottom:8px">' +
      '<select class="select" data-role-code>' + (options || '<option value="">暂无可分配角色</option>') + '</select>' +
      '<select class="select" data-role-scope>' + scopeOptions + '</select>' +
      '<label class="chip" style="justify-content:center;cursor:pointer"><input type="radio" name="primary-role" ' + (primary ? "checked" : "") + ' style="accent-color:var(--accent)"> 主岗位</label>' +
      '<button class="btn btn-icon btn-ghost" type="button" data-remove-role aria-label="移除">' + app.svg("close") + '</button>' +
      '</div>';
  }

  PAGES["user-createAfter"] = function () {
    var app = A();
    var p = app.persona;
    var editingId = app.getQuery("edit");
    var editing = editingId ? M.USERS.find(function (u) { return u.id === editingId; }) : null;
    var instSelect = document.getElementById("f-institution");
    var campusSelect = document.getElementById("f-campus");
    var deptSelect = document.getElementById("f-dept");

    function rebuildDepts() {
      var campus = campusSelect.value;
      var instId = instSelect.value;
      var depts = M.DEPARTMENTS.filter(function (d) {
        return d.institutionId === instId && ((campus && d.campusId === campus) || (!campus && !d.campusId));
      });
      deptSelect.innerHTML = '<option value="">不指定部门</option>' + depts.map(function (d) {
        return '<option value="' + d.id + '">' + app.escapeHtml(d.name) + (d.campusId ? "" : "（机构级）") + '</option>';
      }).join("");
    }

    function updatePreview() {
      var nickname = document.getElementById("f-nickname").value || "新员工";
      var instId = instSelect.value;
      var campus = campusSelect.value;
      var dept = deptSelect.value;
      var primaryRow = document.querySelector('[data-role-row] input[name="primary-role"]:checked');
      var roleRow = primaryRow ? primaryRow.closest("[data-role-row]") : document.querySelector("[data-role-row]");
      var roleCode = roleRow ? roleRow.querySelector("[data-role-code]").value : "";
      var scopeType = roleRow ? roleRow.querySelector("[data-role-scope]").value : "campus";
      var role = M.getRole(instId, roleCode);
      var scopeLabel = scopeType === "institution" ? M.getInstitutionName(instId) : scopeType === "campus" ? (campus ? M.getCampusName(campus) : "本机构") : scopeType === "department" ? (dept ? M.getDepartmentName(dept) : "本部门") : "仅本人";
      var org = [M.getInstitutionName(instId), campus ? M.getCampusName(campus) : "", dept ? M.getDepartmentName(dept) : ""].filter(Boolean).join(" / ");
      var count = role ? role.permissionCodes.length : 0;
      var countLabel = count > 0 ? count + " 项" : "0 项（业务权限预留）";
      document.getElementById("user-preview").innerHTML = '<div class="card"><div class="card-head"><div><h2 class="card-title">' + (editing ? "编辑预览" : "创建预览") + '</h2><p class="card-sub">提交前最后确认</p></div><span class="badge badge-success">即时生效</span></div><div class="card-body tight">' +
        '<div class="user-cell" style="margin-bottom:14px">' + app.avatar(nickname, "#2dd4bf", "avatar-lg") + '<div class="user-meta"><div class="user-name" style="font-size:15px">' + app.escapeHtml(nickname) + '</div><div class="user-sub">' + app.escapeHtml(org || "未选择组织") + '</div></div></div>' +
        '<div class="summary-line"><span class="k">主岗位</span><span class="v">' + app.escapeHtml(role ? role.name : "未选择") + '</span></div>' +
        '<div class="summary-line"><span class="k">数据范围</span><span class="v">' + app.escapeHtml(scopeLabel) + '</span></div>' +
        '<div class="summary-line"><span class="k">权限点</span><span class="v">' + countLabel + '</span></div>' +
        '<div class="summary-line"><span class="k">账号状态</span><span class="v">启用</span></div>' +
        '<div class="divider"></div><div style="color:var(--faint);font-size:10.5px;line-height:1.6">角色权限必须是当前身份权限的子集；预留业务权限点不会出现在可分配列表。机构管理员不能分配 <span class="mono">institution_admin</span>。</div>' +
        '</div></div>';
    }

    function bindRoleRows() {
      document.querySelectorAll("[data-remove-role]").forEach(function (btn) {
        btn.onclick = function () {
          if (document.querySelectorAll("[data-role-row]").length <= 1) {
            app.showToast("至少保留一个角色。", "warn");
            return;
          }
          btn.closest("[data-role-row]").remove();
          updatePreview();
        };
      });
      document.querySelectorAll("[data-role-row] select, [data-role-row] input").forEach(function (input) {
        input.onchange = updatePreview;
      });
    }

    instSelect.addEventListener("change", function () {
      var instId = instSelect.value;
      var campuses = M.CAMPUSES.filter(function (c) { return c.institutionId === instId; });
      campusSelect.innerHTML = '<option value="">机构级（不选校区）</option>' + campuses.map(function (c) {
        return '<option value="' + c.id + '">' + app.escapeHtml(c.name) + '</option>';
      }).join("");
      rebuildDepts();
      var firstRole = M.ROLES.find(function (role) { return role.institutionId === instId && role.code !== "institution_admin" && role.status === "active"; });
      document.querySelectorAll("[data-role-code]").forEach(function (select) {
        var roles = M.ROLES.filter(function (role) { return role.institutionId === instId && role.code !== "institution_admin" && role.status === "active"; });
        select.innerHTML = roles.map(function (role) { return '<option value="' + role.code + '">' + app.escapeHtml(role.name) + '</option>'; }).join("");
        if (firstRole) select.value = firstRole.code;
      });
      updatePreview();
    });
    campusSelect.addEventListener("change", function () { rebuildDepts(); updatePreview(); });
    deptSelect.addEventListener("change", updatePreview);
    ["f-nickname", "f-realname", "f-mobile", "f-email", "f-gender", "f-birthday", "f-staffno", "f-remark"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", updatePreview);
    });
    document.getElementById("add-role").addEventListener("click", function () {
      var instId = instSelect.value;
      var html = buildRoleRow(app, instId, "", "campus", false, document.querySelectorAll("[data-role-row]").length);
      document.getElementById("role-rows").insertAdjacentHTML("beforeend", html);
      bindRoleRows();
      updatePreview();
    });
    document.getElementById("submit-user").addEventListener("click", function () {
      var nickname = document.getElementById("f-nickname").value.trim();
      var mobile = document.getElementById("f-mobile").value.trim();
      var email = document.getElementById("f-email").value.trim();
      if (!nickname) { app.showToast("请填写昵称。", "danger"); return; }
      if (!mobile && !email) { app.showToast("手机号与邮箱至少填写一个。", "danger"); return; }
      var rows = Array.prototype.slice.call(document.querySelectorAll("[data-role-row]"));
      var roles = rows.map(function (row) {
        var roleCode = row.querySelector("[data-role-code]").value;
        var scopeType = row.querySelector("[data-role-scope]").value;
        var primary = row.querySelector('input[name="primary-role"]').checked;
        var role = M.getRole(instSelect.value, roleCode);
        return { roleCode: roleCode, scopeType: scopeType, scopeLabel: scopeType === "institution" ? M.getInstitutionName(instSelect.value) : scopeType === "campus" ? (campusSelect.value ? M.getCampusName(campusSelect.value) : "本机构") : scopeType === "department" ? (deptSelect.value ? M.getDepartmentName(deptSelect.value) : "本部门") : "仅本人", primary: primary, roleName: role ? role.name : roleCode };
      });
      if (!roles.length) { app.showToast("请至少选择一个角色。", "danger"); return; }
      if (roles.filter(function (r) { return r.primary; }).length !== 1) { app.showToast("请恰好指定一个主岗位角色。", "danger"); return; }
      var instId = instSelect.value;
      var user = {
        id: editing ? editing.id : "u-" + Date.now(),
        nickname: nickname,
        realName: document.getElementById("f-realname").value.trim(),
        mobile: mobile,
        email: email,
        gender: document.getElementById("f-gender").value,
        birthday: document.getElementById("f-birthday").value,
        userType: "staff",
        institutionId: instId,
        campusId: campusSelect.value || null,
        deptId: deptSelect.value || null,
        staffNo: document.getElementById("f-staffno").value.trim() || ((M.getInstitution(instId).code || "STAFF") + String(M.USERS.filter(function (u) { return u.institutionId === instId; }).length + 1).padStart(3, "0")),
        roles: roles.map(function (r) { return { roleCode: r.roleCode, scopeType: r.scopeType, scopeLabel: r.scopeLabel, primary: r.primary }; }),
        status: editing ? editing.status : "active",
        membershipStatus: editing ? editing.membershipStatus : "active",
        lastLoginAt: editing ? editing.lastLoginAt : null,
        createdAt: editing ? editing.createdAt : new Date().toISOString().slice(0, 19).replace("T", " "),
        avatarColor: editing ? editing.avatarColor : AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        remark: document.getElementById("f-remark").value.trim()
      };
      user.primaryRoleLabel = M.getRoleLabelForUser(user);
      user.statusKey = M.getUserStatusKey(user);
      user.statusLabel = M.getUserStatusLabel(user);
      if (editing) {
        var index = M.USERS.findIndex(function (u) { return u.id === editing.id; });
        if (index >= 0) M.USERS[index] = user;
      } else {
        M.USERS.push(user);
      }
      saveUserRecord(user);
      window.location.href = app.buildUrl("users.html", editing ? { updated: 1, q: nickname } : { created: 1, q: nickname });
    });
    bindRoleRows();
    rebuildDepts();
    updatePreview();
  };

  /* =========================================================
     用户详情
     ========================================================= */
  PAGES["user-detail"] = function () {
    var app = A();
    var id = app.getQuery("id");
    var user = id ? M.USERS.find(function (u) { return u.id === id; }) : null;
    if (!user) return '<div class="page-enter">' + app.emptyState("用户不存在", "链接中的用户 ID 在模拟数据中找不到。", '<a class="btn btn-primary" href="' + app.navUrl("users.html") + '">返回用户列表</a>') + '</div>';
    if (!M.visibleUsers(app.persona).some(function (u) { return u.id === user.id; })) {
      return '<div class="page-enter">' + app.emptyState("无权查看该用户", "目标用户不在当前身份的数据范围节点集合内。", '<a class="btn btn-primary" href="' + app.navUrl("users.html") + '">返回用户列表</a>') + '</div>';
    }
    var sensitive = M.canSeeSensitive(app.persona);
    var primary = M.getPrimaryRole(user);
    var roleCards = (user.roles || []).map(function (ref) {
      var role = M.getRole(user.institutionId, ref.roleCode);
      return '<div class="card card-hover" style="padding:15px 16px"><div class="role-card-top"><div><div class="role-name">' + app.escapeHtml(role ? role.name : ref.roleCode) + '</div><div class="role-code">' + app.escapeHtml(ref.roleCode) + '</div></div>' + (ref.primary ? app.badge("主岗位", "info") : app.badge("附加", "neutral")) + '</div>' +
        '<div class="role-desc" style="min-height:0;margin:9px 0 11px">' + app.escapeHtml(role ? role.description : "") + '</div>' +
        '<div class="chip-row">' + app.scopePill(ref.scopeType, ref.scopeLabel) + '<span class="chip"><strong>' + (role ? role.permissionCodes.length : 0) + '</strong> 权限点</span></div></div>';
    }).join("");
    var related = M.visibleAudit(app.persona).filter(function (log) {
      return log.target && (log.target.indexOf(user.nickname) >= 0 || log.target.indexOf(user.realName) >= 0);
    }).slice(0, 5);
    var actions = '<a class="btn btn-ghost" href="' + app.navUrl("users.html") + '">' + app.svg("arrowLeft") + '返回列表</a>';
    if (app.can("user:account:update")) actions += '<a class="btn" href="' + app.navUrl("user-create.html?edit=" + encodeURIComponent(user.id)) + '">' + app.svg("edit") + '编辑</a>';
    if (app.can("user:account:disable") && user.nickname !== app.persona.name) actions += '<button class="btn btn-danger" id="disable-user">' + app.svg("power") + '停用任职</button>';

    return '<div class="page-enter">' +
      pageHead(app, user.nickname, user.primaryRoleLabel + " · " + orgLine(user), actions) +
      '<div class="grid grid-main">' +
        '<div class="grid" style="gap:16px">' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">基础信息</h2><p class="card-sub">平台账号与个人资料</p></div>' + app.statusBadge(user) + '</div><div class="card-body tight"><div class="user-cell" style="margin-bottom:16px">' + app.avatar(user.nickname, user.avatarColor, "avatar-lg") + '<div class="user-meta"><div class="user-name" style="font-size:18px">' + app.escapeHtml(user.nickname) + '</div><div class="user-sub">' + app.escapeHtml(user.realName || "未填写真实姓名") + ' · ' + app.escapeHtml(user.id) + '</div></div></div>' +
            '<div class="detail-list"><div class="k">手机号</div><div class="v">' + app.escapeHtml(sensitive ? user.mobile : app.maskMobile(user.mobile)) + '</div><div class="k">邮箱</div><div class="v">' + app.escapeHtml(sensitive ? user.email : app.maskEmail(user.email)) + '</div><div class="k">性别</div><div class="v">' + (user.gender === "female" ? "女" : user.gender === "male" ? "男" : "—") + '</div><div class="k">生日</div><div class="v">' + app.escapeHtml(user.birthday || "—") + '</div><div class="k">创建时间</div><div class="v">' + app.escapeHtml(user.createdAt) + '</div></div></div></div>' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">任职与数据范围</h2><p class="card-sub">机构、校区、部门与主岗位</p></div></div><div class="card-body tight"><div class="detail-list"><div class="k">机构</div><div class="v">' + app.escapeHtml(M.getInstitutionName(user.institutionId) || "平台账号") + '</div><div class="k">校区</div><div class="v">' + app.escapeHtml(M.getCampusName(user.campusId) || "机构级 / 不适用") + '</div><div class="k">部门</div><div class="v">' + app.escapeHtml(M.getDepartmentName(user.deptId) || "—") + '</div><div class="k">职员编号</div><div class="v mono">' + app.escapeHtml(user.staffNo || "—") + '</div><div class="k">主岗位</div><div class="v">' + app.escapeHtml(primary ? M.getRoleName(user, primary) : "学员") + '</div><div class="k">任职状态</div><div class="v">' + (user.membershipStatus === "disabled" ? "任职停用" : "启用") + '</div></div></div></div>' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">角色与权限</h2><p class="card-sub">主岗位 + 附加角色；权限取并集</p></div></div><div class="card-body"><div class="grid grid-2">' + (roleCards || app.emptyState("没有角色", "该用户是学员，只拥有本人自助能力。")) + '</div></div></div>' +
        '</div>' +
        '<div class="grid" style="gap:16px">' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">审计时间线</h2><p class="card-sub">与该用户相关的最近事件</p></div></div><div class="card-body">' + (related.length ? '<div class="timeline">' + related.map(function (log) {
            return '<div class="timeline-item"><span class="timeline-dot ' + (log.result === "denied" ? "danger" : "") + '"></span><div class="timeline-title">' + app.escapeHtml(log.actionLabel) + ' · ' + app.escapeHtml(log.operator) + '</div><div class="timeline-time">' + app.escapeHtml(log.time) + ' · ' + app.escapeHtml(log.errorCode || "成功") + '</div></div>';
          }).join("") + '</div>' : app.emptyState("暂无相关审计", "当前范围内没有与该用户直接关联的事件。")) + '</div></div>' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">安全提示</h2><p class="card-sub">停用与撤角的边界</p></div></div><div class="card-body tight"><div class="chip-row"><span class="chip">任职停用 → <strong>MEMBERSHIP_DISABLED</strong></span><span class="chip">账号停用 → <strong>ACCOUNT_DISABLED</strong></span></div><div style="margin-top:12px;color:var(--faint);font-size:11px;line-height:1.6">机构管理员只能停用本机构任职；全局账号停用仅平台管理员可执行。最后管理员保护在停用和角色替换路径都会生效。</div></div></div>' +
        '</div>' +
      '</div>' +
      '</div>';
  };

  PAGES["user-detailAfter"] = function () {
    var app = A();
    var id = app.getQuery("id");
    var user = M.USERS.find(function (u) { return u.id === id; });
    var btn = document.getElementById("disable-user");
    if (!btn || !user) return;
    btn.addEventListener("click", function () {
      app.openDrawer("停用机构任职", "仅影响 " + user.nickname + " 在当前机构的任职。",
        '<div class="detail-list"><div class="k">目标用户</div><div class="v">' + app.escapeHtml(user.nickname) + '（' + app.escapeHtml(user.id) + '）</div><div class="k">机构</div><div class="v">' + app.escapeHtml(M.getInstitutionName(user.institutionId)) + '</div><div class="k">错误码</div><div class="v mono">MEMBERSHIP_DISABLED</div></div>' +
        '<div style="display:flex;gap:8px;margin-top:18px"><button class="btn btn-danger" id="confirm-disable">确认停用</button><button class="btn btn-ghost" id="cancel-disable">取消</button></div>');
      document.getElementById("cancel-disable").addEventListener("click", app.closeDrawer);
      document.getElementById("confirm-disable").addEventListener("click", function () {
        user.membershipStatus = "disabled";
        user.statusKey = "membership";
        user.statusLabel = "任职停用";
        saveUserRecord(user);
        app.closeDrawer();
        app.showToast("机构任职已停用，详情已更新。", "warn");
        setTimeout(function () { window.location.reload(); }, 500);
      });
    });
  };

  /* =========================================================
     角色管理
     ========================================================= */
  PAGES.roles = function () {
    var app = A();
    var p = app.persona;
    var instFilter = app.getQuery("inst") || (p.institutionId || "");
    var roles = M.visibleRoles(p).filter(function (role) { return !instFilter || role.institutionId === instFilter; });
    var builtIn = roles.filter(function (r) { return r.builtIn; }).length;
    var custom = roles.length - builtIn;
    var totalUsers = roles.reduce(function (sum, r) { return sum + (r.userCount || 0); }, 0);
    var instOptions = (p.id === "platform_admin" || p.id === "platform_operator")
      ? '<select class="select" id="role-inst-filter" style="width:220px"><option value="">全部机构</option>' + M.INSTITUTIONS.map(function (inst) {
        return '<option value="' + inst.id + '"' + (instFilter === inst.id ? " selected" : "") + '>' + app.escapeHtml(inst.name) + '</option>';
      }).join("") + '</select>' : "";

    var rows = roles.map(function (role) {
      var instName = role.institutionId ? M.getInstitutionName(role.institutionId) : "平台";
      var editUrl = app.navUrl("role-edit.html?id=" + encodeURIComponent(role.id));
      return '<tr><td><div class="user-cell">' + app.avatar(role.name, role.builtIn ? "#8b5cf6" : "#f59e0b") + '<div class="user-meta"><div class="user-name">' + app.escapeHtml(role.name) + '</div><div class="user-sub mono">' + app.escapeHtml(role.code) + '</div></div></div></td>' +
        '<td><span class="badge ' + (role.builtIn ? "badge-violet" : "badge-warning") + '">' + (role.builtIn ? "内置角色" : "自定义") + '</span></td>' +
        '<td class="muted">' + app.escapeHtml(instName) + '</td>' +
        '<td>' + app.scopePill(role.scopeType, M.SCOPE_LABELS[role.scopeType]) + '</td>' +
        '<td><span class="chip"><strong>' + role.permissionCodes.length + '</strong> 权限点</span></td>' +
        '<td class="muted">' + role.userCount + ' 人</td>' +
        '<td>' + (role.status === "active" ? app.badge("启用", "success") : app.badge("停用", "warning")) + '</td>' +
        '<td><div class="table-actions"><a class="btn btn-sm btn-ghost" href="' + editUrl + '">' + app.svg("eye") + '查看</a>' + (app.can("role:definition:manage") && !role.builtIn ? '<a class="btn btn-sm btn-ghost" href="' + editUrl + '">' + app.svg("edit") + '编辑</a>' : "") + '</div></td></tr>';
    }).join("");

    var createUrl = app.navUrl("role-edit.html?new=1" + (instFilter ? "&institution=" + encodeURIComponent(instFilter) : "&institution=" + encodeURIComponent(p.institutionId || "inst-1")));
    return '<div class="page-enter">' +
      pageHead(app, "角色管理", "平台角色内置只读；机构可组合权限点创建自定义角色。角色变更会立即失效绑定用户缓存。",
        (app.can("permission:catalog:read") ? '<a class="btn" href="' + app.navUrl("permission-catalog.html") + '">' + app.svg("layers") + '权限目录</a>' : "") +
        (app.can("role:definition:manage") ? '<a class="btn btn-primary" href="' + createUrl + '">' + app.svg("plus") + '新建角色</a>' : '<span class="chip">只读身份</span>')) +
      '<div class="grid grid-4">' +
        statCard(app, "角色总数", roles.length, "shield", "violet", "当前机构范围") +
        statCard(app, "内置角色", builtIn, "layers", "blue", "不可删除/停用") +
        statCard(app, "自定义角色", custom, "edit", "amber", "机构自行组合权限") +
        statCard(app, "绑定用户", totalUsers, "users", "teal", "含主岗位与附加角色") +
      '</div>' +
      '<div class="card" style="margin-top:16px"><div class="toolbar"><div class="search">' + app.svg("search") + '<input class="input" id="role-search" placeholder="搜索角色名称或编码…"></div>' + instOptions + '<span class="spacer"></span><span class="chip">内置角色受保护</span></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>角色</th><th>类型</th><th>机构</th><th>数据范围</th><th>权限</th><th>用户</th><th>状态</th><th>操作</th></tr></thead><tbody id="role-rows">' + (rows || '<tr><td colspan="8">' + app.emptyState("暂无角色", "当前范围内没有可展示的角色。") + '</td></tr>') + '</tbody></table></div></div>' +
      '<div class="grid grid-3" style="margin-top:16px">' +
        '<div class="card card-hover"><div class="card-body"><div class="stat-label">防提权</div><div class="role-name" style="margin-top:6px">权限子集校验</div><div class="role-desc">机构管理员只能选择自己拥有的权限点；数据范围不能超过自身节点集合。</div></div></div>' +
        '<div class="card card-hover"><div class="card-body"><div class="stat-label">预留能力</div><div class="role-name" style="margin-top:6px">V2 不可分配</div><div class="role-desc">课程、订单、退款、工单等业务权限点只做目录预留，角色编辑器会禁用。</div></div></div>' +
        '<div class="card card-hover"><div class="card-body"><div class="stat-label">删除策略</div><div class="role-name" style="margin-top:6px">软删除 + 占用保护</div><div class="role-desc">有绑定或作为主岗位的角色不能删除；删除后编码不可复用。</div></div></div>' +
      '</div>' +
      '</div>';
  };

  PAGES.rolesAfter = function () {
    var app = A();
    var filter = document.getElementById("role-inst-filter");
    if (filter) filter.addEventListener("change", function () {
      window.location.href = app.buildUrl("roles.html", { inst: filter.value });
    });
    var search = document.getElementById("role-search");
    if (search) search.addEventListener("input", function () {
      var q = search.value.toLowerCase();
      document.querySelectorAll("#role-rows tr").forEach(function (row) {
        row.style.display = row.textContent.toLowerCase().indexOf(q) >= 0 ? "" : "none";
      });
    });
  };

  /* =========================================================
     角色编辑
     ========================================================= */
  PAGES["role-edit"] = function () {
    var app = A();
    var p = app.persona;
    var id = app.getQuery("id");
    var isNew = app.getQuery("new") === "1";
    var role = id ? M.getRoleById(id) : null;
    if (!role && !isNew) return '<div class="page-enter">' + app.emptyState("角色不存在", "链接中的角色 ID 找不到。", '<a class="btn btn-primary" href="' + app.navUrl("roles.html") + '">返回角色列表</a>') + '</div>';
    if (role && p.institutionId && role.institutionId !== p.institutionId) return '<div class="page-enter">' + app.emptyState("无权查看该角色", "角色不属于当前机构上下文。") + '</div>';
    var instId = role ? role.institutionId : (app.getQuery("institution") || p.institutionId || "inst-1");
    var defaultRole = role || { id: "", code: "", name: "", category: "academic", scopeType: "campus", builtIn: false, status: "active", permissionCodes: [], description: "", institutionId: instId };
    var readOnly = defaultRole.builtIn || !app.can("role:definition:manage");
    var myCodes = personaPermissionCodes(p);
    var visiblePermissions = M.PERMISSIONS.filter(function (perm) {
      if (p.id === "platform_admin") return true;
      return perm.assignable && myCodes.indexOf(perm.code) >= 0;
    });
    var groups = [];
    visiblePermissions.forEach(function (perm) {
      if (groups.indexOf(perm.domain) < 0) groups.push(perm.domain);
    });
    var permissionHtml = groups.map(function (domain) {
      var items = visiblePermissions.filter(function (perm) { return perm.domain === domain; });
      var enabledItems = items.filter(function (perm) { return perm.assignable && (p.id === "platform_admin" || myCodes.indexOf(perm.code) >= 0); });
      var checkedCount = enabledItems.filter(function (perm) { return defaultRole.permissionCodes.indexOf(perm.code) >= 0; }).length;
      return '<div class="permission-group" data-perm-group="' + app.escapeHtml(domain) + '"><div class="permission-group-head"><div><div class="permission-group-title">' + app.escapeHtml(domain) + '</div><div class="permission-group-meta">' + items.length + ' 个权限点 · 已选 ' + checkedCount + '</div></div><label class="chip" style="cursor:pointer"><input type="checkbox" data-group-select="' + app.escapeHtml(domain) + '" ' + (checkedCount === enabledItems.length && enabledItems.length > 0 ? "checked" : "") + ' style="accent-color:var(--accent)"> 全选</label></div><div class="permission-list">' +
        items.map(function (perm) {
          var disabled = readOnly || !perm.assignable || (p.id !== "platform_admin" && myCodes.indexOf(perm.code) < 0);
          var checked = defaultRole.permissionCodes.indexOf(perm.code) >= 0;
          return '<label class="permission-item' + (disabled ? " disabled" : "") + '"><input type="checkbox" data-permission-code="' + perm.code + '" ' + (checked ? "checked" : "") + ' ' + (disabled ? "disabled" : "") + '><span class="check"></span><span class="permission-meta"><span class="permission-name">' + app.escapeHtml(perm.name) + (perm.assignable ? "" : '<span class="permission-reserved">预留</span>') + (perm.risk === "敏感" ? app.badge("敏感", "warning") : "") + '</span><span class="permission-desc">' + app.escapeHtml(perm.desc) + '</span><span class="permission-code">' + app.escapeHtml(perm.code) + '</span></span></label>';
        }).join("") + '</div></div>';
    }).join("");

    var scopeOptions = ["institution", "campus", "department", "self"].map(function (scope) {
      return '<option value="' + scope + '"' + (defaultRole.scopeType === scope ? " selected" : "") + '>' + app.escapeHtml(M.SCOPE_LABELS[scope]) + '</option>';
    }).join("");
    var categoryOptions = ["management", "teacher", "academic", "sales", "operations", "service"].map(function (cat) {
      return '<option value="' + cat + '"' + (defaultRole.category === cat ? " selected" : "") + '>' + cat + '</option>';
    }).join("");

    return '<div class="page-enter">' +
      pageHead(app, isNew ? "新建机构角色" : (readOnly ? "查看角色" : "编辑角色"), (isNew ? "为 " + M.getInstitutionName(instId) + " 创建自定义角色。" : defaultRole.description || "组合权限点与数据范围。"),
        '<a class="btn btn-ghost" href="' + app.navUrl("roles.html") + '">' + app.svg("arrowLeft") + '返回角色列表</a>' +
        (readOnly ? '<span class="badge badge-warning">只读 / 内置保护</span>' : '<button class="btn btn-primary" id="save-role">' + app.svg("check") + '保存角色</button>')) +
      (readOnly && defaultRole.builtIn ? '<div class="card" style="margin-bottom:16px;border-color:rgba(245,158,11,.28);background:rgba(245,158,11,.06)"><div class="card-body" style="display:flex;gap:12px;align-items:flex-start"><span class="stat-icon amber">' + app.svg("lock") + '</span><div><div class="role-name">内置角色受保护</div><div class="role-desc" style="min-height:0;margin:4px 0 0">内置角色不可删除、不可停用、不可修改权限点。此处仅用于查看角色边界。</div></div></div></div>' : "") +
      '<div class="grid grid-form">' +
        '<div class="card"><div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">角色定义</h2><p class="form-section-sub">角色编码创建后不可修改</p></div></div><div class="form-grid">' +
          field("角色名称", '<input class="input" id="r-name" value="' + app.escapeHtml(defaultRole.name) + '" ' + (readOnly ? "disabled" : "") + ' placeholder="例如：班主任">', true) +
          field("角色编码", '<input class="input mono" id="r-code" value="' + app.escapeHtml(defaultRole.code) + '" ' + (readOnly || !isNew ? "disabled" : "") + ' placeholder="class_teacher">', true) +
          field("角色类别", '<select class="select" id="r-category" ' + (readOnly ? "disabled" : "") + '>' + categoryOptions + '</select>') +
          field("数据范围", '<select class="select" id="r-scope" ' + (readOnly ? "disabled" : "") + '>' + scopeOptions + '</select>') +
          field("所属机构", '<input class="input" value="' + app.escapeHtml(role && role.institutionId ? M.getInstitutionName(role.institutionId) : M.getInstitutionName(instId)) + '" disabled>') +
          field("角色类型", '<input class="input" value="' + (defaultRole.builtIn ? "内置角色" : "自定义角色") + '" disabled>') +
          '<div class="field span-2"><label class="field-label">角色说明</label><textarea class="textarea" id="r-desc" ' + (readOnly ? "disabled" : "") + ' placeholder="描述这个角色负责什么、边界在哪里。">' + app.escapeHtml(defaultRole.description || "") + '</textarea></div>' +
        '</div></div>' +
        '<div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">权限点</h2><p class="form-section-sub">只能选择当前身份拥有的权限；预留能力禁用</p></div><span class="chip"><strong id="selected-count">' + defaultRole.permissionCodes.length + '</strong> 已选</span></div>' +
        permissionHtml + '</div></div>' +
        '<div class="sticky"><div class="card"><div class="card-head"><div><h2 class="card-title">角色摘要</h2><p class="card-sub">保存后立即影响绑定用户</p></div></div><div class="card-body tight">' +
          '<div class="summary-big"><strong id="summary-count">' + defaultRole.permissionCodes.length + '</strong><span>个权限点</span></div>' +
          '<div class="summary-line"><span class="k">角色</span><span class="v" id="summary-name">' + app.escapeHtml(defaultRole.name || "未命名") + '</span></div>' +
          '<div class="summary-line"><span class="k">数据范围</span><span class="v">' + app.escapeHtml(M.SCOPE_LABELS[defaultRole.scopeType]) + '</span></div>' +
          '<div class="summary-line"><span class="k">类型</span><span class="v">' + (defaultRole.builtIn ? "内置" : "自定义") + '</span></div>' +
          '<div class="divider"></div><div style="color:var(--faint);font-size:10.5px;line-height:1.6">保存会失效所有绑定用户的权限缓存。若角色仍被用户引用，不能删除，只能停用。</div>' +
          (readOnly ? '<div style="margin-top:14px"><span class="badge badge-warning">当前身份只读</span></div>' : '<button class="btn btn-primary" id="save-role-side" style="width:100%;margin-top:14px">' + app.svg("check") + '保存角色</button>') +
        '</div></div></div>' +
      '</div>' +
      '</div>';
  };

  PAGES["role-editAfter"] = function () {
    var app = A();
    var isNew = app.getQuery("new") === "1";
    var id = app.getQuery("id");
    var role = id ? M.getRoleById(id) : null;
    var instId = role ? role.institutionId : (app.getQuery("institution") || app.persona.institutionId || "inst-1");
    var readOnly = (role && role.builtIn) || !app.can("role:definition:manage");

    function selectedCodes() {
      return Array.prototype.slice.call(document.querySelectorAll("[data-permission-code]:checked")).map(function (input) { return input.getAttribute("data-permission-code"); });
    }
    function updateCount() {
      var codes = selectedCodes();
      var countEl = document.getElementById("selected-count");
      var summaryEl = document.getElementById("summary-count");
      if (countEl) countEl.textContent = codes.length;
      if (summaryEl) summaryEl.textContent = codes.length;
      document.querySelectorAll("[data-perm-group]").forEach(function (group) {
        var domain = group.getAttribute("data-perm-group");
        var all = group.querySelectorAll("[data-permission-code]:not([disabled])");
        var checked = group.querySelectorAll("[data-permission-code]:not([disabled]):checked");
        var select = group.querySelector("[data-group-select]");
        if (select) select.checked = all.length > 0 && all.length === checked.length;
      });
    }
    document.querySelectorAll("[data-group-select]").forEach(function (input) {
      input.addEventListener("change", function () {
        var domain = input.getAttribute("data-group-select");
        var group = document.querySelector('[data-perm-group="' + domain + '"]');
        group.querySelectorAll("[data-permission-code]:not([disabled])").forEach(function (box) { box.checked = input.checked; });
        updateCount();
      });
    });
    document.querySelectorAll("[data-permission-code]").forEach(function (input) {
      input.addEventListener("change", updateCount);
    });

    function save() {
      if (readOnly) return;
      var name = document.getElementById("r-name").value.trim();
      var code = document.getElementById("r-code").value.trim();
      if (!name) { app.showToast("请填写角色名称。", "danger"); return; }
      if (!code) { app.showToast("请填写角色编码。", "danger"); return; }
      var codes = selectedCodes();
      if (!codes.length) { app.showToast("自定义角色至少需要一个权限点。", "danger"); return; }
      var existing = role || null;
      if (isNew) {
        var duplicate = M.ROLES.some(function (r) { return r.institutionId === instId && r.code === code; });
        if (duplicate) { app.showToast("该机构下角色编码已存在。", "danger"); return; }
      }
      var saved = {
        id: existing ? existing.id : "role-" + instId + "-" + code,
        institutionId: instId,
        code: code,
        name: name,
        category: document.getElementById("r-category").value,
        scopeType: document.getElementById("r-scope").value,
        builtIn: existing ? existing.builtIn : false,
        status: existing ? existing.status : "active",
        permissionCodes: codes,
        description: document.getElementById("r-desc").value.trim(),
        userCount: existing ? existing.userCount || 0 : 0
      };
      if (isNew) saveCreatedRole(saved); else saveRoleOverride(saved);
      var index = M.ROLES.findIndex(function (r) { return r.id === saved.id; });
      if (index >= 0) M.ROLES[index] = saved; else M.ROLES.push(saved);
      window.location.href = app.buildUrl("roles.html", { saved: 1 });
    }
    var saveBtn = document.getElementById("save-role");
    if (saveBtn) saveBtn.addEventListener("click", save);
    var sideBtn = document.getElementById("save-role-side");
    if (sideBtn) sideBtn.addEventListener("click", save);
    updateCount();
  };

  /* =========================================================
     权限目录
     ========================================================= */
  PAGES["permission-catalog"] = function () {
    var app = A();
    var p = app.persona;
    var myCodes = personaPermissionCodes(p);
    var perms = M.PERMISSIONS.filter(function (perm) {
      if (p.id === "platform_admin") return true;
      if (p.id === "platform_operator") return perm.assignable;
      return perm.assignable && myCodes.indexOf(perm.code) >= 0;
    });
    var assignable = perms.filter(function (perm) { return perm.assignable; }).length;
    var reserved = perms.length - assignable;
    var domains = [];
    perms.forEach(function (perm) { if (domains.indexOf(perm.domain) < 0) domains.push(perm.domain); });
    var rows = perms.map(function (perm) {
      return '<tr data-catalog-row data-code="' + perm.code + '" data-domain="' + app.escapeHtml(perm.domain) + '" data-assignable="' + (perm.assignable ? "1" : "0") + '">' +
        '<td><div class="user-name mono">' + app.escapeHtml(perm.code) + '</div></td>' +
        '<td>' + app.escapeHtml(perm.name) + '</td>' +
        '<td class="muted">' + app.escapeHtml(perm.domain) + '</td>' +
        '<td>' + (perm.risk === "敏感" ? app.badge("敏感", "warning") : app.badge("普通", "neutral")) + '</td>' +
        '<td>' + (perm.assignable ? app.badge("可分配", "success") : app.badge("预留", "warning")) + '</td>' +
        '<td class="muted">' + app.escapeHtml(perm.desc) + '</td>' +
        '</tr>';
    }).join("");
    return '<div class="page-enter">' +
      pageHead(app, "权限目录", "权限点是授权的最小单位；编码采用领域:资源:动作三段式，预留业务能力在 V2 不可分配。", '<a class="btn" href="' + app.navUrl("roles.html") + '">' + app.svg("shield") + '返回角色</a>') +
      '<div class="grid grid-4">' + statCard(app, "目录权限点", perms.length, "layers", "blue", "当前身份可见") + statCard(app, "可分配", assignable, "check", "teal", "可用于自定义角色") + statCard(app, "预留能力", reserved, "lock", "amber", "业务接口未在本期") + statCard(app, "领域", domains.length, "grid", "violet", "按业务域分组") + '</div>' +
      '<div class="card" style="margin-top:16px"><div class="toolbar"><div class="search">' + app.svg("search") + '<input class="input" id="catalog-search" placeholder="搜索权限名称、编码或领域…"></div><div class="tabs" id="catalog-tabs"><button class="btn btn-sm active" data-catalog-filter="all">全部</button><button class="btn btn-sm btn-ghost" data-catalog-filter="assignable">可分配</button><button class="btn btn-sm btn-ghost" data-catalog-filter="reserved">预留</button></div><span class="spacer"></span><span class="chip">机构管理员只看自身子集</span></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>权限编码</th><th>名称</th><th>领域</th><th>风险</th><th>状态</th><th>说明</th></tr></thead><tbody id="catalog-rows">' + (rows || '<tr><td colspan="6">' + app.emptyState("没有可见权限点", "当前身份没有可查看的权限目录子集。") + '</td></tr>') + '</tbody></table></div></div>' +
      '<div class="card card-hover" style="margin-top:16px"><div class="card-body"><div class="stat-label">编码规范</div><div class="role-name" style="margin-top:6px">领域 : 资源 : 动作</div><div class="role-desc">例如 <span class="mono">user:account:create</span> 表示用户领域、账号资源、创建动作。四段式编码、重复编码和已废弃编码不允许进入目录。</div></div></div>' +
      '</div>';
  };

  PAGES["permission-catalogAfter"] = function () {
    var app = A();
    var search = document.getElementById("catalog-search");
    var activeFilter = "all";
    function apply() {
      var q = (search.value || "").toLowerCase();
      document.querySelectorAll("[data-catalog-row]").forEach(function (row) {
        var text = row.textContent.toLowerCase();
        var assignable = row.getAttribute("data-assignable") === "1";
        var matchQ = text.indexOf(q) >= 0;
        var matchFilter = activeFilter === "all" || (activeFilter === "assignable" && assignable) || (activeFilter === "reserved" && !assignable);
        row.style.display = matchQ && matchFilter ? "" : "none";
      });
    }
    if (search) search.addEventListener("input", apply);
    document.querySelectorAll("[data-catalog-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.getAttribute("data-catalog-filter");
        document.querySelectorAll("[data-catalog-filter]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
          b.classList.toggle("btn-ghost", b !== btn);
        });
        apply();
      });
    });
  };

  /* =========================================================
     平台用户
     ========================================================= */
  PAGES["platform-users"] = function () {
    var app = A();
    var users = M.USERS.filter(function (u) {
      if (u.userType === "platform") return true;
      return (u.roles || []).some(function (r) { return r.roleCode === "institution_admin"; });
    });
    var operators = users.filter(function (u) { return u.userType === "platform"; }).length;
    var admins = users.length - operators;
    var rows = users.map(function (user) {
      var isPlatform = user.userType === "platform";
      var role = M.getPrimaryRole(user);
      var typeLabel = isPlatform ? (user.roles[0].roleCode === "platform_admin" ? "平台管理员" : "平台运营") : "机构管理员";
      var typeKind = isPlatform ? "info" : "violet";
      return '<tr><td><div class="user-cell">' + app.avatar(user.nickname, user.avatarColor) + '<div class="user-meta"><div class="user-name">' + app.escapeHtml(user.nickname) + '</div><div class="user-sub">' + app.escapeHtml(user.email) + '</div></div></div></td>' +
        '<td>' + app.badge(typeLabel, typeKind) + '</td>' +
        '<td>' + (role ? '<span class="chip"><strong>' + app.escapeHtml(M.getRoleName(user, role)) + '</strong></span>' : "—") + '</td>' +
        '<td class="muted">' + app.escapeHtml(isPlatform ? "平台全部" : M.getInstitutionName(user.institutionId)) + '</td>' +
        '<td>' + app.statusBadge(user) + '</td>' +
        '<td class="muted nowrap">' + app.escapeHtml(user.lastLoginAt || "—") + '</td>' +
        '<td><div class="table-actions"><a class="btn btn-sm btn-ghost" href="' + app.navUrl("user-detail.html?id=" + encodeURIComponent(user.id)) + '">' + app.svg("eye") + '查看</a></div></td></tr>';
    }).join("");
    return '<div class="page-enter">' +
      pageHead(app, "平台用户", "平台运营与机构管理员的统一入口；普通机构员工在机构用户中管理。",
        app.can("platform:user:create") ? '<a class="btn btn-primary" href="' + app.navUrl("platform-user-create.html") + '">' + app.svg("plus") + '创建平台用户</a>' : '<span class="chip">只读身份</span>') +
      '<div class="grid grid-4">' + statCard(app, "平台账号", users.length, "user", "teal", "平台运营 + 机构管理员") + statCard(app, "平台运营", operators, "key", "blue", "只读为主") + statCard(app, "机构管理员", admins, "building", "violet", "每机构至少一个") + statCard(app, "全局停用保护", 1, "lock", "amber", "最后管理员不变量") + '</div>' +
      '<div class="card" style="margin-top:16px"><div class="toolbar"><div class="search">' + app.svg("search") + '<input class="input" id="platform-search" placeholder="搜索平台用户…"></div><span class="spacer"></span><span class="chip">平台角色由平台管理员分配</span></div><div class="table-wrap"><table class="data"><thead><tr><th>用户</th><th>类型</th><th>平台角色</th><th>范围</th><th>状态</th><th>最近登录</th><th>操作</th></tr></thead><tbody id="platform-rows">' + (rows || '<tr><td colspan="7">' + app.emptyState("暂无平台用户", "当前数据中没有平台运营或机构管理员。") + '</td></tr>') + '</tbody></table></div></div>' +
      '</div>';
  };

  PAGES["platform-usersAfter"] = function () {
    var search = document.getElementById("platform-search");
    if (search) search.addEventListener("input", function () {
      var q = search.value.toLowerCase();
      document.querySelectorAll("#platform-rows tr").forEach(function (row) {
        row.style.display = row.textContent.toLowerCase().indexOf(q) >= 0 ? "" : "none";
      });
    });
  };

  /* =========================================================
     创建平台用户
     ========================================================= */
  PAGES["platform-user-create"] = function () {
    var app = A();
    var instOptions = M.INSTITUTIONS.map(function (inst) { return '<option value="' + inst.id + '">' + app.escapeHtml(inst.name) + '</option>'; }).join("");
    var platformRoleOptions = M.ROLES.filter(function (r) { return !r.institutionId; }).map(function (r) {
      return '<option value="' + r.code + '"' + (r.code === "platform_operator" ? " selected" : "") + '>' + app.escapeHtml(r.name) + '</option>';
    }).join("");
    return '<div class="page-enter">' +
      pageHead(app, "创建平台用户", "平台运营只读为主；机构管理员任命只能由平台管理员执行。", '<a class="btn btn-ghost" href="' + app.navUrl("platform-users.html") + '">' + app.svg("arrowLeft") + '返回平台用户</a>') +
      '<div class="grid grid-form"><div class="grid" style="gap:16px"><div class="card"><div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">账号类型</h2><p class="form-section-sub">平台运营不创建职员档案；机构管理员会绑定目标机构</p></div></div><div class="form-grid">' +
        field("用户类型", '<select class="select" id="p-user-type"><option value="platform_operator">平台运营</option><option value="institution_admin">机构管理员</option></select>') +
        field("平台角色", '<select class="select" id="p-platform-role">' + platformRoleOptions + '</select>') +
        '<div class="span-2" id="p-institution-wrap" style="display:none">' + field("目标机构", '<select class="select" id="p-institution">' + instOptions + '</select>') + '</div>' +
      '</div></div><div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">基础信息</h2><p class="form-section-sub">手机号与邮箱至少一个，全局唯一</p></div></div><div class="form-grid">' +
        field("昵称", '<input class="input" id="p-nickname" placeholder="例如：顾清和">', true) +
        field("真实姓名", '<input class="input" id="p-realname" placeholder="用于账号档案">') +
        field("手机号", '<input class="input" id="p-mobile" placeholder="13800000000">') +
        field("邮箱", '<input class="input" id="p-email" placeholder="name@edu.example">') +
        field("性别", '<select class="select" id="p-gender"><option value="">未填写</option><option value="female">女</option><option value="male">男</option></select>') +
        field("生日", '<input class="input" id="p-birthday" type="date">') +
      '</div></div><div class="form-section"><div class="form-section-head"><div><h2 class="form-section-title">安全边界</h2><p class="form-section-sub">平台角色只能由平台管理员分配</p></div></div><div class="chip-row"><span class="chip">平台管理员 → <strong>全部 V2 权限</strong></span><span class="chip">平台运营 → <strong>只读</strong></span><span class="chip">机构管理员 → <strong>仅目标机构</strong></span></div></div></div>' +
      '<div class="card"><div class="card-body" style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div><div class="role-name">创建账号</div><div class="role-desc" style="min-height:0;margin:4px 0 0">提交后立即生效，并写入审计。</div></div><div style="display:flex;gap:8px"><a class="btn btn-ghost" href="' + app.navUrl("platform-users.html") + '">取消</a><button class="btn btn-primary" id="submit-platform-user">' + app.svg("check") + '创建</button></div></div></div></div>' +
      '<div class="sticky" id="platform-preview"></div></div></div>';
  };

  PAGES["platform-user-createAfter"] = function () {
    var app = A();
    var typeSelect = document.getElementById("p-user-type");
    var roleSelect = document.getElementById("p-platform-role");
    var instWrap = document.getElementById("p-institution-wrap");
    var instSelect = document.getElementById("p-institution");
    function updateVisibility() {
      var isAdmin = typeSelect.value === "institution_admin";
      instWrap.style.display = isAdmin ? "" : "none";
      roleSelect.disabled = isAdmin;
      updatePreview();
    }
    function updatePreview() {
      var nickname = document.getElementById("p-nickname").value || "新账号";
      var isAdmin = typeSelect.value === "institution_admin";
      var scope = isAdmin ? M.getInstitutionName(instSelect.value) : "平台全部";
      var roleText = isAdmin ? "机构管理员" : (roleSelect.options[roleSelect.selectedIndex] || {}).text || "平台运营";
      document.getElementById("platform-preview").innerHTML = '<div class="card"><div class="card-head"><div><h2 class="card-title">账号预览</h2><p class="card-sub">提交前确认</p></div><span class="badge badge-success">即时生效</span></div><div class="card-body tight">' +
        '<div class="user-cell" style="margin-bottom:14px">' + app.avatar(nickname, "#38bdf8", "avatar-lg") + '<div class="user-meta"><div class="user-name" style="font-size:15px">' + app.escapeHtml(nickname) + '</div><div class="user-sub">' + app.escapeHtml(scope) + '</div></div></div>' +
        '<div class="summary-line"><span class="k">类型</span><span class="v">' + (isAdmin ? "机构管理员" : "平台运营") + '</span></div>' +
        '<div class="summary-line"><span class="k">角色</span><span class="v">' + app.escapeHtml(roleText) + '</span></div>' +
        '<div class="summary-line"><span class="k">数据范围</span><span class="v">' + app.escapeHtml(scope) + '</span></div>' +
        '<div class="divider"></div><div style="color:var(--faint);font-size:10.5px;line-height:1.6">最后一个平台管理员不能被停用或撤角；机构管理员不能创建新的机构管理员。</div></div></div>';
    }
    typeSelect.addEventListener("change", updateVisibility);
    ["p-nickname", "p-realname", "p-mobile", "p-email", "p-gender", "p-birthday"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", updatePreview);
    });
    instSelect.addEventListener("change", updatePreview);
    roleSelect.addEventListener("change", updatePreview);
    document.getElementById("submit-platform-user").addEventListener("click", function () {
      var nickname = document.getElementById("p-nickname").value.trim();
      var mobile = document.getElementById("p-mobile").value.trim();
      var email = document.getElementById("p-email").value.trim();
      if (!nickname) { app.showToast("请填写昵称。", "danger"); return; }
      if (!mobile && !email) { app.showToast("手机号与邮箱至少填写一个。", "danger"); return; }
      var isAdmin = typeSelect.value === "institution_admin";
      var instId = isAdmin ? instSelect.value : null;
      var roleCode = isAdmin ? "institution_admin" : roleSelect.value;
      var user = {
        id: "u-" + Date.now(),
        nickname: nickname,
        realName: document.getElementById("p-realname").value.trim(),
        mobile: mobile,
        email: email,
        gender: document.getElementById("p-gender").value,
        birthday: document.getElementById("p-birthday").value,
        userType: isAdmin ? "staff" : "platform",
        institutionId: instId,
        campusId: null,
        deptId: null,
        staffNo: isAdmin ? ((M.getInstitution(instId).code || "ADMIN") + "0001") : null,
        roles: [{ roleCode: roleCode, scopeType: isAdmin ? "institution" : "platform", scopeLabel: isAdmin ? M.getInstitutionName(instId) : "平台全部", primary: true }],
        status: "active",
        membershipStatus: "active",
        lastLoginAt: null,
        createdAt: new Date().toISOString().slice(0, 19).replace("T", " "),
        avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
      };
      user.primaryRoleLabel = M.getRoleLabelForUser(user);
      user.statusKey = M.getUserStatusKey(user);
      user.statusLabel = M.getUserStatusLabel(user);
      M.USERS.push(user);
      saveUserRecord(user);
      window.location.href = app.buildUrl("platform-users.html", { created: 1 });
    });
    updateVisibility();
  };

  /* =========================================================
     机构与校区
     ========================================================= */
  PAGES["platform-institutions"] = function () {
    var app = A();
    var institutions = M.visibleInstitutions(app.persona);
    var cards = institutions.map(function (inst) {
      var campuses = M.CAMPUSES.filter(function (c) { return c.institutionId === inst.id; });
      var depts = M.DEPARTMENTS.filter(function (d) { return d.institutionId === inst.id; });
      var staff = M.USERS.filter(function (u) { return u.institutionId === inst.id; });
      return '<div class="card card-hover" style="padding:20px"><div class="role-card-top"><div class="user-cell">' + app.avatar(inst.name, "#8b5cf6", "avatar-lg") + '<div class="user-meta"><div class="role-name">' + app.escapeHtml(inst.name) + '</div><div class="role-code">' + app.escapeHtml(inst.code) + ' · ' + app.escapeHtml(inst.typeLabel) + '</div></div></div>' + app.badge("启用", "success") + '</div>' +
        '<div class="role-desc" style="margin:14px 0">' + app.escapeHtml(inst.city + " · " + inst.district + " · " + inst.address) + '</div>' +
        '<div class="chip-row"><span class="chip"><strong>' + campuses.length + '</strong> 校区</span><span class="chip"><strong>' + depts.length + '</strong> 部门</span><span class="chip"><strong>' + staff.length + '</strong> 员工</span></div>' +
        '<div class="role-foot" style="margin-top:15px"><span class="muted">' + app.escapeHtml(inst.contact) + '</span><button class="btn btn-sm" data-org-institution="' + inst.id + '">' + app.svg("building") + '查看组织</button></div></div>';
    }).join("");
    return '<div class="page-enter">' +
      pageHead(app, "机构与校区", "平台视角的机构、校区、部门只读视图；V2 不提供组织 CRUD。", '<a class="btn" href="' + app.navUrl("users.html") + '">' + app.svg("users") + '机构用户</a>') +
      '<div class="grid grid-4">' + statCard(app, "机构", institutions.length, "building", "violet", "平台可管理范围") + statCard(app, "校区", M.CAMPUSES.filter(function (c) { return institutions.some(function (i) { return i.id === c.institutionId; }); }).length, "grid", "blue", "用于用户归属") + statCard(app, "部门", M.DEPARTMENTS.filter(function (d) { return institutions.some(function (i) { return i.id === d.institutionId; }); }).length, "layers", "teal", "机构级 + 校区级") + statCard(app, "组织只读", 1, "lock", "amber", "CRUD 不在 V2") + '</div>' +
      '<div class="grid grid-3" style="margin-top:16px">' + cards + '</div>' +
      '</div>';
  };

  PAGES["platform-institutionsAfter"] = function () {
    var app = A();
    document.querySelectorAll("[data-org-institution]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var inst = M.getInstitution(btn.getAttribute("data-org-institution"));
        if (!inst) return;
        var campuses = M.CAMPUSES.filter(function (c) { return c.institutionId === inst.id; });
        var depts = M.DEPARTMENTS.filter(function (d) { return d.institutionId === inst.id; });
        var campusHtml = campuses.map(function (c) {
          return '<div class="summary-line"><span class="k">' + app.escapeHtml(c.code) + '</span><span class="v">' + app.escapeHtml(c.name) + ' · ' + app.escapeHtml(c.district) + '</span></div>';
        }).join("") || '<div class="muted">暂无校区</div>';
        var deptHtml = depts.map(function (d) {
          return '<div class="summary-line"><span class="k">' + app.escapeHtml(d.code) + '</span><span class="v">' + app.escapeHtml(d.name) + ' · ' + (d.campusId ? app.escapeHtml(M.getCampusName(d.campusId)) : "机构级") + '</span></div>';
        }).join("") || '<div class="muted">暂无部门</div>';
        app.openDrawer(inst.name, inst.typeLabel + " · " + inst.city + " · " + inst.code,
          '<h3 class="form-section-title">校区</h3><div style="margin-top:8px">' + campusHtml + '</div><div class="divider"></div><h3 class="form-section-title">部门</h3><div style="margin-top:8px">' + deptHtml + '</div><div class="divider"></div><div style="color:var(--faint);font-size:10.5px;line-height:1.6">组织主数据为只读；创建用户时用于校区/部门归属校验与数据范围节点选择。</div>');
      });
    });
  };

  /* =========================================================
     审计日志
     ========================================================= */
  PAGES["audit-logs"] = function () {
    var app = A();
    var q = (app.getQuery("q") || "").toLowerCase();
    var action = app.getQuery("action") || "";
    var result = app.getQuery("result") || "";
    var pageNo = parseInt(app.getQuery("page") || "1", 10) || 1;
    var pageSize = 10;
    var logs = M.visibleAudit(app.persona).slice();
    if (q) logs = logs.filter(function (log) {
      return [log.action, log.actionLabel, log.operator, log.target, log.errorCode, log.requestId].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (action) logs = logs.filter(function (log) { return log.action === action; });
    if (result) logs = logs.filter(function (log) { return log.result === result; });
    var totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
    pageNo = Math.min(Math.max(1, pageNo), totalPages);
    var pageLogs = logs.slice((pageNo - 1) * pageSize, pageNo * pageSize);
    var actions = uniqueActions(logs);
    var actionOptions = actions.map(function (item) {
      return '<option value="' + item.action + '"' + (action === item.action ? " selected" : "") + '>' + app.escapeHtml(item.label) + '</option>';
    }).join("");
    var params = { q: q, action: action, result: result };
    return '<div class="page-enter">' +
      pageHead(app, "审计日志", "用户创建、角色变更、停用与权限拒绝都在这里；审计只追加，不提供修改/删除。",
        '<button class="btn" id="export-audit">' + app.svg("download") + '导出演示</button>') +
      '<div class="grid grid-4">' + statCard(app, "可见事件", logs.length, "scroll", "teal", "当前数据范围") + statCard(app, "成功", logs.filter(function (l) { return l.result === "success"; }).length, "check", "blue", "创建/更新/角色变更") + statCard(app, "拒绝", logs.filter(function (l) { return l.result === "denied"; }).length, "lock", "red", "权限/范围/上下文") + statCard(app, "保留策略", 180, "layers", "amber", "天 · 只追加") + '</div>' +
      '<div class="card" style="margin-top:16px"><form class="toolbar" id="audit-filters"><div class="search">' + app.svg("search") + '<input class="input" name="q" value="' + app.escapeHtml(q) + '" placeholder="搜索操作者、目标、请求 ID…"></div>' +
      '<select class="select" name="action" style="width:180px"><option value="">全部动作</option>' + actionOptions + '</select>' +
      '<select class="select" name="result" style="width:140px"><option value="">全部结果</option><option value="success"' + (result === "success" ? " selected" : "") + '>成功</option><option value="denied"' + (result === "denied" ? " selected" : "") + '>拒绝</option></select>' +
      '<button class="btn" type="submit">' + app.svg("filter") + '筛选</button><a class="btn btn-ghost" href="' + app.buildUrl("audit-logs.html", {}) + '">重置</a><span class="spacer"></span><span class="chip">只读审计</span></form>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>动作</th><th>操作者</th><th>目标</th><th>机构</th><th>结果</th><th>时间</th></tr></thead><tbody>' +
      (pageLogs.length ? pageLogs.map(auditRow).join("") : '<tr><td colspan="6">' + app.emptyState("没有匹配的审计事件", "调整筛选条件，或切换到平台管理员查看全部。") + '</td></tr>') +
      '</tbody></table></div>' + pagination(logs.length, pageNo, pageSize, "audit-logs.html", params) + '</div>' +
      '</div>';
  };

  PAGES["audit-logsAfter"] = function () {
    var app = A();
    var form = document.getElementById("audit-filters");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(form);
        window.location.href = app.buildUrl("audit-logs.html", { q: data.get("q") || "", action: data.get("action") || "", result: data.get("result") || "" });
      });
      form.querySelectorAll("select").forEach(function (select) {
        select.addEventListener("change", function () { form.requestSubmit(); });
      });
    }
    document.querySelectorAll(".audit-row").forEach(function (row) {
      row.addEventListener("click", function () {
        var log = M.AUDIT_LOGS.find(function (item) { return item.id === row.getAttribute("data-audit-id"); });
        if (!log) return;
        var details = Object.keys(log.detail || {}).map(function (key) {
          return '<div class="k">' + app.escapeHtml(key) + '</div><div class="v">' + app.escapeHtml(log.detail[key]) + '</div>';
        }).join("");
        app.openDrawer(log.actionLabel, log.time + " · " + log.operator + " · " + log.operatorRole,
          '<div class="chip-row" style="margin-bottom:14px">' + resultBadge(log) + app.badge(log.institutionId ? M.getInstitutionName(log.institutionId) : "平台", "neutral") + (log.errorCode ? app.badge(log.errorCode, "danger") : "") + '</div>' +
          '<div class="detail-list">' + details + '<div class="k">请求 ID</div><div class="v mono">' + app.escapeHtml(log.requestId) + '</div></div>' +
          '<div class="divider"></div><div style="color:var(--faint);font-size:10.5px;line-height:1.6">审计记录只追加；生产环境应包含 IP、用户代理与脱敏后的详情。</div>');
      });
    });
    var exportBtn = document.getElementById("export-audit");
    if (exportBtn) exportBtn.addEventListener("click", function () {
      app.showToast("已生成演示导出任务（原型不产生真实文件）。");
    });
  };

  function uniqueActions(logs) {
    var seen = {};
    var result = [];
    logs.forEach(function (log) {
      if (seen[log.action]) return;
      seen[log.action] = true;
      result.push({ action: log.action, label: log.actionLabel });
    });
    return result;
  }

  /* =========================================================
     我的权限
     ========================================================= */
  PAGES.permissions = function () {
    var app = A();
    var p = app.persona;
    var codes = personaPermissionCodes(p);
    var groups = [];
    codes.forEach(function (code) {
      var perm = M.getPermission(code);
      if (!perm) return;
      if (groups.indexOf(perm.domain) < 0) groups.push(perm.domain);
    });
    var groupHtml = groups.map(function (domain) {
      var items = codes.map(function (code) { return M.getPermission(code); }).filter(function (perm) { return perm && perm.domain === domain; });
      return '<div class="card card-hover"><div class="card-head"><div><h2 class="card-title">' + app.escapeHtml(domain) + '</h2><p class="card-sub">' + items.length + ' 个权限点</p></div></div><div class="card-body tight"><div class="chip-row">' + items.map(function (perm) {
        return '<span class="chip"><strong>' + app.escapeHtml(perm.name) + '</strong><span class="mono">' + app.escapeHtml(perm.code) + '</span></span>';
      }).join("") + '</div></div></div>';
    }).join("");
    var roles = personaRoleDetails(p);
    var memberships = p.institutionId ? [M.getInstitution(p.institutionId)].filter(Boolean) : [];
    return '<div class="page-enter">' +
      pageHead(app, "我的权限", "当前身份的有效角色、数据范围与权限点；这是前端展示口径，后端仍会独立校验。",
        '<button class="btn" id="permissions-switch">' + app.svg("refresh") + '切换身份</button>' +
        (app.can("permission:catalog:read") ? '<a class="btn btn-ghost" href="' + app.navUrl("permission-catalog.html") + '">' + app.svg("layers") + '权限目录</a>' : "")) +
      '<div class="grid grid-main">' +
        '<div class="grid" style="gap:16px">' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">当前身份</h2><p class="card-sub">受信网关注入身份后的授权上下文</p></div><span class="badge badge-success">已认证</span></div><div class="card-body">' +
            '<div class="user-cell" style="margin-bottom:16px">' + app.avatar(p.name, p.avatarColor, "avatar-lg") + '<div class="user-meta"><div class="user-name" style="font-size:20px">' + app.escapeHtml(p.name) + '</div><div class="user-sub">' + app.escapeHtml(p.title) + ' · ' + app.escapeHtml(p.scope) + '</div></div></div>' +
            '<p class="page-sub" style="margin-top:0">' + app.escapeHtml(p.description) + '</p>' +
            '<div class="chip-row" style="margin-top:12px">' + roles.map(function (role) { return '<span class="chip"><strong>' + app.escapeHtml(role.name) + '</strong>' + app.escapeHtml(M.SCOPE_LABELS[role.scopeType] || role.scopeType) + '</span>'; }).join("") + '</div>' +
          '</div></div>' +
          (groupHtml || '<div class="card"><div class="card-body">' + app.emptyState("没有管理权限点", "学员只能访问公共课程和本人自助接口；任何管理接口都会返回 403。") + '</div></div>') +
        '</div>' +
        '<div class="grid" style="gap:16px">' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">机构上下文</h2><p class="card-sub">数据范围节点</p></div></div><div class="card-body tight">' +
            (memberships.length ? memberships.map(function (inst) {
              return '<div class="summary-line"><span class="k">机构</span><span class="v">' + app.escapeHtml(inst.name) + '</span></div>' +
                '<div class="summary-line"><span class="k">校区</span><span class="v">' + app.escapeHtml(p.campusId ? M.getCampusName(p.campusId) : "机构级") + '</span></div>' +
                '<div class="summary-line"><span class="k">部门</span><span class="v">' + app.escapeHtml(p.deptId ? M.getDepartmentName(p.deptId) : "—") + '</span></div>';
            }).join("") : '<div class="summary-line"><span class="k">范围</span><span class="v">' + (p.id === "learner" ? "仅本人" : "平台全部") + '</span></div>') +
            '<div class="summary-line"><span class="k">权限点</span><span class="v">' + codes.length + ' 项</span></div>' +
          '</div></div>' +
          '<div class="card"><div class="card-head"><div><h2 class="card-title">边界说明</h2><p class="card-sub">原型中可见的约束</p></div></div><div class="card-body tight">' +
            '<div class="chip-row"><span class="chip">角色权限取并集</span><span class="chip">数据范围取节点并集</span><span class="chip">机构边界硬约束</span><span class="chip">预留权限不可分配</span></div>' +
            '<div style="margin-top:12px;color:var(--faint);font-size:11px;line-height:1.6">切换身份会按新权限重新渲染导航和按钮；如果直接访问无权限页面，会跳转到 403 并展示缺失的权限点。</div>' +
            '<button class="btn btn-primary" id="permissions-switch-side" style="width:100%;margin-top:14px">' + app.svg("refresh") + '切换身份演示</button>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
      '</div>';
  };

  PAGES.permissionsAfter = function () {
    var app = A();
    ["permissions-switch", "permissions-switch-side"].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", function () { document.getElementById("persona-btn").click(); });
    });
  };

  /* =========================================================
     403
     ========================================================= */
  PAGES["403"] = function () {
    var app = A();
    var need = app.getQuery("need") || "未知权限";
    var from = app.getQuery("from") || "页面";
    var p = app.persona;
    return '<div class="lock-card">' +
      '<div class="lock-orb">' + app.svg("lock") + '</div>' +
      '<h1 class="lock-title">权限不足</h1>' +
      '<p class="lock-sub">当前身份 <strong style="color:var(--text)">' + app.escapeHtml(p.name) + ' · ' + app.escapeHtml(p.title) + '</strong> 没有访问该页面所需的权限点。后端会返回 403，并且不会泄露目标资源是否存在。</p>' +
      '<div class="lock-code">' + app.escapeHtml(need) + '</div>' +
      '<div class="lock-actions">' +
        '<a class="btn btn-primary" href="' + app.navUrl("index.html") + '">' + app.svg("grid") + '返回工作台</a>' +
        '<a class="btn" href="' + app.navUrl("permissions.html") + '">' + app.svg("key") + '查看我的权限</a>' +
        '<button class="btn btn-ghost" id="lock-switch">' + app.svg("refresh") + '切换身份</button>' +
      '</div>' +
      '<div class="lock-meta">来源：' + app.escapeHtml(from) + ' · 审计事件：<span class="mono">PERMISSION_DENIED</span> · 数据范围：' + app.escapeHtml(p.scope) + '</div>' +
      '</div>';
  };

  PAGES["403After"] = function () {
    var btn = document.getElementById("lock-switch");
    if (btn) btn.addEventListener("click", function () {
      var personaBtn = document.getElementById("persona-btn");
      if (personaBtn) personaBtn.click();
    });
  };

  window.PAGES = PAGES;
})();
