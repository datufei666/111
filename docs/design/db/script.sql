-- ============================================================
-- EduAuth Data Platform - SQLite MVP schema
-- Generated from sql/edu.sql + PROJECT_PRD_V2.md
-- Production target: MySQL 8 (see DATABASE_DESIGN.md)
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = OFF;

BEGIN;

DROP TABLE IF EXISTS "sys_audit_log";
DROP TABLE IF EXISTS "sys_user_role";
DROP TABLE IF EXISTS "org_role_permission";
DROP TABLE IF EXISTS "sys_platform_role_permission";
DROP TABLE IF EXISTS "sys_platform_role";
DROP TABLE IF EXISTS "sys_permission";
DROP TABLE IF EXISTS "ugc_moderation_task";
DROP TABLE IF EXISTS "risk_disposal_record";
DROP TABLE IF EXISTS "risk_alert_event";
DROP TABLE IF EXISTS "channel_commission_item";
DROP TABLE IF EXISTS "channel_commission_bill";
DROP TABLE IF EXISTS "teacher_compensation_item";
DROP TABLE IF EXISTS "teacher_compensation_bill";
DROP TABLE IF EXISTS "service_ticket_satisfaction_survey";
DROP TABLE IF EXISTS "service_ticket_follow_record";
DROP TABLE IF EXISTS "service_ticket";
DROP TABLE IF EXISTS "cohort_review";
DROP TABLE IF EXISTS "cohort_discussion_post";
DROP TABLE IF EXISTS "cohort_discussion_topic";
DROP TABLE IF EXISTS "session_exam_submission";
DROP TABLE IF EXISTS "session_homework_submission";
DROP TABLE IF EXISTS "session_video_play_event";
DROP TABLE IF EXISTS "session_video_play";
DROP TABLE IF EXISTS "session_attendance";
DROP TABLE IF EXISTS "student_cohort_rel";
DROP TABLE IF EXISTS "refund_request";
DROP TABLE IF EXISTS "payment_record";
DROP TABLE IF EXISTS "order_item";
DROP TABLE IF EXISTS "order";
DROP TABLE IF EXISTS "coupon_receive_record";
DROP TABLE IF EXISTS "consultation_record";
DROP TABLE IF EXISTS "shopping_cart_item";
DROP TABLE IF EXISTS "series_favorite";
DROP TABLE IF EXISTS "series_search_log";
DROP TABLE IF EXISTS "series_visit_log";
DROP TABLE IF EXISTS "series_exposure_log";
DROP TABLE IF EXISTS "coupon_series_rel";
DROP TABLE IF EXISTS "coupon_category_rel";
DROP TABLE IF EXISTS "coupon";
DROP TABLE IF EXISTS "session_exam_question_rel";
DROP TABLE IF EXISTS "session_homework_question_rel";
DROP TABLE IF EXISTS "question";
DROP TABLE IF EXISTS "question_bank";
DROP TABLE IF EXISTS "session_exam";
DROP TABLE IF EXISTS "session_homework";
DROP TABLE IF EXISTS "session_video_chapter";
DROP TABLE IF EXISTS "session_video";
DROP TABLE IF EXISTS "session_asset";
DROP TABLE IF EXISTS "session_teacher_rel";
DROP TABLE IF EXISTS "series_cohort_session";
DROP TABLE IF EXISTS "series_cohort_course";
DROP TABLE IF EXISTS "series_cohort";
DROP TABLE IF EXISTS "series_category_rel";
DROP TABLE IF EXISTS "series";
DROP TABLE IF EXISTS "student_profile";
DROP TABLE IF EXISTS "org_classroom";
DROP TABLE IF EXISTS "org_department_manager";
DROP TABLE IF EXISTS "org_campus_manager";
DROP TABLE IF EXISTS "org_institution_manager";
DROP TABLE IF EXISTS "staff_profile";
DROP TABLE IF EXISTS "org_staff_role";
DROP TABLE IF EXISTS "org_department";
DROP TABLE IF EXISTS "org_campus";
DROP TABLE IF EXISTS "org_institution";
DROP TABLE IF EXISTS "sys_user";
DROP TABLE IF EXISTS "dim_learning_goal";
DROP TABLE IF EXISTS "dim_education_level";
DROP TABLE IF EXISTS "dim_grade";
DROP TABLE IF EXISTS "dim_learner_identity";
DROP TABLE IF EXISTS "dim_question_type";
DROP TABLE IF EXISTS "dim_course_category";
DROP TABLE IF EXISTS "dim_channel";

-- 机构招生渠道维表
CREATE TABLE IF NOT EXISTS "dim_channel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 channel_category_code TEXT NOT NULL,
 channel_category_name TEXT NOT NULL,
 channel_code TEXT NOT NULL,
 channel_name TEXT NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_channel_code UNIQUE (channel_category_code, channel_code)
);

-- 课程分类维表
CREATE TABLE IF NOT EXISTS "dim_course_category" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 parent_id INTEGER NULL,
 category_code TEXT NOT NULL,
 category_name TEXT NOT NULL,
 category_level INTEGER NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_course_category_code UNIQUE (category_code),
 CONSTRAINT fk_dim_course_category_parent FOREIGN KEY (parent_id) REFERENCES "dim_course_category"(id)
);

-- 题型维表
CREATE TABLE IF NOT EXISTS "dim_question_type" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 type_code TEXT NOT NULL,
 type_name TEXT NOT NULL,
 objective_flag INTEGER NOT NULL DEFAULT 1 ,
 auto_marking_flag INTEGER NOT NULL DEFAULT 1 ,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_question_type_code UNIQUE (type_code)
);

-- 学习者身份维表
CREATE TABLE IF NOT EXISTS "dim_learner_identity" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 identity_code TEXT NOT NULL,
 identity_name TEXT NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_learner_identity_code UNIQUE (identity_code)
);

-- 学业层级维表
CREATE TABLE IF NOT EXISTS "dim_grade" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 parent_id INTEGER NULL,
 grade_code TEXT NOT NULL,
 grade_name TEXT NOT NULL,
 grade_type TEXT NOT NULL ,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_grade_code UNIQUE (grade_code),
 CONSTRAINT fk_dim_grade_parent FOREIGN KEY (parent_id) REFERENCES "dim_grade"(id)
);

-- 学历层次维表
CREATE TABLE IF NOT EXISTS "dim_education_level" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 level_code TEXT NOT NULL,
 level_name TEXT NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_education_level_code UNIQUE (level_code)
);

-- 学习目标维表
CREATE TABLE IF NOT EXISTS "dim_learning_goal" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 goal_code TEXT NOT NULL,
 goal_name TEXT NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_dim_learning_goal_code UNIQUE (goal_code)
);

-- 平台账号主表
CREATE TABLE IF NOT EXISTS "sys_user" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 nickname TEXT NOT NULL,
 real_name TEXT NULL,
 mobile TEXT NULL,
 email TEXT NULL,
 gender TEXT NULL,
 avatar_url TEXT NULL,
 birthday TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 last_login_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_sys_user_mobile UNIQUE (mobile),
 CONSTRAINT uk_sys_user_email UNIQUE (email)
);

-- 机构主表
CREATE TABLE IF NOT EXISTS "org_institution" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_code TEXT NOT NULL,
 institution_name TEXT NOT NULL,
 institution_type TEXT NOT NULL ,
 province TEXT NULL,
 city TEXT NULL,
 district TEXT NULL,
 address TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_institution_code UNIQUE (institution_code)
);

-- 校区表
CREATE TABLE IF NOT EXISTS "org_campus" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 campus_code TEXT NOT NULL,
 campus_name TEXT NOT NULL,
 province TEXT NULL,
 city TEXT NULL,
 district TEXT NULL,
 address TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_campus_code UNIQUE (institution_id, campus_code),
 CONSTRAINT fk_org_campus_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id)
);

-- 部门表
CREATE TABLE IF NOT EXISTS "org_department" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 campus_id INTEGER NULL,
 parent_id INTEGER NULL,
 dept_code TEXT NOT NULL,
 dept_name TEXT NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_department_code UNIQUE (institution_id, dept_code),
 CONSTRAINT fk_org_department_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_org_department_campus FOREIGN KEY (campus_id) REFERENCES "org_campus"(id),
 CONSTRAINT fk_org_department_parent FOREIGN KEY (parent_id) REFERENCES "org_department"(id)
);

-- 机构职员角色表
CREATE TABLE IF NOT EXISTS "org_staff_role" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution_id INTEGER NOT NULL,
    role_code TEXT NOT NULL,
    role_name TEXT NOT NULL,
    role_category TEXT NULL,
    data_scope_type TEXT NOT NULL DEFAULT 'institution'
        CHECK (data_scope_type IN ('institution','campus','department','self')),
    built_in INTEGER NOT NULL DEFAULT 0 CHECK (built_in IN (0,1)),
    description TEXT NULL,
    sort_no INTEGER NOT NULL DEFAULT 0,
    yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CONSTRAINT uk_org_staff_role_code UNIQUE (institution_id, role_code),
    CONSTRAINT fk_org_staff_role_institution FOREIGN KEY (institution_id)
        REFERENCES "org_institution" (id)
);

