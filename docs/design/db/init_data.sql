-- ============================================================
-- EduAuth Data Platform - SQLite MVP seed data
-- Scope: V2 permission center demo data (institutions, org,
-- users, roles, permissions, user-role bindings, audit logs)
-- Run after script.sql.
-- ============================================================

PRAGMA foreign_keys = ON;
BEGIN;

-- ------------------------------------------------------------
-- 1. Foundation dimensions required by user/student profiles
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "dim_learner_identity" (id, identity_code, identity_name, sort_no, yn, created_at, updated_at) VALUES
  (1, 'in_school_student', '在校生', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 'working_professional', '职场人', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 'job_seeker', '求职者', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, 'freelancer', '自由职业者', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

INSERT OR IGNORE INTO "dim_learning_goal" (id, goal_code, goal_name, sort_no, yn, created_at, updated_at) VALUES
  (1, 'score_improvement', '提分提升', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 'school_sync', '校内同步', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 'exam_preparation', '升学备考', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, 'postgraduate_exam', '考研备考', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (5, 'certificate_exam', '考证取证', 50, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (6, 'skill_improvement', '技能提升', 60, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (7, 'job_hunting', '求职上岸', 70, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (8, 'promotion', '岗位晋升', 80, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (9, 'career_switch', '转岗转行', 90, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (10, 'interest_learning', '兴趣学习', 100, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (11, 'other', '其他', 110, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

INSERT OR IGNORE INTO "dim_education_level" (id, level_code, level_name, sort_no, yn, created_at, updated_at) VALUES
  (1, 'junior_or_below', '初中及以下', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 'senior_high', '高中', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 'junior_college', '专科', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, 'bachelor', '本科', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (5, 'master', '硕士', 50, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (6, 'doctor', '博士', 60, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

INSERT OR IGNORE INTO "dim_grade" (id, parent_id, grade_code, grade_name, grade_type, sort_no, yn, created_at, updated_at) VALUES
  (1, NULL, 'primary', '小学', 'stage', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, NULL, 'junior_middle', '初中', 'stage', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, NULL, 'senior_high', '高中', 'stage', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, NULL, 'undergraduate', '本科', 'stage', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (101, 1, 'primary_1', '小学一年级', 'grade', 110, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (102, 1, 'primary_2', '小学二年级', 'grade', 120, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (103, 1, 'primary_3', '小学三年级', 'grade', 130, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (104, 1, 'primary_4', '小学四年级', 'grade', 140, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (105, 1, 'primary_5', '小学五年级', 'grade', 150, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (106, 1, 'primary_6', '小学六年级', 'grade', 160, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (201, 2, 'junior_1', '初中一年级', 'grade', 210, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (202, 2, 'junior_2', '初中二年级', 'grade', 220, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (203, 2, 'junior_3', '初中三年级', 'grade', 230, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (301, 3, 'senior_1', '高中一年级', 'grade', 310, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (302, 3, 'senior_2', '高中二年级', 'grade', 320, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (303, 3, 'senior_3', '高中三年级', 'grade', 330, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (401, 4, 'undergraduate_1', '本科一年级', 'grade', 410, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (402, 4, 'undergraduate_2', '本科二年级', 'grade', 420, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (403, 4, 'undergraduate_3', '本科三年级', 'grade', 430, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (404, 4, 'undergraduate_4', '本科四年级', 'grade', 440, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

-- ------------------------------------------------------------
-- 2. Organizations
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "org_institution" (id, institution_code, institution_name, institution_type, province, city, district, address, yn, created_at, updated_at) VALUES
  (1, 'XH', '星河教育集团', 'training_center', '上海市', '上海市', '浦东新区', '世纪大道 1200 号 星河中心 18F', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 'MD', '明德在线学校', 'school', '北京市', '北京市', '海淀区', '中关村大街 27 号 明德楼', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 'WL', '未来职业教育', 'education_brand', '广东省', '深圳市', '南山区', '科技园南区 未来大厦 9F', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

INSERT OR IGNORE INTO "org_campus" (id, institution_id, campus_code, campus_name, province, city, district, address, yn, created_at, updated_at) VALUES
  (1, 1, 'XH-PD', '浦东校区', '上海市', '上海市', '浦东新区', '世纪大道 1200 号', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 1, 'XH-XH', '徐汇校区', '上海市', '上海市', '徐汇区', '漕溪北路 398 号', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 2, 'MD-HD', '海淀校区', '北京市', '北京市', '海淀区', '中关村大街 27 号', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, 3, 'WL-NS', '南山校区', '广东省', '深圳市', '南山区', '科苑南路 2666 号', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

INSERT OR IGNORE INTO "org_department" (id, institution_id, campus_id, parent_id, dept_code, dept_name, sort_no, yn, created_at, updated_at) VALUES
  (1, 1, 1, NULL, 'XH-PD-TEACH', '教学部', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 1, 1, NULL, 'XH-PD-ACAD', '教务部', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 1, 1, NULL, 'XH-PD-SERV', '学生服务部', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, 1, 2, NULL, 'XH-XH-SALE', '课程销售部', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (5, 1, 2, NULL, 'XH-XH-OPS', '品牌运营部', 50, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (6, 1, NULL, NULL, 'XH-GROUP-OPS', '集团运营中心', 60, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (7, 2, 3, NULL, 'MD-HD-RESEARCH', '教研中心', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (8, 2, 3, NULL, 'MD-HD-SERV', '学生服务部', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (9, 3, 4, NULL, 'WL-NS-COURSE', '课程运营部', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (10, 3, 4, NULL, 'WL-NS-BIZ', '企业合作部', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

-- ------------------------------------------------------------
-- 3. V2 permission catalog
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "sys_permission" (id, permission_code, permission_name, domain, resource, action, risk_level, assignable, description, yn, created_at, updated_at) VALUES
  (1, 'platform:institution:read', '查看机构', 'platform', 'institution', 'read', 'normal', 1, '查看机构列表与详情。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 'platform:user:read', '查看平台用户', 'platform', 'user', 'read', 'normal', 1, '查看平台运营与机构管理员账号。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (3, 'platform:user:create', '创建平台用户', 'platform', 'user', 'create', 'sensitive', 1, '创建平台运营或任命机构管理员。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (4, 'platform:user:update', '修改平台用户', 'platform', 'user', 'update', 'sensitive', 1, '修改平台用户基础信息。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (5, 'platform:user:disable', '全局停用平台用户', 'platform', 'user', 'disable', 'sensitive', 1, '全局停用或启用平台账号。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (6, 'platform:role:read', '查看平台角色', 'platform', 'role', 'read', 'normal', 1, '查看平台内置角色与权限摘要。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (7, 'platform:role:assign', '分配平台角色', 'platform', 'role', 'assign', 'sensitive', 1, '整体替换平台用户的平台角色。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (8, 'user:account:read', '查看机构用户', 'user', 'account', 'read', 'normal', 1, '查看授权范围内的员工信息。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (9, 'user:account:create', '创建机构用户', 'user', 'account', 'create', 'sensitive', 1, '在授权范围内创建机构员工并分配角色。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (10, 'user:account:update', '修改机构用户', 'user', 'account', 'update', 'sensitive', 1, '修改员工基础信息、校区与部门。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (11, 'user:account:disable', '机构任职停用', 'user', 'account', 'disable', 'sensitive', 1, '停用员工在本机构的任职。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (12, 'user:role:assign', '分配机构角色', 'user', 'role', 'assign', 'sensitive', 1, '整体替换员工在本机构的角色集合。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (13, 'user:sensitive:read', '查看敏感信息', 'user', 'sensitive', 'read', 'sensitive', 1, '查看完整手机号与邮箱。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (14, 'role:definition:read', '查看机构角色', 'role', 'definition', 'read', 'normal', 1, '查看本机构内置和自定义角色。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (15, 'role:definition:manage', '管理角色与权限', 'role', 'definition', 'manage', 'sensitive', 1, '创建、修改、停用、软删除角色并设置权限点。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (16, 'permission:catalog:read', '查看权限目录', 'permission', 'catalog', 'read', 'normal', 1, '查看可分配权限点目录。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (17, 'org:campus:read', '查看校区', 'org', 'campus', 'read', 'normal', 1, '查看机构下校区。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (18, 'org:department:read', '查看部门', 'org', 'department', 'read', 'normal', 1, '查看机构下部门。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (19, 'audit:log:read', '查看审计日志', 'audit', 'log', 'read', 'sensitive', 1, '按数据范围查询审计事件。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (20, 'platform:institution:manage', '管理机构', 'platform', 'institution', 'manage', 'sensitive', 0, '预留：V2 不提供机构 CRUD。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (21, 'org:campus:manage', '管理校区', 'org', 'campus', 'manage', 'sensitive', 0, '预留：V2 不提供校区 CRUD。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (22, 'org:department:manage', '管理部门', 'org', 'department', 'manage', 'sensitive', 0, '预留：V2 不提供部门 CRUD。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (23, 'course:series:manage', '管理课程系列', 'course', 'series', 'manage', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (24, 'course:cohort:manage', '管理班次', 'course', 'cohort', 'manage', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (25, 'course:session:manage', '管理课次', 'course', 'session', 'manage', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (26, 'order:order:read', '查看订单', 'order', 'order', 'read', 'normal', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (27, 'order:order:manage', '管理订单', 'order', 'order', 'manage', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (28, 'refund:request:approve', '审批退款', 'refund', 'request', 'approve', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (29, 'ticket:ticket:handle', '处理工单', 'ticket', 'ticket', 'handle', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (30, 'study:progress:read', '查看学习进度', 'study', 'progress', 'read', 'normal', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (31, 'coupon:coupon:manage', '管理优惠券', 'coupon', 'coupon', 'manage', 'sensitive', 0, '预留：业务管理接口不在本期。', 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

-- ------------------------------------------------------------
-- 4. Platform roles and role permissions
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "sys_platform_role" (id, role_code, role_name, description, built_in, yn, created_at, updated_at) VALUES
  (1, 'platform_admin', '平台管理员', '拥有全部 V2 权限，可跨机构管理。', 1, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, 'platform_operator', '平台运营', '跨机构只读用户、角色、组织与审计。', 1, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

INSERT OR IGNORE INTO "sys_platform_role_permission" (role_id, permission_id, yn, created_at) VALUES
  (1, 1, 1, '2025-01-01 00:00:00'), (1, 2, 1, '2025-01-01 00:00:00'), (1, 3, 1, '2025-01-01 00:00:00'),
  (1, 4, 1, '2025-01-01 00:00:00'), (1, 5, 1, '2025-01-01 00:00:00'), (1, 6, 1, '2025-01-01 00:00:00'),
  (1, 7, 1, '2025-01-01 00:00:00'), (1, 8, 1, '2025-01-01 00:00:00'), (1, 9, 1, '2025-01-01 00:00:00'),
  (1, 10, 1, '2025-01-01 00:00:00'), (1, 11, 1, '2025-01-01 00:00:00'), (1, 12, 1, '2025-01-01 00:00:00'),
  (1, 13, 1, '2025-01-01 00:00:00'), (1, 14, 1, '2025-01-01 00:00:00'), (1, 15, 1, '2025-01-01 00:00:00'),
  (1, 16, 1, '2025-01-01 00:00:00'), (1, 17, 1, '2025-01-01 00:00:00'), (1, 18, 1, '2025-01-01 00:00:00'),
  (1, 19, 1, '2025-01-01 00:00:00'),
  (2, 1, 1, '2025-01-01 00:00:00'), (2, 2, 1, '2025-01-01 00:00:00'), (2, 6, 1, '2025-01-01 00:00:00'),
  (2, 8, 1, '2025-01-01 00:00:00'), (2, 14, 1, '2025-01-01 00:00:00'), (2, 16, 1, '2025-01-01 00:00:00'),
  (2, 17, 1, '2025-01-01 00:00:00'), (2, 18, 1, '2025-01-01 00:00:00'), (2, 19, 1, '2025-01-01 00:00:00');

-- ------------------------------------------------------------
-- 5. Institution roles
-- IDs: inst-1 101..109, inst-2 201..208, inst-3 301..308
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "org_staff_role" (id, institution_id, role_code, role_name, role_category, data_scope_type, built_in, description, sort_no, yn, created_at, updated_at) VALUES
  (101, 1, 'institution_admin', '机构管理员', 'management', 'institution', 1, '管理本机构员工、角色与审计。', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (102, 1, 'campus_admin', '校区负责人', 'management', 'campus', 1, '默认只读本校区用户与角色。', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (103, 1, 'department_manager', '部门负责人', 'management', 'department', 1, '默认只读本部门用户。', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (104, 1, 'teacher_primary', '主讲教师', 'teacher', 'self', 1, 'V2 仅使用本人自助能力。', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (105, 1, 'academic_advisor', '教务老师', 'academic', 'self', 1, 'V2 仅使用本人自助能力。', 50, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (106, 1, 'sales_consultant', '课程顾问', 'sales', 'self', 1, 'V2 仅使用本人自助能力。', 60, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (107, 1, 'operations_specialist', '运营专员', 'operations', 'self', 1, 'V2 仅使用本人自助能力。', 70, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (108, 1, 'service_specialist', '客服专员', 'service', 'self', 1, 'V2 仅使用本人自助能力。', 80, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (109, 1, 'class_teacher', '班主任', 'academic', 'campus', 0, '机构自定义角色：查看本校区员工与角色。', 90, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (201, 2, 'institution_admin', '机构管理员', 'management', 'institution', 1, '管理本机构员工、角色与审计。', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (202, 2, 'campus_admin', '校区负责人', 'management', 'campus', 1, '默认只读本校区用户与角色。', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (203, 2, 'department_manager', '部门负责人', 'management', 'department', 1, '默认只读本部门用户。', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (204, 2, 'teacher_primary', '主讲教师', 'teacher', 'self', 1, 'V2 仅使用本人自助能力。', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (205, 2, 'academic_advisor', '教务老师', 'academic', 'self', 1, 'V2 仅使用本人自助能力。', 50, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (206, 2, 'sales_consultant', '课程顾问', 'sales', 'self', 1, 'V2 仅使用本人自助能力。', 60, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (207, 2, 'operations_specialist', '运营专员', 'operations', 'self', 1, 'V2 仅使用本人自助能力。', 70, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (208, 2, 'service_specialist', '客服专员', 'service', 'self', 1, 'V2 仅使用本人自助能力。', 80, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (301, 3, 'institution_admin', '机构管理员', 'management', 'institution', 1, '管理本机构员工、角色与审计。', 10, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (302, 3, 'campus_admin', '校区负责人', 'management', 'campus', 1, '默认只读本校区用户与角色。', 20, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (303, 3, 'department_manager', '部门负责人', 'management', 'department', 1, '默认只读本部门用户。', 30, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (304, 3, 'teacher_primary', '主讲教师', 'teacher', 'self', 1, 'V2 仅使用本人自助能力。', 40, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (305, 3, 'academic_advisor', '教务老师', 'academic', 'self', 1, 'V2 仅使用本人自助能力。', 50, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (306, 3, 'sales_consultant', '课程顾问', 'sales', 'self', 1, 'V2 仅使用本人自助能力。', 60, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (307, 3, 'operations_specialist', '运营专员', 'operations', 'self', 1, 'V2 仅使用本人自助能力。', 70, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (308, 3, 'service_specialist', '客服专员', 'service', 'self', 1, 'V2 仅使用本人自助能力。', 80, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00');

-- Institution role -> permission mappings
-- institution_admin: 8,9,10,11,12,13,14,15,16,17,18,19
-- campus_admin / department_manager: 8,14,17,18
-- class_teacher: 8,14
INSERT OR IGNORE INTO "org_role_permission" (role_id, permission_id, yn, created_at, updated_at)
SELECT role_id, permission_id, 1, '2025-01-01 00:00:00', '2025-01-01 00:00:00'
FROM (
  SELECT 101 AS role_id, 8 AS permission_id UNION ALL SELECT 101, 9 UNION ALL SELECT 101, 10 UNION ALL SELECT 101, 11
  UNION ALL SELECT 101, 12 UNION ALL SELECT 101, 13 UNION ALL SELECT 101, 14 UNION ALL SELECT 101, 15
  UNION ALL SELECT 101, 16 UNION ALL SELECT 101, 17 UNION ALL SELECT 101, 18 UNION ALL SELECT 101, 19
  UNION ALL SELECT 201, 8 UNION ALL SELECT 201, 9 UNION ALL SELECT 201, 10 UNION ALL SELECT 201, 11
  UNION ALL SELECT 201, 12 UNION ALL SELECT 201, 13 UNION ALL SELECT 201, 14 UNION ALL SELECT 201, 15
  UNION ALL SELECT 201, 16 UNION ALL SELECT 201, 17 UNION ALL SELECT 201, 18 UNION ALL SELECT 201, 19
  UNION ALL SELECT 301, 8 UNION ALL SELECT 301, 9 UNION ALL SELECT 301, 10 UNION ALL SELECT 301, 11
  UNION ALL SELECT 301, 12 UNION ALL SELECT 301, 13 UNION ALL SELECT 301, 14 UNION ALL SELECT 301, 15
  UNION ALL SELECT 301, 16 UNION ALL SELECT 301, 17 UNION ALL SELECT 301, 18 UNION ALL SELECT 301, 19
  UNION ALL SELECT 102, 8 UNION ALL SELECT 102, 14 UNION ALL SELECT 102, 17 UNION ALL SELECT 102, 18
  UNION ALL SELECT 202, 8 UNION ALL SELECT 202, 14 UNION ALL SELECT 202, 17 UNION ALL SELECT 202, 18
  UNION ALL SELECT 302, 8 UNION ALL SELECT 302, 14 UNION ALL SELECT 302, 17 UNION ALL SELECT 302, 18
  UNION ALL SELECT 103, 8 UNION ALL SELECT 103, 14 UNION ALL SELECT 103, 17 UNION ALL SELECT 103, 18
  UNION ALL SELECT 203, 8 UNION ALL SELECT 203, 14 UNION ALL SELECT 203, 17 UNION ALL SELECT 203, 18
  UNION ALL SELECT 303, 8 UNION ALL SELECT 303, 14 UNION ALL SELECT 303, 17 UNION ALL SELECT 303, 18
  UNION ALL SELECT 109, 8 UNION ALL SELECT 109, 14
);

-- ------------------------------------------------------------
-- 6. Users
-- IDs: u-001..u-015 -> 1..15
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "sys_user" (id, nickname, real_name, mobile, email, gender, avatar_url, birthday, yn, last_login_at, created_at, updated_at) VALUES
  (1, '沈知远', '沈知远', '13800000001', 'shen@edu.example', 'male', NULL, '1988-04-12', 1, '2026-12-07 09:42:18', '2025-01-06 10:00:00', '2025-01-06 10:00:00'),
  (2, '顾清和', '顾清和', '13800000002', 'gu@edu.example', 'female', NULL, '1992-11-03', 1, '2026-12-07 08:55:02', '2025-03-18 09:30:00', '2025-03-18 09:30:00'),
  (3, '林岚', '林岚', '13800000003', 'linlan@xinghe.edu', 'female', NULL, '1986-09-18', 1, '2026-12-07 09:18:44', '2025-02-11 10:20:00', '2025-02-11 10:20:00'),
  (4, '周启明', '周启明', '13800000004', 'zhouqm@xinghe.edu', 'male', NULL, '1989-06-25', 1, '2026-12-07 08:31:09', '2025-02-12 09:10:00', '2025-02-12 09:10:00'),
  (5, '陈曦', '陈曦', '13800000005', 'chenxi@xinghe.edu', 'female', NULL, '1990-01-14', 1, '2026-12-07 09:05:37', '2025-03-02 11:00:00', '2025-03-02 11:00:00'),
  (6, '许安然', '许安然', '13800000006', 'xuanran@xinghe.edu', 'female', NULL, '1995-08-08', 1, '2026-12-07 08:47:51', '2025-04-12 14:30:00', '2025-04-12 14:30:00'),
  (7, '赵一鸣', '赵一鸣', '13800000007', 'zhaoym@xinghe.edu', 'male', NULL, '1993-03-19', 1, '2026-12-06 18:22:10', '2025-04-20 10:00:00', '2025-04-20 10:00:00'),
  (8, '唐棠', '唐棠', '13800000008', 'tangtang@xinghe.edu', 'female', NULL, '1996-12-02', 1, '2026-12-07 08:12:45', '2025-05-08 09:45:00', '2025-05-08 09:45:00'),
  (9, '陆星河', '陆星河', '13800000009', 'luxh@xinghe.edu', 'male', NULL, '1991-07-30', 1, '2026-12-06 17:40:22', '2025-05-09 10:10:00', '2025-05-09 10:10:00'),
  (10, '程远', '程远', '13800000010', 'chengyuan@xinghe.edu', 'male', NULL, '1994-02-17', 1, '2026-12-03 11:02:16', '2025-06-01 15:00:00', '2025-06-01 15:00:00'),
  (11, '林小满', '林小满', '13800000011', 'linxm@xinghe.edu', 'female', NULL, '1997-05-21', 1, '2026-12-07 07:58:03', '2025-06-18 09:00:00', '2025-06-18 09:00:00'),
  (12, '江砚', '江砚', '13800000012', 'jiangyan@mingde.edu', 'male', NULL, '1985-12-15', 1, '2026-12-07 08:39:30', '2025-01-20 10:00:00', '2025-01-20 10:00:00'),
  (13, '韩越', '韩越', '13800000013', 'hanyue@weilai.edu', 'male', NULL, '1987-08-22', 1, '2026-12-07 08:11:07', '2025-01-25 10:00:00', '2025-01-25 10:00:00'),
  (14, '苏晚', '苏晚', '13800000014', 'suwan@student.example', 'female', NULL, '2004-06-18', 1, '2026-12-07 09:01:33', '2026-01-08 20:10:00', '2026-01-08 20:10:00'),
  (15, '沈墨', '沈墨', '13800000015', 'shenmo@xinghe.edu', 'male', NULL, '1992-10-09', 0, '2026-11-28 16:33:41', '2025-07-02 10:30:00', '2025-07-02 10:30:00');

-- ------------------------------------------------------------
-- 7. Staff and student profiles
-- staff_profile IDs: 1..12
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "staff_profile" (id, user_id, institution_id, campus_id, dept_id, staff_no, staff_role_id, teacher_intro, yn, created_at, updated_at) VALUES
  (1, 3, 1, NULL, NULL, 'XH0001', 101, NULL, 1, '2025-02-11 10:20:00', '2025-02-11 10:20:00'),
  (2, 4, 1, 1, NULL, 'XH0002', 102, NULL, 1, '2025-02-12 09:10:00', '2025-02-12 09:10:00'),
  (3, 5, 1, 1, 1, 'XH0003', 103, NULL, 1, '2025-03-02 11:00:00', '2025-03-02 11:00:00'),
  (4, 6, 1, 1, 2, 'XH0006', 104, '专注在线教育课程交付。', 1, '2025-04-12 14:30:00', '2025-04-12 14:30:00'),
  (5, 7, 1, 1, 2, 'XH0007', 105, NULL, 1, '2025-04-20 10:00:00', '2025-04-20 10:00:00'),
  (6, 8, 1, 2, 4, 'XH0008', 106, NULL, 1, '2025-05-08 09:45:00', '2025-05-08 09:45:00'),
  (7, 9, 1, 2, 5, 'XH0009', 107, NULL, 1, '2025-05-09 10:10:00', '2025-05-09 10:10:00'),
  (8, 10, 1, 1, 3, 'XH0010', 108, NULL, 0, '2025-06-01 15:00:00', '2025-06-01 15:00:00'),
  (9, 11, 1, 1, 1, 'XH0011', 109, NULL, 1, '2025-06-18 09:00:00', '2025-06-18 09:00:00'),
  (10, 12, 2, NULL, NULL, 'MD0001', 201, NULL, 1, '2025-01-20 10:00:00', '2025-01-20 10:00:00'),
  (11, 13, 3, NULL, NULL, 'WL0001', 301, NULL, 1, '2025-01-25 10:00:00', '2025-01-25 10:00:00'),
  (12, 15, 1, 2, 4, 'XH0015', 104, '专注在线教育课程交付。', 1, '2025-07-02 10:30:00', '2025-07-02 10:30:00');

INSERT OR IGNORE INTO "student_profile" (id, user_id, learner_identity_id, learning_goal_id, education_level_id, grade_id, school_name, entrance_year, industry_name, job_role_name, career_stage, years_of_experience, profile_note, yn, created_at, updated_at) VALUES
  (1, 14, 1, 3, NULL, 302, '上海市实验中学', 2022, NULL, NULL, NULL, NULL, '目标冲刺重点高中', 1, '2026-01-08 20:10:00', '2026-01-08 20:10:00');

-- ------------------------------------------------------------
-- 8. Managers
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "org_institution_manager" (institution_id, staff_id, yn, created_at, updated_at) VALUES
  (1, 1, 1, '2025-02-11 10:20:00', '2025-02-11 10:20:00'),
  (2, 10, 1, '2025-01-20 10:00:00', '2025-01-20 10:00:00'),
  (3, 11, 1, '2025-01-25 10:00:00', '2025-01-25 10:00:00');

INSERT OR IGNORE INTO "org_campus_manager" (campus_id, staff_id, yn, created_at, updated_at) VALUES
  (1, 2, 1, '2025-02-12 09:10:00', '2025-02-12 09:10:00');

INSERT OR IGNORE INTO "org_department_manager" (department_id, staff_id, yn, created_at, updated_at) VALUES
  (1, 3, 1, '2025-03-02 11:00:00', '2025-03-02 11:00:00');

-- ------------------------------------------------------------
-- 9. User-role bindings
-- role_type=platform -> sys_platform_role.id; institution -> org_staff_role.id
-- scope_node_id: platform/self=0, institution/campus/department=对应 ID
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "sys_user_role" (user_id, role_type, role_id, institution_id, scope_node_type, scope_node_id, yn, granted_by, granted_at, created_at, updated_at) VALUES
  (1, 'platform', 1, NULL, 'platform', 0, 1, 1, '2025-01-06 10:00:00', '2025-01-06 10:00:00', '2025-01-06 10:00:00'),
  (2, 'platform', 2, NULL, 'platform', 0, 1, 1, '2025-03-18 09:30:00', '2025-03-18 09:30:00', '2025-03-18 09:30:00'),
  (3, 'institution', 101, 1, 'institution', 1, 1, 1, '2025-02-11 10:20:00', '2025-02-11 10:20:00', '2025-02-11 10:20:00'),
  (4, 'institution', 102, 1, 'campus', 1, 1, 3, '2025-02-12 09:10:00', '2025-02-12 09:10:00', '2025-02-12 09:10:00'),
  (5, 'institution', 103, 1, 'department', 1, 1, 3, '2025-03-02 11:00:00', '2025-03-02 11:00:00', '2025-03-02 11:00:00'),
  (5, 'institution', 109, 1, 'campus', 1, 1, 3, '2025-03-02 11:00:00', '2025-03-02 11:00:00', '2025-03-02 11:00:00'),
  (6, 'institution', 104, 1, 'self', 0, 1, 3, '2025-04-12 14:30:00', '2025-04-12 14:30:00', '2025-04-12 14:30:00'),
  (7, 'institution', 105, 1, 'self', 0, 1, 3, '2025-04-20 10:00:00', '2025-04-20 10:00:00', '2025-04-20 10:00:00'),
  (8, 'institution', 106, 1, 'self', 0, 1, 3, '2025-05-08 09:45:00', '2025-05-08 09:45:00', '2025-05-08 09:45:00'),
  (9, 'institution', 107, 1, 'self', 0, 1, 3, '2025-05-09 10:10:00', '2025-05-09 10:10:00', '2025-05-09 10:10:00'),
  (10, 'institution', 108, 1, 'self', 0, 0, 3, '2025-06-01 15:00:00', '2025-06-01 15:00:00', '2025-06-01 15:00:00'),
  (11, 'institution', 109, 1, 'campus', 1, 1, 3, '2025-06-18 09:00:00', '2025-06-18 09:00:00', '2025-06-18 09:00:00'),
  (12, 'institution', 201, 2, 'institution', 2, 1, 1, '2025-01-20 10:00:00', '2025-01-20 10:00:00', '2025-01-20 10:00:00'),
  (13, 'institution', 301, 3, 'institution', 3, 1, 1, '2025-01-25 10:00:00', '2025-01-25 10:00:00', '2025-01-25 10:00:00'),
  (15, 'institution', 104, 1, 'self', 0, 1, 3, '2025-07-02 10:30:00', '2025-07-02 10:30:00', '2025-07-02 10:30:00');

-- ------------------------------------------------------------
-- 10. Audit logs
-- ------------------------------------------------------------

INSERT OR IGNORE INTO "sys_audit_log" (id, occurred_at, operator_user_id, action, resource_type, resource_id, institution_id, campus_id, dept_id, target_user_id, result, error_code, request_id, ip, user_agent, detail_json, created_at) VALUES
  (1, '2026-12-07 09:32:11', 3, 'USER_CREATED', 'user', 6, 1, 1, 2, 6, 'success', NULL, 'req_7f2a91c3', NULL, NULL, '{"目标用户":"许安然（u-006）","主岗位":"主讲教师","数据范围":"浦东校区 / 教务部"}', '2026-12-07 09:32:11'),
  (2, '2026-12-07 09:26:40', 3, 'USER_ROLE_GRANTED', 'user', 5, 1, 1, 1, 5, 'success', NULL, 'req_2c8e10aa', NULL, NULL, '{"目标用户":"陈曦（u-005）","角色集合":"部门负责人（主岗位）、班主任"}', '2026-12-07 09:26:40'),
  (3, '2026-12-07 09:21:05', 3, 'ROLE_UPDATED', 'role', 109, 1, NULL, NULL, NULL, 'success', NULL, 'req_6b7d0f12', NULL, NULL, '{"角色":"班主任（class_teacher）","数据范围":"本校区"}', '2026-12-07 09:21:05'),
  (4, '2026-12-07 09:14:22', 4, 'PERMISSION_DENIED', 'institution', 2, 1, 1, NULL, NULL, 'denied', 'DATA_SCOPE_DENIED', 'req_81be2d90', NULL, NULL, '{"请求":"GET /api/v1/institutions/2/users","原因":"目标机构不在范围节点集合内"}', '2026-12-07 09:14:22'),
  (5, '2026-12-07 09:02:48', 3, 'MEMBERSHIP_DISABLED', 'user', 10, 1, 1, 3, 10, 'success', NULL, 'req_3a6c7e44', NULL, NULL, '{"目标用户":"程远（u-010）","影响范围":"仅星河教育集团任职"}', '2026-12-07 09:02:48'),
  (6, '2026-12-06 18:44:10', 1, 'USER_DISABLED', 'user', 15, 1, NULL, NULL, 15, 'success', NULL, 'req_9d1f4a02', NULL, NULL, '{"目标用户":"沈墨（u-015）","影响范围":"全局账号"}', '2026-12-06 18:44:10'),
  (7, '2026-12-06 18:31:55', 4, 'LAST_ADMIN_PROTECTED', 'role', 101, 1, 1, NULL, 3, 'denied', 'LAST_ADMIN_PROTECTED', 'req_0ee8c511', NULL, NULL, '{"请求":"替换机构管理员角色","原因":"机构至少保留一个启用机构管理员"}', '2026-12-06 18:31:55'),
  (8, '2026-12-06 17:58:03', 3, 'ROLE_CREATED', 'role', 109, 1, NULL, NULL, NULL, 'success', NULL, 'req_4f5a2b17', NULL, NULL, '{"角色":"班主任（class_teacher）","类型":"机构自定义"}', '2026-12-06 17:58:03'),
  (9, '2026-12-06 16:12:37', 3, 'USER_UPDATED', 'user', 5, 1, 1, 1, 5, 'success', NULL, 'req_a73d90bf', NULL, NULL, '{"目标用户":"陈曦（u-005）","变更":"部门范围绑定节点同步"}', '2026-12-06 16:12:37'),
  (10, '2026-12-06 15:40:22', 12, 'USER_CREATED', 'user', 18, 2, 3, 7, NULL, 'success', NULL, 'req_5c2e8f09', NULL, NULL, '{"目标用户":"秦昭","主岗位":"主讲教师"}', '2026-12-06 15:40:22'),
  (11, '2026-12-06 13:22:08', 14, 'PERMISSION_DENIED', 'institution', 1, NULL, NULL, NULL, NULL, 'denied', 'PERMISSION_DENIED', 'req_77aa10de', NULL, NULL, '{"请求":"GET /api/v1/institutions/1/users","原因":"学员没有任何管理权限点"}', '2026-12-06 13:22:08'),
  (12, '2026-12-05 16:02:44', 1, 'AUDIT_VIEWED', 'audit_log', NULL, NULL, NULL, NULL, NULL, 'success', NULL, 'req_c8b7e221', NULL, NULL, '{"请求":"GET /api/v1/audit-logs","范围":"全部机构"}', '2026-12-05 16:02:44');

COMMIT;
