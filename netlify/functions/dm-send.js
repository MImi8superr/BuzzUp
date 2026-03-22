import { db, json } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, { ok: true });
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  const payload = JSON.parse(event.body || "{}");
  const fromUser = (payload.fromUser || "").trim();
  const toUser = (payload.toUser || "").trim();
  const content = (payload.content || "").trim();

  if (!fromUser || !toUser || !content) {
    return json(400, { error: "fromUser, toUser, and content are required" });
  }

  const { data, error } = await db
    .from("direct_messages")
    .insert({ from_user: fromUser, to_user: toUser, content })
    .select("id, from_user, to_user, content, created_at")
    .single();

  if (error) return json(500, { error: error.message });

  return json(201, { message: data });
}
