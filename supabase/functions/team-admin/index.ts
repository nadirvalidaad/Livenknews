// Super Admin and Admin: list the team, create accounts, change roles and names.
// Only a Super Admin can touch Super Admin or Admin accounts.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const staff = ["reporter", "section_editor", "chief_editor"];
const OWNER = "nadirkhalidali982@gmail.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: auth } = await db.auth.getUser(req.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "");
  const caller = auth.user?.id;
  if (!caller) return reply({ error: "Sign in required" }, 401);
  const [me, mine] = await Promise.all([
    db.from("profiles").select("is_active").eq("id", caller).maybeSingle(),
    db.from("user_roles").select("roles(code)").eq("user_id", caller).maybeSingle(),
  ]);
  const myRole = (mine.data?.roles as unknown as { code: string } | null)?.code;
  if (me.error || mine.error) return reply({ error: "Server could not check your role" }, 500);
  if (!me.data?.is_active || (myRole !== "super_admin" && myRole !== "admin")) return reply({ error: "Admin access required" }, 403);
  const isSuper = myRole === "super_admin";
  const allowed = isSuper ? [...staff, "admin", "super_admin"] : staff;
  const roleOf = async (id: string) => {
    const r = await db.from("user_roles").select("roles(code)").eq("user_id", id).maybeSingle();
    if (r.error) throw r.error;
    return (r.data?.roles as unknown as { code: string } | null)?.code ?? null;
  };
  const protectedRole = (code: string | null) => !isSuper && (code === "super_admin" || code === "admin");

  const body = await req.json().catch(() => null);
  if (!body) return reply({ error: "Invalid request" }, 400);

  if (body.action === "list") {
    const [users, profiles, links, published, drafts] = await Promise.all([
      db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      db.from("profiles").select("id,full_name,designation,is_active"),
      db.from("user_roles").select("user_id,roles(code)"),
      db.from("articles").select("id", { count: "exact", head: true }).eq("status", "published").is("deleted_at", null),
      db.from("articles").select("id", { count: "exact", head: true }).eq("status", "draft").is("deleted_at", null),
    ]);
    if (users.error || profiles.error || links.error) return reply({ error: "Team could not be loaded" }, 500);
    return reply({
      published: published.count ?? 0, drafts: drafts.count ?? 0,
      users: users.data.users.map((u) => {
        const p = profiles.data.find((x) => x.id === u.id);
        const link = links.data.find((x) => x.user_id === u.id);
        return { user_id: u.id, email: u.email, full_name: p?.full_name ?? null, designation: p?.designation ?? null, role: (link?.roles as unknown as { code: string } | undefined)?.code ?? null };
      }),
    });
  }

  if (body.action === "assign_role") {
    const id = String(body.user_id ?? "");
    const code = String(body.role_code ?? "");
    const target = (await db.auth.admin.getUserById(id)).data?.user;
    if (!target || !allowed.includes(code)) return reply({ error: "यह role आप नहीं दे सकते।" }, 400);
    const old = await roleOf(id);
    if (id === caller || protectedRole(old) || (target.email === OWNER && code !== "super_admin")) return reply({ error: "इस account का role आप नहीं बदल सकते।" }, 403);
    const role = await db.from("roles").select("id").eq("code", code).single();
    if (role.error) return reply({ error: "Role configuration is missing" }, 500);
    const saved = await db.from("user_roles").upsert({ user_id: id, role_id: role.data.id, assigned_by: caller }, { onConflict: "user_id" });
    if (saved.error) return reply({ error: "Role save नहीं हुआ।" }, 500);
    await db.from("audit_logs").insert({ actor_id: caller, action: "user_role.assigned", entity_type: "user", entity_id: id, metadata: { old_role: old, new_role: code } });
    return reply({ success: true });
  }

  const name = String(body.full_name ?? "").trim();
  if (!name || name.length > 120) return reply({ error: "नाम लिखें।" }, 400);
  const audit = (action: string, id: string, metadata: unknown) => db.from("audit_logs").insert({ actor_id: caller, action, entity_type: "user", entity_id: id, metadata });

  if (body.action === "update_profile") {
    if (String(body.user_id) !== caller && protectedRole(await roleOf(String(body.user_id)))) return reply({ error: "यह profile आप नहीं बदल सकते।" }, 403);
    const owner = (await db.auth.admin.getUserById(String(body.user_id))).data?.user;
    if (owner?.email === OWNER && owner.id !== caller) return reply({ error: "यह profile आप नहीं बदल सकते।" }, 403);
    const designation = String(body.designation ?? "").trim().slice(0, 80) || null;
    const { data, error } = await db.from("profiles").update({ full_name: name, display_name: name, designation }).eq("id", String(body.user_id)).select("id").maybeSingle();
    if (error || !data) return reply({ error: "Profile could not be saved" }, 400);
    await audit("user.profile_updated", data.id, { designation });
    return reply({ success: true });
  }

  if (body.action === "create_user") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const code = String(body.role_code ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !allowed.includes(code)) return reply({ error: "सही email और role दें।" }, 400);
    if (password.length < 8 || password.length > 72) return reply({ error: "Password कम से कम 8 अक्षर का रखें।" }, 400);
    const role = await db.from("roles").select("id").eq("code", code).single();
    if (role.error) return reply({ error: "Role configuration is missing" }, 500);
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) return reply({ error: created.error?.message ?? "Account नहीं बना।" }, 400);
    const id = created.data.user.id;
    const profile = await db.from("profiles").upsert({ id, full_name: name, display_name: name, is_active: true }, { onConflict: "id" });
    const assigned = profile.error ? profile : await db.from("user_roles").upsert({ user_id: id, role_id: role.data.id, assigned_by: caller }, { onConflict: "user_id" });
    if (assigned.error) {
      await db.auth.admin.deleteUser(id); // Never leave a half-made account behind.
      return reply({ error: "Account पूरा नहीं बन पाया। दोबारा कोशिश करें।" }, 500);
    }
    await audit("user.created", id, { email, role_code: code });
    return reply({ success: true });
  }
  return reply({ error: "Unsupported action" }, 400);
});
