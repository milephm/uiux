import { expect, test } from 'vitest';
import { isRole, leavesNoManager, PASSWORD_MIN, passwordProblem, usernameProblem } from './accounts';

test('a password is at least PASSWORD_MIN characters and does not contain the user name', () => {
  expect(passwordProblem('a'.repeat(PASSWORD_MIN - 1), 'lan')).toBe('Mật khẩu cần ít nhất 10 ký tự.');
  expect(passwordProblem('rau-muong-xao-toi', 'lan')).toBeNull();
  expect(passwordProblem('Lan-2026-mat-khau', 'lan')).toBe('Mật khẩu không được chứa tên đăng nhập.');
  expect(passwordProblem('x'.repeat(201), 'lan')).toBe('Mật khẩu tối đa 200 ký tự.');
});

test('a user name is lower case letters, digits and _, starting with a letter', () => {
  expect(usernameProblem('minh_2')).toBeNull();
  for (const bad of ['M', 'Minh', '2minh', 'minh tu', 'mính', 'a'.repeat(33)]) expect(usernameProblem(bad), bad).not.toBeNull();
});

test('roles, and the last manager cannot be taken away', () => {
  expect(isRole('manager') && isRole('staff')).toBe(true);
  expect(isRole('admin')).toBe(false);
  expect(leavesNoManager(1, 1)).toBe(true);
  expect(leavesNoManager(2, 1)).toBe(false);
  expect(leavesNoManager(1, 0)).toBe(false);
});