-- 职员档案表
CREATE TABLE IF NOT EXISTS "staff_profile" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 institution_id INTEGER NOT NULL,
 campus_id INTEGER NULL,
 dept_id INTEGER NULL,
 staff_no TEXT NOT NULL,
 staff_role_id INTEGER NOT NULL,
 teacher_intro TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_staff_profile_no UNIQUE (institution_id, staff_no),
 CONSTRAINT uk_staff_profile_user UNIQUE (institution_id, user_id),
 CONSTRAINT fk_staff_profile_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_staff_profile_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_staff_profile_campus FOREIGN KEY (campus_id) REFERENCES "org_campus"(id),
 CONSTRAINT fk_staff_profile_dept FOREIGN KEY (dept_id) REFERENCES "org_department"(id),
 CONSTRAINT fk_staff_profile_role FOREIGN KEY (staff_role_id) REFERENCES "org_staff_role"(id)
);

-- 机构负责人表
CREATE TABLE IF NOT EXISTS "org_institution_manager" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 staff_id INTEGER NOT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_institution_manager_institution UNIQUE (institution_id),
 CONSTRAINT fk_org_institution_manager_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_org_institution_manager_staff FOREIGN KEY (staff_id) REFERENCES "staff_profile"(id)
);

-- 校区负责人表
CREATE TABLE IF NOT EXISTS "org_campus_manager" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 campus_id INTEGER NOT NULL,
 staff_id INTEGER NOT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_campus_manager_campus UNIQUE (campus_id),
 CONSTRAINT fk_org_campus_manager_campus FOREIGN KEY (campus_id) REFERENCES "org_campus"(id),
 CONSTRAINT fk_org_campus_manager_staff FOREIGN KEY (staff_id) REFERENCES "staff_profile"(id)
);

-- 部门负责人表
CREATE TABLE IF NOT EXISTS "org_department_manager" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 department_id INTEGER NOT NULL,
 staff_id INTEGER NOT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_department_manager_department UNIQUE (department_id),
 CONSTRAINT fk_org_department_manager_department FOREIGN KEY (department_id) REFERENCES "org_department"(id),
 CONSTRAINT fk_org_department_manager_staff FOREIGN KEY (staff_id) REFERENCES "staff_profile"(id)
);

-- 教室资源表
CREATE TABLE IF NOT EXISTS "org_classroom" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 campus_id INTEGER NULL,
 room_code TEXT NOT NULL,
 room_name TEXT NOT NULL,
 room_type TEXT NOT NULL ,
 max_capacity INTEGER NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_org_classroom_code UNIQUE (institution_id, room_code),
 CONSTRAINT fk_org_classroom_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_org_classroom_campus FOREIGN KEY (campus_id) REFERENCES "org_campus"(id)
);

-- 学员档案表
CREATE TABLE IF NOT EXISTS "student_profile" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 learner_identity_id INTEGER NOT NULL,
 learning_goal_id INTEGER NOT NULL,
 education_level_id INTEGER NULL,
 grade_id INTEGER NULL,
 school_name TEXT NULL,
 entrance_year INTEGER NULL,
 industry_name TEXT NULL,
 job_role_name TEXT NULL,
 career_stage TEXT NULL,
 years_of_experience INTEGER NULL,
 profile_note TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_student_profile_user UNIQUE (user_id),
 CONSTRAINT fk_student_profile_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_student_profile_identity FOREIGN KEY (learner_identity_id) REFERENCES "dim_learner_identity"(id),
 CONSTRAINT fk_student_profile_goal FOREIGN KEY (learning_goal_id) REFERENCES "dim_learning_goal"(id),
 CONSTRAINT fk_student_profile_education FOREIGN KEY (education_level_id) REFERENCES "dim_education_level"(id),
 CONSTRAINT fk_student_profile_grade FOREIGN KEY (grade_id) REFERENCES "dim_grade"(id)
);

-- 课程系列主表
CREATE TABLE IF NOT EXISTS "series" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 delivery_mode TEXT NOT NULL ,
 series_code TEXT NOT NULL,
 series_name TEXT NOT NULL,
 `description` TEXT NULL,
 cover_url TEXT NULL,
 target_learner_identity_codes TEXT NULL,
 target_learning_goal_codes TEXT NULL,
 target_grade_codes TEXT NULL,
 sale_status TEXT NOT NULL ,
 created_by INTEGER NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_series_code UNIQUE (institution_id, series_code),
 CONSTRAINT fk_series_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_series_created_by FOREIGN KEY (created_by) REFERENCES "sys_user"(id)
);

-- 课程系列分类关系表
CREATE TABLE IF NOT EXISTS "series_category_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 series_id INTEGER NOT NULL,
 category_id INTEGER NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_series_category_rel UNIQUE (series_id, category_id),
 CONSTRAINT fk_series_category_rel_series FOREIGN KEY (series_id) REFERENCES "series"(id),
 CONSTRAINT fk_series_category_rel_category FOREIGN KEY (category_id) REFERENCES "dim_course_category"(id)
);

-- 班次主表
CREATE TABLE IF NOT EXISTS "series_cohort" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 series_id INTEGER NOT NULL,
 campus_id INTEGER NULL,
 head_teacher_id INTEGER NOT NULL,
 cohort_code TEXT NOT NULL,
 cohort_name TEXT NOT NULL,
 sale_price NUMERIC NOT NULL ,
 max_student_count INTEGER NOT NULL,
 current_student_count INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 start_date TEXT NOT NULL,
 end_date TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_series_cohort_code UNIQUE (institution_id, cohort_code),
 CONSTRAINT fk_series_cohort_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_series_cohort_series FOREIGN KEY (series_id) REFERENCES "series"(id),
 CONSTRAINT fk_series_cohort_campus FOREIGN KEY (campus_id) REFERENCES "org_campus"(id),
 CONSTRAINT fk_series_cohort_teacher FOREIGN KEY (head_teacher_id) REFERENCES "staff_profile"(id)
);

-- 班次课程模块表
CREATE TABLE IF NOT EXISTS "series_cohort_course" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 cohort_id INTEGER NOT NULL,
 module_code TEXT NOT NULL,
 module_name TEXT NOT NULL,
 `description` TEXT NULL,
 lesson_count INTEGER NOT NULL,
 total_hours NUMERIC NOT NULL,
 stage_no INTEGER NOT NULL,
 start_date TEXT NOT NULL,
 end_date TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_series_cohort_course_stage UNIQUE (cohort_id, stage_no),
 CONSTRAINT uk_series_cohort_course_module UNIQUE (cohort_id, module_code),
 CONSTRAINT fk_series_cohort_course_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id)
);

-- 课次主表
CREATE TABLE IF NOT EXISTS "series_cohort_session" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 series_cohort_course_id INTEGER NOT NULL,
 room_id INTEGER NULL,
 session_no INTEGER NOT NULL,
 session_title TEXT NOT NULL,
 teaching_status TEXT NOT NULL ,
 checkin_required INTEGER NOT NULL DEFAULT 0 ,
 teaching_date TEXT NOT NULL,
 start_time TEXT NULL,
 end_time TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_series_cohort_session_no UNIQUE (series_cohort_course_id, session_no),
 CONSTRAINT fk_series_cohort_session_course FOREIGN KEY (series_cohort_course_id) REFERENCES "series_cohort_course"(id),
 CONSTRAINT fk_series_cohort_session_room FOREIGN KEY (room_id) REFERENCES "org_classroom"(id)
);

-- 课次教师关系表
CREATE TABLE IF NOT EXISTS "session_teacher_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 session_id INTEGER NOT NULL,
 teacher_id INTEGER NOT NULL,
 sort_no INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_teacher_rel UNIQUE (session_id, teacher_id),
 CONSTRAINT fk_session_teacher_rel_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_session_teacher_rel_teacher FOREIGN KEY (teacher_id) REFERENCES "staff_profile"(id)
);

-- 课次资源表
CREATE TABLE IF NOT EXISTS "session_asset" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 session_id INTEGER NOT NULL,
 asset_code TEXT NOT NULL,
 asset_name TEXT NOT NULL,
 file_type TEXT NOT NULL,
 material_category TEXT NOT NULL ,
 sort_no INTEGER NOT NULL DEFAULT 0,
 access_scope TEXT NOT NULL ,
 file_url TEXT NOT NULL,
 file_size INTEGER NULL,
 uploader_user_id INTEGER NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_asset_code UNIQUE (session_id, asset_code),
 CONSTRAINT fk_session_asset_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_session_asset_uploader FOREIGN KEY (uploader_user_id) REFERENCES "sys_user"(id)
);

