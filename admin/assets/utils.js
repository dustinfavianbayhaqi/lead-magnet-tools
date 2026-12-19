import { CONFIG } from "./config.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const rupiah = (n) => (n == null ? "" : "Rp " + Number(n).toLocaleString("id-ID"));

/** Hasil asli dari website. Lead lama (sebelum kolom hasil ada) memakai budget_maks yang tersimpan. */
export const resultOf = (l) => l.home_affordability_result || (l.budget_maks != null ? "Maks. " + rupiah(l.budget_maks) : "—");

/** Nomor Indonesia → format internasional tanpa +, mis. 0812… → 62812… */
export const waNumber = (raw) => {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d;
};
export const waDisplay = (raw) => {
  const d = waNumber(raw);
  if (!d) return "—";
  const m = d.slice(2).match(/^(\d{3})(\d{4})(\d*)$/);
  return "+" + d.slice(0, 2) + " " + (m ? [m[1], m[2], m[3]].filter(Boolean).join("-") : d.slice(2));
};
export const waLink = (l) => {
  const text = `Halo kak ${l.nama}, salam kenal. Aku dari ${CONFIG.BRAND_WA_NAME}. Aku lihat kakak habis cek kemampuan beli rumah${l.area ? " untuk area " + l.area : ""}${l.home_affordability_result ? " (hasil: " + l.home_affordability_result + ")" : ""}. Boleh aku bantu kasih info project yang cocok?`;
  return `https://wa.me/${waNumber(l.wa)}?text=${encodeURIComponent(text)}`;
};

const fmt = (opts) => new Intl.DateTimeFormat("id-ID", { timeZone: CONFIG.TZ, ...opts });
export const fmtDate = (iso) => fmt({ day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
export const fmtTime = (iso) => fmt({ hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso)).replace(".", ":") + " WIB";
export const fmtLong = (d = new Date()) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);

/** YYYY-MM-DD menurut zona waktu WIB */
export const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: CONFIG.TZ }).format(new Date(d));
export const addDays = (key, n) => { const d = new Date(key + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekStart = (key) => { const dow = (new Date(key + "T00:00:00Z").getUTCDay() + 6) % 7; return addDays(key, -dow); }; // Senin

export const initials = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
