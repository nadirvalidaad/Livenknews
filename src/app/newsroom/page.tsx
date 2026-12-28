"use client";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Install } from "@/components/Install";
import { Logo } from "@/components/Logo";
import { Desk } from "@/components/newsroom/Desk";
import { supabase } from "@/lib/browser";

// Read before the Supabase client consumes the URL fragment of an invite or reset link.
const fromEmailLink = typeof window !== "undefined" && /type=(invite|recovery)/.test(window.location.hash);

export default function Newsroom() {
  const [needsPassword, setNeedsPassword] = useState(fromEmailLink);
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn(form: FormData) {
    setBusy(true);
    setError("");
    const { error } = await supabase().auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) });
    if (error) setError(error.message);
    setBusy(false);
  }

  if (session === undefined) return <p className="p-6">Loading…</p>;
  async function savePassword(form: FormData) {
    const { error } = await supabase().auth.updateUser({ password: String(form.get("password")) });
    if (error) setError(error.message);
    else setNeedsPassword(false);
  }

  if (session && needsPassword)
    return (
      <main className="mx-auto max-w-sm px-4 py-16">
        <div className="mb-8 flex justify-center"><Logo tagline="Newsroom" /></div>
        <div className="mb-4 flex justify-center"><Install lang="hi" title="NK Desk ऐप लगाएँ" /></div>
        <h1 className="mb-6 text-2xl">Set your password</h1>
        <form action={savePassword} className="grid gap-3">
          <input name="password" type="password" required minLength={8} autoComplete="new-password" aria-label="New password" className="field" />
          {error && <p role="alert" className="text-accent">{error}</p>}
          <button className="btn-primary">Save password</button>
        </form>
      </main>
    );
  if (session) return <Desk key={session.user.id} userId={session.user.id} />;
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <div className="mb-8 flex justify-center"><Logo tagline="Newsroom" /></div>
        <div className="mb-4 flex justify-center"><Install lang="hi" title="NK Desk ऐप लगाएँ" /></div>
      <form action={signIn} className="grid gap-4 rounded border border-line border-t-4 border-t-accent bg-white p-5 shadow-sm">
        <h1 className="text-2xl">Newsroom sign in</h1>
        <label className="grid gap-1 text-sm">Email<input name="email" type="email" required autoComplete="username" className="field" /></label>
        <label className="grid gap-1 text-sm">Password<input name="password" type={show ? "text" : "password"} required autoComplete="current-password" className="field" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
        {error && <p role="alert" className="text-accent">{error}</p>}
        <button disabled={busy} className="btn-primary">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
