'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';

import { firestoreService } from '@/services/firestore.service';

export function useAdminAuth() {
  const router = useRouter();
  const { user, isAuthenticated, login, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Synchronize Firebase Auth listener with Zustand authStore & Firestore user profile
  useEffect(() => {
    try {
      const unsubscribe = onAuthStateChanged(
        auth,
        (fbUser: FirebaseUser | null) => {
          if (fbUser) {
            const role = fbUser.email === 'admin@reckonbot.com' ? 'admin' : 'operator';
            const name = fbUser.displayName || fbUser.email?.split('@')[0] || 'Operator';
            login(
              fbUser.email || 'operator@reckonbot.com',
              name,
              fbUser.photoURL || undefined,
              role,
              fbUser.uid
            );
            // Non-blocking user profile sync to Firestore
            firestoreService.syncUserProfile(fbUser.uid, {
              name,
              email: fbUser.email || '',
              avatarUrl: fbUser.photoURL || undefined,
              role,
            });
          } else {
            logout();
          }
          setLoading(false);
        },
        (error) => {
          console.warn('Firebase Auth state listener notice:', error);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.warn('Firebase Auth initialization notice:', err);
      setLoading(false);
    }
  }, [login, logout]);

  const signIn = async (email: string, pass: string): Promise<boolean> => {
    setAuthError(null);
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      const fbUser = userCredential.user;

      login(
        fbUser.email || email,
        fbUser.displayName || fbUser.email?.split('@')[0] || 'Admin Operator',
        fbUser.photoURL || undefined,
        'admin',
        fbUser.uid
      );
      setLoading(false);
      return true;
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      let message = 'Invalid admin credentials. Please verify your email and password.';
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        message = 'Invalid email or password. Please verify your credentials.';
      } else if (error.code === 'auth/user-not-found') {
        message = 'Admin account not found.';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Access temporarily disabled due to multiple failed login attempts. Try again later.';
      } else if (error.code === 'auth/network-request-failed') {
        message = 'Network error: Unable to reach Firebase Auth server.';
      }

      setAuthError(message);
      setLoading(false);
      return false;
    }
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const userCredential = await signInWithPopup(auth, provider);
      const fbUser = userCredential.user;

      login(
        fbUser.email || 'admin@reckonbot.com',
        fbUser.displayName || 'Google Operator',
        fbUser.photoURL || undefined,
        'admin',
        fbUser.uid
      );
      setLoading(false);
      return true;
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };

      if (error.code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in cancelled: The Google popup was closed.');
      } else if (error.code === 'auth/popup-blocked') {
        setAuthError('Popup blocked by browser. Please allow popups for this site.');
      } else if (error.code === 'auth/unauthorized-domain') {
        setAuthError('Domain is not authorized in Firebase Console Auth settings.');
      } else {
        setAuthError(error.message || 'Google sign-in failed. Please try again.');
      }

      setLoading(false);
      return false;
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Sign out error:', e);
    }
    logout();
    router.push('/login');
  };

  return {
    user,
    isAuthenticated,
    loading,
    authError,
    signIn,
    signInWithGoogle,
    signOut: handleSignOut,
  };
}
