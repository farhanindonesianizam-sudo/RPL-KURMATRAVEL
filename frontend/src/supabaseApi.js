import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.SUPABASE_URL ||
  ""
).trim();
const SUPABASE_ANON_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.SUPABASE_ANON_KEY ||
  ""
).trim();
const STORAGE_BUCKET = (import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || "cms-uploads").trim();

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum diatur di environment variable."
    );
  }
  return supabase;
}

const SECTIONS = ["packages", "gallery", "articles", "information", "staff", "contacts"];
const ARCHIVABLE_SECTIONS = new Set(["packages", "gallery", "articles", "information", "staff"]);
const DEFAULT_THEME = {
  primary: "#e87824",
  primary_dark: "#bd5416",
  navbar: "#f18b3c",
  green: "#244b3a",
  green_dark: "#173528",
  background: "#fffdf9",
};

function normalizeContentUrl(value, fallbackTitle) {
  const rawUrl = String(value || "").trim();
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
    return rawUrl;
  }
  const cleaned = rawUrl.split("?")[0].replace(/\\/g, "/").replace(/\.html$/i, "");
  const base = cleaned.replace(/^\/+|\/+$/g, "") || fallbackTitle || "";
  const slug = base
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const defaultSlug = String(fallbackTitle || "").toLowerCase().includes("artikel")
    ? "artikel-baru"
    : "informasi-baru";
  return `/${slug || defaultSlug}`;
}

export async function fetchContent({ includeArchived = false, includeHidden = false } = {}) {
  const sb = requireSupabase();
  let query = sb
    .from("content_items")
    .select("section,id,position,payload,hidden,deleted_at")
    .order("position", { ascending: true });

  const { data: rows, error } = await query;
  if (error) {
    throw new Error(error.message || "Gagal memuat konten dari Supabase");
  }

  const content = Object.fromEntries(SECTIONS.map((s) => [s, []]));
  const archives = Object.fromEntries([...ARCHIVABLE_SECTIONS].map((s) => [s, []]));

  for (const row of rows || []) {
    const section = row.section;
    if (!content[section]) continue;

    if (row.deleted_at) {
      if (includeArchived && ARCHIVABLE_SECTIONS.has(section)) {
        const item = { ...(row.payload || {}), id: row.id, archived_at: row.deleted_at };
        delete item.deleted_at;
        const meta = item._archive_meta || {};
        delete item._archive_meta;
        if (meta.archived_by) item.archived_by = meta.archived_by;
        archives[section].push(item);
      }
      continue;
    }

    if (row.hidden && !includeHidden) continue;

    const item = { ...(row.payload || {}), id: row.id };
    delete item.hidden;
    if (row.hidden) item.hidden = true;
    content[section].push(item);
  }

  const { data: themeRows } = await sb
    .from("site_theme")
    .select("key,value");

  const savedTheme = Object.fromEntries(
    (themeRows || []).map((row) => [row.key, row.value])
  );
  content.theme = { ...DEFAULT_THEME, ...savedTheme };

  if (includeArchived) {
    content.archives = archives;
    content.gallery_trash = archives.gallery || [];
  }

  return content;
}

export async function adminLogin(email, password) {
  const sb = requireSupabase();
  const { data, error } = await sb.auth.signInWithPassword({
    email: String(email || "").trim(),
    password: String(password || ""),
  });
  if (error || !data?.user) {
    throw new Error("Email/password salah atau akun tidak memiliki akses admin");
  }

  const { data: profile, error: profileError } = await sb
    .from("admin_profiles")
    .select("user_id,role")
    .eq("user_id", data.user.id)
    .eq("role", "admin")
    .limit(1);

  if (profileError || !profile || profile.length === 0) {
    await sb.auth.signOut();
    throw new Error("Akun ini tidak memiliki akses admin");
  }

  return { username: data.user.email || email };
}

export async function adminLogout() {
  const sb = requireSupabase();
  await sb.auth.signOut();
  return { ok: true };
}

