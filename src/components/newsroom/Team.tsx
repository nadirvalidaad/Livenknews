"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/browser";

const roles = [["reporter", "Reporter"], ["section_editor", "Section Editor"], ["chief_editor", "Chief Editor"], ["super_admin", "Super Admin"]] as const;
type User = { user_id: string; email: string; full_name: string | null; role: string | null; is_active: boolean };
type Summary = { published: number; drafts: number; tips_received: number; applications_pending: number; active_newsroom_users: number };

/** All privileged actions go through the server function, which re-checks that the caller is Super Admin. */
async function admin<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().functions.invoke("newsroom-admin", { body });
  if (error) {
    const detail = await (error as { context?: Response }).context?.json().catch(() => null);
    throw new Error(detail?.error ?? error.message);
  }
  return data as T;
}

export function Team({ userId }: { userId: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [u, s] = await Promise.all([admin<{ users: User[] }>({ action: "list_users" }), admin<{ summary: Summary }>({ action: "dashboard_summary" })]);
      setUsers(u.users);
      setSummary(s.summary);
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
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      {summary && (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {([["Published", summary.published], ["Drafts", summary.drafts], ["Team", users.length]] as const).map(([label, n]) => (
            <div key={label} className="border border-line bg-white p-3"><dd className="font-head text-2xl">{n}</dd><dt className="text-xs text-muted">{label}</dt></div>
          ))}
        </dl>
      )}
      {message && <p role="status" className="text-accent">{message}</p>}
      <ul className="divide-y divide-line">
        {users.map((u) => (
          <li key={u.user_id} className="py-3">
            <p className="font-semibold">{u.full_name ?? u.email}</p>
            <p className="text-sm text-muted">{u.email}</p>
            <select className="field mt-1" aria-label={`Role for ${u.email}`} value={u.role ?? ""} disabled={busy || u.user_id === userId}
              onChange={(e) => confirm(`Change role of ${u.email}?`) && run({ action: "assign_role", user_id: u.user_id, role_code: e.target.value }, "Role updated.")}>
              <option value="" disabled>No role</option>
              {roles.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <form className="grid gap-2 border-t-2 border-navy pt-3"
        action={(f) => run({ action: "invite_user", email: f.get("email"), full_name: f.get("name"), role_code: f.get("role") }, "Invitation sent.")}>
        <h2 className="text-lg">Invite by email</h2>
        <input name="name" required placeholder="Full name" className="field" />
        <input name="email" type="email" required placeholder="Email" className="field" />
        <select name="role" className="field">{roles.slice(0, 3).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
        <button disabled={busy} className="btn-primary">Send invite</button>
      </form>
    </div>
  );
}