-- 课次视频表
CREATE TABLE IF NOT EXISTS "session_video" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 asset_id INTEGER NOT NULL,
 video_code TEXT NOT NULL,
 video_title TEXT NOT NULL,
 cover_url TEXT NULL,
 duration_seconds INTEGER NOT NULL,
 resolution_label TEXT NULL,
 bitrate_kbps INTEGER NOT NULL,
 transcode_status TEXT NOT NULL ,
 review_status TEXT NOT NULL ,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_video_code UNIQUE (asset_id, video_code),
 CONSTRAINT fk_session_video_asset FOREIGN KEY (asset_id) REFERENCES "session_asset"(id)
);

-- 课次视频章节表
CREATE TABLE IF NOT EXISTS "session_video_chapter" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 video_id INTEGER NOT NULL,
 chapter_no INTEGER NOT NULL,
 chapter_title TEXT NOT NULL,
 start_second INTEGER NOT NULL,
 end_second INTEGER NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_video_chapter_no UNIQUE (video_id, chapter_no),
 CONSTRAINT fk_session_video_chapter_video FOREIGN KEY (video_id) REFERENCES "session_video"(id)
);

-- 课次作业表
CREATE TABLE IF NOT EXISTS "session_homework" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 session_id INTEGER NOT NULL,
 homework_code TEXT NOT NULL,
 homework_name TEXT NOT NULL,
 created_by INTEGER NOT NULL,
 due_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_homework_code UNIQUE (session_id, homework_code),
 CONSTRAINT fk_session_homework_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_session_homework_created_by FOREIGN KEY (created_by) REFERENCES "staff_profile"(id)
);

-- 课次考试表
CREATE TABLE IF NOT EXISTS "session_exam" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 session_id INTEGER NOT NULL,
 exam_code TEXT NOT NULL,
 exam_name TEXT NOT NULL,
 total_score NUMERIC NOT NULL,
 pass_score NUMERIC NOT NULL,
 publish_status TEXT NOT NULL ,
 created_by INTEGER NOT NULL,
 duration_minutes INTEGER NOT NULL,
 window_start_at TEXT NOT NULL,
 deadline_at TEXT NOT NULL,
 publish_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_exam_code UNIQUE (session_id, exam_code),
 CONSTRAINT fk_session_exam_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_session_exam_created_by FOREIGN KEY (created_by) REFERENCES "staff_profile"(id)
);

-- 题库主表
CREATE TABLE IF NOT EXISTS "question_bank" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 category_id INTEGER NOT NULL,
 bank_code TEXT NOT NULL,
 bank_name TEXT NOT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_question_bank_code UNIQUE (institution_id, bank_code),
 CONSTRAINT fk_question_bank_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_question_bank_category FOREIGN KEY (category_id) REFERENCES "dim_course_category"(id)
);

-- 题目主表
CREATE TABLE IF NOT EXISTS "question" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 bank_id INTEGER NOT NULL,
 question_code TEXT NOT NULL,
 question_type_id INTEGER NOT NULL,
 stem TEXT NOT NULL,
 options_json TEXT NULL,
 answer_text TEXT NOT NULL,
 analysis_text TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_question_code UNIQUE (bank_id, question_code),
 CONSTRAINT fk_question_bank FOREIGN KEY (bank_id) REFERENCES "question_bank"(id),
 CONSTRAINT fk_question_type FOREIGN KEY (question_type_id) REFERENCES "dim_question_type"(id)
);

-- 作业题目关系表
CREATE TABLE IF NOT EXISTS "session_homework_question_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 homework_id INTEGER NOT NULL,
 question_id INTEGER NOT NULL,
 sort_no INTEGER NOT NULL,
 score NUMERIC NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_homework_question_rel UNIQUE (homework_id, question_id),
 CONSTRAINT uk_session_homework_question_sort UNIQUE (homework_id, sort_no),
 CONSTRAINT fk_session_homework_question_rel_homework FOREIGN KEY (homework_id) REFERENCES "session_homework"(id),
 CONSTRAINT fk_session_homework_question_rel_question FOREIGN KEY (question_id) REFERENCES "question"(id)
);

-- 考试题目关系表
CREATE TABLE IF NOT EXISTS "session_exam_question_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 exam_id INTEGER NOT NULL,
 question_id INTEGER NOT NULL,
 sort_no INTEGER NOT NULL,
 score NUMERIC NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_exam_question_rel UNIQUE (exam_id, question_id),
 CONSTRAINT uk_session_exam_question_sort UNIQUE (exam_id, sort_no),
 CONSTRAINT fk_session_exam_question_rel_exam FOREIGN KEY (exam_id) REFERENCES "session_exam"(id),
 CONSTRAINT fk_session_exam_question_rel_question FOREIGN KEY (question_id) REFERENCES "question"(id)
);

-- 优惠券主表
CREATE TABLE IF NOT EXISTS "coupon" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NULL,
 issuer_scope TEXT NOT NULL ,
 coupon_code TEXT NOT NULL,
 coupon_name TEXT NOT NULL,
 coupon_type TEXT NOT NULL ,
 discount_amount NUMERIC NULL,
 discount_rate NUMERIC NULL,
 threshold_amount NUMERIC NOT NULL DEFAULT 0,
 total_count INTEGER NOT NULL,
 per_user_limit INTEGER NOT NULL DEFAULT 1,
 receive_count INTEGER NOT NULL DEFAULT 0,
 used_count INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 valid_from TEXT NOT NULL,
 valid_to TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_coupon_code UNIQUE (coupon_code),
 CONSTRAINT fk_coupon_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id)
);

-- 优惠券分类适用范围关系表
CREATE TABLE IF NOT EXISTS "coupon_category_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 coupon_id INTEGER NOT NULL,
 category_id INTEGER NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_coupon_category_rel UNIQUE (coupon_id, category_id),
 CONSTRAINT fk_coupon_category_rel_coupon FOREIGN KEY (coupon_id) REFERENCES "coupon"(id),
 CONSTRAINT fk_coupon_category_rel_category FOREIGN KEY (category_id) REFERENCES "dim_course_category"(id)
);

-- 优惠券课程系列适用范围关系表
CREATE TABLE IF NOT EXISTS "coupon_series_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 coupon_id INTEGER NOT NULL,
 series_id INTEGER NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_coupon_series_rel UNIQUE (coupon_id, series_id),
 CONSTRAINT fk_coupon_series_rel_coupon FOREIGN KEY (coupon_id) REFERENCES "coupon"(id),
 CONSTRAINT fk_coupon_series_rel_series FOREIGN KEY (series_id) REFERENCES "series"(id)
);

-- 课程系列曝光日志表
CREATE TABLE IF NOT EXISTS "series_exposure_log" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 series_id INTEGER NOT NULL,
 exposure_scene TEXT NOT NULL ,
 position_no INTEGER NOT NULL,
 device_type TEXT NULL,
 exposed_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 CONSTRAINT fk_series_exposure_log_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_series_exposure_log_series FOREIGN KEY (series_id) REFERENCES "series"(id)
);

-- 课程系列访问日志表
CREATE TABLE IF NOT EXISTS "series_visit_log" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 series_id INTEGER NOT NULL,
 ref_exposure_id INTEGER NULL,
 visit_source TEXT NOT NULL ,
 stay_seconds INTEGER NOT NULL DEFAULT 0,
 enter_at TEXT NOT NULL,
 leave_at TEXT NULL,
 created_at TEXT NOT NULL,
 CONSTRAINT fk_series_visit_log_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_series_visit_log_series FOREIGN KEY (series_id) REFERENCES "series"(id),
 CONSTRAINT fk_series_visit_log_exposure FOREIGN KEY (ref_exposure_id) REFERENCES "series_exposure_log"(id)
);

-- 课程搜索日志表
CREATE TABLE IF NOT EXISTS "series_search_log" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 keyword_text TEXT NOT NULL,
 search_source TEXT NOT NULL ,
 result_count INTEGER NOT NULL DEFAULT 0,
 clicked_series_id INTEGER NULL,
 searched_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 CONSTRAINT fk_series_search_log_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_series_search_log_series FOREIGN KEY (clicked_series_id) REFERENCES "series"(id)
);

-- 课程系列收藏表
CREATE TABLE IF NOT EXISTS "series_favorite" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 series_id INTEGER NOT NULL,
 favorite_source TEXT NOT NULL ,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_series_favorite UNIQUE (user_id, series_id),
 CONSTRAINT fk_series_favorite_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_series_favorite_series FOREIGN KEY (series_id) REFERENCES "series"(id)
);

