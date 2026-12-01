"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from "firebase/auth";
import { doc, getDoc, type FirestoreError } from "firebase/firestore";
import { firebaseAuth, firestore, googleProvider } from "@/lib/firebase/client";

type Status = "loading" | "signed-out" | "denied" | "allowed";

interface AuthState {
  status: Status;
  user: User | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth(), async (u) => {
      setUser(u);
      if (!u) {
        setStatus("signed-out");
        return;
      }
      setStatus("loading");
      try {
        await getDoc(doc(firestore(), "config/app"));
        setStatus("allowed");
      } catch (e) {
        // Chỉ coi là bị từ chối khi Rules trả permission-denied.
        // Lỗi khác (ví dụ đang offline) vẫn cho vào app; Rules vẫn bảo vệ dữ liệu.
        if ((e as FirestoreError).code !== "permission-denied") {
          setStatus("allowed");
          return;
        }
        try {
          sessionStorage.setItem("so-thu-chi:denied", u.email ?? "");
        } catch {}
        setStatus("denied");
        await fbSignOut(firebaseAuth());
      }
    });
  }, []);

  const value: AuthState = {
    status,
    user,
    signIn: async () => {
      await signInWithPopup(firebaseAuth(), googleProvider);
    },
    signOut: () => fbSignOut(firebaseAuth()),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải dùng bên trong AuthProvider");
  return ctx;
}
