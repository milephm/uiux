import { useState } from 'react';
import type { FormEvent } from 'react';
import { KeyRound, LockOpen, Trash2, UserPlus } from 'lucide-react';
import {
  ApiFailure, changeOwnPassword, createAccount, removeAccount, resetAccountPassword, setAccountRole, unlockAccount,
} from '../../api/client';
import { PASSWORD_MIN, passwordProblem, ROLE_LABEL, ROLES, usernameProblem, type Role } from '../../domain/accounts';
import { vnDate, vnTime } from '../../domain/time';
import type { AdminAccount } from '../../shared/api';
import { useAdmin, useIsManager } from '../../state/admin';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';

// The accounts part of Cài đặt (Phase 3): everyone changes their own password; a manager adds and removes accounts,
// sets roles, unlocks and gives a new password to someone who lost theirs.

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';
const FIELD = 'outline-sun min-h-11 w-full rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary';
const errorText = (e: unknown): string => (e instanceof ApiFailure && e.code !== 'network' ? e.message : GENERIC_ERROR);
const isoToLine = (iso: string): string => {
  const [y, m, d] = vnDate(new Date(iso)).split('-');
  return `${vnTime(new Date(iso))} ${d}/${m}/${y}`;
};

type Said = { ok: boolean; text: string } | null;
function Said({ said }: { said: Said }) {
  if (!said) return null;
  return said.ok
    ? <p role="status" className="rounded-xl bg-ok-tint p-3 font-bold">{said.text}</p>
    : <p role="alert" className="text-sm font-bold text-primary">{said.text}</p>;
}

/** A password the manager hands over: shown once, with a way to copy it. */
function OneTime({ username, password }: { username: string; password: string }) {
  return (
    <div role="status" className="outline-sun flex flex-col gap-1 rounded-xl bg-ok-tint p-3">
      <p className="font-bold">{`Mật khẩu của ${username}:`}</p>
      <p className="font-mono text-xl font-bold tracking-wider select-all">{password}</p>
      <p className="text-sm">Đưa tận tay hoặc đọc qua điện thoại. Trang sẽ không hiện lại mật khẩu này; người đó nên đổi sau khi đăng nhập.</p>
    </div>
  );
}

function OwnPassword({ username }: { username: string }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [said, setSaid] = useState<Said>(null);
  const [busy, setBusy] = useState(false);
  const problem = next === '' ? null : passwordProblem(next, username);
  const mismatch = again !== '' && again !== next;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (problem !== null || mismatch || current === '' || next === '') {
      setSaid({ ok: false, text: problem ?? (mismatch ? 'Hai lần nhập mật khẩu mới chưa giống nhau.' : 'Nhập đủ ba ô.') });
      return;
    }
    setBusy(true);
    setSaid(null);
    try {
      await changeOwnPassword(current, next);
      setCurrent(''); setNext(''); setAgain('');
      setSaid({ ok: true, text: 'Đã đổi mật khẩu. Các máy khác đang đăng nhập tài khoản này đã bị đăng xuất.' });
    } catch (err) {
      setSaid({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="flex flex-col gap-3" aria-labelledby="tools-own" onSubmit={(e) => { void submit(e); }} noValidate>
      <h2 id="tools-own">Mật khẩu của tôi</h2>
      <label className="flex flex-col gap-1 text-sm font-semibold">Mật khẩu hiện tại
        <input type="password" autoComplete="current-password" className={FIELD} value={current} onChange={(e) => { setCurrent(e.target.value); setSaid(null); }} />
      </label>
      <div className="flex flex-col gap-1 text-sm font-semibold">
        <label htmlFor="own-next">Mật khẩu mới</label>
        <input id="own-next" type="password" autoComplete="new-password" className={FIELD} value={next} aria-invalid={problem !== null}
          aria-describedby="own-next-hint" onChange={(e) => { setNext(e.target.value); setSaid(null); }} />
        <span id="own-next-hint" className={`text-sm font-normal ${problem ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
          {problem ?? `Ít nhất ${String(PASSWORD_MIN)} ký tự, không chứa tên đăng nhập. Một câu ngắn dễ nhớ là tốt.`}
        </span>
      </div>
      <label className="flex flex-col gap-1 text-sm font-semibold">Nhập lại mật khẩu mới
        <input type="password" autoComplete="new-password" className={FIELD} value={again} aria-invalid={mismatch} onChange={(e) => { setAgain(e.target.value); setSaid(null); }} />
      </label>
      <Button type="submit" disabled={busy}>Đổi mật khẩu</Button>
      <Said said={said} />
    </form>
  );
}

function AccountRow({ a, me, manager, onDone }: {
  a: AdminAccount; me: string; manager: boolean; onDone: (said: Said, oneTime?: { username: string; password: string }) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const role: Role = a.role ?? 'staff';
  const self = a.username === me;
  const run = async (call: () => Promise<{ said: string; oneTime?: { username: string; password: string } }>) => {
    setBusy(true);
    try {
      const r = await call();
      await onDone({ ok: true, text: r.said }, r.oneTime);
    } catch (err) {
      await onDone({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };
  const other: Role = role === 'manager' ? 'staff' : 'manager';
  return (
    <li className="outline-sun flex flex-col gap-2 rounded-[1.5rem] bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold">{a.username}{self ? ' (bạn)' : ''}</span>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${role === 'manager' ? 'bg-pop text-pop-foreground' : 'bg-band'}`}>{ROLE_LABEL[role]}</span>
      </div>
      <span className="text-sm text-muted-foreground">
        {a.lastSignIn === null ? 'Chưa đăng nhập lần nào' : `Đăng nhập lần cuối: ${isoToLine(a.lastSignIn)}`}
        {a.locked && <strong className="text-primary"> · Đang bị khoá 15 phút</strong>}
      </span>
      {manager && !self && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => { void run(async () => {
            const r = await resetAccountPassword(a.username);
            return { said: `Đã đặt mật khẩu mới cho ${a.username}; tài khoản đã bị đăng xuất ở mọi máy.`, oneTime: r };
          }); }}><KeyRound size={16} aria-hidden="true" />Đặt mật khẩu mới</Button>
          {a.locked && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => { void run(async () => {
              await unlockAccount(a.username);
              return { said: `Đã mở khoá ${a.username}.` };
            }); }}><LockOpen size={16} aria-hidden="true" />Mở khoá</Button>
          )}
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => { void run(async () => {
            await setAccountRole(a.username, other);
            return { said: `${a.username} giờ là ${ROLE_LABEL[other].toLowerCase()}.` };
          }); }}>{`Đổi thành ${ROLE_LABEL[other].toLowerCase()}`}</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setRemoving(true); }}><Trash2 size={16} aria-hidden="true" />Xoá</Button>
        </div>
      )}
      <Sheet open={removing} onClose={() => { setRemoving(false); }} title={`Xoá tài khoản ${a.username}? Người này sẽ bị đăng xuất và không đăng nhập được nữa. Nhật ký vẫn giữ những việc họ đã làm.`}>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => { setRemoving(false); void run(async () => {
            await removeAccount(a.username);
            return { said: `Đã xoá tài khoản ${a.username}.` };
          }); }}>Xoá</Button>
          <Button variant="secondary" onClick={() => { setRemoving(false); }}>Không</Button>
        </div>
      </Sheet>
    </li>
  );
}

