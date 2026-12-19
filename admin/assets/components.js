import { esc, resultOf, waDisplay, waLink, fmtDate, fmtTime, initials } from "./utils.js";

const P = {
  home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  users: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.6-3.4M15.5 4.7a3.5 3.5 0 0 1 0 6.6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 20.5l1.7-5.3A8.4 8.4 0 1 1 21 11.5z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  plus: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h1M18 15v6M15 18h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};
export const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

export function sparkline(values, color) {
  const w = 96, h = 32, max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * w},${h - 3 - (v / max) * (h - 8)}`);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export const statCard = ({ ic, tone, label, value, sub, spark }) => `
  <div class="stat">
    <div class="stat-top">
      <span class="stat-ic ${tone}">${icon(ic)}</span>
      <div><div class="stat-label">${esc(label)}</div><div class="stat-val">${esc(value)}</div></div>
    </div>
    <div class="stat-bot"><span class="stat-sub">${esc(sub)}</span>${spark || ""}</div>
  </div>`;

/** Kerangka kartu tabel (toolbar dirender sekali, isi tabel dirender ulang saat filter berubah) */
export const tableShell = ({ title, f, perPage, sizes }) => `
  <section class="card tbl-card">
    <div class="tbl-head">
      <h2>${icon("list")} ${esc(title)} <span class="count" data-count></span></h2>
      <div class="tools">
        <label class="field search">${icon("search")}<input data-f="q" type="search" placeholder="Search name or WhatsApp" value="${esc(f.q)}" aria-label="Search leads"></label>
        <label class="field"><span>From</span><input data-f="from" type="date" value="${esc(f.from)}"></label>
        <label class="field"><span>To</span><input data-f="to" type="date" value="${esc(f.to)}"></label>
        <select data-f="sort" aria-label="Sort"><option value="desc" ${f.sort === "desc" ? "selected" : ""}>Newest first</option><option value="asc" ${f.sort === "asc" ? "selected" : ""}>Oldest first</option></select>
        <button class="link" data-reset type="button">Reset</button>
      </div>
    </div>
    <div data-tbody></div>
    <div class="pager-row"><div class="muted" data-showing></div><div class="pager" data-pager></div>
      <label class="muted per">Rows per page <select data-per>${sizes.map((s) => `<option ${s === perPage ? "selected" : ""}>${s}</option>`).join("")}</select></label>
    </div>
  </section>`;

export const rowsMarkup = (rows, numbers) => rows.length ? `
  <table class="tbl">
    <thead><tr><th>No.</th><th>Name</th><th>WhatsApp Number</th><th>Home Affordability Result</th><th>Date Submitted</th><th class="r">Actions</th></tr></thead>
    <tbody>${rows.map((l) => `
      <tr data-open="${esc(l.id)}" tabindex="0">
        <td data-l="No.">${numbers.get(l.id)}</td>
        <td data-l="Name"><span class="who"><span class="av">${esc(initials(l.nama))}</span><b>${esc(l.nama)}</b></span></td>
        <td data-l="WhatsApp">${esc(waDisplay(l.wa))}</td>
        <td data-l="Result"><span class="res">${esc(resultOf(l))}</span></td>
        <td data-l="Date">${esc(fmtDate(l.created_at))}<div class="muted">${esc(fmtTime(l.created_at))}</div></td>
        <td class="r" data-l="Actions"><button class="ib" data-open="${esc(l.id)}" type="button" title="View details" aria-label="View details">${icon("eye")}</button><a class="ib wa" href="${esc(waLink(l))}" target="_blank" rel="noopener" title="Contact via WhatsApp" aria-label="Contact ${esc(l.nama)} via WhatsApp">${icon("chat")}</a></td>
      </tr>`).join("")}
    </tbody>
  </table>` : `<div class="empty">${icon("users")}<b>No leads found</b><span>Coba ubah kata kunci atau rentang tanggal.</span></div>`;

export function pagerMarkup(page, pages) {
  if (pages <= 1) return "";
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  let out = `<button data-page="${page - 1}" ${page === 1 ? "disabled" : ""} aria-label="Previous page">‹</button>`;
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out += `<span class="dots">…</span>`; out += `<button data-page="${n}" class="${n === page ? "on" : ""}">${n}</button>`; });
  return out + `<button data-page="${page + 1}" ${page === pages ? "disabled" : ""} aria-label="Next page">›</button>`;
}

const row = (k, v) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v || "—")}</b></div>`;
export const drawerMarkup = (l) => `
  <div class="scrim" data-close></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-label="Lead detail">
    <div class="d-head"><h2>Lead Detail</h2><button class="ib" data-close type="button" aria-label="Close">${icon("x")}</button></div>
    <div class="d-body">
      <div class="d-who"><span class="av lg">${esc(initials(l.nama))}</span><div><h3>${esc(l.nama)}</h3><div class="muted">${esc(waDisplay(l.wa))}</div></div></div>
      <div class="d-res"><span>Home Affordability Result</span><b>${esc(resultOf(l))}</b></div>
      <div class="kvs">
        ${row("Full name", l.nama)}
        ${row("WhatsApp number", waDisplay(l.wa))}
        ${row("Submitted", fmtDate(l.created_at) + ", " + fmtTime(l.created_at))}
      </div>
      <h4>Jawaban formulir</h4>
      <div class="kvs">
        ${row("Domisili", l.domisili)}${row("Penghasilan / bulan", l.penghasilan)}${row("Cicilan lain", l.cicilan_lain)}${row("DP siap", l.dp)}
        ${row("Tenor KPR", l.tenor ? l.tenor + " tahun" : "")}${row("Target beli", l.target_beli)}${row("Area incaran", l.area)}${row("Rumah untuk", l.untuk)}
        ${row("Skor prioritas (1 = paling siap)", l.skor)}
      </div>
    </div>
    <div class="d-foot"><a class="btn wa-btn" href="${esc(waLink(l))}" target="_blank" rel="noopener">${icon("chat")} Contact via WhatsApp</a></div>
  </aside>`;
