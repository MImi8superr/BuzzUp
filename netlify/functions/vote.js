import { db, json } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, { ok: true });
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  const payload = JSON.parse(event.body || "{}");
  const postId = payload.postId;
  const username = (payload.username || "").trim();
  const value = Number(payload.value);

  if (!postId || !username || ![1, -1].includes(value)) {
    return json(400, { error: "postId, username and value (1 or -1) are required" });
  }

  const { error: upsertError } = await db
    .from("votes")
    .upsert({ post_id: postId, username, value }, { onConflict: "post_id,username" });

  if (upsertError) return json(500, { error: upsertError.message });

  const { data: votes, error: voteReadError } = await db
    .from("votes")
    .select("value")
    .eq("post_id", postId);

  if (voteReadError) return json(500, { error: voteReadError.message });

  const likes = votes.filter((v) => v.value === 1).length;
  const dislikes = votes.filter((v) => v.value === -1).length;

  const { data: updated, error: postUpdateError } = await db
    .from("posts")
    .update({ likes, dislikes })
    .eq("id", postId)
    .select("id, likes, dislikes")
    .single();

  if (postUpdateError) return json(500, { error: postUpdateError.message });

  return json(200, { post: updated });
}
