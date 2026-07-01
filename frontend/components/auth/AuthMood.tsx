"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

/**
 * Shared "mood" bus for the auth screens. The form fields report what the user
 * is doing (typing, revealing a password, submitting) and the Rehash pin-buddies
 * react to it — covering their eyes on a hidden password, peeking when it's
 * revealed, cheering on success, wincing on error.
 *
 * The default value is a no-op, so any consumer works even without a provider
 * (e.g. the welcome screen), where the buddies simply idle.
 */

export type AuthSecret = "off" | "hidden" | "revealed";
export type AuthStatus = "idle" | "submitting" | "success" | "error";

export type AuthMoodValue = {
  /** name of the currently-focused field, or null */
  focused: string | null;
  /** password visibility state while a password field is focused */
  secret: AuthSecret;
  /** lifecycle of the current submit */
  status: AuthStatus;
  setFocused: (name: string | null) => void;
  setSecret: (s: AuthSecret) => void;
  setStatus: (s: AuthStatus) => void;
};

const noop = () => {};

const AuthMoodContext = createContext<AuthMoodValue>({
  focused: null,
  secret: "off",
  status: "idle",
  setFocused: noop,
  setSecret: noop,
  setStatus: noop,
});

export function AuthMoodProvider({ children }: { children: React.ReactNode }) {
  const [focused, setFocused] = useState<string | null>(null);
  const [secret, setSecret] = useState<AuthSecret>("off");
  const [status, setStatus] = useState<AuthStatus>("idle");

  // A wince is momentary — recover to idle so the buddies don't sulk forever.
  useEffect(() => {
    if (status !== "error") return;
    const t = setTimeout(() => setStatus("idle"), 1600);
    return () => clearTimeout(t);
  }, [status]);

  const value = useMemo(
    () => ({ focused, secret, status, setFocused, setSecret, setStatus }),
    [focused, secret, status]
  );

  return (
    <AuthMoodContext.Provider value={value}>
      {children}
    </AuthMoodContext.Provider>
  );
}

export const useAuthMood = () => useContext(AuthMoodContext);
