"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";

const roles = [["reporter", "Reporter"], ["section_editor", "Section Editor"], ["chief_editor", "Chief Editor"], ["admin", "Admin"], ["super_admin", "Super Admin"]] as const;
type User = { user_id: string; email: string; full_name: string | null; designation: string | null; role: string | null; is_active: boolean };
type Team = { users: User[]; published: number; drafts: number };

/** All privileged actions go through the server function, which re-checks the caller's role. */
async function admin<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().functions.invoke("team-admin", { body });
  if (error) {
    const detail = await (error as { context?: Response }).context?.json().catch(() => null);
    throw new Error(detail?.error ?? error.message);
  }
  return data as T;
}

export function Team({ userId, isSuper }: { userId: string; isSuper: boolean }) {
  // Admins manage staff only; the server enforces the same.
  const allowed = isSuper ? roles : roles.slice(0, 3);
  const [team, setTeam] = useState<Team | null>(null);
  const users = team?.users ?? [];
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setTeam(await admin<Team>({ action: "list" }));
    } catch (e) {
      setMessage((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setMessage("");
    try {
      await admin(body);
      setMessage(done);
      await load();
      return true;
    } catch (e) {
      setMessage((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      {team && (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {([["Published", team.published], ["Drafts", team.drafts], ["Team", users.length]] as const).map(([label, n]) => (
            <div key={label} className="border border-line bg-white p-3"><dd className="font-head text-2xl">{n}</dd><dt className="text-xs text-muted">{label}</dt></div>
          ))}
        </dl>
      )}
      {message && <p role="status" className="text-accent">{message}</p>}
      <datalist id="titles">
        {["Founder", "Chief Executive", "Chief Director", "Chief Editor", "Managing Editor", "Senior Editor", "Chief Reporter", "Senior Reporter", "Reporter", "संस्थापक", "मुख्य संपादक", "वरिष्ठ संपादक", "मुख्य रिपोर्टर", "ज़िला रिपोर्टर"].map((title) => <option key={title} value={title} />)}
      </datalist>
      <ul className="divide-y divide-line">
        {users.map((u) => (
          <li key={u.user_id} className="py-3">
            <p className="font-semibold">{u.full_name ?? u.email}</p>
            <p className="text-sm text-muted">{u.email}</p>
            <details className="my-1">
              <summary className="text-sm font-semibold text-accent">नाम / पद बदलें</summary>
              <form className="mt-2 grid gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run({ action: "update_profile", user_id: u.user_id, full_name: f.get("name"), designation: f.get("title") }, "Profile save हो गई।"); }}>
                <input name="name" required defaultValue={u.full_name ?? ""} placeholder="नाम" className="field" />
                <input name="title" defaultValue={u.designation ?? ""} maxLength={80} placeholder="पद चुनें या लिखें" list="titles" className="field" />
                <button disabled={busy} className="btn">Save</button>
              </form>
            </details>
            <select className="field mt-1" aria-label={`Role for ${u.email}`} value={u.role ?? ""} disabled={busy || u.user_id === userId || (!isSuper && (u.role === "admin" || u.role === "super_admin"))}
              onChange={(e) => confirm(e.target.value === "super_admin" ? `${u.email} को SUPER ADMIN बनाएँ? इन्हें आपके जैसा पूरा control मिलेगा (team, ads, radar, SEO)।` : `Change role of ${u.email}?`) && run({ action: "assign_role", user_id: u.user_id, role_code: e.target.value }, "Role updated.")}>
              <option value="" disabled>No role</option>
              {(allowed.some(([c]) => c === u.role) || !u.role ? allowed : roles).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <form className="grid gap-2 border-t-2 border-navy pt-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          if (f.get("role") === "super_admin" && !confirm("इस नए account को SUPER ADMIN बनाएँ? इसे आपके जैसा पूरा control मिलेगा।")) return;
          if (await run({ action: "create_user", email: f.get("email"), full_name: f.get("name"), password: f.get("password"), role_code: f.get("role") }, "Account बन गया। अब वो इसी email और password से login कर सकता है।")) form.reset();
        }}>
        <h2 className="text-lg">नया account बनाएँ</h2>
        <input name="name" required placeholder="पूरा नाम" className="field" />
        <input name="email" type="email" required placeholder="Email" className="field" autoComplete="off" />
        <input name="password" required minLength={8} placeholder="Password (कम से कम 8 अक्षर)" className="field" autoComplete="off" />
        <select name="role" className="field">{allowed.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
        <button disabled={busy} className="btn-primary">Account बनाएँ</button>
        {message && <p role="status" className="text-accent">{message}</p>}
      </form>
    </div>
  );
}