-- 购物车明细表
CREATE TABLE IF NOT EXISTS "shopping_cart_item" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 unit_price NUMERIC NOT NULL,
 cart_source TEXT NOT NULL ,
 added_at TEXT NOT NULL,
 removed_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_shopping_cart_item UNIQUE (user_id, cohort_id),
 CONSTRAINT fk_shopping_cart_item_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_shopping_cart_item_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id)
);

-- 咨询记录表
CREATE TABLE IF NOT EXISTS "consultation_record" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 consultant_user_id INTEGER NOT NULL,
 source_channel_id INTEGER NOT NULL,
 consult_channel TEXT NOT NULL ,
 contact_mobile TEXT NOT NULL,
 consult_content TEXT NULL,
 consulted_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT fk_consultation_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_consultation_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_consultation_consultant FOREIGN KEY (consultant_user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_consultation_source_channel FOREIGN KEY (source_channel_id) REFERENCES "dim_channel"(id)
);

-- 领券记录表
CREATE TABLE IF NOT EXISTS "coupon_receive_record" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 coupon_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 receive_no TEXT NOT NULL,
 receive_source TEXT NOT NULL ,
 receive_status TEXT NOT NULL ,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 received_at TEXT NOT NULL,
 used_at TEXT NULL,
 expired_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_coupon_receive_record_no UNIQUE (receive_no),
 CONSTRAINT fk_coupon_receive_record_coupon FOREIGN KEY (coupon_id) REFERENCES "coupon"(id),
 CONSTRAINT fk_coupon_receive_record_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id)
);

-- 订单主表
CREATE TABLE IF NOT EXISTS "order" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 order_no TEXT NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 coupon_receive_record_id INTEGER NULL,
 order_source_channel_id INTEGER NULL,
 order_status TEXT NOT NULL ,
 total_amount NUMERIC NOT NULL,
 discount_amount NUMERIC NOT NULL DEFAULT 0,
 payable_amount NUMERIC NOT NULL,
 paid_amount NUMERIC NULL,
 refund_amount NUMERIC NULL,
 remark TEXT NULL,
 paid_at TEXT NULL,
 cancel_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_order_no UNIQUE (institution_id, order_no),
 CONSTRAINT fk_order_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_order_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_order_coupon_receive_record FOREIGN KEY (coupon_receive_record_id) REFERENCES "coupon_receive_record"(id),
 CONSTRAINT fk_order_source_channel FOREIGN KEY (order_source_channel_id) REFERENCES "dim_channel"(id)
);

-- 订单明细表
CREATE TABLE IF NOT EXISTS "order_item" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 order_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 order_item_status TEXT NOT NULL ,
 item_name TEXT NOT NULL,
 unit_price NUMERIC NOT NULL,
 discount_amount NUMERIC NOT NULL DEFAULT 0,
 payable_amount NUMERIC NOT NULL,
 service_period_days INTEGER NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT fk_order_item_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_order_item_order FOREIGN KEY (order_id) REFERENCES "order"(id),
 CONSTRAINT fk_order_item_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_order_item_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_order_item_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id)
);

-- 支付记录表
CREATE TABLE IF NOT EXISTS "payment_record" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 order_id INTEGER NOT NULL,
 payment_no TEXT NOT NULL,
 payment_channel TEXT NOT NULL ,
 payment_status TEXT NOT NULL ,
 amount NUMERIC NOT NULL,
 third_party_trade_no TEXT NULL,
 refund_amount NUMERIC NULL,
 paid_at TEXT NULL,
 refund_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_payment_record_no UNIQUE (institution_id, payment_no),
 CONSTRAINT fk_payment_record_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_payment_record_order FOREIGN KEY (order_id) REFERENCES "order"(id)
);

-- 退款申请表
CREATE TABLE IF NOT EXISTS "refund_request" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 refund_no TEXT NOT NULL,
 order_id INTEGER NOT NULL,
 order_item_id INTEGER NOT NULL,
 payment_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 refund_type TEXT NOT NULL ,
 refund_reason TEXT NOT NULL,
 refund_status TEXT NOT NULL ,
 apply_amount NUMERIC NOT NULL,
 approved_amount NUMERIC NULL,
 approver_user_id INTEGER NULL,
 remark TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 applied_at TEXT NOT NULL,
 approved_at TEXT NULL,
 refunded_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_refund_request_no UNIQUE (institution_id, refund_no),
 CONSTRAINT fk_refund_request_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_refund_request_order FOREIGN KEY (order_id) REFERENCES "order"(id),
 CONSTRAINT fk_refund_request_order_item FOREIGN KEY (order_item_id) REFERENCES "order_item"(id),
 CONSTRAINT fk_refund_request_payment FOREIGN KEY (payment_id) REFERENCES "payment_record"(id),
 CONSTRAINT fk_refund_request_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_refund_request_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_refund_request_approver FOREIGN KEY (approver_user_id) REFERENCES "sys_user"(id)
);

-- 学员班次关系表
CREATE TABLE IF NOT EXISTS "student_cohort_rel" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 order_item_id INTEGER NOT NULL,
 enroll_status TEXT NOT NULL ,
 enroll_at TEXT NOT NULL,
 completed_at TEXT NULL,
 cancelled_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_student_cohort_rel_order_item UNIQUE (order_item_id),
 CONSTRAINT uk_student_cohort_rel_student_cohort UNIQUE (student_id, cohort_id),
 CONSTRAINT fk_student_cohort_rel_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_student_cohort_rel_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_student_cohort_rel_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_student_cohort_rel_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_student_cohort_rel_order_item FOREIGN KEY (order_item_id) REFERENCES "order_item"(id)
);

-- 课次考勤表
CREATE TABLE IF NOT EXISTS "session_attendance" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 session_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 attendance_status TEXT NOT NULL ,
 leave_type TEXT NULL,
 remark TEXT NULL,
 checkin_time TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_attendance UNIQUE (session_id, student_id),
 CONSTRAINT fk_session_attendance_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_session_attendance_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_session_attendance_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_session_attendance_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_session_attendance_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id)
);

-- 视频播放会话表
CREATE TABLE IF NOT EXISTS "session_video_play" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 video_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 play_session_no TEXT NOT NULL,
 device_type TEXT NOT NULL ,
 client_type TEXT NOT NULL ,
 device_os TEXT NOT NULL ,
 last_position_seconds INTEGER NOT NULL DEFAULT 0,
 progress_percent NUMERIC NOT NULL DEFAULT 0,
 completed_flag INTEGER NOT NULL DEFAULT 0 ,
 exit_reason TEXT NULL,
 watched_seconds INTEGER NOT NULL DEFAULT 0,
 started_at TEXT NOT NULL,
 ended_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_video_play_no UNIQUE (institution_id, play_session_no),
 CONSTRAINT fk_session_video_play_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_session_video_play_video FOREIGN KEY (video_id) REFERENCES "session_video"(id),
 CONSTRAINT fk_session_video_play_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_session_video_play_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id)
);

-- 视频播放事件表
CREATE TABLE IF NOT EXISTS "session_video_play_event" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 play_session_id INTEGER NOT NULL,
 event_type TEXT NOT NULL ,
 position_seconds INTEGER NOT NULL,
 playback_rate NUMERIC NOT NULL,
 network_type TEXT NOT NULL ,
 event_payload TEXT NULL,
 event_time TEXT NOT NULL,
 created_at TEXT NOT NULL,
 CONSTRAINT fk_session_video_play_event_session FOREIGN KEY (play_session_id) REFERENCES "session_video_play"(id)
);

-- 作业提交表
CREATE TABLE IF NOT EXISTS "session_homework_submission" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 homework_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 session_id INTEGER NOT NULL,
 submit_no TEXT NOT NULL,
 submit_status TEXT NOT NULL ,
 total_score NUMERIC NULL,
 correction_status TEXT NOT NULL ,
 corrected_by INTEGER NULL,
 feedback_text TEXT NULL,
 submitted_at TEXT NULL,
 corrected_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_homework_submission_no UNIQUE (institution_id, submit_no),
 CONSTRAINT uk_session_homework_submission_once UNIQUE (homework_id, student_id),
 CONSTRAINT fk_session_homework_submission_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_session_homework_submission_homework FOREIGN KEY (homework_id) REFERENCES "session_homework"(id),
 CONSTRAINT fk_session_homework_submission_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_session_homework_submission_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_session_homework_submission_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_session_homework_submission_teacher FOREIGN KEY (corrected_by) REFERENCES "staff_profile"(id)
);

-- 考试作答表
CREATE TABLE IF NOT EXISTS "session_exam_submission" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 exam_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 attempt_no TEXT NOT NULL,
 attempt_status TEXT NOT NULL ,
 duration_seconds INTEGER NULL,
 score_value NUMERIC NULL,
 start_at TEXT NULL,
 submit_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_session_exam_submission_no UNIQUE (institution_id, attempt_no),
 CONSTRAINT uk_session_exam_submission_once UNIQUE (exam_id, student_id),
 CONSTRAINT fk_session_exam_submission_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_session_exam_submission_exam FOREIGN KEY (exam_id) REFERENCES "session_exam"(id),
 CONSTRAINT fk_session_exam_submission_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_session_exam_submission_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id)
);

