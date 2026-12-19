import * as api from "./api.js";
import { esc, resultOf, waNumber, fmtLong, dayKey, addDays, weekStart } from "./utils.js";
import { icon, sparkline, statCard, tableShell, rowsMarkup, pagerMarkup, drawerMarkup } from "./components.js";

const $ = (s, r = document) => r.querySelector(s);
const state = {
  leads: [], numbers: new Map(), byId: new Map(),
  f: { q: "", from: "", to: "", sort: "desc", page: 1 },
  perPage: { dashboard: 5, leads: 10 },
};
const NAV = [["#/dashboard", "Dashboard", "home"], ["#/leads", "Leads", "users"], ["#/settings", "Settings", "gear"]];
const view = () => (location.hash.replace("#/", "") || "dashboard").split("?")[0];

/* ---------- data ---------- */
function setLeads(rows) {
  state.leads = rows;
  state.byId = new Map(rows.map((l) => [String(l.id), l]));
  const asc = [...rows].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  state.numbers = new Map(asc.map((l, i) => [l.id, i + 1])); // nomor urut tetap = urutan masuk
}
function filtered() {
  const { q, from, to, sort } = state.f;
  const text = q.trim().toLowerCase(), digits = q.replace(/\D/g, "");
  let rows = state.leads.filter((l) => {
    if (text) {
      const byName = String(l.nama).toLowerCase().includes(text);
      const byWa = digits && (waNumber(l.wa).includes(waNumber(digits)) || waNumber(l.wa).includes(digits));
      if (!byName && !byWa) return false;
    }
    const d = dayKey(l.created_at);
    return (!from || d >= from) && (!to || d <= to);
  });
  rows.sort((a, b) => (sort === "asc" ? 1 : -1) * (new Date(a.created_at) - new Date(b.created_at)));
  return rows;
}
function stats() {
  const today = dayKey(new Date()), wk = weekStart(today), L = state.leads;
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const daily = days.map((d) => L.filter((l) => dayKey(l.created_at) === d).length);
  const base = L.filter((l) => dayKey(l.created_at) < days[0]).length;
  const cum = daily.reduce((a, n) => (a.push((a.at(-1) ?? base) + n), a), []);
  const firstSeen = new Map();
  [...L].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach((l) => { const k = waNumber(l.wa); if (!firstSeen.has(k)) firstSeen.set(k, dayKey(l.created_at)); });
  const uniq = [...firstSeen.values()];
  const cumU = days.map((d) => uniq.filter((x) => x <= d).length);
  return {
    total: L.length, today: L.filter((l) => dayKey(l.created_at) === today).length, week: L.filter((l) => dayKey(l.created_at) >= wk).length, unique: uniq.length,
    cum, cumU, daily, today_: today,
  };
}

