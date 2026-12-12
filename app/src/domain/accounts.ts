// Back-office accounts (Phase 3): roles, the rules for user names and passwords, and what the audit log says.

export type Role = 'manager' | 'staff';
export const ROLES: readonly Role[] = ['manager', 'staff'];
export const ROLE_LABEL: Record<Role, string> = { manager: 'Quản lý', staff: 'Nhân viên' };

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;
export const USERNAME_RE = /^[a-z][a-z0-9_]{1,31}$/;

export const isRole = (v: unknown): v is Role => v === 'manager' || v === 'staff';

/** Why a new password is refused, or null when it is fine. */
export function passwordProblem(password: string, username: string): string | null {
  if (password.length < PASSWORD_MIN) return `Mật khẩu cần ít nhất ${String(PASSWORD_MIN)} ký tự.`;
  if (password.length > PASSWORD_MAX) return `Mật khẩu tối đa ${String(PASSWORD_MAX)} ký tự.`;
  if (password.toLowerCase().includes(username.toLowerCase())) return 'Mật khẩu không được chứa tên đăng nhập.';
  return null;
}

/** Why a new user name is refused, or null when it is fine. */
export function usernameProblem(username: string): string | null {
  return USERNAME_RE.test(username) ? null : 'Tên đăng nhập 2–32 ký tự: chữ thường không dấu, số và _, bắt đầu bằng chữ.';
}

/**
 * Whether taking the manager role from `count` of `managers` accounts (by a role change or removal) would leave the
 * association with no one who can manage accounts.
 */
export const leavesNoManager = (managers: number, removing: number): boolean => managers - removing < 1;

/** Every kind of change the audit log records, with how the log page says it. */
export const AUDIT_LABEL = {
  'stall.create': 'Thêm quán',
  'stall.save': 'Sửa quán',
  'dish.create': 'Thêm món',
  'dish.save': 'Sửa món',
  'stall.pin': 'Tạo mã PIN mới',
  'stall.ask': 'Nhắn quán',
  'correction.decide': 'Xử lý góp ý',
  'booking.decide': 'Quyết định yêu cầu tour',
  'booking.askStalls': 'Hỏi các quán về đoàn',
  'registration.decide': 'Xử lý đăng ký quán',
  'tour.save': 'Sửa tour',
  'photo.upload': 'Tải ảnh lên',
  'demo.clock': 'Đặt đồng hồ trình diễn',
  'demo.reset': 'Đặt lại dữ liệu mẫu',
  'account.create': 'Thêm tài khoản',
  'account.remove': 'Xoá tài khoản',
  'account.role': 'Đổi vai trò',
  'account.resetPassword': 'Đặt lại mật khẩu',
  'account.unlock': 'Mở khoá tài khoản',
  'account.password': 'Đổi mật khẩu của mình',
} as const;
export type AuditAction = keyof typeof AUDIT_LABEL;
