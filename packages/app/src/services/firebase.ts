// Firebase project "spell-sum". These web keys identify the project; they are not secrets.
// Access is controlled by Authentication and the Firestore/Storage security rules, not by hiding this file.
// Everything is loaded lazily so the app stays small until the backend is switched on.
import type { FirebaseApp } from 'firebase/app';

export const firebaseConfig = {
  apiKey: 'AIzaSyAF1YyONRhii7JEHRUdl63_qpk1FCllqgg',
  authDomain: 'spell-sum.firebaseapp.com',
  projectId: 'spell-sum',
  storageBucket: 'spell-sum.firebasestorage.app',
  messagingSenderId: '788674475894',
  appId: '1:788674475894:web:f9505db31df499df58ec57',
  measurementId: 'G-T8TRRK9J01',
};

let appPromise: Promise<FirebaseApp> | null = null;

export function firebaseApp(): Promise<FirebaseApp> {
  appPromise ??= import('firebase/app').then(({ initializeApp, getApps }) => getApps()[0] ?? initializeApp(firebaseConfig));
  return appPromise;
}

export async function firebaseAuth() {
  const [{ getAuth }, app] = await Promise.all([import('firebase/auth'), firebaseApp()]);
  return getAuth(app);
}

export async function firestore() {
  const [{ getFirestore }, app] = await Promise.all([import('firebase/firestore'), firebaseApp()]);
  return getFirestore(app);
}

export async function storage() {
  const [{ getStorage }, app] = await Promise.all([import('firebase/storage'), firebaseApp()]);
  return getStorage(app);
}
