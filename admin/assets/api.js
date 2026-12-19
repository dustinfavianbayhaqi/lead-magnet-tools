import { CONFIG } from "./config.js";

const STORE = "pp_admin_session";
export class AuthError extends Error {}

let session = null;
try { session = JSON.parse(localStorage.getItem(STORE) || "null"); } catch {}

const save = (s) => {
  session = s;
  try { s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE); } catch {}
};
const toSession = (j, fallbackEmail) => ({
  access_token: j.access_token,
  refresh_token: j.refresh_token,
  expires_at: Date.now() + (j.expires_in || 3600) * 1000 - 30000,
  email: j.user?.email || fallbackEmail,
});
const baseHeaders = () => ({ apikey: CONFIG.SUPABASE_KEY, "Content-Type": "application/json" });
const authed = () => ({ ...baseHeaders(), Authorization: "Bearer " + session.access_token });

async function authPost(path, body) {
  const r = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/${path}`, { method: "POST", headers: baseHeaders(), body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || "Login gagal");
  return j;
}

async function ensureFresh() {
  if (!session) throw new AuthError("Belum login");
  if (Date.now() < session.expires_at) return;
  try {
    const j = await authPost("token?grant_type=refresh_token", { refresh_token: session.refresh_token });
    save(toSession(j, session.email));
  } catch {
    save(null);
    throw new AuthError("Sesi berakhir, silakan login lagi");
  }
}

export const getSession = () => session;

export async function signIn(email, password) {
  const j = await authPost("token?grant_type=password", { email, password });
  save(toSession(j, email));
}

export async function signOut() {
  try { if (session) await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: authed() }); } catch {}
  save(null);
}

async function rest(path, opts = {}) {
  await ensureFresh();
  const r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/${path}`, { ...opts, headers: { ...authed(), ...(opts.headers || {}) } });
  if (r.status === 401) { save(null); throw new AuthError("Sesi berakhir, silakan login lagi"); }
  if (!r.ok) throw new Error(`Gagal memuat data (${r.status})`);
  return r.json();
}

/** true jika akun yang login terdaftar di tabel admins */
export const checkAdmin = async () => (await rest("rpc/is_admin", { method: "POST", body: "{}" })) === true;

/** Ambil semua lead, terbaru dulu (per 1000 baris). */
export async function fetchLeads() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const rows = await rest("leads?select=*&order=created_at.desc", { headers: { Range: `${from}-${from + 999}`, "Range-Unit": "items" } });
    all.push(...rows);
    if (rows.length < 1000) break;
  }
  return all;
}