export async function checkAdminSession() {
  if (!supabase) return { logged_in: false };
  const { data } = await supabase.auth.getSession();
  const user = data?.session?.user;
  if (!user) return { logged_in: false };

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("user_id,role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .limit(1);

  if (!profile || profile.length === 0) {
    return { logged_in: false };
  }
  return { logged_in: true, username: user.email };
}

export async function updateTheme(theme) {
  const sb = requireSupabase();
  const current = await fetchContent();
  const nextTheme = { ...DEFAULT_THEME, ...(current.theme || {}), ...theme };
  const rows = Object.entries(nextTheme).map(([key, value]) => ({
    key,
    value: String(value),
  }));
  const { error } = await sb
    .from("site_theme")
    .upsert(rows, { onConflict: "key" });
  if (error) throw new Error(error.message || "Gagal menyimpan tema");
  return nextTheme;
}

export async function addContentItem(section, payload) {
  const sb = requireSupabase();
  const item = { ...payload };
  if (section === "articles" || section === "information") {
    item.url = normalizeContentUrl(
      item.url,
      item.title || (section === "articles" ? "artikel-baru" : "informasi-baru")
    );
  }
  const id = crypto.randomUUID();
  item.id = id;

  const { data: existing } = await sb
    .from("content_items")
    .select("position")
    .eq("section", section)
    .order("position", { ascending: false })
    .limit(1);

  const nextPos = (existing?.[0]?.position ?? -1) + 1;
  const hidden = Boolean(item.hidden);
  const storedPayload = { ...item };
  delete storedPayload.id;
  delete storedPayload.hidden;

  const { error } = await sb.from("content_items").insert({
    id,
    section,
    position: nextPos,
    payload: storedPayload,
    hidden,
    deleted_at: null,
  });
  if (error) throw new Error(error.message || "Gagal menambah konten");
  return item;
}

export async function updateContentItem(section, itemId, payload) {
  const sb = requireSupabase();
  const item = { ...payload, id: itemId };
  if (section === "articles" || section === "information") {
    item.url = normalizeContentUrl(
      item.url,
      item.title || (section === "articles" ? "artikel-baru" : "informasi-baru")
    );
  }
  const hidden = Boolean(item.hidden);
  const storedPayload = { ...item };
  delete storedPayload.id;
  delete storedPayload.hidden;

  const { error } = await sb
    .from("content_items")
    .update({ payload: storedPayload, hidden })
    .eq("section", section)
    .eq("id", itemId);
  if (error) throw new Error(error.message || "Gagal memperbarui konten");
  return item;
}

export async function updateContentOrder(section, ids) {
  const sb = requireSupabase();
  await Promise.all(
    ids.map((id, index) =>
      sb
        .from("content_items")
        .update({ position: index })
        .eq("section", section)
        .eq("id", id)
    )
  );
  return { ok: true };
}

export async function deleteContentItem(section, itemId) {
  const sb = requireSupabase();
  if (ARCHIVABLE_SECTIONS.has(section)) {
    const { error } = await sb
      .from("content_items")
      .update({ deleted_at: new Date().toISOString() })
      .eq("section", section)
      .eq("id", itemId);
    if (error) throw new Error(error.message || "Gagal mengarsipkan konten");
    return { ok: true, archived: true };
  }
  const { error } = await sb
    .from("content_items")
    .delete()
    .eq("section", section)
    .eq("id", itemId);
  if (error) throw new Error(error.message || "Gagal menghapus konten");
  return { ok: true };
}

export async function restoreContentItem(section, itemId) {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from("content_items")
    .update({ deleted_at: null })
    .eq("section", section)
    .eq("id", itemId)
    .select("id,payload,hidden")
    .limit(1);
  if (error || !data?.[0]) throw new Error("Konten tidak ditemukan di arsip");
  const row = data[0];
  return { ...(row.payload || {}), id: row.id, ...(row.hidden ? { hidden: true } : {}) };
}

export async function permanentlyDeleteContentItem(section, itemId) {
  const sb = requireSupabase();
  const { error } = await sb
    .from("content_items")
    .delete()
    .eq("section", section)
    .eq("id", itemId);
  if (error) throw new Error(error.message || "Gagal menghapus permanen");
  return { ok: true };
}

export async function uploadFile(file) {
  const sb = requireSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const filePath = `uploads/${safeName}`;

  const { error } = await sb.storage.from(STORAGE_BUCKET).upload(filePath, file, {
    cacheControl: "86400",
    upsert: false,
  });
  if (error) throw new Error(error.message || "Gagal mengunggah file");

  const { data } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return { url: data.publicUrl };
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatRichContentHtml(raw) {
  let text = String(raw || "").trim();
  if (!text) return "";
  if (/<(h[1-6]|ul|ol|li|div|section|table)\b/i.test(text) || /<p\s+class=/i.test(text)) {
    return text;
  }
  // Jika hanya dibungkus <p> atau <blockquote> tunggal, ekstrak teksnya agar tetap dirapikan
  if (/<(p|blockquote)\b/i.test(text)) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    text = (doc.body.textContent || "").trim();
  }

  // Pisahkan berdasarkan baris kosong atau pola poin bernomor (1. , 2. , dst.)
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/(?:^|\s)(\d+\.\s+[A-Z][^.\n]{2,60}?)(?=\s+-\s+|\s+[A-Z])/g, "\n\n$1\n")
    .replace(/\s+-\s+/g, "\n- ");

  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      const htmlParts = [];
      let listItems = [];

      const flushList = () => {
        if (listItems.length > 0) {
          htmlParts.push(`<ul>${listItems.map((li) => `<li>${escapeHtml(li)}</li>`).join("")}</ul>`);
          listItems = [];
        }
      };

      for (const line of lines) {
        if (/^\d+\.\s+/.test(line) && line.length <= 90) {
          flushList();
          htmlParts.push(`<h2>${escapeHtml(line)}</h2>`);
        } else if (line.startsWith("- ")) {
          listItems.push(line.slice(2).trim());
        } else {
          flushList();
          if (line.length > 280 && !line.includes("\n")) {
            const sentences = line.match(/[^.!?]+[.!?]+(?:\s+|$)/g) || [line];
            for (let i = 0; i < sentences.length; i += 3) {
              const chunk = sentences.slice(i, i + 3).join("").trim();
              if (chunk) htmlParts.push(`<p>${escapeHtml(chunk)}</p>`);
            }
          } else {
            htmlParts.push(`<p>${escapeHtml(line)}</p>`);
          }
        }
      }
      flushList();
      return htmlParts.join("");
    })
    .join("");
}

