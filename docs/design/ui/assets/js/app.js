/* 教育数据平台 · 权限控制原型 · 应用外壳与通用交互 */
(function () {
  "use strict";

  var MOCK = window.MOCK;
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8"/><path d="m17 6 2 2"/><path d="m15 8 2 2"/>',
    building: '<rect x="3" y="3" width="7" height="18" rx="1.5"/><rect x="14" y="7" width="7" height="14" rx="1.5"/><path d="M7 7h.01M7 11h.01M7 15h.01M17 11h.01M17 15h.01"/>',
    scroll: '<path d="M8 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2Z"/><path d="M8 3v18"/><path d="M12 8h5M12 12h5M12 16h3"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    check: '<path d="m20 6-11 11-5-5"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>',
    activity: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'
  };

  var NAV = [
    {
      group: "概览",
      items: [
        { label: "权限工作台", href: "index.html", icon: "grid", page: "dashboard" },
        { label: "我的权限", href: "permissions.html", icon: "key", page: "permissions" }
      ]
    },
    {
      group: "用户与角色",
      items: [
        { label: "机构用户", href: "users.html", icon: "users", page: "users", permission: "user:account:read" },
        { label: "平台用户", href: "platform-users.html", icon: "user", page: "platform-users", permission: "platform:user:read" },
        { label: "角色管理", href: "roles.html", icon: "shield", page: "roles", permission: "role:definition:read" },
        { label: "权限目录", href: "permission-catalog.html", icon: "layers", page: "permission-catalog", permission: "permission:catalog:read" }
      ]
    },
    {
      group: "组织与安全",
      items: [
        { label: "机构与校区", href: "platform-institutions.html", icon: "building", page: "platform-institutions", permission: "platform:institution:read" },
        { label: "审计日志", href: "audit-logs.html", icon: "scroll", page: "audit-logs", permission: "audit:log:read" }
      ]
    }
  ];

  var ACTIVE_MAP = {
    dashboard: "dashboard",
    permissions: "permissions",
    users: "users",
    "user-create": "users",
    "user-detail": "users",
    roles: "roles",
    "role-edit": "roles",
    "permission-catalog": "permission-catalog",
    "platform-users": "platform-users",
    "platform-user-create": "platform-users",
    "platform-institutions": "platform-institutions",
    "audit-logs": "audit-logs",
    "403": null
  };

  var page = "dashboard";
  var pageTitle = "";
  var pagePermission = "";
  var breadcrumb = "权限中心";
  var shell = true;
  var persona = null;

  function hydrateFromStorage() {
    try {
      var createdRoles = JSON.parse(localStorage.getItem("eduauth_created_roles") || "[]");
      createdRoles.forEach(function (role) {
        if (!MOCK.ROLES.some(function (item) { return item.id === role.id; })) MOCK.ROLES.push(role);
      });
      var overrides = JSON.parse(localStorage.getItem("eduauth_role_overrides") || "{}");
      Object.keys(overrides).forEach(function (id) {
        var role = MOCK.getRoleById(id);
        if (role) Object.assign(role, overrides[id]);
      });
      var createdUsers = JSON.parse(localStorage.getItem("eduauth_created_users") || "[]");
      createdUsers.forEach(function (user) {
        if (!MOCK.USERS.some(function (item) { return item.id === user.id; })) MOCK.USERS.push(user);
      });
      var userRecords = JSON.parse(localStorage.getItem("eduauth_user_records") || "{}");
      Object.keys(userRecords).forEach(function (id) {
        var user = userRecords[id];
        var index = MOCK.USERS.findIndex(function (item) { return item.id === id; });
        if (index >= 0) MOCK.USERS[index] = user; else MOCK.USERS.push(user);
      });
      MOCK.USERS.forEach(function (user) {
        user.primaryRoleLabel = MOCK.getRoleLabelForUser(user);
        user.statusKey = MOCK.getUserStatusKey(user);
        user.statusLabel = MOCK.getUserStatusLabel(user);
      });
      MOCK.ROLES.forEach(function (role) {
        role.userCount = MOCK.USERS.filter(function (user) {
          var sameScope = role.institutionId ? user.institutionId === role.institutionId : user.userType === "platform";
          if (!sameScope) return false;
          return (user.roles || []).some(function (ref) { return ref.roleCode === role.code; });
        }).length;
      });
    } catch (e) { /* ignore storage errors */ }
  }

  function boot() {
    hydrateFromStorage();
    if (new URLSearchParams(window.location.search).get("static") === "1") {
      document.body.classList.add("static");
    }
    page = document.body.dataset.page || "dashboard";
    pageTitle = document.body.dataset.title || "";
    pagePermission = document.body.dataset.permission || "";
    breadcrumb = document.body.dataset.breadcrumb || "权限中心";
    shell = document.body.dataset.shell !== "none";
    persona = getCurrentPersona();

    window.APP = buildAppApi();

    if (shell && pagePermission && !can(persona, pagePermission)) {
      redirect403(pagePermission);
      return;
    }

    if (shell) {
      renderShell();
    } else {
      renderMinimalChrome();
    }

    renderPage();
    initPersonaSwitcher();
    initMobileMenu();
    handleQueryToast();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* ---------------- Persona / permissions ---------------- */
  function getPersonaId() {
    var params = new URLSearchParams(window.location.search);
    var fromQuery = params.get("persona");
    if (fromQuery && MOCK.getPersona(fromQuery)) return fromQuery;
    try {
      var stored = localStorage.getItem("eduauth_persona");
      if (stored && MOCK.getPersona(stored)) return stored;
    } catch (e) { /* ignore */ }
    return "platform_admin";
  }

  function getCurrentPersona() {
    return MOCK.getPersona(getPersonaId()) || MOCK.getPersona("platform_admin");
  }

  function can(targetPersona, permission) {
    if (!targetPersona) return false;
    if (targetPersona.permissions.indexOf("*") >= 0) return true;
    return targetPersona.permissions.indexOf(permission) >= 0;
  }

  function canAny(targetPersona, permissions) {
    return permissions.some(function (p) { return can(targetPersona, p); });
  }

  function setPersona(id) {
    try { localStorage.setItem("eduauth_persona", id); } catch (e) { /* ignore */ }
    var url = new URL(window.location.href);
    url.searchParams.set("persona", id);
    window.location.href = url.toString();
  }

  function navUrl(path) {
    if (!path) return path;
    if (/[?&]persona=/.test(path)) return path;
    var sep = path.indexOf("?") >= 0 ? "&" : "?";
    return path + sep + "persona=" + encodeURIComponent(getPersonaId());
  }

  function redirect403(permission) {
    var target = "403.html?need=" + encodeURIComponent(permission) +
      "&from=" + encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search) +
      "&persona=" + encodeURIComponent(getPersonaId());
    window.location.replace(target);
  }

  /* ---------------- Shell ---------------- */
  function renderShell() {
    var app = document.getElementById("app") || document.body;
    var navHtml = NAV.map(function (group) {
      var visible = group.items.filter(function (item) { return !item.permission || can(persona, item.permission); });
      if (!visible.length) return "";
      return '<div class="nav-group"><div class="nav-group-title">' + group.group + "</div>" +
        visible.map(function (item) {
          var active = ACTIVE_MAP[page] === item.page ? " active" : "";
          return '<a class="nav-link' + active + '" href="' + navUrl(item.href) + '">' +
            '<span class="nav-icon">' + svg(item.icon) + "</span>" +
            '<span class="nav-label">' + item.label + "</span>" +
            (item.page === "users" ? '<span class="nav-badge">' + MOCK.visibleUsers(persona).length + "</span>" : "") +
            "</a>";
        }).join("") + "</div>";
    }).join("");

    var context = contextInfo();
    var shellHtml =
      '<div class="shell">' +
        '<aside class="sidebar" id="sidebar">' +
          '<a class="brand" href="' + navUrl("index.html") + '">' +
            '<span class="brand-mark">E</span>' +
            '<span><span class="brand-name">EduAuth</span><br><span class="brand-sub">Permission Studio</span></span>' +
          "</a>" +
          navHtml +
          '<div class="sidebar-foot"><span class="live-dot"></span><span>权限服务正常 · V2.0</span></div>' +
        "</aside>" +
        '<div class="main">' +
          '<header class="topbar">' +
            '<button class="btn btn-icon mobile-menu" id="mobile-menu" aria-label="打开导航">' + svg("menu") + "</button>" +
            '<div class="crumbs"><span class="crumb-prefix">EduAuth</span><span class="sep">/</span><span>' + escapeHtml(breadcrumb) + '</span><span class="sep">/</span><span class="crumb-current">' + escapeHtml(pageTitle) + "</span></div>" +
            '<div class="topbar-spacer"></div>' +
            '<div class="context-pill">' + svg("building") + "<span>" + context.label + "</span><strong>" + escapeHtml(context.value) + "</strong></div>" +
            personaButtonHtml() +
          "</header>" +
          '<main class="content" id="page-content"></main>' +
        "</div>" +
      "</div>" +
      personaPopoverHtml() +
      '<div class="toast-stack" id="toast-stack"></div>' +
      '<div class="drawer-backdrop" id="drawer-backdrop"></div>' +
      '<aside class="drawer-panel" id="drawer-panel" aria-hidden="true"></aside>';

    app.innerHTML = shellHtml;
  }

  function renderMinimalChrome() {
    var app = document.getElementById("page-root") || document.body;
    app.innerHTML = '<div class="lock-screen" id="page-content"></div>' +
      personaButtonHtml() +
      personaPopoverHtml() +
      '<div class="toast-stack" id="toast-stack"></div>';
    var btn = document.getElementById("persona-btn");
    if (btn) btn.style.position = "fixed", btn.style.top = "20px", btn.style.right = "22px", btn.style.zIndex = "60";
    // page content is rendered by renderPage into #page-content
  }

  function personaButtonHtml() {
    return '<button class="persona-btn" id="persona-btn" aria-haspopup="true" aria-expanded="false">' +
      avatar(persona.name, persona.avatarColor, "avatar-sm") +
      '<span class="persona-meta"><span class="persona-name">' + escapeHtml(persona.name) + '</span><span class="persona-role">' + escapeHtml(persona.title) + " · " + escapeHtml(persona.scope) + "</span></span>" +
      '<span class="nav-icon">' + svg("chevron") + "</span>" +
      "</button>";
  }

  function personaPopoverHtml() {
    return '<div class="persona-popover" id="persona-popover">' +
      '<div class="persona-popover-title">切换演示身份 · 权限即时变化</div>' +
      MOCK.PERSONAS.map(function (p) {
        return '<button class="persona-option' + (p.id === persona.id ? " active" : "") + '" data-persona="' + p.id + '">' +
          avatar(p.name, p.avatarColor, "avatar-sm") +
          '<span class="po-meta"><span class="po-name">' + escapeHtml(p.name) + " · " + escapeHtml(p.title) + '</span><span class="po-role">' + escapeHtml(p.scope) + "</span></span>" +
          (p.id === persona.id ? '<span class="po-check">✓</span>' : "") +
          "</button>";
      }).join("") +
      '<div class="divider"></div>' +
      '<div style="padding:0 10px 8px;color:var(--faint);font-size:10.5px;line-height:1.5">切换后会按当前身份重新渲染导航和页面；无权限页面会跳转到 403。</div>' +
      "</div>";
  }

  function contextInfo() {
    if (persona.id === "platform_admin" || persona.id === "platform_operator") {
      return { label: "平台上下文", value: "全部机构" };
    }
    if (persona.id === "learner") {
      return { label: "身份上下文", value: "仅本人" };
    }
    var inst = MOCK.getInstitutionName(persona.institutionId);
    if (persona.deptId) return { label: "机构上下文", value: inst + " · " + MOCK.getDepartmentName(persona.deptId) };
    if (persona.campusId) return { label: "机构上下文", value: inst + " · " + MOCK.getCampusName(persona.campusId) };
    return { label: "机构上下文", value: inst };
  }

  /* ---------------- Page rendering ---------------- */
  function renderPage() {
    var container = document.getElementById("page-content");
    var renderer = window.PAGES && window.PAGES[page];
    if (!container) return;
    if (!renderer) {
      container.innerHTML = emptyState("页面未注册", "原型中还没有这个页面的渲染器。");
      return;
    }
    container.innerHTML = renderer();
    var after = window.PAGES[page + "After"];
    if (after) after();
    document.querySelectorAll("[data-count]").forEach(function (el) {
      countUp(el, parseInt(el.getAttribute("data-count"), 10) || 0, 760);
    });
  }

  /* ---------------- Persona switcher ---------------- */
  function initPersonaSwitcher() {
    var btn = document.getElementById("persona-btn");
    var pop = document.getElementById("persona-popover");
    if (!btn || !pop) return;
    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = pop.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    pop.addEventListener("click", function (event) {
      var option = event.target.closest("[data-persona]");
      if (!option) return;
      setPersona(option.getAttribute("data-persona"));
    });
    document.addEventListener("click", function (event) {
      if (!pop.contains(event.target) && !btn.contains(event.target)) {
        pop.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        pop.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        closeDrawer();
      }
    });
  }

  function initMobileMenu() {
    var btn = document.getElementById("mobile-menu");
    var sidebar = document.getElementById("sidebar");
    if (!btn || !sidebar) return;
    btn.addEventListener("click", function () { sidebar.classList.toggle("open"); });
    document.addEventListener("click", function (event) {
      if (sidebar.classList.contains("open") && !sidebar.contains(event.target) && !btn.contains(event.target)) {
        sidebar.classList.remove("open");
      }
    });
  }

  /* ---------------- Toast ---------------- */
  function showToast(message, kind) {
    var stack = document.getElementById("toast-stack");
    if (!stack) return;
    var toast = document.createElement("div");
    toast.className = "toast" + (kind ? " " + kind : "");
    toast.innerHTML = '<span class="toast-icon">' + svg(kind === "danger" ? "close" : kind === "warn" ? "info" : "check") + "</span><span>" + escapeHtml(message) + "</span>";
    stack.appendChild(toast);
    setTimeout(function () {
      toast.classList.add("leaving");
      setTimeout(function () { toast.remove(); }, 240);
    }, 3200);
  }

  function handleQueryToast() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("created")) showToast("创建成功，列表已更新。");
    else if (params.get("saved")) showToast("保存成功，权限变更已生效。");
    else if (params.get("updated")) showToast("更新成功。");
    else if (params.get("disabled")) showToast("状态已更新。", "warn");
    else if (params.get("denied")) showToast("操作被权限策略拒绝。", "danger");
  }

  /* ---------------- Drawer ---------------- */
  function openDrawer(title, sub, bodyHtml) {
    var panel = document.getElementById("drawer-panel");
    var backdrop = document.getElementById("drawer-backdrop");
    if (!panel || !backdrop) return;
    panel.innerHTML = '<div class="drawer-head"><div><h2 class="drawer-title">' + escapeHtml(title) + '</h2><p class="drawer-sub">' + escapeHtml(sub || "") + '</p></div><button class="btn btn-icon btn-ghost" id="drawer-close" aria-label="关闭">' + svg("close") + "</button></div>" +
      '<div class="drawer-body">' + bodyHtml + "</div>";
    panel.classList.add("open");
    backdrop.classList.add("open");
    panel.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var close = document.getElementById("drawer-close");
    if (close) close.addEventListener("click", closeDrawer);
    backdrop.onclick = closeDrawer;
  }

  function closeDrawer() {
    var panel = document.getElementById("drawer-panel");
    var backdrop = document.getElementById("drawer-backdrop");
    if (!panel || !backdrop) return;
    panel.classList.remove("open");
    backdrop.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  /* ---------------- Helpers ---------------- */
  function svg(name, cls) {
    var inner = ICONS[name] || ICONS.info;
    return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function avatar(name, color, cls) {
    var initial = String(name || "?").trim().slice(0, 1);
    return '<span class="avatar ' + (cls || "") + '" style="background:' + color + '">' + escapeHtml(initial) + "</span>";
  }

  function badge(text, kind) {
    return '<span class="badge badge-' + (kind || "neutral") + '"><span class="badge-dot"></span>' + escapeHtml(text) + "</span>";
  }

  function statusBadge(user) {
    if (user.statusKey === "disabled") return badge("账号停用", "danger");
    if (user.statusKey === "membership") return badge("任职停用", "warning");
    return badge("启用", "success");
  }

  function scopePill(scopeType, label) {
    return '<span class="scope-pill ' + scopeType + '">' + escapeHtml(label || MOCK.SCOPE_LABELS[scopeType] || scopeType) + "</span>";
  }

  function roleRefsHtml(user) {
    if (!user.roles || !user.roles.length) return '<span class="muted">学员 · 仅本人</span>';
    return user.roles.map(function (ref) {
      var name = MOCK.getRoleName(user, ref);
      return '<span class="chip"><strong>' + escapeHtml(name) + "</strong>" + (ref.primary ? " · 主岗位" : " · 附加") + "</span>";
    }).join(" ");
  }

  function emptyState(title, sub, actionHtml) {
    return '<div class="empty"><div class="empty-icon">' + svg("layers") + '</div><div class="empty-title">' + escapeHtml(title) + '</div><div class="empty-sub">' + escapeHtml(sub || "") + "</div>" + (actionHtml || "") + "</div>";
  }

  function maskMobile(value) {
    if (!value) return "—";
    return String(value).replace(/^(\d{3})\d+(\d{4})$/, "$1****$2");
  }

  function maskEmail(value) {
    if (!value) return "—";
    var parts = String(value).split("@");
    if (parts.length !== 2) return value;
    return parts[0].slice(0, 2) + "***@" + parts[1];
  }

  function getQuery(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function buildUrl(path, params) {
    var url = new URL(path, window.location.href);
    Object.keys(params || {}).forEach(function (key) {
      var value = params[key];
      if (value === null || value === undefined || value === "") url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    });
    url.searchParams.set("persona", getPersonaId());
    return url.pathname.split("/").pop() + url.search;
  }

  function formatNumber(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function countUp(el, target, duration) {
    if (!el) return;
    if (document.body.classList.contains("static")) {
      el.textContent = formatNumber(target);
      return;
    }
    var start = 0;
    var startTime = null;
    var total = Math.max(1, duration || 700);
    function tick(ts) {
      if (!startTime) startTime = ts;
      var progress = Math.min(1, (ts - startTime) / total);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatNumber(Math.round(start + (target - start) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function setPageLoading(button, loadingText) {
    if (!button) return;
    button.dataset.original = button.innerHTML;
    button.innerHTML = '<span class="live-dot"></span>' + escapeHtml(loadingText || "处理中…");
    button.classList.add("disabled");
  }

  function buildAppApi() {
    return {
    page: page,
    persona: persona,
    can: function (permission) { return can(persona, permission); },
    canAny: function (permissions) { return canAny(persona, permissions); },
    navUrl: navUrl,
    buildUrl: buildUrl,
    svg: svg,
    escapeHtml: escapeHtml,
    avatar: avatar,
    badge: badge,
    statusBadge: statusBadge,
    scopePill: scopePill,
    roleRefsHtml: roleRefsHtml,
    emptyState: emptyState,
    maskMobile: maskMobile,
    maskEmail: maskEmail,
    getQuery: getQuery,
    formatNumber: formatNumber,
    countUp: countUp,
    showToast: showToast,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    setPageLoading: setPageLoading,
    currentPersona: persona,
    getCurrentPersona: getCurrentPersona,
    setPersona: setPersona
    };
  }
})();
