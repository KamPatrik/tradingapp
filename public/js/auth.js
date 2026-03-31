import { firebaseConfig } from './config.js';

// Initialize Firebase (compat SDK loaded globally via <script>)
const app = firebase.initializeApp(firebaseConfig);
export const auth = firebase.auth();
export const db = firebase.firestore();

// ── Auth functions ─────────────────────────────────────

export function onAuthChange(callback) {
  return auth.onAuthStateChanged(callback);
}

export async function signIn(email, password) {
  return auth.signInWithEmailAndPassword(email, password);
}

export async function signUp(email, password, displayName) {
  const cred = await auth.createUserWithEmailAndPassword(email, password);
  await cred.user.updateProfile({ displayName });
  await db.collection('users').doc(cred.user.uid).set({
    email, displayName,
    createdAt: new Date().toISOString(),
    apiKey: '', accountMode: 'live', currency: 'EUR',
  });
  return cred;
}

export async function signInWithGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  const cred = await auth.signInWithPopup(provider);
  const doc = await db.collection('users').doc(cred.user.uid).get();
  if (!doc.exists) {
    await db.collection('users').doc(cred.user.uid).set({
      email: cred.user.email,
      displayName: cred.user.displayName,
      createdAt: new Date().toISOString(),
      apiKey: '', accountMode: 'live', currency: 'EUR',
    });
  }
  return cred;
}

export async function logout() {
  return auth.signOut();
}