-- 班次讨论主题表
CREATE TABLE IF NOT EXISTS "cohort_discussion_topic" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 creator_user_id INTEGER NOT NULL,
 topic_title TEXT NOT NULL,
 content_text TEXT NOT NULL,
 is_pinned INTEGER NOT NULL DEFAULT 0 ,
 is_closed INTEGER NOT NULL DEFAULT 0 ,
 view_count INTEGER NOT NULL DEFAULT 0,
 reply_count INTEGER NOT NULL DEFAULT 0,
 last_reply_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT fk_cohort_discussion_topic_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_cohort_discussion_topic_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_cohort_discussion_topic_creator FOREIGN KEY (creator_user_id) REFERENCES "sys_user"(id)
);

-- 班次讨论回复表
CREATE TABLE IF NOT EXISTS "cohort_discussion_post" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 topic_id INTEGER NOT NULL,
 parent_post_id INTEGER NULL,
 author_user_id INTEGER NOT NULL,
 content_text TEXT NOT NULL,
 like_count INTEGER NOT NULL DEFAULT 0,
 reply_count INTEGER NOT NULL DEFAULT 0,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT fk_cohort_discussion_post_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_cohort_discussion_post_topic FOREIGN KEY (topic_id) REFERENCES "cohort_discussion_topic"(id),
 CONSTRAINT fk_cohort_discussion_post_parent FOREIGN KEY (parent_post_id) REFERENCES "cohort_discussion_post"(id),
 CONSTRAINT fk_cohort_discussion_post_author FOREIGN KEY (author_user_id) REFERENCES "sys_user"(id)
);

-- 班次评价表
CREATE TABLE IF NOT EXISTS "cohort_review" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 cohort_id INTEGER NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 review_no TEXT NOT NULL,
 score_overall INTEGER NOT NULL,
 score_teacher INTEGER NOT NULL,
 score_content INTEGER NOT NULL,
 score_service INTEGER NOT NULL,
 review_tags TEXT NULL,
 review_content TEXT NULL,
 anonymous_flag INTEGER NOT NULL DEFAULT 0 ,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 reviewed_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_cohort_review_no UNIQUE (institution_id, review_no),
 CONSTRAINT uk_cohort_review_once UNIQUE (cohort_id, student_id),
 CONSTRAINT fk_cohort_review_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_cohort_review_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_cohort_review_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_cohort_review_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id)
);

-- 客服工单表
CREATE TABLE IF NOT EXISTS "service_ticket" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 ticket_no TEXT NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 order_item_id INTEGER NOT NULL,
 refund_request_id INTEGER NULL,
 ticket_type TEXT NOT NULL ,
 ticket_source TEXT NOT NULL ,
 priority_level TEXT NOT NULL ,
 ticket_status TEXT NOT NULL ,
 assignee_user_id INTEGER NULL,
 title TEXT NOT NULL,
 ticket_content TEXT NOT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 first_response_at TEXT NULL,
 closed_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_service_ticket_no UNIQUE (institution_id, ticket_no),
 CONSTRAINT fk_service_ticket_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_service_ticket_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_service_ticket_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_service_ticket_order_item FOREIGN KEY (order_item_id) REFERENCES "order_item"(id),
 CONSTRAINT fk_service_ticket_refund_request FOREIGN KEY (refund_request_id) REFERENCES "refund_request"(id),
 CONSTRAINT fk_service_ticket_assignee FOREIGN KEY (assignee_user_id) REFERENCES "sys_user"(id)
);

-- 工单跟进记录表
CREATE TABLE IF NOT EXISTS "service_ticket_follow_record" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 ticket_id INTEGER NOT NULL,
 follow_user_id INTEGER NOT NULL,
 follow_type TEXT NOT NULL ,
 follow_channel TEXT NOT NULL ,
 follow_result TEXT NOT NULL ,
 follow_content TEXT NOT NULL,
 followed_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT fk_service_ticket_follow_record_ticket FOREIGN KEY (ticket_id) REFERENCES "service_ticket"(id),
 CONSTRAINT fk_service_ticket_follow_record_user FOREIGN KEY (follow_user_id) REFERENCES "sys_user"(id)
);

-- 工单满意度调查表
CREATE TABLE IF NOT EXISTS "service_ticket_satisfaction_survey" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 survey_no TEXT NOT NULL,
 user_id INTEGER NOT NULL,
 student_id INTEGER NOT NULL,
 ticket_id INTEGER NOT NULL,
 score_value INTEGER NULL,
 comment_text TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 surveyed_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_service_ticket_satisfaction_survey_no UNIQUE (survey_no),
 CONSTRAINT uk_service_ticket_satisfaction_survey_ticket UNIQUE (ticket_id),
 CONSTRAINT fk_service_ticket_satisfaction_survey_user FOREIGN KEY (user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_service_ticket_satisfaction_survey_student FOREIGN KEY (student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_service_ticket_satisfaction_survey_ticket FOREIGN KEY (ticket_id) REFERENCES "service_ticket"(id)
);

-- 教师课酬账单表
CREATE TABLE IF NOT EXISTS "teacher_compensation_bill" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 bill_no TEXT NOT NULL,
 teacher_id INTEGER NOT NULL,
 settle_period TEXT NOT NULL,
 bill_status TEXT NOT NULL ,
 lesson_count INTEGER NOT NULL,
 base_amount NUMERIC NOT NULL DEFAULT 0,
 bonus_amount NUMERIC NOT NULL DEFAULT 0,
 deduction_amount NUMERIC NOT NULL DEFAULT 0,
 payable_amount NUMERIC NOT NULL,
 approver_user_id INTEGER NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 settled_at TEXT NULL,
 paid_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_teacher_compensation_bill_no UNIQUE (institution_id, bill_no),
 CONSTRAINT fk_teacher_compensation_bill_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_teacher_compensation_bill_teacher FOREIGN KEY (teacher_id) REFERENCES "staff_profile"(id),
 CONSTRAINT fk_teacher_compensation_bill_approver FOREIGN KEY (approver_user_id) REFERENCES "sys_user"(id)
);

-- 教师课酬明细表
CREATE TABLE IF NOT EXISTS "teacher_compensation_item" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 bill_id INTEGER NOT NULL,
 teacher_id INTEGER NOT NULL,
 cohort_id INTEGER NULL,
 session_id INTEGER NULL,
 item_type TEXT NOT NULL ,
 unit_price NUMERIC NULL,
 item_amount NUMERIC NOT NULL,
 remark TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_teacher_compensation_item_session_fee UNIQUE (bill_id, session_id),
 CONSTRAINT fk_teacher_compensation_item_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_teacher_compensation_item_bill FOREIGN KEY (bill_id) REFERENCES "teacher_compensation_bill"(id),
 CONSTRAINT fk_teacher_compensation_item_teacher FOREIGN KEY (teacher_id) REFERENCES "staff_profile"(id),
 CONSTRAINT fk_teacher_compensation_item_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_teacher_compensation_item_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id)
);

-- 渠道返佣账单表
CREATE TABLE IF NOT EXISTS "channel_commission_bill" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 bill_no TEXT NOT NULL,
 channel_id INTEGER NOT NULL,
 settle_period TEXT NOT NULL,
 bill_status TEXT NOT NULL ,
 order_count INTEGER NOT NULL,
 commission_amount NUMERIC NOT NULL,
 approver_user_id INTEGER NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 settled_at TEXT NULL,
 paid_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_channel_commission_bill_no UNIQUE (institution_id, bill_no),
 CONSTRAINT fk_channel_commission_bill_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_channel_commission_bill_channel FOREIGN KEY (channel_id) REFERENCES "dim_channel"(id),
 CONSTRAINT fk_channel_commission_bill_approver FOREIGN KEY (approver_user_id) REFERENCES "sys_user"(id)
);

-- 渠道返佣明细表
CREATE TABLE IF NOT EXISTS "channel_commission_item" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 bill_id INTEGER NOT NULL,
 order_item_id INTEGER NOT NULL,
 commission_rate NUMERIC NOT NULL,
 base_amount NUMERIC NOT NULL,
 commission_amount NUMERIC NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_channel_commission_item_order_item UNIQUE (bill_id, order_item_id),
 CONSTRAINT fk_channel_commission_item_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_channel_commission_item_bill FOREIGN KEY (bill_id) REFERENCES "channel_commission_bill"(id),
 CONSTRAINT fk_channel_commission_item_order_item FOREIGN KEY (order_item_id) REFERENCES "order_item"(id)
);