export async function fetchLegacyPageHtml(page) {
  const res = await fetch(`/legacy-pages/${encodeURIComponent(page)}`);
  if (res.ok) {
    const text = await res.text();
    if (!text.includes('<div id="root"></div>')) {
      return text;
    }
  }

  // Fallback untuk artikel/informasi dinamis dari Supabase
  const routeKey = `/${page.replace(/\.html$/i, "").replace(/^\/+/, "")}`;
  const content = await fetchContent();
  for (const [section, template] of [
    ["articles", "artikel-haji.html"],
    ["information", "artikel-haji.html"],
  ]) {
    const match = (content[section] || []).find((item) => {
      const itemUrl = `/${String(item.url || "").replace(/^\/+|\/+$/g, "").replace(/\.html$/i, "")}`;
      return itemUrl === routeKey;
    });
    if (match) {
      const tplRes = await fetch(`/legacy-pages/${template}`);
      if (!tplRes.ok) break;
      const tplHtml = await tplRes.text();
      const doc = new DOMParser().parseFromString(tplHtml, "text/html");
      if (doc.title && match.title) doc.title = match.title;
      const heroH1 = doc.querySelector(".hero h1");
      if (heroH1 && match.title) heroH1.textContent = match.title;
      const contentCard = doc.querySelector(".content");
      if (contentCard) {
        const backHref = section === "information" ? "/" : "/artikel";
        const backLabel = section === "information" ? "⬅ Kembali ke Beranda" : "⬅ Kembali ke Artikel";
        contentCard.innerHTML = `<div class="rich-content">${formatRichContentHtml(match.description)}</div><div style="border-top:1px solid #ece3d8;margin-top:28px;padding-top:24px;text-align:center;width:100%;display:block;"><a href="${backHref}" class="back" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:0 auto;padding:12px 26px;border-radius:999px;background:linear-gradient(135deg,#ff7a18,#e85d04);color:#ffffff;font-weight:700;text-decoration:none;box-shadow:0 8px 20px rgba(232,93,4,0.28);position:relative;z-index:10;cursor:pointer;">${backLabel}</a></div>`;
      }
      return doc.documentElement.outerHTML;
    }
  }

  throw new Error("Halaman tidak ditemukan");
}

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return data;
    },
  };
}

