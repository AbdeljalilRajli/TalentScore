import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from './config';

export interface SavedLetter {
  id: string;
  company: string;
  role: string;
  content: string;
  createdAt: number;
}

const LOCAL_KEY = 'talentscore_coverletters';
const col = (uid: string) => collection(db, 'users', uid, 'coverLetters');

const readLocal = (): SavedLetter[] => {
  try {
    return (JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]') as Array<SavedLetter & { createdAt: string | number }>).map((l) => ({
      ...l,
      createdAt: typeof l.createdAt === 'number' ? l.createdAt : new Date(l.createdAt).getTime(),
    }));
  } catch {
    return [];
  }
};

const writeLocal = (letters: SavedLetter[]) => localStorage.setItem(LOCAL_KEY, JSON.stringify(letters.slice(0, 20)));

/** Letters live in the account when signed in, and in this browser otherwise. */
export const listLetters = async (uid?: string): Promise<SavedLetter[]> => {
  if (!uid) return readLocal();
  const snap = await getDocs(query(col(uid), orderBy('createdAt', 'desc'), limit(30)));
  return snap.docs.map((d) => {
    const data = d.data() as { company: string; role: string; content: string; createdAt?: Timestamp };
    return { id: d.id, company: data.company, role: data.role, content: data.content, createdAt: data.createdAt?.toMillis() ?? Date.now() };
  });
};

export const saveLetter = async (uid: string | undefined, letter: Omit<SavedLetter, 'id' | 'createdAt'>): Promise<SavedLetter> => {
  if (!uid) {
    const saved = { ...letter, id: `${Date.now()}`, createdAt: Date.now() };
    writeLocal([saved, ...readLocal()]);
    return saved;
  }
  const ref = await addDoc(col(uid), { ...letter, createdAt: serverTimestamp() });
  return { ...letter, id: ref.id, createdAt: Date.now() };
};

export const removeLetter = async (uid: string | undefined, id: string) => {
  if (!uid) {
    writeLocal(readLocal().filter((l) => l.id !== id));
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'coverLetters', id));
};

/** Move letters saved in this browser into the account after signing in. */
export const migrateLocalLetters = async (uid: string) => {
  const local = readLocal();
  if (!local.length) return;
  for (const l of local) await addDoc(col(uid), { company: l.company, role: l.role, content: l.content, createdAt: serverTimestamp() });
  localStorage.removeItem(LOCAL_KEY);
};
