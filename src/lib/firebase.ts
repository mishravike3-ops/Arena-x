import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Real Firebase web configuration for project arena-x1
const firebaseConfig = {
  apiKey: 'AIzaSyBoAd4DwGhnKJ-N45fv6zwMg5mCa1_pzIg',
  authDomain: 'arena-x1.firebaseapp.com',
  projectId: 'arena-x1',
  storageBucket: 'arena-x1.firebasestorage.app',
  messagingSenderId: '299319985511',
  appId: '1:299319985511:web:16cf5f39cbbc3d3a6f9bc2',
  measurementId: 'G-JB34BR0MR4',
};

export const INITIAL_ADMIN_EMAIL = 'rakeshmishra67899@gmail.com';
export const ADMIN_EMAILS = [
  'rakeshmishra67899@gmail.com',
  'ganeshbhise004@gmail.com',
] as const;

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export async function initAnalyticsSafely() {
  try {
    if (typeof window !== 'undefined' && (await isSupported())) {
      return getAnalytics(app);
    }
  } catch {
    return null;
  }
  return null;
}

// Keep user-facing error messages concise and free of internal server/project names.
export function getReadableAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const message = error instanceof Error ? error.message : String(error);

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || message.includes('auth/invalid-credential')) {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/user-not-found' || message.includes('auth/user-not-found')) {
    return 'No account found with this email.';
  }
  if (code === 'auth/email-already-in-use' || message.includes('auth/email-already-in-use')) {
    return 'This email is already registered.';
  }
  if (code === 'auth/weak-password' || message.includes('auth/weak-password')) {
    return 'Use at least 8 characters for your password.';
  }
  if (code === 'auth/too-many-requests' || message.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait and try again.';
  }
  if (code === 'auth/popup-blocked' || message.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked. Please allow popups and try again.';
  }
  if (code === 'auth/popup-closed-by-user' || message.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed.';
  }
  if (code === 'auth/unauthorized-domain' || message.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for sign-in.';
  }
  if (code === 'auth/operation-not-allowed' || message.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is currently unavailable.';
  }
  if (code === 'auth/account-exists-with-different-credential' || message.includes('auth/account-exists-with-different-credential')) {
    return 'This email is linked to another sign-in method.';
  }
  if (code === 'auth/network-request-failed' || message.includes('auth/network-request-failed')) {
    return 'Network error. Check your connection and try again.';
  }
  if (code === 'auth/requires-recent-login' || message.includes('auth/requires-recent-login')) {
    return 'Please sign in again before changing your password.';
  }
  return 'Could not sign in. Please try again.';
}

export function getReadableStorageError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  if (code === 'storage/unauthorized') {
    return 'Upload not permitted.';
  }
  if (code === 'storage/quota-exceeded') {
    return 'Storage limit reached.';
  }
  return 'Upload failed. Please try again.';
}
