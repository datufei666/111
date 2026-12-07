export type ScopeType = "platform" | "institution" | "campus" | "department" | "self";

export type UserType = "platform" | "staff" | "learner";

export type UserStatus = "active" | "disabled";

export type MembershipStatus = "active" | "disabled";

export type RoleType = "platform" | "institution";

export type PersonaId =
  | "platform_admin"
  | "platform_operator"
  | "institution_admin"
  | "campus_admin"
  | "department_manager"
  | "learner";

export interface Permission {
  code: string;
  name: string;
  domain: string;
  risk: "normal" | "sensitive";
  assignable: boolean;
  description: string;
}

export interface Institution {
  id: string;
  code: string;
  name: string;
  type: "training_center" | "school" | "education_brand";
  typeLabel: string;
  province: string;
  city: string;
  district: string;
  address: string;
  contact: string;
  status: "active" | "disabled";
}

export interface Campus {
  id: string;
  institutionId: string;
  code: string;
  name: string;
  city: string;
  district: string;
  status: "active" | "disabled";
}

export interface Department {
  id: string;
  institutionId: string;
  campusId: string | null;
  code: string;
  name: string;
  status: "active" | "disabled";
}

export interface Role {
  id: string;
  institutionId: string | null;
  code: string;
  name: string;
  category: "platform" | "management" | "teacher" | "academic" | "sales" | "operations" | "service";
  scopeType: ScopeType;
  builtIn: boolean;
  status: "active" | "disabled";
  permissionCodes: string[];
  description: string;
  userCount: number;
}

export interface RoleRef {
  roleCode: string;
  scopeType: ScopeType;
  scopeLabel: string;
  primary: boolean;
}

export interface User {
  id: string;
  nickname: string;
  realName: string;
  mobile: string;
  email: string;
  gender: "female" | "male" | "";
  birthday: string;
  userType: UserType;
  institutionId: string | null;
  campusId: string | null;
  deptId: string | null;
  staffNo: string | null;
  roles: RoleRef[];
  status: UserStatus;
  membershipStatus: MembershipStatus;
  lastLoginAt: string | null;
  createdAt: string;
  avatarColor: string;
  isLearner?: boolean;
  remark?: string;
}

export interface Persona {
  id: PersonaId;
  name: string;
  title: string;
  scope: string;
  institutionId: string | null;
  campusId: string | null;
  deptId: string | null;
  permissions: string[];
  avatarColor: string;
  description: string;
}

export interface AuditLog {
  id: string;
  action: string;
  actionLabel: string;
  operator: string;
  operatorRole: string;
  target: string;
  institutionId: string | null;
  campusId: string | null;
  deptId: string | null;
  result: "success" | "denied" | "error";
  errorCode: string | null;
  time: string;
  requestId: string;
  detail: Record<string, string>;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: "success" | "warn" | "danger";
}