function AddAccount({ onDone }: { onDone: (said: Said, oneTime?: { username: string; password: string }) => Promise<void> }) {
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [busy, setBusy] = useState(false);
  const problem = username === '' ? null : usernameProblem(username);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (username === '' || problem !== null) return;
    setBusy(true);
    try {
      const r = await createAccount(username, role);
      setUsername('');
      await onDone({ ok: true, text: `Đã thêm ${r.username} (${ROLE_LABEL[r.role].toLowerCase()}).` }, r);
    } catch (err) {
      await onDone({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="outline-sun flex flex-col gap-3 rounded-[1.5rem] bg-band p-3" aria-labelledby="tools-add" onSubmit={(e) => { void submit(e); }} noValidate>
      <h3 id="tools-add" className="font-extrabold">Thêm tài khoản</h3>
      <div className="flex flex-col gap-1 text-sm font-semibold">
        <label htmlFor="add-username">Tên đăng nhập</label>
        <input id="add-username" className={FIELD} autoComplete="off" value={username} aria-invalid={problem !== null} aria-describedby="add-hint"
          onChange={(e) => { setUsername(e.target.value.trim().toLowerCase()); }} />
        <span id="add-hint" className={`text-sm font-normal ${problem ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
          {problem ?? 'Chữ thường không dấu, ví dụ mai hoặc thu_ha.'}
        </span>
      </div>
      <label className="flex flex-col gap-1 text-sm font-semibold">Vai trò
        <select className={FIELD} value={role} onChange={(e) => { setRole(e.target.value as Role); }}>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </label>
      <Button type="submit" disabled={busy || username === '' || problem !== null}><UserPlus size={18} aria-hidden="true" />Thêm và tạo mật khẩu</Button>
    </form>
  );
}

export function AdminAccounts() {
  const accounts = useAdmin((s) => s.overview?.accounts ?? []);
  const me = useAdmin((s) => s.overview?.username ?? '');
  const refresh = useAdmin((s) => s.refresh);
  const manager = useIsManager();
  const [said, setSaid] = useState<Said>(null);
  const [oneTime, setOneTime] = useState<{ username: string; password: string } | null>(null);
  const done = async (next: Said, password?: { username: string; password: string }) => {
    setSaid(next);
    setOneTime(password ?? null);
    await refresh();
  };
  return (
    <>
      <OwnPassword username={me} />
      <section className="flex flex-col gap-3" aria-labelledby="tools-accounts">
        <h2 id="tools-accounts">Tài khoản</h2>
        <p className="text-sm text-muted-foreground">
          Quản lý: thêm, xoá tài khoản, đặt mật khẩu mới, sửa tour và đặt lại dữ liệu mẫu. Nhân viên: mọi việc hằng ngày.
        </p>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {accounts.map((a) => <AccountRow key={a.username} a={a} me={me} manager={manager} onDone={done} />)}
        </ul>
        <Said said={said} />
        {oneTime && <OneTime username={oneTime.username} password={oneTime.password} />}
        {manager
          ? <AddAccount onDone={done} />
          : <p className="text-sm text-muted-foreground">Quên mật khẩu? Nhờ một tài khoản quản lý đặt mật khẩu mới.</p>}
      </section>
    </>
  );
}
