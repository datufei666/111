/* 教育数据平台 · 权限控制原型模拟数据 */
(function () {
  "use strict";

  var SCOPE_LABELS = {
    platform: "平台全部",
    institution: "本机构",
    campus: "本校区",
    department: "本部门",
    self: "仅本人"
  };

  var PERMISSIONS = [
    { code: "platform:institution:read", name: "查看机构", domain: "平台管理", risk: "普通", assignable: true, desc: "查看机构列表与详情，用于平台运营和用户创建时选择目标机构。" },
    { code: "platform:user:read", name: "查看平台用户", domain: "平台管理", risk: "普通", assignable: true, desc: "查看平台运营与机构管理员账号。" },
    { code: "platform:user:create", name: "创建平台用户", domain: "平台管理", risk: "敏感", assignable: true, desc: "创建平台运营账号或任命机构管理员。" },
    { code: "platform:user:update", name: "修改平台用户", domain: "平台管理", risk: "敏感", assignable: true, desc: "修改平台用户基础信息。" },
    { code: "platform:user:disable", name: "全局停用平台用户", domain: "平台管理", risk: "敏感", assignable: true, desc: "全局停用或启用平台账号，影响所有机构任职与本人自助。" },
    { code: "platform:role:read", name: "查看平台角色", domain: "平台管理", risk: "普通", assignable: true, desc: "查看平台内置角色与权限摘要。" },
    { code: "platform:role:assign", name: "分配平台角色", domain: "平台管理", risk: "敏感", assignable: true, desc: "整体替换平台用户的平台角色。" },

    { code: "user:account:read", name: "查看机构用户", domain: "用户管理", risk: "普通", assignable: true, desc: "查看本机构或授权范围内的员工信息。" },
    { code: "user:account:create", name: "创建机构用户", domain: "用户管理", risk: "敏感", assignable: true, desc: "在授权范围内创建机构员工并分配角色。" },
    { code: "user:account:update", name: "修改机构用户", domain: "用户管理", risk: "敏感", assignable: true, desc: "修改员工基础信息、校区与部门；同步角色范围节点。" },
    { code: "user:account:disable", name: "机构任职停用", domain: "用户管理", risk: "敏感", assignable: true, desc: "停用员工在本机构的任职，不影响本人自助和其他机构任职。" },
    { code: "user:role:assign", name: "分配机构角色", domain: "用户管理", risk: "敏感", assignable: true, desc: "整体替换员工在本机构的角色集合，必须指定主岗位。" },
    { code: "user:sensitive:read", name: "查看敏感信息", domain: "用户管理", risk: "敏感", assignable: true, desc: "查看完整手机号与邮箱；无此权限时列表自动脱敏。" },

    { code: "role:definition:read", name: "查看机构角色", domain: "角色与权限", risk: "普通", assignable: true, desc: "查看本机构内置角色和自定义角色。" },
    { code: "role:definition:manage", name: "管理角色与权限", domain: "角色与权限", risk: "敏感", assignable: true, desc: "创建、修改、停用、软删除角色并设置权限点。" },
    { code: "permission:catalog:read", name: "查看权限目录", domain: "角色与权限", risk: "普通", assignable: true, desc: "查看可分配权限点目录；机构管理员只能看到自身权限子集。" },

    { code: "org:campus:read", name: "查看校区", domain: "组织只读", risk: "普通", assignable: true, desc: "查看机构下校区，用于用户创建与数据范围选择。" },
    { code: "org:department:read", name: "查看部门", domain: "组织只读", risk: "普通", assignable: true, desc: "查看机构下部门，用于用户创建与数据范围选择。" },

    { code: "audit:log:read", name: "查看审计日志", domain: "审计", risk: "敏感", assignable: true, desc: "按数据范围查询用户、角色、停用和拒绝事件。" },

    { code: "platform:institution:manage", name: "管理机构", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：V2 不提供机构 CRUD 接口。" },
    { code: "org:campus:manage", name: "管理校区", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：V2 不提供校区 CRUD 接口。" },
    { code: "org:department:manage", name: "管理部门", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：V2 不提供部门 CRUD 接口。" },
    { code: "course:series:manage", name: "管理课程系列", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "course:cohort:manage", name: "管理班次", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "course:session:manage", name: "管理课次", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "order:order:read", name: "查看订单", domain: "预留能力", risk: "普通", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "order:order:manage", name: "管理订单", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "refund:request:approve", name: "审批退款", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "ticket:ticket:handle", name: "处理工单", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "study:progress:read", name: "查看学习进度", domain: "预留能力", risk: "普通", assignable: false, desc: "预留：业务管理接口不在本期范围。" },
    { code: "coupon:coupon:manage", name: "管理优惠券", domain: "预留能力", risk: "敏感", assignable: false, desc: "预留：业务管理接口不在本期范围。" }
  ];

  var ALL_ASSIGNABLE = PERMISSIONS.filter(function (p) { return p.assignable; }).map(function (p) { return p.code; });
  var PLATFORM_READ = [
    "platform:institution:read",
    "platform:user:read",
    "platform:role:read",
    "user:account:read",
    "role:definition:read",
    "permission:catalog:read",
    "org:campus:read",
    "org:department:read",
    "audit:log:read"
  ];
  var INSTITUTION_ADMIN_PERMS = [
    "user:account:read",
    "user:account:create",
    "user:account:update",
    "user:account:disable",
    "user:role:assign",
    "user:sensitive:read",
    "role:definition:read",
    "role:definition:manage",
    "permission:catalog:read",
    "org:campus:read",
    "org:department:read",
    "audit:log:read"
  ];
  var CAMPUS_READ_PERMS = [
    "user:account:read",
    "role:definition:read",
    "org:campus:read",
    "org:department:read"
  ];
  var DEPARTMENT_READ_PERMS = [
    "user:account:read",
    "role:definition:read",
    "org:campus:read",
    "org:department:read"
  ];

  var INSTITUTIONS = [
    {
      id: "inst-1",
      code: "XH",
      name: "星河教育集团",
      type: "training_center",
      typeLabel: "培训机构",
      province: "上海市",
      city: "上海市",
      district: "浦东新区",
      address: "世纪大道 1200 号 星河中心 18F",
      contact: "021-6888 1200",
      founded: "2016-03-01",
      status: "active"
    },
    {
      id: "inst-2",
      code: "MD",
      name: "明德在线学校",
      type: "school",
      typeLabel: "学校",
      province: "北京市",
      city: "北京市",
      district: "海淀区",
      address: "中关村大街 27 号 明德楼",
      contact: "010-8266 9001",
      founded: "2014-09-01",
      status: "active"
    },
    {
      id: "inst-3",
      code: "WL",
      name: "未来职业教育",
      type: "education_brand",
      typeLabel: "教育品牌",
      province: "广东省",
      city: "深圳市",
      district: "南山区",
      address: "科技园南区 未来大厦 9F",
      contact: "0755-8666 2188",
      founded: "2018-06-15",
      status: "active"
    }
  ];

  var CAMPUSES = [
    { id: "campus-1", institutionId: "inst-1", code: "XH-PD", name: "浦东校区", city: "上海市", district: "浦东新区", status: "active" },
    { id: "campus-2", institutionId: "inst-1", code: "XH-XH", name: "徐汇校区", city: "上海市", district: "徐汇区", status: "active" },
    { id: "campus-3", institutionId: "inst-2", code: "MD-HD", name: "海淀校区", city: "北京市", district: "海淀区", status: "active" },
    { id: "campus-4", institutionId: "inst-3", code: "WL-NS", name: "南山校区", city: "深圳市", district: "南山区", status: "active" }
  ];

  var DEPARTMENTS = [
    { id: "dept-1", institutionId: "inst-1", campusId: "campus-1", parentId: null, code: "XH-PD-TEACH", name: "教学部", status: "active" },
    { id: "dept-2", institutionId: "inst-1", campusId: "campus-1", parentId: null, code: "XH-PD-ACAD", name: "教务部", status: "active" },
    { id: "dept-3", institutionId: "inst-1", campusId: "campus-1", parentId: null, code: "XH-PD-SERV", name: "学生服务部", status: "active" },
    { id: "dept-4", institutionId: "inst-1", campusId: "campus-2", parentId: null, code: "XH-XH-SALE", name: "课程销售部", status: "active" },
    { id: "dept-5", institutionId: "inst-1", campusId: "campus-2", parentId: null, code: "XH-XH-OPS", name: "品牌运营部", status: "active" },
    { id: "dept-6", institutionId: "inst-1", campusId: null, parentId: null, code: "XH-GROUP-OPS", name: "集团运营中心", status: "active" },
    { id: "dept-7", institutionId: "inst-2", campusId: "campus-3", parentId: null, code: "MD-HD-RESEARCH", name: "教研中心", status: "active" },
    { id: "dept-8", institutionId: "inst-2", campusId: "campus-3", parentId: null, code: "MD-HD-SERV", name: "学生服务部", status: "active" },
    { id: "dept-9", institutionId: "inst-3", campusId: "campus-4", parentId: null, code: "WL-NS-COURSE", name: "课程运营部", status: "active" },
    { id: "dept-10", institutionId: "inst-3", campusId: "campus-4", parentId: null, code: "WL-NS-BIZ", name: "企业合作部", status: "active" }
  ];

  var INSTITUTION_ROLE_TEMPLATES = [
    {
      code: "institution_admin",
      name: "机构管理员",
      category: "management",
      scopeType: "institution",
      builtIn: true,
      permissionCodes: INSTITUTION_ADMIN_PERMS,
      description: "管理本机构员工、角色、审计；可查看机构下校区与部门。"
    },
    {
      code: "campus_admin",
      name: "校区负责人",
      category: "management",
      scopeType: "campus",
      builtIn: true,
      permissionCodes: CAMPUS_READ_PERMS,
      description: "默认只读本校区用户与角色；创建/修改/停用需由机构管理员授予。"
    },
    {
      code: "department_manager",
      name: "部门负责人",
      category: "management",
      scopeType: "department",
      builtIn: true,
      permissionCodes: DEPARTMENT_READ_PERMS,
      description: "默认只读本部门用户；不授予创建、停用和角色分配。"
    },
    {
      code: "teacher_primary",
      name: "主讲教师",
      category: "teacher",
      scopeType: "self",
      builtIn: true,
      permissionCodes: [],
      description: "V2 仅使用本人自助能力；课程/作业等业务管理权限为预留。"
    },
    {
      code: "academic_advisor",
      name: "教务老师",
      category: "academic",
      scopeType: "self",
      builtIn: true,
      permissionCodes: [],
      description: "V2 仅使用本人自助能力；班次/课次等业务管理权限为预留。"
    },
    {
      code: "sales_consultant",
      name: "课程顾问",
      category: "sales",
      scopeType: "self",
      builtIn: true,
      permissionCodes: [],
      description: "V2 仅使用本人自助能力；咨询/订单等业务管理权限为预留。"
    },
    {
      code: "operations_specialist",
      name: "运营专员",
      category: "operations",
      scopeType: "self",
      builtIn: true,
      permissionCodes: [],
      description: "V2 仅使用本人自助能力；课程/优惠券等业务管理权限为预留。"
    },
    {
      code: "service_specialist",
      name: "客服专员",
      category: "service",
      scopeType: "self",
      builtIn: true,
      permissionCodes: [],
      description: "V2 仅使用本人自助能力；工单/退款等业务管理权限为预留。"
    }
  ];

  var PLATFORM_ROLES = [
    {
      id: "role-platform-admin",
      institutionId: null,
      code: "platform_admin",
      name: "平台管理员",
      category: "platform",
      scopeType: "platform",
      builtIn: true,
      status: "active",
      permissionCodes: ALL_ASSIGNABLE.slice(),
      description: "拥有全部 V2 权限，可跨机构管理平台用户、机构管理员和审计。"
    },
    {
      id: "role-platform-operator",
      institutionId: null,
      code: "platform_operator",
      name: "平台运营",
      category: "platform",
      scopeType: "platform",
      builtIn: true,
      status: "active",
      permissionCodes: PLATFORM_READ.slice(),
      description: "跨机构只读用户、角色、组织与审计；不可创建、修改、停用或分配。"
    }
  ];

  var ROLES = PLATFORM_ROLES.slice();
  INSTITUTIONS.forEach(function (inst) {
    INSTITUTION_ROLE_TEMPLATES.forEach(function (tpl) {
      ROLES.push({
        id: "role-" + inst.id + "-" + tpl.code,
        institutionId: inst.id,
        code: tpl.code,
        name: tpl.name,
        category: tpl.category,
        scopeType: tpl.scopeType,
        builtIn: tpl.builtIn,
        status: "active",
        permissionCodes: tpl.permissionCodes.slice(),
        description: tpl.description
      });
    });
  });
  ROLES.push({
    id: "role-inst-1-class_teacher",
    institutionId: "inst-1",
    code: "class_teacher",
    name: "班主任",
    category: "academic",
    scopeType: "campus",
    builtIn: false,
    status: "active",
    permissionCodes: ["user:account:read", "role:definition:read"],
    description: "机构自定义角色：查看本校区员工与角色，不参与角色分配。"
  });

  var USERS = [
    {
      id: "u-001", nickname: "沈知远", realName: "沈知远", mobile: "13800000001", email: "shen@edu.example",
      gender: "male", birthday: "1988-04-12", userType: "platform", institutionId: null, campusId: null, deptId: null,
      staffNo: null, roles: [{ roleCode: "platform_admin", scopeType: "platform", scopeLabel: "平台全部", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 09:42:18", createdAt: "2025-01-06 10:00:00", avatarColor: "#2dd4bf"
    },
    {
      id: "u-002", nickname: "顾清和", realName: "顾清和", mobile: "13800000002", email: "gu@edu.example",
      gender: "female", birthday: "1992-11-03", userType: "platform", institutionId: null, campusId: null, deptId: null,
      staffNo: null, roles: [{ roleCode: "platform_operator", scopeType: "platform", scopeLabel: "平台全部", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:55:02", createdAt: "2025-03-18 09:30:00", avatarColor: "#38bdf8"
    },
    {
      id: "u-003", nickname: "林岚", realName: "林岚", mobile: "13800000003", email: "linlan@xinghe.edu",
      gender: "female", birthday: "1986-09-18", userType: "staff", institutionId: "inst-1", campusId: null, deptId: null,
      staffNo: "XH0001", roles: [{ roleCode: "institution_admin", scopeType: "institution", scopeLabel: "星河教育集团", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 09:18:44", createdAt: "2025-02-11 10:20:00", avatarColor: "#8b5cf6"
    },
    {
      id: "u-004", nickname: "周启明", realName: "周启明", mobile: "13800000004", email: "zhouqm@xinghe.edu",
      gender: "male", birthday: "1989-06-25", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: null,
      staffNo: "XH0002", roles: [{ roleCode: "campus_admin", scopeType: "campus", scopeLabel: "浦东校区", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:31:09", createdAt: "2025-02-12 09:10:00", avatarColor: "#f59e0b"
    },
    {
      id: "u-005", nickname: "陈曦", realName: "陈曦", mobile: "13800000005", email: "chenxi@xinghe.edu",
      gender: "female", birthday: "1990-01-14", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-1",
      staffNo: "XH0003", roles: [
        { roleCode: "department_manager", scopeType: "department", scopeLabel: "浦东校区 / 教学部", primary: true },
        { roleCode: "class_teacher", scopeType: "campus", scopeLabel: "浦东校区", primary: false }
      ],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 09:05:37", createdAt: "2025-03-02 11:00:00", avatarColor: "#fb7185"
    },
    {
      id: "u-006", nickname: "许安然", realName: "许安然", mobile: "13800000006", email: "xuanran@xinghe.edu",
      gender: "female", birthday: "1995-08-08", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-2",
      staffNo: "XH0006", roles: [{ roleCode: "teacher_primary", scopeType: "self", scopeLabel: "所授课次", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:47:51", createdAt: "2025-04-12 14:30:00", avatarColor: "#22d3ee"
    },
    {
      id: "u-007", nickname: "赵一鸣", realName: "赵一鸣", mobile: "13800000007", email: "zhaoym@xinghe.edu",
      gender: "male", birthday: "1993-03-19", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-2",
      staffNo: "XH0007", roles: [{ roleCode: "academic_advisor", scopeType: "self", scopeLabel: "本机构教务", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 18:22:10", createdAt: "2025-04-20 10:00:00", avatarColor: "#a3e635"
    },
    {
      id: "u-008", nickname: "唐棠", realName: "唐棠", mobile: "13800000008", email: "tangtang@xinghe.edu",
      gender: "female", birthday: "1996-12-02", userType: "staff", institutionId: "inst-1", campusId: "campus-2", deptId: "dept-4",
      staffNo: "XH0008", roles: [{ roleCode: "sales_consultant", scopeType: "self", scopeLabel: "本机构销售", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:12:45", createdAt: "2025-05-08 09:45:00", avatarColor: "#f472b6"
    },
    {
      id: "u-009", nickname: "陆星河", realName: "陆星河", mobile: "13800000009", email: "luxh@xinghe.edu",
      gender: "male", birthday: "1991-07-30", userType: "staff", institutionId: "inst-1", campusId: "campus-2", deptId: "dept-5",
      staffNo: "XH0009", roles: [{ roleCode: "operations_specialist", scopeType: "self", scopeLabel: "本机构运营", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 17:40:22", createdAt: "2025-05-09 10:10:00", avatarColor: "#2dd4bf"
    },
    {
      id: "u-010", nickname: "程远", realName: "程远", mobile: "13800000010", email: "chengyuan@xinghe.edu",
      gender: "male", birthday: "1994-02-17", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-3",
      staffNo: "XH0010", roles: [{ roleCode: "service_specialist", scopeType: "self", scopeLabel: "本机构客服", primary: true }],
      status: "active", membershipStatus: "disabled", lastLoginAt: "2026-12-03 11:02:16", createdAt: "2025-06-01 15:00:00", avatarColor: "#8b5cf6"
    },
    {
      id: "u-011", nickname: "林小满", realName: "林小满", mobile: "13800000011", email: "linxm@xinghe.edu",
      gender: "female", birthday: "1997-05-21", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-1",
      staffNo: "XH0011", roles: [{ roleCode: "class_teacher", scopeType: "campus", scopeLabel: "浦东校区", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 07:58:03", createdAt: "2025-06-18 09:00:00", avatarColor: "#38bdf8"
    },
    {
      id: "u-012", nickname: "沈墨", realName: "沈墨", mobile: "13800000012", email: "shenmo@xinghe.edu",
      gender: "male", birthday: "1992-10-09", userType: "staff", institutionId: "inst-1", campusId: "campus-2", deptId: "dept-4",
      staffNo: "XH0012", roles: [{ roleCode: "teacher_primary", scopeType: "self", scopeLabel: "所授课次", primary: true }],
      status: "disabled", membershipStatus: "active", lastLoginAt: "2026-11-28 16:33:41", createdAt: "2025-07-02 10:30:00", avatarColor: "#f59e0b"
    },
    {
      id: "u-013", nickname: "顾青", realName: "顾青", mobile: "13800000013", email: "guqing@xinghe.edu",
      gender: "female", birthday: "1994-04-26", userType: "staff", institutionId: "inst-1", campusId: "campus-2", deptId: "dept-4",
      staffNo: "XH0013", roles: [{ roleCode: "academic_advisor", scopeType: "self", scopeLabel: "本机构教务", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 15:21:09", createdAt: "2025-07-15 13:40:00", avatarColor: "#fb7185"
    },
    {
      id: "u-014", nickname: "何舟", realName: "何舟", mobile: "13800000014", email: "hezhou@xinghe.edu",
      gender: "male", birthday: "1993-09-11", userType: "staff", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-1",
      staffNo: "XH0014", roles: [{ roleCode: "sales_consultant", scopeType: "self", scopeLabel: "本机构销售", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:05:14", createdAt: "2025-08-01 09:20:00", avatarColor: "#22d3ee"
    },
    {
      id: "u-015", nickname: "江砚", realName: "江砚", mobile: "13800000015", email: "jiangyan@mingde.edu",
      gender: "male", birthday: "1985-12-15", userType: "staff", institutionId: "inst-2", campusId: null, deptId: null,
      staffNo: "MD0001", roles: [{ roleCode: "institution_admin", scopeType: "institution", scopeLabel: "明德在线学校", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:39:30", createdAt: "2025-01-20 10:00:00", avatarColor: "#a3e635"
    },
    {
      id: "u-016", nickname: "温以宁", realName: "温以宁", mobile: "13800000016", email: "wenyining@mingde.edu",
      gender: "female", birthday: "1990-07-07", userType: "staff", institutionId: "inst-2", campusId: "campus-3", deptId: null,
      staffNo: "MD0002", roles: [{ roleCode: "campus_admin", scopeType: "campus", scopeLabel: "海淀校区", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 19:03:11", createdAt: "2025-02-03 09:00:00", avatarColor: "#f472b6"
    },
    {
      id: "u-017", nickname: "沈聿", realName: "沈聿", mobile: "13800000017", email: "shenyu@mingde.edu",
      gender: "male", birthday: "1991-02-28", userType: "staff", institutionId: "inst-2", campusId: "campus-3", deptId: "dept-7",
      staffNo: "MD0003", roles: [{ roleCode: "department_manager", scopeType: "department", scopeLabel: "海淀校区 / 教研中心", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:20:55", createdAt: "2025-02-20 11:00:00", avatarColor: "#2dd4bf"
    },
    {
      id: "u-018", nickname: "秦昭", realName: "秦昭", mobile: "13800000018", email: "qinzhao@mingde.edu",
      gender: "male", birthday: "1995-06-13", userType: "staff", institutionId: "inst-2", campusId: "campus-3", deptId: "dept-7",
      staffNo: "MD0004", roles: [{ roleCode: "teacher_primary", scopeType: "self", scopeLabel: "所授课次", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 14:44:18", createdAt: "2025-03-12 10:00:00", avatarColor: "#8b5cf6"
    },
    {
      id: "u-019", nickname: "白露", realName: "白露", mobile: "13800000019", email: "bailu@mingde.edu",
      gender: "female", birthday: "1996-09-05", userType: "staff", institutionId: "inst-2", campusId: "campus-3", deptId: "dept-8",
      staffNo: "MD0005", roles: [{ roleCode: "operations_specialist", scopeType: "self", scopeLabel: "本机构运营", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 16:10:02", createdAt: "2025-04-01 09:30:00", avatarColor: "#38bdf8"
    },
    {
      id: "u-020", nickname: "韩越", realName: "韩越", mobile: "13800000020", email: "hanyue@weilai.edu",
      gender: "male", birthday: "1987-08-22", userType: "staff", institutionId: "inst-3", campusId: null, deptId: null,
      staffNo: "WL0001", roles: [{ roleCode: "institution_admin", scopeType: "institution", scopeLabel: "未来职业教育", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 08:11:07", createdAt: "2025-01-25 10:00:00", avatarColor: "#f59e0b"
    },
    {
      id: "u-021", nickname: "苏叶", realName: "苏叶", mobile: "13800000021", email: "suye@weilai.edu",
      gender: "female", birthday: "1993-11-30", userType: "staff", institutionId: "inst-3", campusId: "campus-4", deptId: null,
      staffNo: "WL0002", roles: [{ roleCode: "campus_admin", scopeType: "campus", scopeLabel: "南山校区", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 13:25:40", createdAt: "2025-02-14 09:00:00", avatarColor: "#fb7185"
    },
    {
      id: "u-022", nickname: "杜衡", realName: "杜衡", mobile: "13800000022", email: "duheng@weilai.edu",
      gender: "male", birthday: "1994-03-08", userType: "staff", institutionId: "inst-3", campusId: "campus-4", deptId: "dept-9",
      staffNo: "WL0003", roles: [{ roleCode: "teacher_primary", scopeType: "self", scopeLabel: "所授课次", primary: true }],
      status: "active", membershipStatus: "active", lastLoginAt: "2026-12-05 17:02:12", createdAt: "2025-03-05 10:20:00", avatarColor: "#22d3ee"
    },
    {
      id: "u-023", nickname: "苏晚", realName: "苏晚", mobile: "13800000023", email: "suwan@student.example",
      gender: "female", birthday: "2004-06-18", userType: "learner", institutionId: null, campusId: null, deptId: null,
      staffNo: null, roles: [], status: "active", membershipStatus: "active", lastLoginAt: "2026-12-07 09:01:33", createdAt: "2026-01-08 20:10:00", avatarColor: "#a3e635", isLearner: true
    },
    {
      id: "u-024", nickname: "顾星", realName: "顾星", mobile: "13800000024", email: "guxing@student.example",
      gender: "male", birthday: "2003-12-24", userType: "learner", institutionId: null, campusId: null, deptId: null,
      staffNo: null, roles: [], status: "active", membershipStatus: "active", lastLoginAt: "2026-12-06 21:43:08", createdAt: "2026-02-14 19:30:00", avatarColor: "#f472b6", isLearner: true
    }
  ];

  var AUDIT_LOGS = [
    {
      id: "a-1001", action: "USER_CREATED", actionLabel: "创建用户", operator: "林岚", operatorRole: "机构管理员",
      target: "许安然", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-2",
      result: "success", errorCode: null, time: "2026-12-07 09:32:11", requestId: "req_7f2a91c3",
      detail: { "目标用户": "许安然（u-006）", "主岗位": "主讲教师", "数据范围": "浦东校区 / 教务部", "请求 ID": "req_7f2a91c3", "来源 IP": "10.12.4.18" }
    },
    {
      id: "a-1002", action: "USER_ROLE_GRANTED", actionLabel: "分配角色", operator: "林岚", operatorRole: "机构管理员",
      target: "陈曦", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-1",
      result: "success", errorCode: null, time: "2026-12-07 09:26:40", requestId: "req_2c8e10aa",
      detail: { "目标用户": "陈曦（u-005）", "角色集合": "部门负责人（主岗位）、班主任", "数据范围": "浦东校区 / 教学部", "请求 ID": "req_2c8e10aa" }
    },
    {
      id: "a-1003", action: "ROLE_UPDATED", actionLabel: "更新角色", operator: "林岚", operatorRole: "机构管理员",
      target: "班主任", institutionId: "inst-1", campusId: null, deptId: null,
      result: "success", errorCode: null, time: "2026-12-07 09:21:05", requestId: "req_6b7d0f12",
      detail: { "角色": "班主任（class_teacher）", "数据范围": "本校区", "权限点": "查看机构用户、查看机构角色", "请求 ID": "req_6b7d0f12" }
    },
    {
      id: "a-1004", action: "PERMISSION_DENIED", actionLabel: "权限拒绝", operator: "周启明", operatorRole: "校区负责人",
      target: "机构 B 用户列表", institutionId: "inst-1", campusId: "campus-1", deptId: null,
      result: "denied", errorCode: "DATA_SCOPE_DENIED", time: "2026-12-07 09:14:22", requestId: "req_81be2d90",
      detail: { "请求": "GET /api/v1/institutions/inst-2/users", "原因": "目标机构不在范围节点集合内", "错误码": "DATA_SCOPE_DENIED", "请求 ID": "req_81be2d90" }
    },
    {
      id: "a-1005", action: "MEMBERSHIP_DISABLED", actionLabel: "机构任职停用", operator: "林岚", operatorRole: "机构管理员",
      target: "程远", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-3",
      result: "success", errorCode: null, time: "2026-12-07 09:02:48", requestId: "req_3a6c7e44",
      detail: { "目标用户": "程远（u-010）", "影响范围": "仅星河教育集团任职", "说明": "本人自助与其他机构任职不受影响", "请求 ID": "req_3a6c7e44" }
    },
    {
      id: "a-1006", action: "USER_DISABLED", actionLabel: "全局停用账号", operator: "沈知远", operatorRole: "平台管理员",
      target: "沈墨", institutionId: "inst-1", campusId: null, deptId: null,
      result: "success", errorCode: null, time: "2026-12-06 18:44:10", requestId: "req_9d1f4a02",
      detail: { "目标用户": "沈墨（u-012）", "影响范围": "全局账号", "说明": "所有需登录请求将返回 ACCOUNT_DISABLED", "请求 ID": "req_9d1f4a02" }
    },
    {
      id: "a-1007", action: "LAST_ADMIN_PROTECTED", actionLabel: "最后管理员保护", operator: "周启明", operatorRole: "校区负责人",
      target: "林岚", institutionId: "inst-1", campusId: "campus-1", deptId: null,
      result: "denied", errorCode: "LAST_ADMIN_PROTECTED", time: "2026-12-06 18:31:55", requestId: "req_0ee8c511",
      detail: { "请求": "替换机构管理员角色", "原因": "机构至少保留一个启用机构管理员", "错误码": "LAST_ADMIN_PROTECTED", "请求 ID": "req_0ee8c511" }
    },
    {
      id: "a-1008", action: "ROLE_CREATED", actionLabel: "创建角色", operator: "林岚", operatorRole: "机构管理员",
      target: "班主任", institutionId: "inst-1", campusId: null, deptId: null,
      result: "success", errorCode: null, time: "2026-12-06 17:58:03", requestId: "req_4f5a2b17",
      detail: { "角色": "班主任（class_teacher）", "类型": "机构自定义", "数据范围": "本校区", "请求 ID": "req_4f5a2b17" }
    },
    {
      id: "a-1009", action: "USER_UPDATED", actionLabel: "更新用户", operator: "林岚", operatorRole: "机构管理员",
      target: "陈曦", institutionId: "inst-1", campusId: "campus-1", deptId: "dept-1",
      result: "success", errorCode: null, time: "2026-12-06 16:12:37", requestId: "req_a73d90bf",
      detail: { "目标用户": "陈曦（u-005）", "变更": "部门范围绑定节点同步", "请求 ID": "req_a73d90bf" }
    },
    {
      id: "a-1010", action: "USER_CREATED", actionLabel: "创建用户", operator: "江砚", operatorRole: "机构管理员",
      target: "秦昭", institutionId: "inst-2", campusId: "campus-3", deptId: "dept-7",
      result: "success", errorCode: null, time: "2026-12-06 15:40:22", requestId: "req_5c2e8f09",
      detail: { "目标用户": "秦昭（u-018）", "主岗位": "主讲教师", "数据范围": "海淀校区 / 教研中心", "请求 ID": "req_5c2e8f09" }
    },
    {
      id: "a-1011", action: "ROLE_PERMISSIONS_UPDATED", actionLabel: "更新角色权限", operator: "韩越", operatorRole: "机构管理员",
      target: "企业合作角色", institutionId: "inst-3", campusId: "campus-4", deptId: "dept-10",
      result: "success", errorCode: null, time: "2026-12-06 14:05:19", requestId: "req_1b9d4c66",
      detail: { "角色": "企业合作角色", "变更": "新增查看机构用户、查看机构角色", "请求 ID": "req_1b9d4c66" }
    },
    {
      id: "a-1012", action: "PERMISSION_DENIED", actionLabel: "权限拒绝", operator: "苏晚", operatorRole: "学员",
      target: "机构用户列表", institutionId: null, campusId: null, deptId: null,
      result: "denied", errorCode: "PERMISSION_DENIED", time: "2026-12-06 13:22:08", requestId: "req_77aa10de",
      detail: { "请求": "GET /api/v1/institutions/inst-1/users", "原因": "学员没有任何管理权限点", "错误码": "PERMISSION_DENIED", "请求 ID": "req_77aa10de" }
    },
    {
      id: "a-1013", action: "INSTITUTION_CONTEXT_ERROR", actionLabel: "机构上下文错误", operator: "温以宁", operatorRole: "校区负责人",
      target: "审计日志", institutionId: "inst-2", campusId: "campus-3", deptId: null,
      result: "denied", errorCode: "INSTITUTION_CONTEXT_REQUIRED", time: "2026-12-06 11:48:33", requestId: "req_d21c9a70",
      detail: { "请求": "GET /api/v1/audit-logs", "原因": "多机构上下文缺失", "错误码": "INSTITUTION_CONTEXT_REQUIRED", "请求 ID": "req_d21c9a70" }
    },
    {
      id: "a-1014", action: "USER_ROLE_GRANTED", actionLabel: "分配角色", operator: "江砚", operatorRole: "机构管理员",
      target: "沈聿", institutionId: "inst-2", campusId: "campus-3", deptId: "dept-7",
      result: "success", errorCode: null, time: "2026-12-05 17:30:12", requestId: "req_6e4f1b88",
      detail: { "目标用户": "沈聿（u-017）", "角色集合": "部门负责人", "数据范围": "海淀校区 / 教研中心", "请求 ID": "req_6e4f1b88" }
    },
    {
      id: "a-1015", action: "AUDIT_VIEWED", actionLabel: "查看审计", operator: "沈知远", operatorRole: "平台管理员",
      target: "审计日志", institutionId: null, campusId: null, deptId: null,
      result: "success", errorCode: null, time: "2026-12-05 16:02:44", requestId: "req_c8b7e221",
      detail: { "请求": "GET /api/v1/audit-logs", "范围": "全部机构", "请求 ID": "req_c8b7e221" }
    }
  ];

  var PERSONAS = [
    {
      id: "platform_admin", name: "沈知远", title: "平台管理员", scope: "平台全部",
      institutionId: null, campusId: null, deptId: null, permissions: ["*"], avatarColor: "#2dd4bf",
      description: "可跨机构管理平台用户、机构管理员、平台角色与全部审计。"
    },
    {
      id: "platform_operator", name: "顾清和", title: "平台运营", scope: "平台全部（只读）",
      institutionId: null, campusId: null, deptId: null, permissions: PLATFORM_READ.slice(), avatarColor: "#38bdf8",
      description: "跨机构只读用户、角色、组织与审计；没有创建、修改、停用和分配权限。"
    },
    {
      id: "institution_admin", name: "林岚", title: "机构管理员", scope: "星河教育集团",
      institutionId: "inst-1", campusId: null, deptId: null, permissions: INSTITUTION_ADMIN_PERMS.slice(), avatarColor: "#8b5cf6",
      description: "管理星河教育集团的员工、角色与审计；不能访问平台级接口或其他机构。"
    },
    {
      id: "campus_admin", name: "周启明", title: "校区负责人", scope: "浦东校区",
      institutionId: "inst-1", campusId: "campus-1", deptId: null, permissions: CAMPUS_READ_PERMS.slice(), avatarColor: "#f59e0b",
      description: "只读浦东校区用户与角色；创建、修改、停用和角色分配需机构管理员授予。"
    },
    {
      id: "department_manager", name: "陈曦", title: "部门负责人", scope: "浦东校区 / 教学部",
      institutionId: "inst-1", campusId: "campus-1", deptId: "dept-1", permissions: DEPARTMENT_READ_PERMS.slice(), avatarColor: "#fb7185",
      description: "只读教学部用户与角色；不授予创建、停用和角色分配。"
    },
    {
      id: "learner", name: "苏晚", title: "学员", scope: "仅本人",
      institutionId: null, campusId: null, deptId: null, permissions: [], avatarColor: "#a3e635",
      description: "只能访问本人自助能力；任何机构/平台管理接口都返回 403。"
    }
  ];

  var INSTITUTION_MAP = toMap(INSTITUTIONS);
  var CAMPUS_MAP = toMap(CAMPUSES);
  var DEPARTMENT_MAP = toMap(DEPARTMENTS);
  var PERMISSION_MAP = toMap(PERMISSIONS);
  var PERSONA_MAP = toMap(PERSONAS);
  var ROLE_MAP = toMap(ROLES);
  var USER_MAP = toMap(USERS);

  function toMap(list) {
    return list.reduce(function (acc, item) { acc[item.id] = item; return acc; }, {});
  }

  function getRole(institutionId, code) {
    return ROLES.find(function (role) {
      return role.code === code && (role.institutionId || null) === (institutionId || null);
    }) || null;
  }

  function getRoleById(id) {
    return ROLES.find(function (role) { return role.id === id; }) || null;
  }

  function getRoleName(user, roleRef) {
    var role = getRole(user.institutionId, roleRef.roleCode);
    return role ? role.name : roleRef.roleCode;
  }

  function getPrimaryRole(user) {
    if (!user.roles || !user.roles.length) return null;
    return user.roles.find(function (r) { return r.primary; }) || user.roles[0];
  }

  function getInstitution(id) { return INSTITUTION_MAP[id] || null; }
  function getCampus(id) { return CAMPUS_MAP[id] || null; }
  function getDepartment(id) { return DEPARTMENT_MAP[id] || null; }
  function getPermission(code) {
    return PERMISSIONS.find(function (item) { return item.code === code; }) || null;
  }
  function getPersona(id) { return PERSONA_MAP[id] || null; }

  function getInstitutionName(id) {
    var item = getInstitution(id);
    return item ? item.name : "—";
  }

  function getCampusName(id) {
    var item = getCampus(id);
    return item ? item.name : "—";
  }

  function getDepartmentName(id) {
    var item = getDepartment(id);
    return item ? item.name : "—";
  }

  function getRoleLabelForUser(user) {
    if (user.userType === "learner") return "学员";
    var primary = getPrimaryRole(user);
    if (!primary) return "未分配角色";
    return getRoleName(user, primary);
  }

  function getUserStatusKey(user) {
    if (user.status === "disabled") return "disabled";
    if (user.membershipStatus === "disabled") return "membership";
    return "active";
  }

  function getUserStatusLabel(user) {
    var key = getUserStatusKey(user);
    if (key === "disabled") return "账号停用";
    if (key === "membership") return "任职停用";
    return "启用";
  }

  function visibleUsers(persona) {
    if (!persona) return [];
    if (persona.id === "platform_admin" || persona.id === "platform_operator") return USERS.slice();
    if (persona.id === "learner") return [];
    return USERS.filter(function (user) {
      if (user.institutionId !== persona.institutionId) return false;
      if (persona.deptId) return user.deptId === persona.deptId;
      if (persona.campusId) return user.campusId === persona.campusId;
      return true;
    });
  }

  function visibleRoles(persona) {
    if (!persona) return [];
    if (persona.id === "platform_admin" || persona.id === "platform_operator") return ROLES.slice();
    if (persona.id === "learner") return [];
    return ROLES.filter(function (role) { return role.institutionId === persona.institutionId; });
  }

  function visibleAudit(persona) {
    if (!persona) return [];
    if (persona.id === "platform_admin" || persona.id === "platform_operator") return AUDIT_LOGS.slice();
    if (persona.id === "learner") return [];
    return AUDIT_LOGS.filter(function (log) {
      if (log.institutionId !== persona.institutionId) return false;
      if (persona.deptId) return log.deptId === persona.deptId;
      if (persona.campusId) return log.campusId === persona.campusId;
      return true;
    });
  }

  function visibleInstitutions(persona) {
    if (!persona) return [];
    if (persona.id === "platform_admin" || persona.id === "platform_operator") return INSTITUTIONS.slice();
    if (persona.id === "learner") return [];
    return INSTITUTIONS.filter(function (inst) { return inst.id === persona.institutionId; });
  }

  function canSeeSensitive(persona) {
    if (!persona) return false;
    return persona.permissions.indexOf("*") >= 0 || persona.permissions.indexOf("user:sensitive:read") >= 0;
  }

  USERS.forEach(function (user) {
    user.primaryRoleLabel = getRoleLabelForUser(user);
    user.statusKey = getUserStatusKey(user);
    user.statusLabel = getUserStatusLabel(user);
  });

  ROLES.forEach(function (role) {
    role.userCount = USERS.filter(function (user) {
      var sameScope = role.institutionId
        ? user.institutionId === role.institutionId
        : user.userType === "platform";
      if (!sameScope) return false;
      return (user.roles || []).some(function (ref) { return ref.roleCode === role.code; });
    }).length;
  });

  window.MOCK = {
    SCOPE_LABELS: SCOPE_LABELS,
    PERMISSIONS: PERMISSIONS,
    INSTITUTIONS: INSTITUTIONS,
    CAMPUSES: CAMPUSES,
    DEPARTMENTS: DEPARTMENTS,
    ROLES: ROLES,
    USERS: USERS,
    AUDIT_LOGS: AUDIT_LOGS,
    PERSONAS: PERSONAS,
    getRole: getRole,
    getRoleById: getRoleById,
    getRoleName: getRoleName,
    getPrimaryRole: getPrimaryRole,
    getInstitution: getInstitution,
    getCampus: getCampus,
    getDepartment: getDepartment,
    getPermission: getPermission,
    getPersona: getPersona,
    getInstitutionName: getInstitutionName,
    getCampusName: getCampusName,
    getDepartmentName: getDepartmentName,
    getRoleLabelForUser: getRoleLabelForUser,
    getUserStatusKey: getUserStatusKey,
    getUserStatusLabel: getUserStatusLabel,
    visibleUsers: visibleUsers,
    visibleRoles: visibleRoles,
    visibleAudit: visibleAudit,
    visibleInstitutions: visibleInstitutions,
    canSeeSensitive: canSeeSensitive
  };
})();
