import { useState } from 'react';
import { ApiFailure } from '../../api/client';
import type { Validated } from '../../domain/validate';
import { useAdmin } from '../../state/admin';
import type { FieldErrors } from './fieldErrors';

const GENERIC_ERROR = 'Chưa lưu được. Thử lại sau.';

/**
 * The save button of an editor: validates the form with the shared validator, sends the document, and keeps what
 * the person must see: a message per field, a conflict (someone else saved first), or another failure.
 */
export function useSave<T>(opts: { validate: () => Validated<T>; send: (doc: T) => Promise<void>; saved?: boolean }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [conflict, setConflict] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(opts.saved ?? false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setSaved(false);
    setConflict(null);
    setFailure(null);
    const checked = opts.validate();
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await opts.send(checked.value);
      setSaved(true);
    } catch (e) {
      if (!(e instanceof ApiFailure)) throw e;
      if (e.code === 'conflict') setConflict(e.message);
      else if (e.code === 'invalid' && Object.keys(e.fields).length > 0) setErrors(e.fields);
      else {
        setFailure(e.code === 'network' ? GENERIC_ERROR : e.message);
        if (e.status === 401) void useAdmin.getState().refresh(); // the session ended: the guard sends the user to sign in
      }
    } finally {
      setBusy(false);
    }
  };
  return { errors, conflict, failure, saved, busy, submit };
}
