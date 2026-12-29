// Super Admin only: create a newsroom account with a password, and edit a member's name and title.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const roles = ["reporter", "section_editor", "chief_editor"]; // Super Admin cannot be created here.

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
  if (!me.data?.is_active || (mine.data?.roles as unknown as { code: string } | null)?.code !== "super_admin")
    return reply({ error: "Super Admin access required" }, 403);

  const body = await req.json().catch(() => null);
  const name = String(body?.full_name ?? "").trim();
  if (!name || name.length > 120) return reply({ error: "नाम लिखें।" }, 400);
  const audit = (action: string, id: string, metadata: unknown) => db.from("audit_logs").insert({ actor_id: caller, action, entity_type: "user", entity_id: id, metadata });

  if (body.action === "update_profile") {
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !roles.includes(code)) return reply({ error: "सही email और role दें।" }, 400);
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
