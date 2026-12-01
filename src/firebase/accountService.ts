import {
  EmailAuthProvider,
  GoogleAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  type User,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from './config';

/** Every collection the app writes under users/{uid} */
const USER_COLLECTIONS = ['resumes', 'applications', 'coverLetters'];

/** Keys this app keeps in the browser */
const LOCAL_KEYS = [
  'lastResumeData',
  'editResumeData',
  'editResumeId',
  'pendingResumeData',
  'pendingResumeTemplate',
  'pendingResumeAction',
  'pending_tracker_form',
  'pending_tracker_redirect',
  'talentscore_coverletters',
  'ts_ai_cache_v1',
  'ts_scored_once',
];
const SESSION_KEYS = ['ts_last_analysis', 'ts_prefill_resume'];

export type SignInMethod = 'google' | 'password';

export const signInMethod = (user: User): SignInMethod =>
  user.providerData.some((p) => p.providerId === 'password') ? 'password' : 'google';

/**
  Firebase only deletes an account after a recent sign-in, so confirm who it is first.
  Done before anything is deleted, so a failed confirmation never leaves an empty account behind.
*/
export const confirmIdentity = async (user: User, password?: string) => {
  if (signInMethod(user) === 'password') {
    if (!user.email || !password) throw new Error('Enter your password to confirm');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }
};

const deleteCollection = async (uid: string, name: string) => {
  const snap = await getDocs(collection(db, 'users', uid, name));
  // Firestore batches hold up to 500 writes
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
};

/** Deletes everything stored for the user, then the account itself, then this browser's copies. */
export const deleteAccount = async (user: User, password?: string) => {
  await confirmIdentity(user, password);
  const uid = user.uid;
  for (const name of USER_COLLECTIONS) await deleteCollection(uid, name);
  await deleteDoc(doc(db, 'users', uid)).catch(() => undefined);
  await deleteUser(user);
  LOCAL_KEYS.forEach((k) => localStorage.removeItem(k));
  SESSION_KEYS.forEach((k) => sessionStorage.removeItem(k));
};

/** Readable messages for the errors a person can actually hit here */
export const deleteErrorMessage = (e: unknown) => {
  const code = (e as { code?: string })?.code ?? '';
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return 'That password is not right';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'The Google window was closed before confirming';
  if (code === 'auth/user-mismatch') return 'Confirm with the same Google account you signed in with';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a minute and try again';
  if (code === 'auth/network-request-failed') return 'No connection. Check your internet and try again';
  if (code === 'permission-denied') return 'Some of your data could not be deleted, so the account was kept. Try again in a moment';
  return e instanceof Error ? e.message : 'Something went wrong. Nothing was deleted';
};
