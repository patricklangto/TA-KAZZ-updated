// context/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../config/firebaseconfig';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser as firebaseDeleteUser,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';

// 1. Create the Authentication Context Channel
const AuthContext = createContext({});

// 2. Main Provider Wrapper component
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null); // Firestore user data
  const [loading, setLoading] = useState(true);

  // ─────────────────────────────────────────────
  // HELPER: Fetch Firestore profile for a user
  // ─────────────────────────────────────────────
  const fetchUserProfile = async (uid) => {
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setUserProfile(docSnap.data());
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  // ─────────────────────────────────────────────
  // CREATE — Sign Up
  // Adds user to Firebase Auth + Firestore users collection
  // ─────────────────────────────────────────────
  const handleSignUp = async (email, password, displayName = '') => {
    try {
      // 1. Create in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const newUser = userCredential.user;

      // 2. Create document in Firestore users collection
      await setDoc(doc(db, 'users', newUser.uid), {
        uid: newUser.uid,
        email: newUser.email,
        displayName: displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return newUser;
    } catch (error) {
      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // READ — Sign In
  // ─────────────────────────────────────────────
  const handleSignIn = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // UPDATE — Update user profile in Firestore
  // Optionally updates password in Auth too
  // ─────────────────────────────────────────────
  const handleUpdateUser = async ({ displayName, newPassword, currentPassword }) => {
    try {
      if (!user) throw new Error('No user is logged in.');

      const updates = { updatedAt: serverTimestamp() };
      if (displayName !== undefined) updates.displayName = displayName;

      // 1. Update Firestore document
      await updateDoc(doc(db, 'users', user.uid), updates);

      // 2. If updating password, re-authenticate first (Firebase security requirement)
      if (newPassword && currentPassword) {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
      }

      // 3. Refresh local profile state
      await fetchUserProfile(user.uid);
    } catch (error) {
      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // DELETE — Delete user from Auth + Firestore
  // ─────────────────────────────────────────────
  const handleDeleteUser = async (currentPassword) => {
    try {
      if (!user) throw new Error('No user is logged in.');

      // 1. Re-authenticate before delete (Firebase security requirement)
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // 2. Delete Firestore document first
      await deleteDoc(doc(db, 'users', user.uid));

      // 3. Delete from Firebase Authentication
      await firebaseDeleteUser(user);

      // 4. Clear local state
      setUserProfile(null);
    } catch (error) {
      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // Sign Out
  // ─────────────────────────────────────────────
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUserProfile(null);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  // ─────────────────────────────────────────────
  // SESSION WATCHER — onAuthStateChanged
  // ─────────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchUserProfile(currentUser.uid);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        handleSignUp,
        handleSignIn,
        handleUpdateUser,
        handleDeleteUser,
        handleSignOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// 3. Custom Hook shortcut
export const useAuth = () => useContext(AuthContext);