export async function apiFetch(input, init = {}) {
  const url = typeof input === "string" ? input : input?.url || "";
  const method = String(init.method || "GET").toUpperCase();
  const body =
    init.body instanceof FormData
      ? init.body
      : typeof init.body === "string"
        ? JSON.parse(init.body || "{}")
        : {};

  try {
    if (url.startsWith("/api/page")) {
      const parsed = new URL(url, window.location.origin);
      const pathPart = parsed.pathname.replace(/^\/api\/page\/?/, "");
      const name = parsed.searchParams.get("name") || decodeURIComponent(pathPart) || "index.html";
      const html = await fetchLegacyPageHtml(name);
      return jsonResponse({ html });
    }

    if (url === "/api/content" && method === "GET") {
      return jsonResponse(await fetchContent());
    }

    if (url === "/api/admin/session" && method === "GET") {
      const res = await checkAdminSession();
      return jsonResponse(res, res.logged_in ? 200 : 401);
    }

    if (url === "/api/admin/login" && method === "POST") {
      const res = await adminLogin(body.email || body.username, body.password);
      return jsonResponse(res);
    }

    if (url === "/api/admin/logout" && method === "POST") {
      return jsonResponse(await adminLogout());
    }

    if (url === "/api/admin/content" && method === "GET") {
      return jsonResponse(await fetchContent({ includeArchived: true, includeHidden: true }));
    }

    if (url === "/api/admin/theme" && method === "PUT") {
      return jsonResponse(await updateTheme(body));
    }

    if (url === "/api/admin/upload" && method === "POST") {
      const file = body instanceof FormData ? body.get("file") : null;
      if (!file) return jsonResponse({ error: "File tidak ditemukan" }, 400);
      return jsonResponse(await uploadFile(file));
    }

    if (url === "/api/admin/staff/order" && method === "PUT") {
      return jsonResponse(await updateContentOrder("staff", body.ids || []));
    }

    const orderMatch = url.match(/^\/api\/admin\/content\/([^/]+)\/order$/);
    if (orderMatch && method === "PUT") {
      return jsonResponse(await updateContentOrder(orderMatch[1], body.ids || []));
    }

    const galleryRestoreMatch = url.match(/^\/api\/admin\/gallery\/([^/]+)\/restore$/);
    if (galleryRestoreMatch && method === "POST") {
      return jsonResponse(await restoreContentItem("gallery", galleryRestoreMatch[1]));
    }

    const galleryPermMatch = url.match(/^\/api\/admin\/gallery\/([^/]+)\/permanent$/);
    if (galleryPermMatch && method === "DELETE") {
      return jsonResponse(await permanentlyDeleteContentItem("gallery", galleryPermMatch[1]));
    }

    const restoreMatch = url.match(/^\/api\/admin\/content\/([^/]+)\/([^/]+)\/restore$/);
    if (restoreMatch && method === "POST") {
      return jsonResponse(await restoreContentItem(restoreMatch[1], restoreMatch[2]));
    }

    const permMatch = url.match(/^\/api\/admin\/content\/([^/]+)\/([^/]+)\/permanent$/);
    if (permMatch && method === "DELETE") {
      return jsonResponse(await permanentlyDeleteContentItem(permMatch[1], permMatch[2]));
    }

    const itemMatch = url.match(/^\/api\/admin\/content\/([^/]+)\/([^/]+)$/);
    if (itemMatch && method === "PUT") {
      return jsonResponse(await updateContentItem(itemMatch[1], itemMatch[2], body));
    }
    if (itemMatch && method === "DELETE") {
      return jsonResponse(await deleteContentItem(itemMatch[1], itemMatch[2]));
    }

    const sectionMatch = url.match(/^\/api\/admin\/content\/([^/]+)$/);
    if (sectionMatch && method === "POST") {
      return jsonResponse(await addContentItem(sectionMatch[1], body), 201);
    }

    return jsonResponse({ error: `Endpoint tidak dikenal: ${method} ${url}` }, 404);
  } catch (err) {
    const message = err?.message || "Terjadi kesalahan";
    const status = message.includes("Email/password") || message.includes("akses admin") ? 401 : 500;
    return jsonResponse({ error: message }, status);
  }
}
