/** Turns a Firestore error into something a person can act on, and logs the details for debugging */
export const firestoreMessage = (e: unknown, what: string) => {
  const code = (e as { code?: string })?.code ?? '';
  console.error(`Firestore: could not ${what}`, code, e);
  if (code === 'permission-denied') {
    return `Could not ${what}: access was refused. The Firestore security rules need to allow users/{uid}/...`;
  }
  if (code === 'unavailable' || code === 'deadline-exceeded') return `Could not ${what}: no connection to the database. Check your internet`;
  if (code === 'unauthenticated') return `Could not ${what}: your sign-in expired. Sign in again`;
  if (code === 'failed-precondition') return `Could not ${what}: the database needs an index. See the browser console for the link`;
  return `Could not ${what}. Refresh to try again`;
};
