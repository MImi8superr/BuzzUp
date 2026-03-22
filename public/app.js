const state = {
  username: localStorage.getItem("buzzup_username") || "",
  posts: []
};

const $ = (id) => document.getElementById(id);

const api = {
  listPosts: async () => (await fetch("/api/posts-list")).json(),
  createPost: async (payload) =>
    (await fetch("/api/posts-create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })).json(),
  vote: async (payload) =>
    (await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })).json(),
  sendDm: async (payload) =>
    (await fetch("/api/dm-send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })).json(),
  listDm: async (user, peer) => (await fetch(`/api/dm-list?user=${encodeURIComponent(user)}&peer=${encodeURIComponent(peer)}`)).json()
};

function requireUsername() {
  if (!state.username) {
    alert("Bitte zuerst Username speichern.");
    return false;
  }
  return true;
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString("de-DE");
}

function renderFeed() {
  const root = $("feedList");
  const roots = state.posts.filter((p) => !p.parent_id);
  const repliesByParent = new Map();

  for (const post of state.posts) {
    if (post.parent_id) {
      const arr = repliesByParent.get(post.parent_id) || [];
      arr.push(post);
      repliesByParent.set(post.parent_id, arr);
    }
  }

  root.innerHTML = roots
    .map((post) => {
      const replies = repliesByParent.get(post.id) || [];
      const replyHtml = replies
        .map(
          (reply) => `
            <div class="reply">
              <div class="meta">${reply.username} · ${fmtDate(reply.created_at)}</div>
              <div>${reply.content}</div>
            </div>
          `
        )
        .join("");

      return `
      <article class="post">
        <div class="meta">${post.username} · ${fmtDate(post.created_at)}</div>
        <div>${post.content}</div>
        <div class="actions">
          <button data-vote="1" data-id="${post.id}">👍 ${post.likes}</button>
          <button data-vote="-1" data-id="${post.id}">👎 ${post.dislikes}</button>
        </div>
        <div class="reply-box">
          <textarea id="reply-${post.id}" placeholder="Antwort schreiben"></textarea>
          <button data-reply="${post.id}">Antworten</button>
        </div>
        ${replyHtml}
      </article>`;
    })
    .join("");

  root.querySelectorAll("button[data-vote]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!requireUsername()) return;
      await api.vote({
        postId: btn.dataset.id,
        username: state.username,
        value: Number(btn.dataset.vote)
      });
      await refreshPosts();
    });
  });

  root.querySelectorAll("button[data-reply]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!requireUsername()) return;
      const parentId = btn.dataset.reply;
      const textarea = $("reply-" + parentId);
      const content = textarea.value.trim();
      if (!content) return;
      await api.createPost({ username: state.username, content, parentId });
      textarea.value = "";
      await refreshPosts();
    });
  });
}

async function refreshPosts() {
  const result = await api.listPosts();
  state.posts = result.posts || [];
  renderFeed();
}

async function refreshDm() {
  const peer = $("dmPeer").value.trim();
  const root = $("dmList");

  if (!peer || !state.username) {
    root.innerHTML = "<p>Username und Empfänger angeben.</p>";
    return;
  }

  const result = await api.listDm(state.username, peer);
  const messages = result.messages || [];

  root.innerHTML = messages
    .map(
      (m) => `
      <article class="dm">
        <div class="meta">${m.from_user} → ${m.to_user} · ${fmtDate(m.created_at)}</div>
        <div>${m.content}</div>
      </article>
    `
    )
    .join("");
}

function setupTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      $(btn.dataset.tab).classList.add("active");
    });
  });
}

function setupEvents() {
  $("saveUser").addEventListener("click", () => {
    const input = $("username").value.trim();
    if (!input) return;
    state.username = input;
    localStorage.setItem("buzzup_username", input);
    $("activeUser").textContent = `Aktiver User: ${input}`;
  });

  $("createPost").addEventListener("click", async () => {
    if (!requireUsername()) return;
    const content = $("postContent").value.trim();
    if (!content) return;
    await api.createPost({ username: state.username, content });
    $("postContent").value = "";
    await refreshPosts();
  });

  $("sendDm").addEventListener("click", async () => {
    if (!requireUsername()) return;
    const toUser = $("dmPeer").value.trim();
    const content = $("dmContent").value.trim();
    if (!toUser || !content) return;
    await api.sendDm({ fromUser: state.username, toUser, content });
    $("dmContent").value = "";
    await refreshDm();
  });

  $("dmPeer").addEventListener("input", () => {
    refreshDm();
  });
}

async function init() {
  $("username").value = state.username;
  $("activeUser").textContent = state.username ? `Aktiver User: ${state.username}` : "Noch kein User gesetzt.";
  setupTabs();
  setupEvents();
  await refreshPosts();
  setInterval(refreshPosts, 5000);
  setInterval(refreshDm, 5000);
}

init();
