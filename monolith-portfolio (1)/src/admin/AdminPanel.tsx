"use client";

import { useEffect, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { getToken, login } from "@/lib/api-client";
import { LABEL, INPUT, BTN_PRIMARY, BODY, MUTED, panelStyle } from "./styles";
import AdminLogo from "./components/AdminLogo";

// The authenticated dashboard (project/category CRUD forms, drag-and-drop
// gallery editor, etc.) is only downloaded after a successful login — an
// unauthenticated visitor's browser only ever fetches this file's small
// login form, not the full admin bundle.
const AdminDashboard = dynamic(() => import("./AdminDashboard"), { ssr: false });

function LoginView({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(password);
      onLogin();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md p-8 md:p-10 space-y-7 text-center"
        style={panelStyle()}
      >
        <div className="space-y-6">
          <AdminLogo size="lg" align="center" />
          <div>
            <h1 className="font-heading text-3xl md:text-4xl tracking-[0.2em] uppercase text-foreground">
              Admin
            </h1>
            <p className={`${MUTED} mt-2`}>Sign in to manage projects</p>
          </div>
        </div>
        <div className="text-left">
          <label className={LABEL}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT}
            style={{ borderColor: "var(--line)" }}
            required
          />
        </div>
        {error && <p className={`${BODY} text-red-600`}>{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className={`w-full ${BTN_PRIMARY}`}
          style={{ borderColor: "var(--foreground)" }}
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <Link href="/" className={`block ${MUTED} hover:text-foreground`}>
          ← Back to site
        </Link>
      </form>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    if (getToken()) setAuthed(true);
  }, []);

  if (!authed) {
    return (
      <div className="min-h-screen" style={{ background: "transparent", color: "var(--foreground)" }}>
        <LoginView onLogin={() => setAuthed(true)} />
      </div>
    );
  }

  return <AdminDashboard onLoggedOut={() => setAuthed(false)} />;
}