-- 风险预警事件表
CREATE TABLE IF NOT EXISTS "risk_alert_event" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 alert_no TEXT NOT NULL,
 alert_type TEXT NOT NULL ,
 risk_level TEXT NOT NULL ,
 related_user_id INTEGER NULL,
 related_student_id INTEGER NULL,
 cohort_id INTEGER NULL,
 session_id INTEGER NULL,
 order_item_id INTEGER NULL,
 refund_request_id INTEGER NULL,
 related_exam_attempt_id INTEGER NULL,
 ugc_content_type TEXT NULL ,
 ugc_content_id INTEGER NULL,
 alert_source TEXT NOT NULL ,
 alert_reason TEXT NOT NULL,
 event_payload TEXT NULL,
 alert_status TEXT NOT NULL ,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 detected_at TEXT NOT NULL,
 closed_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_risk_alert_event_no UNIQUE (institution_id, alert_no),
 CONSTRAINT fk_risk_alert_event_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_risk_alert_event_user FOREIGN KEY (related_user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_risk_alert_event_student FOREIGN KEY (related_student_id) REFERENCES "student_profile"(id),
 CONSTRAINT fk_risk_alert_event_cohort FOREIGN KEY (cohort_id) REFERENCES "series_cohort"(id),
 CONSTRAINT fk_risk_alert_event_session FOREIGN KEY (session_id) REFERENCES "series_cohort_session"(id),
 CONSTRAINT fk_risk_alert_event_order_item FOREIGN KEY (order_item_id) REFERENCES "order_item"(id),
 CONSTRAINT fk_risk_alert_event_refund_request FOREIGN KEY (refund_request_id) REFERENCES "refund_request"(id),
 CONSTRAINT fk_risk_alert_event_exam_attempt FOREIGN KEY (related_exam_attempt_id) REFERENCES "session_exam_submission"(id)
);

-- 风险处置记录表
CREATE TABLE IF NOT EXISTS "risk_disposal_record" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 alert_id INTEGER NOT NULL,
 handler_user_id INTEGER NOT NULL,
 action_type TEXT NOT NULL ,
 action_result TEXT NOT NULL ,
 action_note TEXT NULL,
 handled_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT fk_risk_disposal_record_alert FOREIGN KEY (alert_id) REFERENCES "risk_alert_event"(id),
 CONSTRAINT fk_risk_disposal_record_handler FOREIGN KEY (handler_user_id) REFERENCES "sys_user"(id)
);

-- 内容审核任务表
CREATE TABLE IF NOT EXISTS "ugc_moderation_task" (
id INTEGER PRIMARY KEY AUTOINCREMENT,
 institution_id INTEGER NOT NULL,
 task_no TEXT NOT NULL,
 content_type TEXT NOT NULL ,
 topic_id INTEGER NULL,
 post_id INTEGER NULL,
 review_id INTEGER NULL,
 submit_user_id INTEGER NOT NULL,
 moderator_user_id INTEGER NULL,
 moderation_status TEXT NOT NULL ,
 risk_level TEXT NOT NULL ,
 reject_reason TEXT NULL,
 yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
 submitted_at TEXT NOT NULL,
 moderated_at TEXT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 CONSTRAINT uk_ugc_moderation_task_no UNIQUE (institution_id, task_no),
 CONSTRAINT fk_ugc_moderation_task_institution FOREIGN KEY (institution_id) REFERENCES "org_institution"(id),
 CONSTRAINT fk_ugc_moderation_task_topic FOREIGN KEY (topic_id) REFERENCES "cohort_discussion_topic"(id),
 CONSTRAINT fk_ugc_moderation_task_post FOREIGN KEY (post_id) REFERENCES "cohort_discussion_post"(id),
 CONSTRAINT fk_ugc_moderation_task_review FOREIGN KEY (review_id) REFERENCES "cohort_review"(id),
 CONSTRAINT fk_ugc_moderation_task_submit_user FOREIGN KEY (submit_user_id) REFERENCES "sys_user"(id),
 CONSTRAINT fk_ugc_moderation_task_moderator FOREIGN KEY (moderator_user_id) REFERENCES "sys_user"(id)
);

-- ============================================================
-- V2: permission catalog / roles / bindings / audit
-- ============================================================

-- 权限点目录（V2 已实现 + 预留能力）
CREATE TABLE IF NOT EXISTS "sys_permission" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    permission_code TEXT NOT NULL,
    permission_name TEXT NOT NULL,
    domain TEXT NOT NULL,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    risk_level TEXT NOT NULL DEFAULT 'normal' CHECK (risk_level IN ('normal','sensitive')),
    assignable INTEGER NOT NULL DEFAULT 1 CHECK (assignable IN (0,1)),
    description TEXT NULL,
    yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CONSTRAINT uk_sys_permission_code UNIQUE (permission_code)
);

-- 平台内置角色
CREATE TABLE IF NOT EXISTS "sys_platform_role" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_code TEXT NOT NULL,
    role_name TEXT NOT NULL,
    description TEXT NULL,
    built_in INTEGER NOT NULL DEFAULT 1 CHECK (built_in IN (0,1)),
    yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CONSTRAINT uk_sys_platform_role_code UNIQUE (role_code)
);

-- 平台角色-权限点
CREATE TABLE IF NOT EXISTS "sys_platform_role_permission" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id INTEGER NOT NULL,
    permission_id INTEGER NOT NULL,
    yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
    created_at TEXT NOT NULL,
    CONSTRAINT uk_sys_platform_role_permission UNIQUE (role_id, permission_id),
    CONSTRAINT fk_sys_platform_role_permission_role FOREIGN KEY (role_id) REFERENCES "sys_platform_role" (id),
    CONSTRAINT fk_sys_platform_role_permission_permission FOREIGN KEY (permission_id) REFERENCES "sys_permission" (id)
);

-- 机构角色-权限点（机构角色表为扩展后的 org_staff_role）
CREATE TABLE IF NOT EXISTS "org_role_permission" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id INTEGER NOT NULL,
    permission_id INTEGER NOT NULL,
    yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CONSTRAINT uk_org_role_permission UNIQUE (role_id, permission_id),
    CONSTRAINT fk_org_role_permission_role FOREIGN KEY (role_id) REFERENCES "org_staff_role" (id),
    CONSTRAINT fk_org_role_permission_permission FOREIGN KEY (permission_id) REFERENCES "sys_permission" (id)
);

-- 用户角色绑定：role_type + role_id；role_id 的具体表由触发器校验
CREATE TABLE IF NOT EXISTS "sys_user_role" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    role_type TEXT NOT NULL CHECK (role_type IN ('platform','institution')),
    role_id INTEGER NOT NULL,
    institution_id INTEGER NULL,
    scope_node_type TEXT NOT NULL CHECK (scope_node_type IN ('platform','institution','campus','department','self')),
    scope_node_id INTEGER NOT NULL DEFAULT 0,
    yn INTEGER NOT NULL DEFAULT 1 CHECK (yn IN (0,1)),
    granted_by INTEGER NULL,
    granted_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CONSTRAINT uk_sys_user_role UNIQUE (user_id, role_type, role_id, scope_node_type, scope_node_id),
    CHECK ((role_type = 'platform' AND institution_id IS NULL) OR (role_type = 'institution' AND institution_id IS NOT NULL)),
    CHECK ((scope_node_type IN ('platform','self') AND scope_node_id = 0) OR (scope_node_type IN ('institution','campus','department') AND scope_node_id > 0)),
    CONSTRAINT fk_sys_user_role_user FOREIGN KEY (user_id) REFERENCES "sys_user" (id),
    CONSTRAINT fk_sys_user_role_institution FOREIGN KEY (institution_id) REFERENCES "org_institution" (id),
    CONSTRAINT fk_sys_user_role_granted_by FOREIGN KEY (granted_by) REFERENCES "sys_user" (id)
);

