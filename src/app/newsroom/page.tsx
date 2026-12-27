"use client";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Desk } from "@/components/newsroom/Desk";
import { supabase } from "@/lib/browser";

export default function Newsroom() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
  if (session) return <Desk key={session.user.id} userId={session.user.id} />;
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-3xl">Newsroom sign in</h1>
      <form action={signIn} className="grid gap-3">
        <label className="grid gap-1 text-sm">Email<input name="email" type="email" required autoComplete="username" className="field" /></label>
        <label className="grid gap-1 text-sm">Password<input name="password" type="password" required autoComplete="current-password" className="field" /></label>
        {error && <p role="alert" className="text-accent">{error}</p>}
        <button disabled={busy} className="btn-primary">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
