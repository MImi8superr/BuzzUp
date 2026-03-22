import { db, json } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, { ok: true });
  if (event.httpMethod !== "GET") return json(405, { error: "Method not allowed" });

  const { user, peer } = event.queryStringParameters || {};

  if (!user || !peer) {
    return json(400, { error: "user and peer are required query params" });
  }

  const { data, error } = await db
    .from("direct_messages")
    .select("id, from_user, to_user, content, created_at")
    .or(`and(from_user.eq.${user},to_user.eq.${peer}),and(from_user.eq.${peer},to_user.eq.${user})`)
    .order("created_at", { ascending: true });

  if (error) return json(500, { error: error.message });

  return json(200, { messages: data });
}
