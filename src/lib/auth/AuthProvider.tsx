"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from "firebase/auth";
import { doc, getDoc, type FirestoreError } from "firebase/firestore";
import { cloudBackend, createDemoBackend, DEMO_EMAIL, setBackend } from "@/lib/data/backend";
import { firebaseAuth, firestore, googleProvider } from "@/lib/firebase/client";

type Status = "loading" | "signed-out" | "denied" | "allowed";
export type Mode = "cloud" | "demo";

export interface AppUser {
  email: string;
  displayName: string | null;
}

interface AuthState {
  status: Status;
  mode: Mode;
  user: AppUser | null;
  /** Email vừa bị từ chối quyền truy cập (để trang đăng nhập báo lỗi). */
  deniedEmail: string | null;
  signIn: () => Promise<void>;
  /** Vào bản dùng thử: không cần đăng nhập, dữ liệu lưu trên trình duyệt. */
  startDemo: () => void;
  /** Đăng xuất (sổ thật) hoặc thoát bản dùng thử. */
  signOut: () => Promise<void>;
}

const DEMO_FLAG = "so-thu-chi:demo";
const DEMO_USER: AppUser = { email: DEMO_EMAIL, displayName: "Bản dùng thử" };

function demoRemembered(): boolean {
  try {
    return localStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    return false;
  }
}

function rememberDemo(on: boolean) {
  try {
    if (on) localStorage.setItem(DEMO_FLAG, "1");
    else localStorage.removeItem(DEMO_FLAG);
  } catch {}
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [mode, setMode] = useState<Mode>("cloud");
  const [user, setUser] = useState<AppUser | null>(null);
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null);

  function enterDemo() {
    setBackend(createDemoBackend());
    setMode("demo");
    setUser(DEMO_USER);
    setStatus("allowed");
  }

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth(), async (u) => {
      if (!u && demoRemembered()) {
        enterDemo();
        return;
      }
      setBackend(cloudBackend);
      setMode("cloud");
      setUser(u ? { email: u.email ?? "", displayName: u.displayName } : null);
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
        setDeniedEmail(u.email ?? "");
        setStatus("denied");
        await fbSignOut(firebaseAuth());
      }
    });
  }, []);

  const value: AuthState = {
    status,
    mode,
    user,
    deniedEmail,
    signIn: async () => {
      setDeniedEmail(null);
      rememberDemo(false);
      await signInWithPopup(firebaseAuth(), googleProvider);
    },
    startDemo: () => {
      setDeniedEmail(null);
      rememberDemo(true);
      enterDemo();
    },
    signOut: async () => {
      if (mode === "demo") {
        rememberDemo(false);
        setBackend(cloudBackend);
        setMode("cloud");
        setUser(null);
        setStatus("signed-out");
        return;
      }
      await fbSignOut(firebaseAuth());
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải dùng bên trong AuthProvider");
  return ctx;
}
