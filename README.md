# BuzzUp Chat (Netlify + Supabase)

Kleine Social/Chat-Webseite mit:

- öffentlichen Posts
- Antworten auf Posts
- Like / Dislike
- Username beim Schreiben
- Direct Messages (privat zwischen zwei Usern)
- Datenbank-Speicherung
- Synchronisation über Server-API (Netlify Functions)

## 1) Voraussetzungen

- GitHub Account
- Netlify Account
- Supabase Account
- Node.js 20+

## 2) Projekt lokal starten

```bash
npm install
npm run dev
```

Dann im Browser `http://localhost:8888` öffnen.

## 3) Supabase Datenbank einrichten

1. Erstelle in Supabase ein neues Projekt.
2. Öffne **SQL Editor**.
3. Führe dieses SQL aus:

```sql
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references posts(id) on delete cascade,
  username text not null,
  content text not null,
  likes integer not null default 0,
  dislikes integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  username text not null,
  value integer not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  unique(post_id, username)
);

create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  from_user text not null,
  to_user text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_posts_parent_id on posts(parent_id);
create index if not exists idx_posts_created_at on posts(created_at desc);
create index if not exists idx_dm_users_created_at on direct_messages(from_user, to_user, created_at);
```

> Hinweis: Diese App verwendet den **Service Role Key** nur auf dem Server (Netlify Functions). Niemals im Frontend veröffentlichen.

## 4) GitHub Repo erstellen und pushen

Im Projektordner:

```bash
git init
git add .
git commit -m "feat: initial BuzzUp Netlify chat app"
git branch -M main
git remote add origin https://github.com/<DEIN_USER>/<DEIN_REPO>.git
git push -u origin main
```

## 5) Netlify Deployment

1. In Netlify: **Add new site** → **Import an existing project**.
2. GitHub verbinden und dein Repository auswählen.
3. Build-Einstellungen:
   - Build command: `npm run build`
   - Publish directory: `public`
4. Unter **Site configuration → Environment variables** setzen:
   - `SUPABASE_URL` = URL deines Supabase Projekts
   - `SUPABASE_SERVICE_ROLE_KEY` = Service Role Key deines Supabase Projekts
5. Deploy starten.

## 6) Was du auf Netlify/GitHub genau eingibst

### In GitHub (im Terminal)

```bash
git add .
git commit -m "feat: add BuzzUp chat with posts, replies, likes/dislikes, dm"
git push
```

### In Netlify (UI)

- Build command: `npm run build`
- Publish directory: `public`
- Functions directory kommt aus `netlify.toml` (`netlify/functions`)

### In Supabase (SQL Editor)

- Das SQL-Skript aus Abschnitt **3** einfügen und ausführen.

## 7) API Endpunkte

- `GET /api/posts-list`
- `POST /api/posts-create`
- `POST /api/vote`
- `GET /api/dm-list?user=<A>&peer=<B>`
- `POST /api/dm-send`

## 8) Hinweise für Produktion

- Später Auth (Supabase Auth / Netlify Identity) ergänzen.
- Rate limiting für Functions hinzufügen.
- Input-Validierung weiter verschärfen.
- Optional echte Realtime-Subscriptions statt Polling.
