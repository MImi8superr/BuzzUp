import { db, json } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, { ok: true });
  if (event.httpMethod !== "GET") return json(405, { error: "Method not allowed" });

  const { data: posts, error } = await db
    .from("posts")
    .select("id, parent_id, username, content, likes, dislikes, created_at")
    .order("created_at", { ascending: false });

  if (error) return json(500, { error: error.message });

  return json(200, { posts });
}
