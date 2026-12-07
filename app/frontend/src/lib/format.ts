export function formatNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function maskMobile(value: string | null | undefined): string {
  if (!value) return "—";
  return value.replace(/^(\d{3})\d+(\d{4})$/, "$1****$2");
}

export function maskEmail(value: string | null | undefined): string {
  if (!value) return "—";
  const [name, domain] = value.split("@");
  if (!domain) return value;
  return `${name.slice(0, 2)}***@${domain}`;
}

export function initials(value: string): string {
  return value.trim().slice(0, 1) || "?";
}

export function orgLine(user: {
  institutionId: string | null;
  campusId: string | null;
  deptId: string | null;
}, names: { institution: (id: string | null) => string; campus: (id: string | null) => string; department: (id: string | null) => string }): string {
  if (!user.institutionId) return "平台账号";
  const parts = [names.institution(user.institutionId)];
  if (user.campusId) parts.push(names.campus(user.campusId));
  if (user.deptId) parts.push(names.department(user.deptId));
  return parts.join(" / ");
}
