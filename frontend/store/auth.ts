// src/store/auth.ts
import { create } from "zustand";

interface AuthState {
  accessToken: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  user?: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setAuth: (accessToken: string, user?: any) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  setAuth: (accessToken, user) => set({ accessToken, user }),
  clearAuth: () => set({ accessToken: null, user: null }),
}));
