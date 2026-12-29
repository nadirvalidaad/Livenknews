// The AI keys live in this Worker's secrets. They are passed server-to-server to the Supabase
// function, which checks the newsroom login and the daily limit. They never reach a browser.
export const dynamic = "force-dynamic";

const patterns = { groq: /groq/i, gemini: /gemini|google.*(api|key)/i, nvidia_nim: /nvidia|^nim_/i } as const;

/** Matched loosely, so a slightly different secret name still works. */
function keys() {
  const found: Record<string, string> = {};
  for (const [provider, pattern] of Object.entries(patterns)) {
    const entry = Object.entries(process.env).find(([name, value]) => !name.startsWith("NEXT_PUBLIC_") && pattern.test(name) && (value?.trim().length ?? 0) > 20);
    if (entry) found[provider] = entry[1]!.trim();
  }
  return found;
}

/** Which providers have a key here: names and true/false only. */
export function GET() {
  const have = keys();
  return Response.json(Object.fromEntries(Object.keys(patterns).map((p) => [p, p in have])), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const authorization = request.headers.get("Authorization");
  if (!authorization) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: authorization, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    body: JSON.stringify({ ...body, keys: keys() }),
  });
  return new Response(res.body, { status: res.status, headers: { "Content-Type": "application/json" } });
}