-- 审计日志：只追加
CREATE TABLE IF NOT EXISTS "sys_audit_log" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    occurred_at TEXT NOT NULL,
    operator_user_id INTEGER NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id INTEGER NULL,
    institution_id INTEGER NULL,
    campus_id INTEGER NULL,
    dept_id INTEGER NULL,
    target_user_id INTEGER NULL,
    result TEXT NOT NULL CHECK (result IN ('success','denied','error')),
    error_code TEXT NULL,
    request_id TEXT NULL,
    ip TEXT NULL,
    user_agent TEXT NULL,
    detail_json TEXT NULL,
    created_at TEXT NOT NULL,
    CONSTRAINT fk_sys_audit_log_operator FOREIGN KEY (operator_user_id) REFERENCES "sys_user" (id) ON DELETE SET NULL,
    CONSTRAINT fk_sys_audit_log_target FOREIGN KEY (target_user_id) REFERENCES "sys_user" (id) ON DELETE SET NULL,
    CONSTRAINT fk_sys_audit_log_institution FOREIGN KEY (institution_id) REFERENCES "org_institution" (id),
    CONSTRAINT fk_sys_audit_log_campus FOREIGN KEY (campus_id) REFERENCES "org_campus" (id),
    CONSTRAINT fk_sys_audit_log_dept FOREIGN KEY (dept_id) REFERENCES "org_department" (id)
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS "idx_dim_course_category_parent_id" ON "dim_course_category" ("parent_id");
CREATE INDEX IF NOT EXISTS "idx_dim_grade_parent_id" ON "dim_grade" ("parent_id");
CREATE INDEX IF NOT EXISTS "idx_org_campus_institution_id" ON "org_campus" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_org_department_institution_id" ON "org_department" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_org_department_campus_id" ON "org_department" ("campus_id");
CREATE INDEX IF NOT EXISTS "idx_org_department_parent_id" ON "org_department" ("parent_id");
CREATE INDEX IF NOT EXISTS "idx_org_staff_role_institution_id" ON "org_staff_role" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_staff_profile_user_id" ON "staff_profile" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_staff_profile_institution_id" ON "staff_profile" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_staff_profile_campus_id" ON "staff_profile" ("campus_id");
CREATE INDEX IF NOT EXISTS "idx_staff_profile_dept_id" ON "staff_profile" ("dept_id");
CREATE INDEX IF NOT EXISTS "idx_staff_profile_staff_role_id" ON "staff_profile" ("staff_role_id");
CREATE INDEX IF NOT EXISTS "idx_org_institution_manager_institution_id" ON "org_institution_manager" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_org_institution_manager_staff_id" ON "org_institution_manager" ("staff_id");
CREATE INDEX IF NOT EXISTS "idx_org_campus_manager_campus_id" ON "org_campus_manager" ("campus_id");
CREATE INDEX IF NOT EXISTS "idx_org_campus_manager_staff_id" ON "org_campus_manager" ("staff_id");
CREATE INDEX IF NOT EXISTS "idx_org_department_manager_department_id" ON "org_department_manager" ("department_id");
CREATE INDEX IF NOT EXISTS "idx_org_department_manager_staff_id" ON "org_department_manager" ("staff_id");
CREATE INDEX IF NOT EXISTS "idx_org_classroom_institution_id" ON "org_classroom" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_org_classroom_campus_id" ON "org_classroom" ("campus_id");
CREATE INDEX IF NOT EXISTS "idx_student_profile_user_id" ON "student_profile" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_student_profile_learner_identity_id" ON "student_profile" ("learner_identity_id");
CREATE INDEX IF NOT EXISTS "idx_student_profile_learning_goal_id" ON "student_profile" ("learning_goal_id");
CREATE INDEX IF NOT EXISTS "idx_student_profile_education_level_id" ON "student_profile" ("education_level_id");
CREATE INDEX IF NOT EXISTS "idx_student_profile_grade_id" ON "student_profile" ("grade_id");
CREATE INDEX IF NOT EXISTS "idx_series_institution_id" ON "series" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_series_created_by" ON "series" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_series_category_rel_series_id" ON "series_category_rel" ("series_id");
CREATE INDEX IF NOT EXISTS "idx_series_category_rel_category_id" ON "series_category_rel" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_institution_id" ON "series_cohort" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_series_id" ON "series_cohort" ("series_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_campus_id" ON "series_cohort" ("campus_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_head_teacher_id" ON "series_cohort" ("head_teacher_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_course_cohort_id" ON "series_cohort_course" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_session_series_cohort_course_id" ON "series_cohort_session" ("series_cohort_course_id");
CREATE INDEX IF NOT EXISTS "idx_series_cohort_session_room_id" ON "series_cohort_session" ("room_id");
CREATE INDEX IF NOT EXISTS "idx_session_teacher_rel_session_id" ON "session_teacher_rel" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_session_teacher_rel_teacher_id" ON "session_teacher_rel" ("teacher_id");
CREATE INDEX IF NOT EXISTS "idx_session_asset_session_id" ON "session_asset" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_session_asset_uploader_user_id" ON "session_asset" ("uploader_user_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_asset_id" ON "session_video" ("asset_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_chapter_video_id" ON "session_video_chapter" ("video_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_session_id" ON "session_homework" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_created_by" ON "session_homework" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_session_exam_session_id" ON "session_exam" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_session_exam_created_by" ON "session_exam" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_question_bank_institution_id" ON "question_bank" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_question_bank_category_id" ON "question_bank" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_question_bank_id" ON "question" ("bank_id");
CREATE INDEX IF NOT EXISTS "idx_question_question_type_id" ON "question" ("question_type_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_question_rel_homework_id" ON "session_homework_question_rel" ("homework_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_question_rel_question_id" ON "session_homework_question_rel" ("question_id");
CREATE INDEX IF NOT EXISTS "idx_session_exam_question_rel_exam_id" ON "session_exam_question_rel" ("exam_id");
CREATE INDEX IF NOT EXISTS "idx_session_exam_question_rel_question_id" ON "session_exam_question_rel" ("question_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_institution_id" ON "coupon" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_category_rel_coupon_id" ON "coupon_category_rel" ("coupon_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_category_rel_category_id" ON "coupon_category_rel" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_series_rel_coupon_id" ON "coupon_series_rel" ("coupon_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_series_rel_series_id" ON "coupon_series_rel" ("series_id");
CREATE INDEX IF NOT EXISTS "idx_series_exposure_log_user_id" ON "series_exposure_log" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_series_exposure_log_series_id" ON "series_exposure_log" ("series_id");
CREATE INDEX IF NOT EXISTS "idx_series_visit_log_user_id" ON "series_visit_log" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_series_visit_log_series_id" ON "series_visit_log" ("series_id");
CREATE INDEX IF NOT EXISTS "idx_series_visit_log_ref_exposure_id" ON "series_visit_log" ("ref_exposure_id");
CREATE INDEX IF NOT EXISTS "idx_series_search_log_user_id" ON "series_search_log" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_series_search_log_clicked_series_id" ON "series_search_log" ("clicked_series_id");
CREATE INDEX IF NOT EXISTS "idx_series_favorite_user_id" ON "series_favorite" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_series_favorite_series_id" ON "series_favorite" ("series_id");
CREATE INDEX IF NOT EXISTS "idx_shopping_cart_item_user_id" ON "shopping_cart_item" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_shopping_cart_item_cohort_id" ON "shopping_cart_item" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_consultation_record_user_id" ON "consultation_record" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_consultation_record_cohort_id" ON "consultation_record" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_consultation_record_consultant_user_id" ON "consultation_record" ("consultant_user_id");
CREATE INDEX IF NOT EXISTS "idx_consultation_record_source_channel_id" ON "consultation_record" ("source_channel_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_receive_record_user_coupon" ON "coupon_receive_record" (user_id, coupon_id);
CREATE INDEX IF NOT EXISTS "idx_coupon_receive_record_coupon_id" ON "coupon_receive_record" ("coupon_id");
CREATE INDEX IF NOT EXISTS "idx_coupon_receive_record_user_id" ON "coupon_receive_record" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_order_institution_id" ON "order" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_order_user_id" ON "order" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_order_student_id" ON "order" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_order_coupon_receive_record_id" ON "order" ("coupon_receive_record_id");
CREATE INDEX IF NOT EXISTS "idx_order_order_source_channel_id" ON "order" ("order_source_channel_id");
CREATE INDEX IF NOT EXISTS "idx_order_item_institution_id" ON "order_item" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_order_item_order_id" ON "order_item" ("order_id");
CREATE INDEX IF NOT EXISTS "idx_order_item_user_id" ON "order_item" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_order_item_student_id" ON "order_item" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_order_item_cohort_id" ON "order_item" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_payment_record_institution_id" ON "payment_record" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_payment_record_order_id" ON "payment_record" ("order_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_institution_id" ON "refund_request" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_order_id" ON "refund_request" ("order_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_order_item_id" ON "refund_request" ("order_item_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_payment_id" ON "refund_request" ("payment_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_user_id" ON "refund_request" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_student_id" ON "refund_request" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_refund_request_approver_user_id" ON "refund_request" ("approver_user_id");
CREATE INDEX IF NOT EXISTS "idx_student_cohort_rel_institution_id" ON "student_cohort_rel" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_student_cohort_rel_user_id" ON "student_cohort_rel" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_student_cohort_rel_student_id" ON "student_cohort_rel" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_student_cohort_rel_cohort_id" ON "student_cohort_rel" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_student_cohort_rel_order_item_id" ON "student_cohort_rel" ("order_item_id");
CREATE INDEX IF NOT EXISTS "idx_session_attendance_institution_id" ON "session_attendance" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_session_attendance_session_id" ON "session_attendance" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_session_attendance_cohort_id" ON "session_attendance" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_session_attendance_user_id" ON "session_attendance" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_session_attendance_student_id" ON "session_attendance" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_play_institution_id" ON "session_video_play" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_play_video_id" ON "session_video_play" ("video_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_play_user_id" ON "session_video_play" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_play_student_id" ON "session_video_play" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_session_video_play_event_play_session_id" ON "session_video_play_event" ("play_session_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_submission_institution_id" ON "session_homework_submission" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_submission_homework_id" ON "session_homework_submission" ("homework_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_submission_user_id" ON "session_homework_submission" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_submission_student_id" ON "session_homework_submission" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_submission_session_id" ON "session_homework_submission" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_session_homework_submission_corrected_by" ON "session_homework_submission" ("corrected_by");
CREATE INDEX IF NOT EXISTS "idx_session_exam_submission_institution_id" ON "session_exam_submission" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_session_exam_submission_exam_id" ON "session_exam_submission" ("exam_id");
CREATE INDEX IF NOT EXISTS "idx_session_exam_submission_user_id" ON "session_exam_submission" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_session_exam_submission_student_id" ON "session_exam_submission" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_topic_institution_id" ON "cohort_discussion_topic" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_topic_cohort_id" ON "cohort_discussion_topic" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_topic_creator_user_id" ON "cohort_discussion_topic" ("creator_user_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_post_institution_id" ON "cohort_discussion_post" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_post_topic_id" ON "cohort_discussion_post" ("topic_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_post_parent_post_id" ON "cohort_discussion_post" ("parent_post_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_discussion_post_author_user_id" ON "cohort_discussion_post" ("author_user_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_review_institution_id" ON "cohort_review" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_review_cohort_id" ON "cohort_review" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_review_user_id" ON "cohort_review" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_cohort_review_student_id" ON "cohort_review" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_institution_id" ON "service_ticket" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_user_id" ON "service_ticket" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_student_id" ON "service_ticket" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_order_item_id" ON "service_ticket" ("order_item_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_refund_request_id" ON "service_ticket" ("refund_request_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_assignee_user_id" ON "service_ticket" ("assignee_user_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_follow_record_ticket_id" ON "service_ticket_follow_record" ("ticket_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_follow_record_follow_user_id" ON "service_ticket_follow_record" ("follow_user_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_satisfaction_survey_user_id" ON "service_ticket_satisfaction_survey" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_satisfaction_survey_student_id" ON "service_ticket_satisfaction_survey" ("student_id");
CREATE INDEX IF NOT EXISTS "idx_service_ticket_satisfaction_survey_ticket_id" ON "service_ticket_satisfaction_survey" ("ticket_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_bill_institution_id" ON "teacher_compensation_bill" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_bill_teacher_id" ON "teacher_compensation_bill" ("teacher_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_bill_approver_user_id" ON "teacher_compensation_bill" ("approver_user_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_item_institution_id" ON "teacher_compensation_item" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_item_bill_id" ON "teacher_compensation_item" ("bill_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_item_teacher_id" ON "teacher_compensation_item" ("teacher_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_item_cohort_id" ON "teacher_compensation_item" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_teacher_compensation_item_session_id" ON "teacher_compensation_item" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_channel_commission_bill_institution_id" ON "channel_commission_bill" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_channel_commission_bill_channel_id" ON "channel_commission_bill" ("channel_id");
CREATE INDEX IF NOT EXISTS "idx_channel_commission_bill_approver_user_id" ON "channel_commission_bill" ("approver_user_id");
CREATE INDEX IF NOT EXISTS "idx_channel_commission_item_institution_id" ON "channel_commission_item" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_channel_commission_item_bill_id" ON "channel_commission_item" ("bill_id");
CREATE INDEX IF NOT EXISTS "idx_channel_commission_item_order_item_id" ON "channel_commission_item" ("order_item_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_institution_id" ON "risk_alert_event" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_related_user_id" ON "risk_alert_event" ("related_user_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_related_student_id" ON "risk_alert_event" ("related_student_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_cohort_id" ON "risk_alert_event" ("cohort_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_session_id" ON "risk_alert_event" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_order_item_id" ON "risk_alert_event" ("order_item_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_refund_request_id" ON "risk_alert_event" ("refund_request_id");
CREATE INDEX IF NOT EXISTS "idx_risk_alert_event_related_exam_attempt_id" ON "risk_alert_event" ("related_exam_attempt_id");
CREATE INDEX IF NOT EXISTS "idx_risk_disposal_record_alert_id" ON "risk_disposal_record" ("alert_id");
CREATE INDEX IF NOT EXISTS "idx_risk_disposal_record_handler_user_id" ON "risk_disposal_record" ("handler_user_id");
CREATE INDEX IF NOT EXISTS "idx_ugc_moderation_task_institution_id" ON "ugc_moderation_task" ("institution_id");
CREATE INDEX IF NOT EXISTS "idx_ugc_moderation_task_topic_id" ON "ugc_moderation_task" ("topic_id");
CREATE INDEX IF NOT EXISTS "idx_ugc_moderation_task_post_id" ON "ugc_moderation_task" ("post_id");
CREATE INDEX IF NOT EXISTS "idx_ugc_moderation_task_review_id" ON "ugc_moderation_task" ("review_id");
CREATE INDEX IF NOT EXISTS "idx_ugc_moderation_task_submit_user_id" ON "ugc_moderation_task" ("submit_user_id");
CREATE INDEX IF NOT EXISTS "idx_ugc_moderation_task_moderator_user_id" ON "ugc_moderation_task" ("moderator_user_id");
CREATE INDEX IF NOT EXISTS "idx_sys_permission_domain" ON "sys_permission" ("domain", "yn");
CREATE INDEX IF NOT EXISTS "idx_org_staff_role_institution" ON "org_staff_role" ("institution_id", "yn");
CREATE INDEX IF NOT EXISTS "idx_org_role_permission_role" ON "org_role_permission" ("role_id");
CREATE INDEX IF NOT EXISTS "idx_sys_platform_role_permission_role" ON "sys_platform_role_permission" ("role_id");
CREATE INDEX IF NOT EXISTS "idx_sys_user_role_user" ON "sys_user_role" ("user_id", "yn");
CREATE INDEX IF NOT EXISTS "idx_sys_user_role_institution" ON "sys_user_role" ("institution_id", "yn");
CREATE INDEX IF NOT EXISTS "idx_sys_user_role_role" ON "sys_user_role" ("role_type", "role_id");
CREATE INDEX IF NOT EXISTS "idx_sys_audit_log_time" ON "sys_audit_log" ("occurred_at");
CREATE INDEX IF NOT EXISTS "idx_sys_audit_log_operator" ON "sys_audit_log" ("operator_user_id");
CREATE INDEX IF NOT EXISTS "idx_sys_audit_log_institution" ON "sys_audit_log" ("institution_id", "occurred_at");
CREATE INDEX IF NOT EXISTS "idx_sys_audit_log_action" ON "sys_audit_log" ("action");
CREATE INDEX IF NOT EXISTS "idx_sys_audit_log_target" ON "sys_audit_log" ("target_user_id");

-- ============================================================
-- Integrity triggers
-- ============================================================

-- role_id 必须存在于 role_type 对应的角色表
CREATE TRIGGER IF NOT EXISTS trg_sys_user_role_validate_insert
BEFORE INSERT ON sys_user_role
WHEN (NEW.role_type = 'platform' AND NOT EXISTS (SELECT 1 FROM sys_platform_role WHERE id = NEW.role_id AND yn = 1))
   OR (NEW.role_type = 'institution' AND NOT EXISTS (SELECT 1 FROM org_staff_role WHERE id = NEW.role_id AND yn = 1))
BEGIN
    SELECT RAISE(ABORT, 'invalid role_id for role_type');
END;

CREATE TRIGGER IF NOT EXISTS trg_sys_user_role_validate_update
BEFORE UPDATE OF role_type, role_id ON sys_user_role
WHEN (NEW.role_type = 'platform' AND NOT EXISTS (SELECT 1 FROM sys_platform_role WHERE id = NEW.role_id AND yn = 1))
   OR (NEW.role_type = 'institution' AND NOT EXISTS (SELECT 1 FROM org_staff_role WHERE id = NEW.role_id AND yn = 1))
BEGIN
    SELECT RAISE(ABORT, 'invalid role_id for role_type');
END;

-- 审计日志只追加
CREATE TRIGGER IF NOT EXISTS trg_sys_audit_log_no_update
BEFORE UPDATE ON sys_audit_log
BEGIN
    SELECT RAISE(ABORT, 'sys_audit_log is append-only');
END;

CREATE TRIGGER IF NOT EXISTS trg_sys_audit_log_no_delete
BEFORE DELETE ON sys_audit_log
BEGIN
    SELECT RAISE(ABORT, 'sys_audit_log is append-only');
END;

COMMIT;
PRAGMA foreign_keys = ON;
