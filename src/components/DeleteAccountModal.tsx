import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { deleteAccount, deleteErrorMessage, signInMethod } from '../firebase/accountService';
import { Modal, Field } from './ui';
import { ActionButton } from './motion-ui';
import { useToast } from './Toast';

const WHAT_GOES = [
  'Saved resumes from the builder',
  'Applications in your tracker, with their scores and notes',
  'Saved cover letters',
  'Your sign-in and profile',
];

/** Permanent account deletion. Asks the person to type a word and confirm who they are first. */
const DeleteAccountModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [typed, setTyped] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setTyped('');
      setPassword('');
      setError('');
    }
  }, [open]);

  if (!user) return null;
  const method = signInMethod(user);
  const ready = typed.trim().toLowerCase() === 'delete' && (method === 'google' || password.length > 0);

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteAccount(user, method === 'password' ? password : undefined);
      onClose();
      showToast('Your account and everything saved in it were deleted', 'success');
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch (e) {
      setError(deleteErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title="Delete your account"
      description="This cannot be undone"
      footer={
        <>
          <button onClick={onClose} disabled={busy} className="btn-ghost">
            Cancel
          </button>
          <ActionButton
            onClick={run}
            disabled={!ready}
            busy={busy}
            label={method === 'google' ? 'Confirm with Google and delete' : 'Delete account'}
            busyLabel="Deleting"
            className="btn-primary h-10 !bg-error-600 hover:!bg-error-700"
          />
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="text-[15px] text-neutral-800">
            This permanently deletes <span className="font-medium">{user.email}</span> and everything saved with it:
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-neutral-700">
            {WHAT_GOES.map((w) => (
              <li key={w} className="flex gap-2.5">
                <span className="mt-[7px] h-1 w-1 rounded-full bg-neutral-400 shrink-0" />
                {w}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-neutral-500">Drafts and cached AI answers kept in this browser are cleared too.</p>
        </div>

        <Field label="Type delete to confirm">
          <input className="field" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
        </Field>

        {method === 'password' ? (
          <Field label="Your password">
            <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </Field>
        ) : (
          <p className="text-sm text-neutral-600">A Google window opens to confirm it is you before anything is deleted.</p>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg bg-error-50 border border-error-200 px-3.5 py-2.5 text-sm text-error-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default DeleteAccountModal;
