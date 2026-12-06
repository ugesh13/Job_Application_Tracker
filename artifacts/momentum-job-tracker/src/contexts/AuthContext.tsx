import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import { auth, googleProvider, githubProvider } from "../lib/firebase";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { isDemoMode } from "../lib/demo/mode";

// A stand-in user for demo mode. It is never sent anywhere: demo requests are answered in the browser.
const DEMO_USER = { uid: "demo", displayName: "Demo Visitor", email: "demo@example.com" } as unknown as User;

// Configure the API client to fetch the current user's token automatically
setAuthTokenGetter(async () => {
  const currentUser = auth.currentUser;
  if (currentUser) {
    return await currentUser.getIdToken();
  }
  return null;
});

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithGithub: () => Promise<void>;
  logout: () => Promise<void>;
  auth: typeof auth;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const demo = isDemoMode();
  const [user, setUser] = useState<User | null>(demo ? DEMO_USER : null);
  const [loading, setLoading] = useState(!demo);
  const qc = useQueryClient();

  useEffect(() => {
    if (demo) return;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      qc.invalidateQueries();
    });

    return unsubscribe;
  }, [qc, demo]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Error signing in with Google", error);
      throw error;
    }
  };

  const signInWithGithub = async () => {
    try {
      await signInWithPopup(auth, githubProvider);
    } catch (error) {
      console.error("Error signing in with GitHub", error);
      throw error;
    }
  };

  const logout = async () => {
    if (demo) {
      // Leave the demo and go to the real sign-in page.
      window.location.assign("/");
      return;
    }
    try {
      await signOut(auth);
      qc.clear();
    } catch (error) {
      console.error("Error signing out", error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInWithGithub, logout, auth }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