/* ---------- views ---------- */
function renderNav() {
  const v = view();
  $("#nav").innerHTML = NAV.map(([h, t, i]) => `<a href="${h}" class="${"#/" + v === h ? "on" : ""}">${icon(i)}<span>${t}</span></a>`).join("");
}
function tableCard(title, key) {
  const wrap = document.createElement("div");
  wrap.innerHTML = tableShell({ title, f: state.f, perPage: state.perPage[key], sizes: key === "dashboard" ? [5, 10, 25] : [10, 25, 50, 100] });
  wrap.dataset.key = key;
  return wrap;
}
function updateTable() {
  const card = $("[data-key]"); if (!card) return;
  const key = card.dataset.key, per = state.perPage[key];
  const rows = filtered(), pages = Math.max(1, Math.ceil(rows.length / per));
  state.f.page = Math.min(Math.max(1, state.f.page), pages);
  const start = (state.f.page - 1) * per, slice = rows.slice(start, start + per);
  $("[data-tbody]", card).innerHTML = rowsMarkup(slice, state.numbers);
  $("[data-pager]", card).innerHTML = pagerMarkup(state.f.page, pages);
  $("[data-count]", card).textContent = rows.length === state.leads.length ? `(${rows.length})` : `(${rows.length} of ${state.leads.length})`;
  $("[data-showing]", card).textContent = rows.length ? `Showing ${start + 1}–${start + slice.length} of ${rows.length} entries` : "Showing 0 entries";
  const g = $("#gq"); if (g && g.value !== state.f.q) g.value = state.f.q;
}
function renderContent() {
  const c = $("#content"), v = view();
  renderNav();
  document.body.classList.remove("nav-open");
  if (v === "settings") return renderSettings(c);
  const isDash = v === "dashboard";
  c.innerHTML = `<div class="page-h"><h1>${isDash ? "Lead Management" : "Leads"}</h1><p>${isDash ? "Manage and follow up your potential home buyers." : "Seluruh calon pembeli yang mengisi formulir Cek Kemampuan Beli Rumah."}</p></div>`;
  if (isDash) {
    const s = stats();
    const g = document.createElement("div"); g.className = "stats";
    g.innerHTML =
      statCard({ ic: "users", tone: "blue", label: "Total Leads", value: s.total, sub: "All form submissions", spark: sparkline(s.cum, "#2f5bea") }) +
      statCard({ ic: "plus", tone: "green", label: "New Leads", value: s.today, sub: "Today (WIB)", spark: sparkline(s.daily, "#16a34a") }) +
      statCard({ ic: "cal", tone: "amber", label: "Leads This Week", value: s.week, sub: "Since Monday", spark: sparkline(s.daily.slice(-7), "#d97706") }) +
      statCard({ ic: "db", tone: "violet", label: "Total Database", value: s.unique, sub: "Unique WhatsApp numbers", spark: sparkline(s.cumU, "#7c3aed") });
    c.append(g);
  }
  c.append(tableCard(isDash ? "Recent Leads" : "All Leads", isDash ? "dashboard" : "leads"));
  updateTable();
}
function renderSettings(c) {
  const me = api.getSession();
  c.innerHTML = `<div class="page-h"><h1>Settings</h1><p>Akun dan akses admin.</p></div>
    <section class="card pad"><h2>${icon("lock")} Akun</h2>
      <div class="kvs"><div class="kv"><span>Login sebagai</span><b>${esc(me?.email)}</b></div><div class="kv"><span>Akses</span><b>Admin (dibaca lewat database policy)</b></div></div>
      <button class="btn out" id="logout2" type="button">${icon("out")} Sign out</button></section>
    <section class="card pad"><h2>Menambah admin baru</h2>
      <ol class="steps"><li>Supabase Dashboard → Authentication → Users → <b>Add user</b> (email + password).</li>
      <li>Daftarkan sebagai admin lewat SQL Editor: <code>insert into admins (user_id) select id from auth.users where email = 'email@admin.com';</code></li></ol>
      <p class="muted">Matikan "Allow new users to sign up" di Authentication → Sign In / Providers agar tidak ada yang bisa mendaftar sendiri.</p></section>`;
}
function showError(msg) { $("#content").innerHTML = `<div class="card pad notice"><b>${esc(msg)}</b><button class="btn" id="retry" type="button">Coba lagi</button></div>`; }
function showNoAccess(email) { $("#content").innerHTML = `<div class="card pad notice"><b>Akun ${esc(email)} belum terdaftar sebagai admin.</b><span class="muted">Minta pemilik database mendaftarkan akun ini (lihat Settings → Menambah admin baru).</span><button class="btn out" id="logout2" type="button">Sign out</button></div>`; }

