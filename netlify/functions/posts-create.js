import { db, json } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, { ok: true });
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  const payload = JSON.parse(event.body || "{}");
  const username = (payload.username || "").trim();
  const content = (payload.content || "").trim();
  const parentId = payload.parentId || null;

  if (!username || !content) {
    return json(400, { error: "username and content are required" });
  }

  const { data, error } = await db
    .from("posts")
    .insert({ username, content, parent_id: parentId })
    .select("id, parent_id, username, content, likes, dislikes, created_at")
    .single();

  if (error) return json(500, { error: error.message });

  return json(201, { post: data });
}