/* ---------- auth / boot ---------- */
function show(which) { $("#login").hidden = which !== "login"; $("#app").hidden = which !== "app"; }
async function loadApp() {
  show("app");
  const me = api.getSession();
  $("#meName").textContent = me.email.split("@")[0]; $("#meAv").textContent = me.email[0].toUpperCase();
  $("#today").innerHTML = `${icon("cal")} <span>${esc(fmtLong())}</span>`;
  renderNav();
  $("#content").innerHTML = `<div class="loading">Memuat data…</div>`;
  try {
    if (!(await api.checkAdmin())) return showNoAccess(me.email);
    setLeads(await api.fetchLeads());
    const n = stats().today; $("#bell").innerHTML = icon("bell") + (n ? `<i class="dot">${n}</i>` : "");
    renderContent();
  } catch (e) {
    if (e instanceof api.AuthError) return logout(e.message);
    showError(e.message);
  }
}
async function logout(msg) {
  await api.signOut(); state.leads = [];
  show("login"); const err = $("#loginErr"); err.hidden = !msg; err.textContent = msg || "";
}

/* ---------- events ---------- */
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#loginBtn"), err = $("#loginErr"); err.hidden = true; btn.disabled = true; btn.textContent = "Signing in…";
  try { await api.signIn($("#email").value.trim(), $("#password").value); $("#password").value = ""; await loadApp(); }
  catch (x) { err.hidden = false; err.textContent = /invalid/i.test(x.message) ? "Email atau password salah." : x.message; }
  btn.disabled = false; btn.textContent = "Sign in";
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "gq") { state.f.q = t.value; state.f.page = 1; if (!$("[data-key]")) location.hash = "#/leads"; else { const q = $('[data-f="q"]'); if (q) q.value = t.value; updateTable(); } }
  else if (t.dataset.f === "q") { state.f.q = t.value; state.f.page = 1; updateTable(); }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.f && t.dataset.f !== "q") { state.f[t.dataset.f] = t.value; state.f.page = 1; updateTable(); }
  if (t.dataset.per !== undefined) { state.perPage[$("[data-key]").dataset.key] = +t.value; state.f.page = 1; updateTable(); }
});
document.addEventListener("click", (e) => {
  const t = e.target;
  const pg = t.closest("[data-page]"); if (pg && !pg.disabled) { state.f.page = +pg.dataset.page; updateTable(); return; }
  if (t.closest("[data-reset]")) { state.f = { q: "", from: "", to: "", sort: "desc", page: 1 }; renderContent(); return; }
  if (t.closest("[data-close]")) { $("#drawerRoot").innerHTML = ""; return; }
  if (t.closest("a")) return;
  const op = t.closest("[data-open]"); if (op) { const l = state.byId.get(op.dataset.open); if (l) { $("#drawerRoot").innerHTML = drawerMarkup(l); $(".drawer .ib").focus(); } return; }
  if (t.closest("#bell")) { const d = dayKey(new Date()); state.f = { q: "", from: d, to: d, sort: "desc", page: 1 }; location.hash === "#/leads" ? renderContent() : (location.hash = "#/leads"); return; }
  if (t.closest("#menuBtn") || t.closest("#navScrim")) { document.body.classList.toggle("nav-open"); return; }
  if (t.closest("#meBtn")) { $("#mePop").hidden = !$("#mePop").hidden; return; }
  if (t.closest("[data-nav]")) { location.hash = t.closest("[data-nav]").dataset.nav; }
  if (t.closest("#logoutBtn") || t.closest("#logout2")) { logout(); return; }
  if (t.closest("#retry")) { loadApp(); return; }
  if (!t.closest(".me")) $("#mePop").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#gq").focus(); }
  if (e.key === "Escape") $("#drawerRoot").innerHTML = "";
  if (e.key === "Enter" && e.target.matches("tr[data-open]")) e.target.click();
});
window.addEventListener("hashchange", () => { if (state.leads.length || view() === "settings") renderContent(); });

$("#menuBtn").innerHTML = icon("menu"); $("#gIc").innerHTML = icon("search"); $("#meDown").innerHTML = icon("down");
api.getSession() ? loadApp() : show("login");
