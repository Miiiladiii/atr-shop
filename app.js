var API = typeof API === 'string' ? API : '';
var API2 = "https://atr.atremandegar.workers.dev";
function apiF(path, opts) {
  opts = opts || {};
  function go(base, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
    var o = {}; for (var k in opts) o[k] = opts[k]; o.signal = c.signal;
    return fetch(base + path, o).then(function (r) { clearTimeout(t); if (r.status >= 500) throw new Error("srv"); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  return go(API, 9000).catch(function () { return go(API2, 15000); });
}
"use strict";
(() => {
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const fa = n => Number(n || 0).toLocaleString("fa-IR");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ascii = s => String(s ?? "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const norm = s => ascii(String(s ?? "")).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/‌/g, "").toLowerCase().trim();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const LOW = !!((navigator.connection && navigator.connection.saveData) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 2));   // weak phone / data saver: lighter background
const smooth = () => (REDUCE ? "auto" : "smooth");

const GN = { men: "مردانه", women: "زنانه", unisex: "یونیسکس" };
const TINT = {
  men: ["#c6dcf4", "#2a4a72", "#6f9bd0"],
  women: ["#f7e0e6", "#8e6b7a", "#e8b8c6"],
  unisex: ["#f6f9ff", "#8f86b8", "#d6ccf2"]
};
const NOTE_KEYS = ["عود", "عنبر", "وانیل", "رز", "یاس", "صندل", "مشک", "ادویه", "مرکبات", "لاوندر"];
const NOTE_TERMS = {
  "عود": ["عود", "oud"],
  "عنبر": ["عنبر", "امبر", "amber"],
  "وانیل": ["وانیل", "vanilla"],
  "رز": ["رز", "گل سرخ", "rose"],
  "یاس": ["یاس", "یاسمن", "جاسمین", "jasmine"],
  "صندل": ["صندل", "sandal"],
  "مشک": ["مشک", "musk"],
  "ادویه": ["ادویه", "فلفل", "دارچین", "زعفران", "میخک"],
  "مرکبات": ["مرکبات", "لیمو", "نارنج", "پرتقال", "برگاموت", "گریپ"],
  "لاوندر": ["لاوندر", "اسطوخودوس", "lavender"]
};
const termsOf = label => NOTE_TERMS[label] || [label];
const wordsOf = s => " " + norm(s).replace(/[,،]/g, " ").replace(/\s+/g, " ") + " ";
const hasNote = (p, label) => termsOf(label).some(t => { const n = norm(t); return !!n && wordsOf(p.notes).includes(" " + n + " "); });
const firstNote = p => norm(String(p.notes || "").split(/[,،]/)[0]);
const gender = p => (GN[p.gender] ? p.gender : "unisex");
const inStock = p => p.inStock !== false;
const pills = s => String(s || "").split(/[,،]/).map(x => x.trim()).filter(Boolean)
  .map(x => `<span class="pill">${esc(x)}</span>`).join("") || '<span class="mut">—</span>';
const SCENT_KEYS = ["scent", "season", "top", "mid", "base", "longevity"];
const hasScent = p => SCENT_KEYS.some(k => String(p[k] || "").trim());
const layer = s => String(s || "").split(/[,،]/).map(x => x.trim()).filter(Boolean);
const layerPills = s => layer(s).map(x => `<span class="pill">${esc(x)}</span>`).join("");
const CLOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
const FLAKE = '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4v40M6.3 14l35.4 20M6.3 34l35.4-20"/><path d="M19 8l5 4 5-4M19 40l5-4 5 4"/></svg>';

/* ---------- state ---------- */
let S = null;                 // server state
let byId = {};                // product id -> product
let cart = {};                // {id: ml}
try { cart = JSON.parse(localStorage.getItem("cart") || "{}") || {}; } catch (_) { cart = {}; }
const SEL = {};               // chosen ml per product on cards
const FILTER = { q: "", g: "", brand: "", pmin: null, pmax: null, notes: new Set(), stock: false, sort: "", t: "" };
let PB = { lo: 0, hi: 0 };    // price bounds
let gridBuilt = false;

const save = () => { try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (_) {} };
const mlOptions = () => S.config.sizes;
const pickFor = id => SEL[id] || S.config.minMl;

/* ---------- product art ---------- */
function bottle(p) {
  const g = gender(p), [lt, dk, liq] = TINT[g], k = "b" + String(p.id).replace(/[^\w]/g, "");
  const flake = (x, y, s) => `<path d="M${x} ${y - s}v${2 * s}M${x - s} ${y}h${2 * s}M${x - s * .7} ${y - s * .7}l${1.4 * s} ${1.4 * s}M${x + s * .7} ${y - s * .7}l${-1.4 * s} ${1.4 * s}"/>`;
  const crystals = [[34, 60, 3], [86, 74, 2.4], [40, 106, 2.2], [82, 114, 3], [60, 50, 2], [64, 98, 2.6], [30, 90, 1.8], [92, 96, 2]]
    .map(a => flake(...a)).join("");
  return `<svg class="bottle" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
 <defs>
  <linearGradient id="${k}-glass" x1="0" x2="1"><stop offset="0" stop-color="${lt}" stop-opacity=".5"/><stop offset=".5" stop-color="${dk}" stop-opacity=".78"/><stop offset="1" stop-color="${lt}" stop-opacity=".4"/></linearGradient>
  <linearGradient id="${k}-liq" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${liq}" stop-opacity=".25"/><stop offset="1" stop-color="${liq}" stop-opacity=".95"/></linearGradient>
  <linearGradient id="${k}-cap" x1="0" x2="1"><stop offset="0" stop-color="#5d7088"/><stop offset=".4" stop-color="#f4f8fc"/><stop offset=".7" stop-color="#a9bdd3"/><stop offset="1" stop-color="#5d7088"/></linearGradient>
  <linearGradient id="${k}-spec" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="${k}-lbl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dbe7f4"/></linearGradient>
  <linearGradient id="${k}-prism" x1="0" x2="1"><stop offset="0" stop-color="#e3f1ff"/><stop offset=".35" stop-color="#fbeff4"/><stop offset=".65" stop-color="#e6e0ff"/><stop offset="1" stop-color="#cfe9ff"/></linearGradient>
  <radialGradient id="${k}-glow"><stop offset="0" stop-color="${liq}" stop-opacity=".6"/><stop offset="1" stop-color="${liq}" stop-opacity="0"/></radialGradient>
  <clipPath id="${k}-clip"><rect x="18" y="34" width="84" height="104" rx="22"/></clipPath>
 </defs>
 <ellipse cx="60" cy="140" rx="54" ry="13" fill="url(#${k}-glow)"/>
 <ellipse cx="60" cy="143" rx="40" ry="4.5" fill="#000" opacity=".38"/>
 <rect x="44" y="4" width="32" height="22" rx="5" fill="url(#${k}-cap)"/>
 <rect x="48" y="8" width="4" height="14" rx="2" fill="#fff" opacity=".6"/>
 <rect x="50" y="26" width="20" height="10" rx="2" fill="#9fb2c8"/>
 <rect x="18" y="34" width="84" height="104" rx="22" fill="url(#${k}-glass)" stroke="#fff" stroke-opacity=".7"/>
 <g clip-path="url(#${k}-clip)">
  <rect x="18" y="82" width="84" height="60" fill="url(#${k}-liq)"/>
  <path d="M18 82Q60 72 102 82" fill="none" stroke="#fff" stroke-opacity=".55"/>
  <rect x="18" y="34" width="84" height="104" fill="#fff" opacity=".07"/>
  <path d="M32 34L46 34L40 138L26 138Z" fill="#fff" opacity=".2"/>
  <g stroke="#fff" stroke-width=".7" stroke-linecap="round" fill="none" opacity=".85">${crystals}</g>
  <circle cx="74" cy="112" r="1.6" fill="#fff" opacity=".7"/><circle cx="66" cy="124" r="1.1" fill="#fff" opacity=".6"/><circle cx="50" cy="118" r="1.3" fill="#fff" opacity=".6"/>
 </g>
 <rect x="40" y="62" width="40" height="36" rx="5" fill="url(#${k}-lbl)" stroke="#9fb2c8" stroke-width=".8"/>
 <path d="M60 68v22M50 79h20M53 72l14 14M67 72l-14 14" stroke="#6f8399" stroke-width=".7" stroke-linecap="round" opacity=".7"/>
 <rect x="25" y="44" width="7" height="82" rx="3.5" fill="url(#${k}-spec)"/>
 <rect x="97" y="54" width="3" height="54" rx="1.5" fill="#fff" opacity=".5"/>
 <path d="M28 124Q60 134 92 124" fill="none" stroke="url(#${k}-prism)" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
</svg>`;
}

const DRIFT = {
  petal: '<svg viewBox="0 0 24 24"><path d="M12 2c4.5 3.6 6 8.8 0 20C6 10.8 7.5 5.6 12 2z" fill="#f8c4d4"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M3 21C4 11 10 5 21 3c-1 11-7 17-18 18z" fill="#8ff0c8"/><path d="M4 20L14 10" stroke="#2f7f6a" stroke-width="1"/></svg>',
  citrus: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ffc46b"/><circle cx="12" cy="12" r="6.5" fill="#fff1cf"/><path d="M12 12V5.5M12 12l5.6 3.2M12 12l-5.6 3.2" stroke="#ffb347" stroke-width="1.8"/></svg>',
  lav: '<svg viewBox="0 0 24 24"><path d="M12 23V8" stroke="#8fb58a" stroke-width="1.2"/><ellipse cx="12" cy="5" rx="2" ry="3" fill="#b9a2ff"/><ellipse cx="10" cy="9" rx="1.8" ry="2.6" fill="#a98bff"/><ellipse cx="14" cy="9" rx="1.8" ry="2.6" fill="#a98bff"/></svg>',
  flake: '<svg viewBox="0 0 24 24" fill="none" stroke="#e6f2ff" stroke-width="1.4" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10"/></svg>'
};
function driftKind(p) {
  const n = firstNote(p);
  if (/رز|گل|یاس|جاسمین|پیون/.test(n)) return "petal";
  if (/لاوندر|اسطوخودوس/.test(n)) return "lav";
  if (/مرکبات|لیمو|نارنج|پرتقال|برگاموت|گریپ/.test(n)) return "citrus";
  if (/عود|صندل|چوب|سرو|کاج|پچولی/.test(n)) return "leaf";
  return "flake";
}
const drift = p => {
  const k = driftKind(p);
  return `<span class="drift" aria-hidden="true">${[0, 1, 2, 3, 4].map(i =>
    `<i style="--x:${8 + i * 21}%;--d:${(i * 1.4) % 5}s;--t:${8 + i * 1.2}s;--s:${0.75 + (i % 3) * 0.25}">${DRIFT[k]}</i>`).join("")}</span>`;
};

/* ---------- real bottle photo (falls back to the SVG bottle on error) ---------- */
const imgChain = u => {
  const m = /\/products\/w\d+\/([\w.-]+?)\.(?:jpe?g|png|webp)$/i.exec(u), base = (typeof API === "string" && API) ? API : "";
  const own = /^https:\/\/(?:atremashadi\.ir|api\.atremashadi\.ir|atr\.atremandegar\.workers\.dev)\//.test(u);
  return own ? [u] : [...(m ? ["img/p/" + m[1] + ".webp"] : []), base + "/api/img?u=" + encodeURIComponent(u), u];
};
const locImg = u => imgChain(u)[0];
window.imgFail = (el, orig) => { const c = imgChain(orig), i = (+el.dataset.fb || 0) + 1; if (i < c.length) { el.dataset.fb = i; el.src = c[i]; } else if (el.parentNode) el.parentNode.classList.add("bad"); };
const photoUrl = p => { const s = String(p.image ?? "").trim(); return /^https:\/\//i.test(s) ? esc(locImg(s)) : ""; };
const hasPhoto = p => !!photoUrl(p);
function art(p, cls = "") {
  const src = photoUrl(p);
  if (!src) return bottle(p);
  return `<span class="photo ${cls}"><img src="${src}" alt="${esc(p.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgFail(this,'${esc(String(p.image ?? "").trim())}')"></span>${bottle(p)}`;
}
const metaExtra = p => [p.brand, p.year].map(x => String(x ?? "").trim()).filter(Boolean).map(esc).join(" · ");


const TIER_COL = { top: ["#d9b45a", "#e9cf8b", "#b8923a", "#f1deaa"], mid: ["#0b7a5c", "#2fa17f", "#5cc1a0", "#0d5f49"], base: ["#2b4d8a", "#4c6fae", "#1d3763", "#7f97c4"] };
function notesChart(p) {
  const tiers = [["top", "نت اولیه", layer(p.top)], ["mid", "نت میانی", layer(p.mid)], ["base", "نت پایه", layer(p.base)]].filter(t => t[2].length);
  if (!tiers.length) return "";
  const all = []; tiers.forEach(([k, , l]) => l.forEach((n, x) => all.push({ n, c: TIER_COL[k][x % TIER_COL[k].length] })));
  const share = 100 / all.length; let acc = 0;
  const stops = all.map(x => { const a = acc; acc += share; return `${x.c} ${a.toFixed(2)}% ${acc.toFixed(2)}%`; }).join(",");
  return `<div class="nchart"><i class="nc-pie" style="background:conic-gradient(${stops})"><b></b></i><div class="nc-leg">${tiers.map(([k, lab, l]) => `<div class="nc-tier"><span class="nc-k">${lab}</span><ul>${l.map((n, x) => `<li><b style="background:${TIER_COL[k][x % TIER_COL[k].length]}"></b>${esc(n)}</li>`).join("")}</ul></div>`).join("")}</div></div>`;
}
/* ---------- product card ---------- */
/* ml chips (shared by cards, the scent sheet and the detail order bar) */
function mlHtml(p) {
  const id = String(p.id), m0 = pickFor(id), opts = mlOptions();
  const showN = 3, open = opts.indexOf(m0) >= showN;
  const chipsHtml = opts.map((m, k) => `<button type="button" class="mlc${k >= showN ? " mlx" : ""}${m === m0 ? " on" : ""}" role="radio" aria-checked="${m === m0}" data-pick="${esc(id)}" data-ml="${m}">${fa(m)}<small>میل (گرم)</small></button>`).join("");
  const tog = opts.length > showN ? `<button type="button" class="ml-tog" data-mltog aria-expanded="${open}">${open ? "کمتر ▴" : "حجم‌های بیشتر ▾"}</button>` : "";
  return { m0, html: `<div class="ml${open ? " open" : ""}" role="radiogroup" aria-label="مقدار سفارش">${chipsHtml}${tog}</div>` };
}
function buyBlock(p) {
  const id = String(p.id), ok = inStock(p), open = S.round.open;
  if (ok && open) {
    const { m0, html } = mlHtml(p);
    return `${html}
     <div class="buy"><div class="sum">جمع <b class="live">${fa(m0 * p.pricePerMl)}</b> تومان</div><button type="button" class="btn add" data-add="${esc(id)}">${cart[id] != null ? "در سبد ✓" : "خرید"}</button></div>`;
  }
  if (ok) return `<div class="buy"><button type="button" class="btn add" disabled>ثبت سفارش غیرفعال است</button></div>`;
  return "";
}
const hashOf = p => "#/p/" + esc(encodeURIComponent(String(p.id)));
const lonScore = p => { const m = String(p.longevity || "").match(/[۰-۹0-9]+(?:٫[۰-۹0-9]+)?/); return m ? parseFloat(m[0].replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace("٫", ".")) : 0; };
let MEDIAN_PPM = 0;
function badge(p) {
  if (p.badge === "none") return "";
  if (p.badge === "econ") return '<span class="bdg bdg-econ">پیشنهاد اقتصادی</span>';
  const sc = lonScore(p), forced = p.badge === "pick" || p.badge === "lasting";
  if (sc < 8.5 && !forced) return "";
  return p.badge === "pick" || (p.badge !== "lasting" && Number(p.pricePerMl) && Number(p.pricePerMl) <= MEDIAN_PPM)
    ? '<span class="bdg bdg-pick" title="ماندگاری بالا و قیمت مناسب؛ برای انبار کردن عالی">پیشنهاد ما · ماندگار و به‌صرفه</span>'
    : '<span class="bdg" title="ماندگاری بالا">ماندگاری بالا</span>';
}
function card(p, i = 0) {
  const id = String(p.id), ok = inStock(p), g = gender(p), sc = hasScent(p), line = String(p.scent || "").trim();
  const lon = (lonScore(p) > 10 ? "" : String(p.longevity || "").trim()), href = hashOf(p);
  const inner = `<span class="halo" aria-hidden="true"></span>${drift(p)}${art(p)}`;
  const mx = metaExtra(p);
  const stage = `<a class="stage" href="${href}" aria-label="${esc(p.name)}: مشاهده جزئیات">${inner}</a>`;
  return `<article class="card reveal g-${g}${ok ? "" : " out"}${cart[id] != null ? " in" : ""}" data-pid="${esc(id)}" style="--i:${i % 8}">
  ${ok ? "" : '<span class="oos">ناموجود</span>'}
  ${stage}
  <div class="body">
   <div class="meta"><span class="stk ${ok ? "in" : "no"}">${ok ? "موجود" : "ناموجود"}</span>${GN[g]}${mx ? ` <span class="bl">· ${mx}</span>` : ""}</div>
   <h3><a class="name-btn" href="${href}">${esc(p.name)}</a></h3>
   ${line ? `<p class="scent-line">${esc(line)}</p>` : ""}
   ${lon ? `<p class="lon-line" title="ماندگاری">${CLOCK}<span>${esc(lon)}</span></p>` : ""}
   ${badge(p) ? `<p class="bdg-row">${badge(p)}</p>` : ""}
   <div class="pr-row"><div class="price">${p.pricePerMl > 0 ? `${p.discount > 0 && p.fullPrice > p.pricePerMl ? `<s class="old">${fa(p.fullPrice)}</s> <span class="off">٪${fa(p.discount)} تخفیف</span><br>` : ""}${fa(p.pricePerMl)} <small>تومان هر میل (گرم)</small>` : '<small>قیمت به‌زودی</small>'}</div>
    <div class="pr-acts">${sc ? `<button type="button" class="scent-btn" data-scent="${esc(id)}">رایحه‌ها</button>` : ""}<a class="detail-link" href="${href}">مشاهده جزئیات</a></div></div>
   ${buyBlock(p)}
  </div>
 </article>`;
}

/* ---------- scent sheet: fragrance pyramid + ml chips ---------- */
const SC = { id: null, last: null };
function tiersHtml(p, baseLabel) {
  return [["t-top", "رایحه اولیه", p.top], ["t-mid", "رایحه میانی", p.mid], ["t-base", baseLabel, p.base]]
    .filter(([, , v]) => layer(v).length)
    .map(([cls, label, v]) => `<div class="tier ${cls}"><span class="tier-k">${label}</span><div class="tier-pills">${layerPills(v)}</div></div>`).join("");
}
function renderScent(p) {
  const id = String(p.id), line = String(p.scent || "").trim(), season = String(p.season || "").trim();
  const lon = (lonScore(p) > 10 ? "" : String(p.longevity || "").trim());
  const tiers = tiersHtml(p, "رایحه اصلی");
  const mx = metaExtra(p);
  $("#scMeta").innerHTML = GN[gender(p)] + (mx ? ` <span class="bl">· ${mx}</span>` : "");
  $("#scTitle").textContent = p.name;
  $("#scBody").innerHTML = `<div class="sc-inner" data-pid="${esc(id)}">
    ${hasPhoto(p) ? `<div class="sc-photo">${art(p)}</div>` : ""}
    ${line ? `<p class="sc-line">${esc(line)}</p>` : ""}
    ${season ? `<p class="sc-season"><span>مناسب برای فصل</span><b>${esc(season)}</b></p>` : ""}
    ${lon ? `<p class="sc-life"><span class="sc-life-k">${CLOCK}ماندگاری</span><b>${esc(lon)}</b></p>` : ""}
    ${tiers ? `<h3 class="sc-h">هرم رایحه</h3><div class="pyramid">${tiers}</div>` : ""}
    ${inStock(p) ? "" : '<p class="sc-oos">این عطر فعلا ناموجود است.</p>'}
    <div class="sc-buy">${buyBlock(p)}</div>
  </div>`;
}
function openScent(id) {
  const p = byId[id], el = $("#scentModal");
  if (!p || !hasScent(p)) return;
  SC.id = String(id); SC.last = document.activeElement;
  renderScent(p);
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  document.body.classList.add("lock");
  const sheet = $(".sc-sheet", el);
  sheet.scrollTop = 0;
  sheet.focus({ preventScroll: true });
}
function closeScent() {
  const el = $("#scentModal");
  if (!SC.id) return;
  SC.id = null;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lock");
  if (SC.last && SC.last.focus) SC.last.focus({ preventScroll: true });
}
function trapScentTab(e) {
  const sheet = $(".sc-sheet");
  const f = $$("button:not([disabled]), input:not([disabled]), select:not([disabled])", sheet);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------- rails (horizontal carousels) ---------- */
const ARROW = (dir) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir < 0 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}"/></svg>`;
function railSection(title, list, id) {
  if (!list.length) return "";
  return `<section class="rail-sec reveal" aria-labelledby="h-${id}">
   <div class="sec-head"><h2 id="h-${id}">${title}</h2>
    <div class="arrows"><button type="button" class="arr" data-scroll="${id}" data-dir="-1" aria-label="اسکرول به چپ">${ARROW(-1)}</button><button type="button" class="arr" data-scroll="${id}" data-dir="1" aria-label="اسکرول به راست">${ARROW(1)}</button></div>
   </div>
   <div class="rail" data-rail="${id}" tabindex="0" role="region" aria-label="${title}">${list.map((p, i) => card(p, i)).join("")}</div>
  </section>`;
}
function buildRails() {
  const all = S.products;
  const pop = [...all].sort((a, b) => (inStock(b) - inStock(a)) || ((b.pooled || 0) - (a.pooled || 0)));
  const by = g => all.filter(p => gender(p) === g);
  $("#rails").innerHTML = [
    railSection("پرفروش‌های این هفته", pop.slice(0, 12), "pop"),
    railSection("عطرهای مردانه", by("men"), "men"),
    railSection("عطرهای زنانه", by("women"), "women"),
    railSection("عطرهای یونیسکس", by("unisex"), "unisex")
  ].join("");
  reveal($("#rails"));
}

/* ---------- filtering + grid ---------- */
const rate = p => { const r = (p.details && p.details.ratings) || {}; const v = Object.values(r).filter(x => +x > 0); return v.length ? v.reduce((a, b) => a + +b, 0) / v.length : 0; };
function filtered() {
  const q = norm(FILTER.q).split(/\s+/).filter(Boolean);
  let l = S.products.filter(p =>
    (!FILTER.g || gender(p) === FILTER.g) &&
    (!FILTER.brand || String(p.brand || "").trim() === FILTER.brand) &&
    (FILTER.pmin == null || p.pricePerMl >= FILTER.pmin) &&
    (FILTER.pmax == null || p.pricePerMl <= FILTER.pmax) &&
    (!FILTER.stock || inStock(p)) &&
    (!FILTER.lasting || p.badge === "pick" || p.badge === "lasting" || (!p.badge && lonScore(p) >= 8.5)) &&
    (!FILTER.t || (p.scent + " " + p.season).includes("طبع " + FILTER.t)) &&
    (!FILTER.notes.size || [...FILTER.notes].some(label => hasNote(p, label))) &&
    q.every(w => norm([p.name, p.brand, p.notes, GN[gender(p)], p.scent, p.season, p.top, p.mid, p.base].join(" ")).includes(w)));
  if (FILTER.sort === "cheap") l.sort((a, b) => a.pricePerMl - b.pricePerMl);
  else if (FILTER.sort === "exp") l.sort((a, b) => b.pricePerMl - a.pricePerMl);
  else if (FILTER.sort === "new") l.sort((a, b) => (+b.year || 0) - (+a.year || 0));
  else if (FILTER.sort === "pop") l.sort((a, b) => rate(b) - rate(a));
  else l.sort((a, b) => (b.pooled || 0) - (a.pooled || 0));
  return [...l.filter(inStock), ...l.filter(p => !inStock(p))];
}
function renderGrid() {
  const l = filtered();
  $("#count").textContent = `${fa(l.length)} عطر`;
  const grid = $("#grid");
  grid.removeAttribute("aria-busy");
  grid.innerHTML = l.length
    ? l.map((p, i) => card(p, i)).join("")
    : `<div class="empty">${FLAKE}<b>چیزی پیدا نشد</b><p>فیلترها را کمتر کنید یا دوباره جستجو کنید.</p><button type="button" class="btn ghost" data-clear>پاک کردن فیلترها</button></div>`;
  reveal(grid);
}
function syncFilterUI() {
  $$("[data-g]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.g === FILTER.g)));
  $$("[data-t]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === FILTER.t)));
  $$("[data-brand]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.brand === FILTER.brand)));
  $$(".ing-b").forEach(b => { const on = FILTER.notes.has(b.dataset.note); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  $$("input[data-ck]").forEach(i => { i.checked = FILTER.notes.has(i.dataset.ck); });
  $$("[data-sort]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.sort === FILTER.sort)));
  $("#stockOnly").checked = FILTER.stock;
  $("#lastingOnly").checked = !!FILTER.lasting;
  $("#pLo").value = FILTER.pmin ?? PB.lo;
  $("#pHi").value = FILTER.pmax ?? PB.hi;
  $("#pLoOut").textContent = `${fa(+$("#pLo").value)} تومان`;
  $("#pHiOut").textContent = `${fa(+$("#pHi").value)} تومان`;
  const active = FILTER.g || FILTER.brand || FILTER.notes.size || FILTER.pmin != null || FILTER.pmax != null || FILTER.stock || FILTER.lasting || FILTER.q || FILTER.t;
  $("#clearBtn").hidden = !active;
}
function applyFilters() { renderGrid(); syncFilterUI(); }
function clearFilters() {
  FILTER.g = ""; FILTER.brand = ""; FILTER.notes.clear(); FILTER.pmin = FILTER.pmax = null; FILTER.stock = false; FILTER.lasting = false; FILTER.q = ""; FILTER.sort = ""; FILTER.t = "";
  $("#q").value = ""; closeSugg(); applyFilters();
}
function buildSidebar() {
  const prices = S.products.map(p => p.pricePerMl);
  const mn = prices.length ? Math.min(...prices) : 0, mx = prices.length ? Math.max(...prices) : 0;
  PB.lo = Math.floor(mn / 500) * 500;
  PB.hi = Math.ceil(mx / 500) * 500;
  if (PB.hi <= PB.lo) PB.hi = PB.lo + 500;
  for (const id of ["pLo", "pHi"]) { const el = $("#" + id); el.min = PB.lo; el.max = PB.hi; el.step = 500; }
  const avail = NOTE_KEYS.filter(k => S.products.some(p => hasNote(p, k)));
  $("#noteList").innerHTML = avail.length
    ? avail.map(k => `<label class="ck"><input type="checkbox" data-ck="${k}"><span>${k}</span></label>`).join("")
    : '<p class="mut small">فعلا نتی ثبت نشده است.</p>';
  gridBuilt = true;
}
/* brand chips above the grid: shown only when at least two brands exist */
function buildBrands() {
  const brands = [...new Set(S.products.map(p => String(p.brand || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "fa"));
  const row = $("#brandRow");
  if (brands.length < 2) { FILTER.brand = ""; row.innerHTML = ""; row.hidden = true; return; }
  if (FILTER.brand && !brands.includes(FILTER.brand)) FILTER.brand = "";
  row.innerHTML = `<button type="button" data-brand="" aria-pressed="${!FILTER.brand}">همه برندها</button>` +
    brands.map(b => `<button type="button" data-brand="${esc(b)}" aria-pressed="${FILTER.brand === b}">${esc(b)}</button>`).join("");
  row.hidden = false;
}
function onPrice(e) {
  let lo = +$("#pLo").value, hi = +$("#pHi").value;
  if (e && e.target.id === "pLo" && lo > hi) lo = hi;
  if (e && e.target.id === "pHi" && hi < lo) hi = lo;
  FILTER.pmin = lo <= PB.lo ? null : lo;
  FILTER.pmax = hi >= PB.hi ? null : hi;
  applyFilters();
}

/* ---------- pick ml, add, cart ---------- */
function pick(id, m) {
  SEL[id] = m;
  const p = byId[id];
  $$(`[data-pid="${id}"]`).forEach(cd => {
    const chips = $$(".mlc", cd);
    chips.forEach(b => { const on = +b.dataset.ml === m; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
    const live = $(".live", cd);
    if (live && p) live.textContent = fa(m * p.pricePerMl);
  });
}
function syncCards() {
  $$("[data-pid]").forEach(cd => {
    const id = cd.dataset.pid, inC = cart[id] != null;
    cd.classList.toggle("in", inC);
    const b = $("[data-add]", cd);
    if (b) b.textContent = inC ? "در سبد ✓" : "خرید";
  });
}
function bump() {
  $$(".cnt").forEach(b => { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); });
}
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200);
}
function addToCart(id) {
  const p = byId[id];
  if (!p || !inStock(p) || !S.round.open) return;
  if (cart[id] == null) { cart[id] = pickFor(id); save(); renderCart(); bump(); }
  openCart(true);   // one tap: straight to the 3-field order form
}
function stepCart(id, dir) {
  const c = S.config;
  if (cart[id] == null) return;
  { const z = c.sizes, i = Math.max(0, z.indexOf(cart[id])); cart[id] = z[Math.min(z.length - 1, Math.max(0, i + dir))]; }
  save(); renderCart();
}
function renderCart() {
  let total = 0;
  const lines = Object.entries(cart).filter(([id]) => byId[id]);
  const c = S.config;
  $("#lines").innerHTML = lines.map(([id, ml]) => {
    const p = byId[id], out = !inStock(p);
    if (!out) total += ml * p.pricePerMl;
    const ctl = out
      ? '<span class="oos-t">ناموجود</span>'
      : `<div class="step" role="group" aria-label="مقدار سفارش ${esc(p.name)}">
          <button type="button" data-step="-1" data-id="${esc(id)}" aria-label="کم کردن"${ml <= c.minMl ? " disabled" : ""}>−</button>
          <output>${fa(ml)} میل (گرم)</output>
          <button type="button" data-step="1" data-id="${esc(id)}" aria-label="زیاد کردن"${ml >= c.maxMl ? " disabled" : ""}>+</button></div>`;
    return `<div class="line"><div class="l-info"><b>${esc(p.name)}</b><small>${esc(p.brand || "")}</small></div>
      <div class="l-ctl">${ctl}<div class="l-end"><span>${out ? "—" : fa(ml * p.pricePerMl) + " تومان"}</span>
      <button type="button" class="linkbtn" data-rm="${esc(id)}">حذف</button></div></div></div>`;
  }).join("") || `<div class="cart-empty">${FLAKE}<p>سبد شما خالی است</p></div>`;
  $("#total").textContent = fa(total);
  const n = lines.length;
  $$(".cnt").forEach(b => { b.textContent = fa(n); b.hidden = n === 0; });
  syncCards();
  syncForm();
}
function syncForm() {
  const open = S ? S.round.open : true;
  const done = !$("#done").hidden;
  $("#f").hidden = !open || done;
  $("#cartClosed").hidden = open || done;
  $("#send").disabled = !open;
}
let lastFocus = null;
function openCart(v) {
  const d = $("#cart");
  if (v) lastFocus = document.activeElement;
  d.classList.toggle("open", v);
  $("#overlay").classList.toggle("show", v);
  document.body.classList.toggle("lock", v);
  d.setAttribute("aria-hidden", String(!v));
  if (v) d.focus({ preventScroll: true });
  else if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function openSide(v) {
  $("#side").classList.toggle("open", v);
  $("#fOverlay").classList.toggle("show", v);
  document.body.classList.toggle("lock", v);
  $("#filterBtn").setAttribute("aria-expanded", String(v));
}

/* ---------- checkout form ---------- */
const FIELD_RULES = {
  name: v => v.trim().length >= 3 || "نام را کامل وارد کنید",
  phone: v => /^09\d{9}$/.test(ascii(v).replace(/[\s-]/g, "")) || "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود",
  address: v => v.trim().length >= 8 || "آدرس را کامل‌تر بنویسید"
};
function checkField(input) {
  const r = FIELD_RULES[input.name](input.value);
  const bad = r !== true;
  input.setAttribute("aria-invalid", String(bad));
  const fe = input.closest(".field").querySelector(".fe");
  fe.textContent = bad ? r : "";
  return !bad;
}
function showDone(code) {
  const d = $("#done");
  $("#doneCode").textContent = code;
  d.hidden = false;
  syncForm();
  d.focus({ preventScroll: true });
}

/* ---------- search suggestions ---------- */
let sgItems = [], sgIdx = -1;
function suggestions(q) {
  const nq = norm(q);
  if (!nq) return { prods: [], notes: [] };
  const words = nq.split(/\s+/);
  const prods = S.products.filter(p => words.every(w => norm([p.name, p.brand, p.notes, p.scent, p.season, p.top, p.mid, p.base].join(" ")).includes(w))).slice(0, 6);
  const notes = NOTE_KEYS.filter(k => norm(k).includes(nq) || termsOf(k).some(t => norm(t).includes(nq))).slice(0, 3);
  return { prods, notes };
}
function renderSugg() {
  const q = $("#q").value;
  const { prods, notes } = suggestions(q);
  sgItems = [...notes.map(k => ({ t: "n", k })), ...prods.map(p => ({ t: "p", p }))];
  if (!sgItems.length) { closeSugg(); return; }
  sgIdx = -1;
  const ul = $("#sugg");
  ul.innerHTML = sgItems.map((it, i) => it.t === "n"
    ? `<li role="option" id="sg${i}" data-si="${i}" aria-selected="false" class="sg-note"><span class="sg-tag">نت</span>${esc(it.k)}</li>`
    : `<li role="option" id="sg${i}" data-si="${i}" aria-selected="false"><span class="sg-name">${esc(it.p.name)}</span><small>${GN[gender(it.p)]}${it.p.brand ? " · " + esc(it.p.brand) : ""}</small></li>`).join("");
  ul.hidden = false;
  $("#q").setAttribute("aria-expanded", "true");
}
function closeSugg() {
  $("#sugg").hidden = true;
  $("#q").setAttribute("aria-expanded", "false");
  $("#q").removeAttribute("aria-activedescendant");
  sgIdx = -1;
}
function moveSg(d) {
  if (!sgItems.length) return;
  sgIdx = (sgIdx + d + sgItems.length) % sgItems.length;
  $$("#sugg li").forEach((li, i) => { li.classList.toggle("act", i === sgIdx); li.setAttribute("aria-selected", String(i === sgIdx)); });
  $("#q").setAttribute("aria-activedescendant", "sg" + sgIdx);
}
function pickSugg(i) {
  const it = sgItems[i];
  if (!it) return;
  closeSugg();
  if (it.t === "p") { INTERNAL = true; location.hash = "#/p/" + encodeURIComponent(String(it.p.id)); return; }
  FILTER.notes.add(it.k); FILTER.q = ""; $("#q").value = "";
  applyFilters();
  goCatalog();
}
const goCatalog = () => {
  if (DT.open) { showHome(); if (location.hash) history.pushState(null, "", location.pathname + location.search); }
  $("#catalog").scrollIntoView({ behavior: smooth(), block: "start" });
};

/* ---------- hero carousel ---------- */
/* hero slides are built from the real catalog: every slide shows only perfumes that fit its title.
   Bottles are transparent cut-outs (web/cut/<id>.png) standing on marble pedestals. */
let CUT = new Set();
const heroRate = p => { const x = (p.details && p.details.ratings) || {}; const v = Object.values(x).filter(n => +n > 0); return v.length ? v.reduce((a, b) => a + +b, 0) / v.length : 0; };
const heroPool = () => [...((S && S.products) || [])].filter(p => inStock(p) && CUT.has(String(p.id)));
const textOf = p => [p.notes, p.top, p.mid, p.base, p.scent].join(" ");
const byRate = (a, b) => heroRate(b) - heroRate(a);
const stand = (p, side) => `<a class="hv-stand hv-${side}" href="${hashOf(p)}" tabindex="-1" aria-label="${esc(p.name)}"><span class="hv-glow"></span><img class="hv-bottle" src="cut/${esc(String(p.id))}.webp" alt="${esc(p.name)}" decoding="async"><span class="hv-ped"><i></i><i></i></span></a>`;
const heroScene = (l, r) => `<div class="hv"><i class="hv-ray r1"></i><i class="hv-ray r2"></i><i class="hv-line a"></i><i class="hv-line b"></i><i class="hv-floor"></i>${[1, 2, 3, 4, 5, 6, 7].map(n => `<i class="hv-dot d${n}"></i>`).join("")}${l ? stand(l, "l") : ""}${r ? stand(r, "r") : ""}</div>`;
const SLIDE_DEFS = [
  { title: "محبوب‌ترین‌ها", btns: [{ label: "مردانه", g: "men" }, { label: "زنانه", g: "women" }],
    pick: pool => { const w = pool.filter(p => gender(p) === "women").sort(byRate)[0], m = pool.filter(p => gender(p) === "men").sort(byRate)[0]; return [w, m].filter(Boolean); } },
  { title: "عطرهای زمستانی", btns: [{ label: "دیدن عطرهای زمستانی", q: "زمستان" }],
    pick: pool => pool.filter(p => /زمستان/.test(p.season || "")).sort(byRate).slice(0, 2) },
  { title: "عود و عنبر", btns: [{ label: "دیدن عطرها", notes: ["عود", "عنبر"] }],
    pick: pool => pool.filter(p => /عود|عنبر|امبر/.test(textOf(p))).sort(byRate).slice(0, 2) }
];
let SLIDES = [];
const PHOTO_SLIDES = [
  { img: "img/hero/yalda.webp", title: "شب یلدا مبارک 🍉", sub: "طولانی‌ترین شب سال، با عطری که تا صبح می‌ماند", btns: [{ label: "هدیه یلدا", g: "women" }, { label: "عطر مردانه", g: "men" }], pos: "center 40%" },
  { img: "img/hero/men.webp", title: "روز مرد مبارک", sub: "هدیه‌ای ماندگار برای مردان زندگی‌تان", btns: [{ label: "عطرهای مردانه", g: "men" }], pos: "center 35%" },
  { img: "img/hero/h1.webp", title: "عطرهای اورجینال", sub: "از ۱۵ میل؛ با قیمت روز و ارسال به سراسر ایران", btns: [{ label: "دیدن عطرها" }] },
  { img: "img/hero/h2.webp", title: "رایحه‌ای که می‌ماند", sub: "عطرهای با ماندگاری بالا، انتخاب‌شده برای شما", btns: [{ label: "فقط ماندگارها", lasting: true }] },
  { img: "img/hero/h3.webp", title: "عطر زنانه", sub: "گل، وانیل و رایحه‌های لوکس", btns: [{ label: "زنانه", g: "women" }] },
  { img: "img/hero/h4.webp", title: "عطر مردانه", sub: "عود، چوب و عنبر؛ جذاب و ماندگار", btns: [{ label: "مردانه", g: "men" }] }
];
function computeSlides() {
  const occ = PHOTO_SLIDES.slice(0, 2).map(d => ({ ...d, scene: () => `<div class="hp" style="background-image:url(${d.img});background-position:${d.pos || "center"}"></div>` }));
  const pool = heroPool(), used = new Set();
  SLIDES = SLIDE_DEFS.map(d => {
    const l = d.pick([...pool]).filter(p => !used.has(p.id));
    if (l.length < 2) return null;
    l.forEach(p => used.add(p.id));
    return { ...d, scene: () => heroScene(l[0], l[1]) };
  }).filter(Boolean);
  SLIDES = [...occ, ...SLIDES];
  if (!SLIDES.length) SLIDES = [{ title: "عطرهای منتخب", btns: [{ label: "دیدن عطرها" }], scene: () => heroScene(null, null) }];
}
let hIdx = 0, hHover = false, hFocus = false, hTimer = null;
const AUTO_MS = 6500;
function buildHero() {
  computeSlides();
  $("#slides").innerHTML = SLIDES.map((s, i) => `<article class="slide" data-i="${i}" role="group" aria-roledescription="اسلاید" aria-label="${i + 1} از ${SLIDES.length}" aria-hidden="${i !== 0}">
    <div class="scene" aria-hidden="true">${s.scene()}</div>
    <div class="copy"><h2>${s.title}</h2>${s.sub ? `<p class="hp-sub">${s.sub}</p>` : ""}<div class="hv-btns">${s.btns.map((b, k) => `<button type="button" class="hv-btn" data-hcta="${i}" data-hb="${k}">${b.label}</button>`).join("")}</div></div></article>`).join("");
  $("#dots").innerHTML = SLIDES.map((s, i) => `<button type="button" class="dot" data-dot="${i}" aria-label="اسلاید ${i + 1}"><i></i></button>`).join("");
  goSlide(0);
}
function goSlide(i) {
  const n = SLIDES.length;
  hIdx = (i + n) % n;
  $$(".slide").forEach((el, j) => { el.classList.toggle("on", j === hIdx); el.setAttribute("aria-hidden", String(j !== hIdx)); });
  $$(".dot").forEach((d, j) => { d.classList.toggle("on", j === hIdx); d.setAttribute("aria-current", String(j === hIdx)); });
}
function heroPaused() { return REDUCE || hHover || hFocus || document.hidden; }
function startHero() {
  clearInterval(hTimer);
  hTimer = setInterval(() => { if (!heroPaused()) goSlide(hIdx + 1); }, AUTO_MS);
  $("#hero").classList.toggle("paused", heroPaused());
}
function heroCta(i, k = 0) {
  const b = (SLIDES[i].btns || [])[k] || {};
  FILTER.g = b.g || ""; FILTER.t = ""; FILTER.brand = "";
  FILTER.notes = new Set(b.notes || []);
  FILTER.q = b.q || ""; $("#q").value = FILTER.q; FILTER.lasting = !!b.lasting; { const lo = document.getElementById("lastingOnly"); if (lo) lo.checked = !!b.lasting; }
  applyFilters(); goCatalog();
}

/* ---------- ingredients (notes) row ---------- */
const wedges = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => {
  const a0 = (i * 360 / n - 90) * Math.PI / 180, a1 = ((i + 1) * 360 / n - 90) * Math.PI / 180, rr = r * 0.9;
  const x0 = cx + rr * Math.cos(a0), y0 = cy + rr * Math.sin(a0), x1 = cx + rr * Math.cos(a1), y1 = cy + rr * Math.sin(a1);
  return `<path d="M${cx} ${cy}L${x0.toFixed(2)} ${y0.toFixed(2)}A${rr} ${rr} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z" fill="${i % 2 ? "#ffb347" : "#ffcc7a"}" stroke="#fff1cf" stroke-width="1"/>`;
}).join("");
const ING = {
  "عود": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gOud" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7985c"/><stop offset="1" stop-color="#4a2410"/></linearGradient></defs><path d="M10 40c-2-10 6-16 16-19l24-9c5-2 7 1 5 5L38 46c-5 8-18 11-28-6z" fill="url(#gOud)"/><path d="M16 42c8-6 16-12 28-22M22 48c9-7 17-13 28-24M12 36c8-6 16-10 26-16" fill="none" stroke="#2a1206" stroke-opacity=".45" stroke-width="1.1" stroke-linecap="round"/><circle cx="48" cy="18" r="2.4" fill="#ffe7b8" opacity=".8"/></svg>`,
  "عنبر": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gAmb" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#fff6d0"/><stop offset=".35" stop-color="#f5c15a"/><stop offset=".8" stop-color="#b8701e"/><stop offset="1" stop-color="#7a4010"/></radialGradient></defs><path d="M32 8c12 0 22 10 22 23 0 14-10 25-22 25S10 45 10 31C10 18 20 8 32 8z" fill="url(#gAmb)"/><ellipse cx="24" cy="22" rx="6" ry="4" fill="#fff" opacity=".7" transform="rotate(-25 24 22)"/><circle cx="38" cy="38" r="2.4" fill="#fff3c4" opacity=".55"/><circle cx="30" cy="44" r="1.6" fill="#fff3c4" opacity=".5"/><circle cx="42" cy="28" r="1.4" fill="#fff3c4" opacity=".45"/></svg>`,
  "وانیل": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gVan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b160a"/><stop offset=".5" stop-color="#6e4124"/><stop offset="1" stop-color="#2b160a"/></linearGradient></defs><path d="M46 12c4-3 8-4 12-3" stroke="#8a6a3a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M16 50C10 36 16 18 40 12c6-1 9 2 7 5-12 6-18 16-19 28-1 8-7 11-12 5z" fill="url(#gVan)"/><path d="M22 44c3-10 8-18 16-24" stroke="#c98a52" stroke-opacity=".5" stroke-width="1.2" fill="none"/><g fill="#1a0c05"><circle cx="30" cy="30" r=".9"/><circle cx="34" cy="26" r=".9"/><circle cx="26" cy="36" r=".9"/><circle cx="28" cy="42" r=".9"/><circle cx="38" cy="20" r=".9"/></g></svg>`,
  "رز": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 52c6-8 14-10 20-8-6 4-12 8-20 8z" fill="#5fbf8f"/><path d="M54 50c-6-6-12-6-16-3 5 3 10 5 16 3z" fill="#5fbf8f"/><g transform="translate(32 30)"><circle r="19" fill="#9e1f48"/><circle r="15" fill="#c63d6a"/><circle r="10.5" fill="#dd5f86"/><path d="M-9 0a9 9 0 1 1 9 9" fill="none" stroke="#7a1537" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><circle r="5" fill="#f7a3bb"/><path d="M-3 -1a3 3 0 1 1 3 3" fill="none" stroke="#9e1f48" stroke-width="1.2" stroke-linecap="round"/></g></svg>`,
  "یاس": () => {
    const flower = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-9" rx="6.2" ry="9.5" fill="#fffdf4" stroke="#d6e6f5" stroke-width=".8" transform="rotate(${a})"/>`).join("")}<circle r="3.2" fill="#ffd66b"/></g>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${flower(28, 30, 1.25, 10)}${flower(47, 45, 0.7, -20)}<path d="M18 54c6-6 12-6 20-2" stroke="#7fbf8f" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  },
  "صندل": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gSan" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#f7e2bd"/><stop offset="1" stop-color="#c79a62"/></radialGradient></defs><circle cx="32" cy="32" r="22" fill="url(#gSan)"/><g fill="none" stroke="#a87443" stroke-width="1.1" opacity=".8"><circle cx="32" cy="32" r="16"/><circle cx="32" cy="32" r="10.5"/><circle cx="32" cy="32" r="5"/></g><circle cx="32" cy="32" r="2" fill="#8a5a30"/><path d="M14 22c5-6 9-4 12 0" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  "مشک": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gMusk" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7a5230"/><stop offset="1" stop-color="#1f130a"/></radialGradient></defs><path d="M32 8c-3 0-4 4-3 7-9 3-16 12-16 23 0 13 9 20 19 20s19-7 19-20c0-11-7-20-16-23 1-3 0-7-3-7z" fill="url(#gMusk)"/><g fill="#c49a68" opacity=".55"><circle cx="26" cy="38" r="1.2"/><circle cx="34" cy="42" r="1.2"/><circle cx="40" cy="34" r="1.2"/><circle cx="28" cy="50" r="1.2"/><circle cx="38" cy="54" r="1.2"/></g><ellipse cx="24" cy="30" rx="4" ry="6" fill="#fff" opacity=".18" transform="rotate(20 24 30)"/></svg>`,
  "ادویه": () => {
    const star = `<g transform="translate(24 28)">${Array.from({ length: 8 }, (_, i) => `<path d="M0 0L-4 -9Q0 -15 4 -9Z" fill="#9c4a24" transform="rotate(${i * 45})"/>`).join("")}<circle r="3" fill="#d9a441"/></g>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${star}<rect x="34" y="30" width="24" height="7" rx="3.5" transform="rotate(-28 46 33)" fill="#b8703a"/><path d="M38 33h14" transform="rotate(-28 46 33)" stroke="#7a3e18" stroke-width=".8"/><circle cx="48" cy="48" r="2" fill="#d9a441"/><circle cx="54" cy="44" r="1.6" fill="#d9a441"/><circle cx="44" cy="54" r="1.4" fill="#d9a441"/></svg>`;
  },
  "مرکبات": () => `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="#ff9f3a"/><circle cx="32" cy="32" r="22" fill="#ffc46b"/>${wedges(32, 32, 20, 6)}<circle cx="32" cy="32" r="2.2" fill="#fff1cf"/></svg>`,
  "لاوندر": () => {
    let buds = "";
    for (let i = 0; i < 7; i++) buds += `<ellipse cx="${i % 2 ? 27.5 : 36.5}" cy="${12 + i * 6.2}" rx="4.2" ry="3.6" fill="${i % 2 ? "#a98bff" : "#c4b2ff"}"/>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 60V16" stroke="#7fae7a" stroke-width="2" stroke-linecap="round"/><path d="M32 52c-8-2-12-8-12-12 6 0 11 4 12 12zM32 44c8-2 12-8 12-12-6 0-11 4-12 12z" fill="#8fc48a" opacity=".9"/>${buds}</svg>`;
  }
};
function buildNotes() {
  $("#ing").innerHTML = NOTE_KEYS.map((k, i) => `<button type="button" class="ing-b" data-note="${k}" aria-pressed="false" style="--i:${i}">
    <span class="ring"><span class="ing-art">${ING[k]()}</span></span><span class="ing-t">${k}</span></button>`).join("");
}

/* ---------- hero scenes (inline SVG) ---------- */
let SEED = 7;
const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647;
const pine = (x, y, h, c) => `<path d="M${x} ${y - h}L${x - h * .22} ${y - h * .45}L${x + h * .22} ${y - h * .45}ZM${x} ${y - h * .7}L${x - h * .3} ${y - h * .2}L${x + h * .3} ${y - h * .2}ZM${x} ${y - h * .4}L${x - h * .36} ${y}L${x + h * .36} ${y}Z" fill="${c}"/><path d="M${x} ${y - h}L${x - h * .08} ${y - h * .86}L${x + h * .08} ${y - h * .86}Z" fill="#eaf6ff" opacity=".9"/>`;
const ridge = (yb, amp, col, seed) => {
  let d = `M0 ${yb}`;
  for (let x = 0; x <= 1200; x += 60) d += ` L${x} ${(yb - amp * (0.5 + 0.5 * Math.sin(x * 0.013 + seed) * Math.cos(x * 0.007 + seed * 2))).toFixed(1)}`;
  return `<path d="${d} L1200 520L0 520Z" fill="${col}"/>`;
};
const flakes = (n, cls) => Array.from({ length: n }, () => `<circle class="${cls}" style="animation-delay:${(rnd() * 6).toFixed(2)}s" cx="${(rnd() * 1200).toFixed(0)}" cy="${(rnd() * 520).toFixed(0)}" r="${(1 + rnd() * 2.2).toFixed(1)}" fill="#f2f8ff"/>`).join("");
const svgWrap = inner => `<svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" focusable="false">${inner}</svg>`;

function sceneAurora() {
  SEED = 11;
  const stars = Array.from({ length: 80 }, () => `<circle class="tw" style="animation-delay:${(rnd() * 4).toFixed(2)}s" cx="${(rnd() * 1200).toFixed(0)}" cy="${(rnd() * 320).toFixed(0)}" r="${(0.6 + rnd() * 1.4).toFixed(1)}" fill="#fff"/>`).join("");
  let trees = "";
  for (let i = 0; i < 24; i++) trees += pine(rnd() * 1240 - 20, 486 + rnd() * 30, 80 + rnd() * 120, i % 2 ? "#071a2d" : "#0a2236");
  return svgWrap(`<defs>
  <linearGradient id="s0g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040b20"/><stop offset=".65" stop-color="#0c2448"/><stop offset="1" stop-color="#1d4b7c"/></linearGradient>
  <linearGradient id="s0a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6dffc0" stop-opacity="0"/><stop offset=".45" stop-color="#6dffc0" stop-opacity=".95"/><stop offset="1" stop-color="#9b7bff" stop-opacity="0"/></linearGradient>
  <filter id="s0b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter></defs>
  <rect width="1200" height="520" fill="url(#s0g)"/>${stars}
  <g filter="url(#s0b)" class="aur">
    <path d="M120 40C260-10 380 170 560 90S860 10 1000 70L1000 250C860 190 760 290 560 240S240 260 120 220Z" fill="url(#s0a)"/>
    <path d="M560 30C700-20 860 120 1200 40L1200 170C1000 130 860 220 640 180S540 120 560 30Z" fill="#8b7bff" opacity=".5"/>
  </g>
  ${ridge(330, 150, "#14325a", 1.3)}${ridge(400, 110, "#0f2a4c", 4.1)}
  <path d="M470 240L432 276L456 268L470 282L492 262L508 274Z M800 258L770 290L790 286L806 298L824 284L836 290Z" fill="#eef8ff"/>
  ${trees}${flakes(40, "sf")}`);
}
function sceneAmber() {
  SEED = 23;
  let smoke = "";
  for (let i = 0; i < 5; i++) {
    const x = 500 + i * 26 + rnd() * 16;
    smoke += `<path class="smk" style="animation-delay:${(i * 1.1).toFixed(1)}s" d="M${x.toFixed(0)} 380C${(x - 40).toFixed(0)} 300 ${(x + 40).toFixed(0)} 250 ${(x - 10).toFixed(0)} 180S${(x + 30).toFixed(0)} 80 ${(x - 20).toFixed(0)} 20" fill="none" stroke="#ffd9a0" stroke-opacity=".22" stroke-width="${(3 + rnd() * 4).toFixed(1)}" stroke-linecap="round"/>`;
  }
  const sparks = Array.from({ length: 22 }, () => `<circle class="tw" style="animation-delay:${(rnd() * 4).toFixed(2)}s" cx="${(rnd() * 1200).toFixed(0)}" cy="${(rnd() * 420).toFixed(0)}" r="${(1 + rnd() * 1.6).toFixed(1)}" fill="#ffd98a"/>`).join("");
  return svgWrap(`<defs>
  <radialGradient id="s1o" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c2"/><stop offset=".25" stop-color="#ffc25a"/><stop offset=".6" stop-color="#d9782a" stop-opacity=".7"/><stop offset="1" stop-color="#7a2e10" stop-opacity="0"/></radialGradient>
  <radialGradient id="s1bg" cx=".3" cy=".5" r=".85"><stop offset="0" stop-color="#3a1d0c"/><stop offset=".6" stop-color="#140a12"/><stop offset="1" stop-color="#070a1c"/></radialGradient>
  <linearGradient id="s1w" x1="0" x2="1"><stop offset="0" stop-color="#6b3a1b"/><stop offset=".5" stop-color="#8f5427"/><stop offset="1" stop-color="#4f2814"/></linearGradient>
  <filter id="s1b"><feGaussianBlur stdDeviation="12"/></filter></defs>
  <rect width="1200" height="520" fill="url(#s1bg)"/>
  <circle cx="520" cy="240" r="250" fill="url(#s1o)" opacity=".7" filter="url(#s1b)"/>
  <circle cx="520" cy="240" r="96" fill="url(#s1o)"/>
  <circle cx="488" cy="204" r="18" fill="#fff" opacity=".5"/>
  ${smoke}
  <g transform="rotate(-10 380 410)"><rect x="210" y="350" width="330" height="112" rx="56" fill="url(#s1w)"/><ellipse cx="210" cy="406" rx="28" ry="56" fill="#c58a52"/><ellipse cx="210" cy="406" rx="17" ry="38" fill="none" stroke="#7a4420" stroke-width="2"/><ellipse cx="210" cy="406" rx="8" ry="18" fill="none" stroke="#7a4420" stroke-width="1.5"/><g stroke="#3a1d0c" stroke-opacity=".45" fill="none" stroke-width="2"><path d="M250 370c60 10 120 6 190-4"/><path d="M240 400c70 12 130 8 200-2"/><path d="M260 432c60 8 120 4 170-6"/></g></g>
  <path d="M0 470Q300 436 600 470T1200 460L1200 520L0 520Z" fill="#0b0712" opacity=".75"/>
  ${sparks}`);
}
function sceneRose() {
  SEED = 31;
  const rose = (cx, cy, r) => `<g transform="translate(${cx} ${cy})"><circle r="${r}" fill="#9e1f48"/><circle r="${r * .8}" fill="#c63d6a"/><circle r="${r * .6}" fill="#e26a8e"/><path d="M${-r * .45} 0a${r * .45} ${r * .45} 0 1 1 ${r * .45} ${r * .45}" fill="none" stroke="#7a1537" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle r="${r * .26}" fill="#f7a3bb"/></g>`;
  const jasmine = (cx, cy, s) => `<g transform="translate(${cx} ${cy}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-16" rx="9" ry="15" fill="#fffdf6" opacity=".95" transform="rotate(${a})"/>`).join("")}<circle r="4.5" fill="#ffd66b"/></g>`;
  const petals = Array.from({ length: 16 }, () => `<ellipse class="pt" style="animation-delay:${(rnd() * 8).toFixed(2)}s;animation-duration:${(7 + rnd() * 6).toFixed(1)}s" cx="${(rnd() * 1200).toFixed(0)}" cy="-20" rx="${(4 + rnd() * 3).toFixed(1)}" ry="${(7 + rnd() * 4).toFixed(1)}" fill="${rnd() > .5 ? "#ffc2d1" : "#f58fab"}" transform="rotate(${(rnd() * 360).toFixed(0)})"/>`).join("");
  return svgWrap(`<defs>
  <linearGradient id="s2g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2f5e"/><stop offset=".6" stop-color="#3d2c62"/><stop offset="1" stop-color="#7a4f80"/></linearGradient>
  <radialGradient id="s2h" cx=".7" cy=".5" r=".5"><stop offset="0" stop-color="#ffb3c8" stop-opacity=".45"/><stop offset="1" stop-color="#ffb3c8" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="520" fill="url(#s2g)"/>
  <circle cx="760" cy="260" r="330" fill="url(#s2h)"/>
  ${flakes(50, "sf")}
  <path d="M0 440Q300 400 600 436T1200 424L1200 520L0 520Z" fill="#e9f3ff" opacity=".55"/>
  ${jasmine(360, 300, 1.7)}${jasmine(150, 380, 1.1)}${jasmine(560, 400, 1.2)}
  ${rose(640, 260, 92)}${rose(860, 360, 56)}
  <g class="pets">${petals}</g>`);
}
function sceneLavender() {
  SEED = 47;
  const sprig = (x, y, h, lean) => {
    let buds = "";
    for (let k = 0; k < 11; k++) buds += `<ellipse cx="${(x + lean * k / 10 + (k % 2 ? -5 : 5)).toFixed(1)}" cy="${(y + k * h / 12).toFixed(1)}" rx="5" ry="7" fill="${k % 2 ? "#a98bff" : "#c9b8ff"}" transform="rotate(${(lean * 0.5).toFixed(1)} ${x} ${y})"/>`;
    return `<path d="M${x} ${y + h}Q${x + lean * .4} ${y + h * .5} ${x + lean} ${y}" stroke="#7fae7a" stroke-width="3" fill="none"/>${buds}`;
  };
  let sprigs = "";
  for (let i = 0; i < 7; i++) sprigs += sprig(180 + i * 70 + rnd() * 20, 150 + rnd() * 60, 300, (rnd() - 0.5) * 40);
  const pod = `<g transform="rotate(14 1000 300)"><path d="M1000 110C1060 210 1070 340 1012 440C990 476 960 466 968 430C998 330 990 220 955 150Z" fill="url(#s3v)"/><path d="M990 170C1010 250 1008 340 982 410" stroke="#e9b77a" stroke-opacity=".35" stroke-width="3" fill="none"/><g fill="#1a0c05" opacity=".7">${Array.from({ length: 10 }, (_, i) => `<circle cx="${(990 + (i % 3) * 8).toFixed(0)}" cy="${(190 + i * 24).toFixed(0)}" r="1.4"/>`).join("")}</g></g>`;
  return svgWrap(`<defs>
  <linearGradient id="s3g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1240"/><stop offset=".6" stop-color="#3a2a6e"/><stop offset="1" stop-color="#5c4a92"/></linearGradient>
  <linearGradient id="s3v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b160a"/><stop offset=".5" stop-color="#6e4124"/><stop offset="1" stop-color="#2b160a"/></linearGradient>
  <radialGradient id="s3o" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c9b6ff" stop-opacity=".6"/><stop offset="1" stop-color="#c9b6ff" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="520" fill="url(#s3g)"/>
  <circle cx="420" cy="250" r="260" fill="url(#s3o)"/>
  ${flakes(36, "sf")}
  ${sprigs}
  ${pod}
  <path d="M0 470Q360 440 700 474T1200 462L1200 520L0 520Z" fill="#150d30" opacity=".7"/>`);
}

/* ---------- aurora sky (WebGL, CSS fallback) ---------- */
const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
const FS = `precision mediump float;
uniform vec2 uRes; uniform float uT; uniform vec2 uMouse; uniform float uScroll;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 par = (uMouse - 0.5) * vec2(0.05, 0.03) + vec2(0.0, uScroll * 0.04);
  float t = uT;
  vec3 col = mix(vec3(0.010, 0.024, 0.080), vec3(0.035, 0.095, 0.235), clamp(uv.y * 0.9 + 0.1, 0.0, 1.0));
  // stars
  vec2 sp = (uv + par * 0.5) * vec2(asp, 1.0) * 110.0;
  vec2 cell = floor(sp);
  vec2 f = fract(sp) - 0.5;
  float h = hash(cell);
  if (h > 0.91) {
    vec2 o = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.6 - 0.3;
    float d = length(f - o);
    float tw = 0.55 + 0.45 * sin(t * (1.5 + h * 3.0) + h * 40.0);
    col += vec3(0.85, 0.93, 1.0) * smoothstep(0.08, 0.0, d) * tw * (0.5 + (h - 0.91) * 5.0);
  }
  // aurora curtains
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = uv.x + par.x * (0.6 + fi * 0.3) + fi * 0.21;
    float wob = fbm(vec2(x * 1.6 + t * 0.05 * (1.0 + fi * 0.3), fi * 2.3 + t * 0.02));
    float base = 0.30 + 0.06 * fi + 0.10 * sin(x * 3.1 + t * 0.21 + fi * 1.7) + 0.12 * (wob - 0.5);
    float top = base + 0.42 + 0.18 * fbm(vec2(x * 2.0 - t * 0.04, 4.0 + fi));
    float body = smoothstep(base - 0.02, base + 0.10, uv.y) * (1.0 - smoothstep(top - 0.22, top, uv.y));
    float r1 = fbm(vec2(x * 16.0 + fi * 5.0 - t * 0.12, uv.y * 2.2 - t * 0.25));
    float r2 = fbm(vec2(x * 42.0 - t * 0.3, uv.y * 6.0 + fi));
    float s = pow(clamp(r1 * 0.9 + r2 * 0.7, 0.0, 1.0), 2.2) * 2.0;
    vec3 c = fi < 0.5 ? vec3(0.25, 1.0, 0.62) : (fi < 1.5 ? vec3(0.22, 0.9, 0.95) : vec3(0.62, 0.45, 1.0));
    acc += c * body * s * (0.8 + 0.2 * sin(t * 0.3 + fi));
    acc += c * exp(-abs(uv.y - base - 0.1) * 9.0) * 0.05 * body;
  }
  col += acc * 0.4;
  col += vec3(0.05, 0.12, 0.22) * smoothstep(0.35, 0.0, uv.y) * 0.5;
  gl_FragColor = vec4(col, 1.0);
}`;

function skyFallback() {
  document.documentElement.classList.add("sky-css");
}
function startSky() {
  if (LOW) return skyFallback();
  const cv = $("#sky");
  let gl = null;
  try { gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" }); } catch (_) { gl = null; }
  if (!gl) return skyFallback();
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return skyFallback();
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return skyFallback();
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const uRes = U("uRes"), uT = U("uT"), uMouse = U("uMouse"), uScroll = U("uScroll");
  const SCALE = 0.5; // render at half resolution: cheap, and the glow is soft anyway
  let tx = 0.5, ty = 0.5, mx = 0.5, my = 0.5, sc = 0;
  const size = () => {
    const k = innerWidth <= 640 ? 0.35 : SCALE; // phones: lower resolution, cheaper and softer
    const w = Math.max(2, Math.round(innerWidth * k)), h = Math.max(2, Math.round(innerHeight * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
  };
  size();
  window.addEventListener("resize", size);
  const t0 = performance.now();
  let raf = 0, last = -1e9;
  const frame = now => {
    raf = 0;
    if (document.hidden) return;
    if (!REDUCE) {
      if (now - last < 1000 / 30) { raf = requestAnimationFrame(frame); return; }
    }
    last = now;
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    gl.uniform2f(uRes, cv.width, cv.height);
    gl.uniform1f(uT, REDUCE ? 12.0 : 12.0 + (now - t0) / 1000);
    gl.uniform2f(uMouse, mx, my);
    gl.uniform1f(uScroll, sc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!REDUCE) raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
  start();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  if (!REDUCE) {
    window.addEventListener("pointermove", e => {
      tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight;
      document.documentElement.style.setProperty("--px", ((tx - 0.5) * -22).toFixed(1) + "px");
      document.documentElement.style.setProperty("--py", ((ty - 0.5) * -10).toFixed(1) + "px");
    }, { passive: true });
    window.addEventListener("scroll", () => { sc = Math.min(1, scrollY / innerHeight); }, { passive: true });
  }
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(raf); skyFallback(); });
}

/* ---------- falling snow (2D canvas, 30 fps, paused when hidden) ---------- */
function startSnow() {
  const cv = $("#snow");
  if (REDUCE || LOW) { cv.remove(); return; }
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, F = [], raf = 0, last = 0;
  const mk = init => ({ x: Math.random() * W, y: init ? Math.random() * H : -12, r: 0.8 + Math.random() * 2.2, v: 14 + Math.random() * 26, ph: Math.random() * 6.28, a: 0.45 + Math.random() * 0.5 });
  const resize = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    const n = innerWidth < 700 ? 45 : 85;
    F = Array.from({ length: n }, () => mk(true));
  };
  resize();
  window.addEventListener("resize", resize);
  const frame = now => {
    raf = 0;
    if (document.hidden) return;
    if (now - last < 1000 / 30) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.033);
    last = now;
    ctx.clearRect(0, 0, W, H);
    for (const f of F) {
      f.y += f.v * dt;
      f.ph += dt * 0.8;
      f.x += Math.sin(f.ph + f.y / 60) * 0.3;
      if (f.y > H + 8) { Object.assign(f, mk(false)); }
      ctx.globalAlpha = f.a;
      ctx.fillStyle = "#eef7ff";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  start();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
}

/* ---------- reveal on scroll ---------- */
const io = ("IntersectionObserver" in window)
  ? new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 })
  : null;
function reveal(root = document) {
  $$(".reveal:not(.in)", root).forEach(el => { if (io) io.observe(el); else el.classList.add("in"); });
}

/* ---------- load ---------- */
async function load() {
  // the page already started these two requests in <head> (in parallel with this script), reuse them once
  const early = window.__early; window.__early = null;
  const rq = early ? early.state : fetch("state.json", { cache: "no-store" }).then(r => { if (!r.ok) throw 0; return r; }).catch(() => apiF("/api/state", { cache: "no-store" }));
  const mq = early ? early.cut : fetch("cut/manifest.json");
  const r = await rq;
  if (!r.ok) throw new Error("state " + r.status);
  const j = await r.json();
  await render(j, mq);
  // static copy first (fast, always reachable); then quietly refresh from the live server so prices/stock are never stale
  if (typeof API === "string" && API) {
    const sig = s => JSON.stringify([s.round && s.round.open, s.config && s.config.sizes, (s.products || []).map(x => [x.id, x.inStock, x.pricePerMl, x.discount, x.badge])]);
    apiF("/api/state", { cache: "no-store" }).then(x => x.ok ? x.json() : null).then(n => { if (n && n.products && sig(n) !== sig(j)) render(n, null); }).catch(() => {});
  }
}
async function render(j, mq) {
  S = j;
  { const v = (S.products || []).map(x => Number(x.pricePerMl)).filter(Boolean).sort((a, b) => a - b); MEDIAN_PPM = v.length ? v[Math.floor(v.length / 2)] : 0; }
  if (mq) { try { CUT = new Set(await (await mq).json()); } catch (_) {} }
  byId = Object.fromEntries(S.products.map(p => [String(p.id), p]));
  const c = S.config;
  // drop cart lines for products that disappeared and keep quantities in range
  let changed = false;
  for (const id of Object.keys(cart)) {
    if (!byId[id]) { delete cart[id]; changed = true; continue; }
    const v = c.sizes.includes(+cart[id]) ? +cart[id] : c.minMl;
    if (v !== cart[id]) { cart[id] = v; changed = true; }
  }
  if (changed) save();
  $("#shopName").textContent = c.shopName;
  $("#footShop").textContent = c.shopName;
  { const ph = String(c.phone || "").replace(/[^\d+]/g, ""); $("#footContact").innerHTML = c.contact ? "میلاد شیخ: " + (ph ? `<a href="tel:${ph}" dir="ltr">${esc(c.contact)}</a>` : esc(c.contact)) : ""; }
  CFG_C = c;
  applyContact(c);
  HOME_TITLE = "عطر مشدی | خرید عطر اورجینال از ۱۵ میل، ارسال به سراسر ایران";
  document.title = HOME_TITLE;
  const open = !!S.round.open;
  document.body.classList.toggle("round-closed", !open);
  $("#closedBanner").hidden = open;
  if (!gridBuilt) buildSidebar();
  buildBrands();
  buildRails();
  { const keep = hIdx; buildHero(); goSlide(keep); }
  applyFilters();
  renderCart();
  route(true);
}

/* ---------- product detail page: hash route #/p/<id> ---------- */
const GFOR = { men: "آقایان", women: "بانوان", unisex: "آقایان و بانوان" };
const DT = { open: false, id: null, gal: [], idx: 0, y: 0 };  // y = catalog scroll before opening
let INTERNAL = false;   // the detail page was opened by a click inside the shop (back = history.back)
let HOME_TITLE = "";
{ const m = /^\/p\/([^/]+)/.exec(location.pathname); if (m) history.replaceState(null, "", "/#/p/" + m[1]); }
let gx = null;          // gallery swipe start x
const routeId = () => {
  const m = /^#\/p\/(.+)$/.exec(location.hash);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch (_) { return m[1]; }
};
function enterDetail(id) {
  if (!DT.open) { DT.y = window.scrollY; DT.open = true; }
  DT.id = id;
  document.body.classList.add("page-detail");
  $("#detail").hidden = false;
}
function route(force) {
  const id = routeId();
  if (id == null) return showHome();
  if (!S) { enterDetail(id); $("#detail").innerHTML = '<p class="dt-loading mut">در حال بارگذاری…</p>'; return; }
  if (DT.open && DT.id === id && !force) return;
  showDetail(id);
}
function showHome() {
  if (!DT.open) return;
  DT.open = false; DT.id = null; INTERNAL = false;
  document.body.classList.remove("page-detail");
  const root = $("#detail");
  root.hidden = true; root.innerHTML = "";
  if (S) document.title = HOME_TITLE;
  if (!location.hash || location.hash === "#/") window.scrollTo({ top: DT.y, behavior: "instant" });
}
function goBack() {
  if (INTERNAL && history.length > 1) history.back();
  else location.hash = "#/";
}
function showDetail(id) {
  const same = DT.open && DT.id === id;
  enterDetail(id);
  const root = $("#detail"), p = byId[id];
  if (!same) DT.idx = 0;
  if (p) {
    DT.gal = galleryUrls(p);
    root.innerHTML = detailHtml(p);
    drawGallery();
    reveal(root);
    requestAnimationFrame(() => $$(".dt-track i", root).forEach(i => { i.style.width = i.dataset.w + "%"; }));
    document.title = "خرید عطر " + p.name + " · " + S.config.shopName;
  } else {
    root.innerHTML = `<div class="empty dt-missing">${FLAKE}<h1 class="dt-name dt-miss" tabindex="-1">عطر پیدا نشد</h1><p>این عطر در فروشگاه نیست یا لینک آن درست نیست.</p><a class="btn ghost" href="#/">بازگشت به همه عطرها</a></div>`;
    document.title = "عطر پیدا نشد · " + S.config.shopName;
  }
  if (!same) {
    window.scrollTo({ top: 0, behavior: "instant" });
    const h = root.querySelector("h1.dt-name");
    if (h) h.focus({ preventScroll: true });
  }
}
function galleryUrls(p) {
  const d = p.details && typeof p.details === "object" ? p.details : {};
  const imgs = Array.isArray(d.images) ? d.images : [];
  return [...new Set([p.image, ...imgs].map(u => String(u ?? "").trim()).filter(u => /^https:\/\//i.test(u)))];
}
function drawGallery() {
  const p = byId[DT.id], main = $("#dtMain");
  if (!p || !main) return;
  const g = DT.gal, n = g.length;
  DT.idx = n ? clamp(DT.idx, 0, n - 1) : 0;
  main.innerHTML = n ? `<img src="${esc(locImg(g[DT.idx]))}" alt="${esc(p.name)}" decoding="async" referrerpolicy="no-referrer" onerror="imgFail(this,'${esc(g[DT.idx])}')">` : bottle(p);
  $("#dtThumbs").innerHTML = n > 1 ? g.map((u, i) => `<button type="button" class="dt-th${i === DT.idx ? " on" : ""}" data-gsel="${i}" aria-label="تصویر ${fa(i + 1)}"${i === DT.idx ? ' aria-current="true"' : ""}><img src="${esc(locImg(u))}" alt="" onerror="imgFail(this,'${esc(u)}')" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button>`).join("") : "";
  $("#dtDots").innerHTML = n > 1 ? g.map((u, i) => `<button type="button" class="dt-dot${i === DT.idx ? " on" : ""}" data-gsel="${i}" aria-label="تصویر ${fa(i + 1)}"></button>`).join("") : "";
  // a picture that fails to load is dropped; with none left the SVG bottle is shown
  $$("img", $("#dtGal")).forEach(im => im.addEventListener("error", () => dropImg(im.getAttribute("src")), { once: true }));
}
function dropImg(url) { DT.gal = DT.gal.filter(u => u !== url); drawGallery(); }
function noteSet(p) {
  return new Set([p.top, p.mid, p.base, p.notes].flatMap(s => layer(s)).map(norm).filter(Boolean));
}
function similar(p) {
  const id = String(p.id), g = gender(p), mine = noteSet(p);
  return S.products
    .filter(x => String(x.id) !== id)
    .map(x => {
      const theirs = noteSet(x), shared = [...mine].filter(n => theirs.has(n)).length;
      return { x, score: shared * 2 + (gender(x) === g ? 1 : 0) };
    })
    .filter(o => o.score > 0)
    .sort((a, b) => (b.score - a.score) || (inStock(b.x) - inStock(a.x)) || ((b.x.pooled || 0) - (a.x.pooled || 0)))
    .slice(0, 8).map(o => o.x);
}
function orderBar(p) {
  const id = String(p.id), ok = inStock(p), open = S.round.open;
  if (!ok || !open) {
    return `<div class="dt-order dt-off"><p class="dt-msg">${ok ? "ثبت سفارش موقتاً غیرفعال است؛ لطفاً بعداً سر بزنید." : "این عطر فعلا ناموجود است."}</p>
      <button type="button" class="btn add dt-add" disabled>${ok ? "ثبت سفارش غیرفعال است" : "ناموجود"}</button></div>`;
  }
  const { m0, html } = mlHtml(p);
  return `<div class="dt-order" data-pid="${esc(id)}">
    <div class="dt-top"><span>هر میل (گرم) <b>${fa(p.pricePerMl)}</b> تومان</span><span>جمع <b class="live">${fa(m0 * p.pricePerMl)}</b> تومان</span></div>
    ${html}
    <button type="button" class="btn add dt-add" data-add="${esc(id)}">${cart[id] != null ? "در سبد ✓" : "خرید"}</button>
  </div>`;
}
function detailHtml(p) {
  const d = p.details && typeof p.details === "object" ? p.details : {};
  const r = d.ratings && typeof d.ratings === "object" ? d.ratings : {};
  const g = gender(p), ok = inStock(p), mx = metaExtra(p);
  const val = v => String(v ?? "").trim();
  const specs = [["نوع عطر", d.type], ["برند", p.brand], ["عطار", d.perfumer], ["کشور سازنده", d.country],
    ["سال عرضه", p.year], ["گروه بویایی", p.scent], ["مناسب برای", GFOR[g]], ["فصل مناسب", p.season]]
    .map(([k, v]) => [k, val(v)]).filter(([, v]) => v && v !== "0");
  const num = v => (v === null || v === undefined || v === "" ? NaN : clamp(Number(v), 0, 10));
  const bars = [["رایحه", r.scent], ["ماندگاری", r.longevity], ["پخش بو", r.sillage], ["طراحی شیشه", r.bottle]]
    .map(([k, v]) => [k, num(v)]).filter(([, v]) => Number.isFinite(v));
  const tiers = tiersHtml(p, "رایحه پایه");
  const awards = val(d.awards);
  const sec = (title, body) => `<section class="dt-sec reveal"><h2>${title}</h2>${body}</section>`;
  const info = [
    `<header class="dt-head"><p class="dt-meta">${mx || GN[g]}</p><h1 class="dt-name" tabindex="-1">${esc(p.name)}</h1>
      <div class="dt-chips"><span class="dt-chip">${GN[g]}</span><span class="dt-stock ${ok ? "ok" : "no"}">${ok ? "موجود" : "ناموجود"}</span></div></header>`,
    specs.length ? sec("مشخصات", `<dl class="dt-spec">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`) : "",
    p.about ? sec("درباره این عطر", `<p class="dt-about">${esc(p.about)}</p>`) : "",
    notesChart(p) ? sec("نت‌های عطر", notesChart(p)) : "",
    tiers ? sec("هرم رایحه", `<div class="pyramid">${tiers}</div>`) : "",
    bars.length ? sec("امتیاز کاربران", `<div class="dt-bars">${bars.map(([k, v]) => `<div class="dt-bar"><span class="dt-bk">${k}</span><div class="dt-track" role="img" aria-label="${k}: ${fa(Math.round(v * 10) / 10)} از ۱۰"><i data-w="${Math.round(v * 10)}"></i></div><b>${fa(Math.round(v * 10) / 10)}<small> /۱۰</small></b></div>`).join("")}</div><p class="dt-note">امتیازها از نظر کاربران است.</p>`) : "",
    awards ? sec("جوایز", `<p class="dt-awards">${esc(awards)}</p>`) : "",
    orderBar(p)
  ].join("");
  return `<a href="#/" class="dt-back" data-dt-back>
      <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg><span>بازگشت به همه عطرها</span></a>
    <div class="dt-grid">
      <div class="dt-gal" id="dtGal"><div class="dt-main" id="dtMain"></div><div class="dt-dots" id="dtDots"></div><div class="dt-thumbs" id="dtThumbs"></div></div>
      <div class="dt-info">${info}</div>
    </div>
    <div class="dt-sim">${railSection("عطرهای مشابه", similar(p), "sim")}</div>`;
}

/* ---------- wiring ---------- */
function wire() {
  document.addEventListener("click", e => {
    const t = e.target;
    let el;
    if (t.closest('a[href^="#/p/"]')) INTERNAL = true;
    if (t.closest("[data-dt-back]")) { e.preventDefault(); return goBack(); }
    if ((el = t.closest("[data-gsel]"))) { DT.idx = +el.dataset.gsel; return drawGallery(); }
    if ((el = t.closest("[data-scent]"))) return openScent(el.dataset.scent);
    if (t.closest("[data-sc-close]")) return closeScent();
    if ((el = t.closest("[data-add]"))) return addToCart(el.dataset.add);
    if ((el = t.closest("[data-pick]"))) return pick(el.dataset.pick, +el.dataset.ml);
    if ((el = t.closest("[data-step]"))) return stepCart(el.dataset.id, +el.dataset.step);
    if ((el = t.closest("[data-rm]"))) { delete cart[el.dataset.rm]; save(); renderCart(); return; }
    if ((el = t.closest("[data-scroll]"))) {
      const rail = $(`[data-rail="${el.dataset.scroll}"]`);
      if (rail) rail.scrollBy({ left: (+el.dataset.dir) * rail.clientWidth * 0.8, behavior: smooth() });
      return;
    }
    if ((el = t.closest(".ing-b"))) {
      const k = el.dataset.note, on = !FILTER.notes.has(k);
      on ? FILTER.notes.add(k) : FILTER.notes.delete(k);
      applyFilters();
      if (on) goCatalog();
      return;
    }
    if ((el = t.closest("[data-g]"))) { FILTER.g = el.dataset.g; applyFilters(); return; }
    if ((el = t.closest("[data-brand]"))) { FILTER.brand = el.dataset.brand; applyFilters(); return; }
    if ((el = t.closest("[data-mltog]"))) { const w = el.closest(".ml"), o = !w.classList.contains("open"); w.classList.toggle("open", o); el.setAttribute("aria-expanded", String(o)); el.textContent = o ? "کمتر ▴" : "حجم‌های بیشتر ▾"; return; }
    if ((el = t.closest("[data-cat]"))) { const [k, v] = el.dataset.cat.split(":"); FILTER.g = k === "g" ? v : ""; FILTER.t = k === "t" ? v : ""; FILTER.brand = ""; FILTER.notes.clear(); FILTER.q = ""; $("#q").value = ""; applyFilters(); goCatalog(); return; }
    if ((el = t.closest("[data-t]"))) { FILTER.t = el.dataset.t; applyFilters(); return; }
    if ((el = t.closest("[data-sort]"))) { FILTER.sort = el.dataset.sort; applyFilters(); return; }
    if ((el = t.closest("[data-hcta]"))) return heroCta(+el.dataset.hcta, +(el.dataset.hb || 0));
    if ((el = t.closest("[data-dot]"))) return goSlide(+el.dataset.dot);
    if (t.closest("[data-clear]") || t.closest("#clearBtn")) return clearFilters();
  });
  document.addEventListener("change", e => {
    const t = e.target;

    if (t.matches("input[data-ck]")) {
      t.checked ? FILTER.notes.add(t.dataset.ck) : FILTER.notes.delete(t.dataset.ck);
      applyFilters();
    }
    if (t.id === "stockOnly") { FILTER.stock = t.checked; applyFilters(); }
    if (t.id === "lastingOnly") { FILTER.lasting = t.checked; applyFilters(); }
  });
  $("#pLo").addEventListener("input", onPrice);
  $("#pHi").addEventListener("input", onPrice);

  // header + mobile nav
  $("#cartBtn").addEventListener("click", () => openCart(true));
  $("#bnCart").addEventListener("click", () => openCart(true));
  { const bc = $("#bnContact"); if (bc) bc.addEventListener("click", () => openContact()); const f2 = $("#fbOpen2"); if (f2) f2.addEventListener("click", () => $("#fbOpen").click()); }
  $("#bnSearch").addEventListener("click", () => { scrollTo({ top: 0, behavior: smooth() }); setTimeout(() => $("#q").focus(), REDUCE ? 0 : 350); });
  $("#closeCart").addEventListener("click", () => openCart(false));
  $("#overlay").addEventListener("click", () => openCart(false));
  $("#filterBtn").addEventListener("click", () => openSide(true));
  $("#sideClose").addEventListener("click", () => openSide(false));
  $("#fOverlay").addEventListener("click", () => openSide(false));
  $("#sideApply").addEventListener("click", () => openSide(false));
  document.addEventListener("keydown", e => {
    if (SC.id && e.key === "Tab") return trapScentTab(e);
    if (e.key !== "Escape") return;
    if (SC.id) closeScent();
    else if ($("#cart").classList.contains("open")) openCart(false);
    else if ($("#side").classList.contains("open")) openSide(false);
    else closeSugg();
  });

  // search
  const q = $("#q");
  q.addEventListener("input", () => { FILTER.q = q.value; renderGrid(); syncFilterUI(); renderSugg(); });
  q.addEventListener("keydown", e => {
    const open = !$("#sugg").hidden;
    if (e.key === "ArrowDown" && open) { e.preventDefault(); moveSg(1); }
    else if (e.key === "ArrowUp" && open) { e.preventDefault(); moveSg(-1); }
    else if (e.key === "Enter") { e.preventDefault(); if (open && sgIdx >= 0) pickSugg(sgIdx); else { closeSugg(); goCatalog(); } }
  });
  q.addEventListener("focus", () => { if (q.value.trim()) renderSugg(); });
  q.addEventListener("blur", () => setTimeout(closeSugg, 160));
  $("#sugg").addEventListener("mousedown", e => {
    const li = e.target.closest("li[data-si]");
    if (li) { e.preventDefault(); pickSugg(+li.dataset.si); }
  });

  // checkout
  const f = $("#f");
  f.querySelectorAll("input, textarea").forEach(inp => {
    inp.addEventListener("blur", () => { if (inp.value) checkField(inp); });
    inp.addEventListener("input", () => { if (inp.getAttribute("aria-invalid") === "true") checkField(inp); });
  });
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("#err"), btn = $("#send");
    err.textContent = "";
    const fields = Array.from(f.querySelectorAll("input, textarea"));
    let okAll = true;
    for (const inp of fields) if (!checkField(inp)) okAll = false;
    if (!okAll) { const bad = fields.find(i => i.getAttribute("aria-invalid") === "true"); if (bad) bad.focus(); return; }
    const items = Object.entries(cart).filter(([id]) => byId[id]).map(([id, ml]) => ({ id, ml }));
    if (!items.length) { err.textContent = "سبد خرید خالی است."; return; }
    if (items.some(it => !inStock(byId[it.id]))) { err.textContent = "یکی از عطرهای سبد ناموجود شده است؛ آن را حذف کنید."; return; }
    const fd = new FormData(f);
    const d = {
      name: String(fd.get("name") || "").trim(),
      phone: ascii(fd.get("phone")).replace(/[\s-]/g, ""),
      address: String(fd.get("address") || "").trim(),
      note: "",
      items
    };
    btn.disabled = true; btn.textContent = "در حال ثبت…";
    try {
      const r = await apiF("/api/order", { method: "POST", body: JSON.stringify(d) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { err.textContent = j.error || "ثبت سفارش انجام نشد. دوباره تلاش کنید."; return; }
      cart = {}; save();
      f.reset();
      f.querySelectorAll("[aria-invalid]").forEach(i => i.setAttribute("aria-invalid", "false"));
      showDone(j.code);
      renderCart();
      load().catch(() => {});
    } catch (_) {
      err.textContent = "ارتباط با سرور برقرار نشد. دوباره تلاش کنید، یا سفارش را از راه واتساپ بفرستید: ";
      const wa = String(((CFG_C || {}).whatsapp) || "").replace(/\D/g, "");
      if (wa) {
        const lines = items.map(it => `${(byId[it.id] || {}).name || it.id} — ${it.ml} میل`).join("\n");
        const msg = `سلام، سفارش من:\n${lines}\nنام: ${d.name}\nموبایل: ${d.phone}\nآدرس: ${d.address}`;
        const a = document.createElement("a");
        a.href = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`; a.target = "_blank"; a.rel = "noopener"; a.textContent = "ارسال سفارش در واتساپ";
        err.appendChild(a);
      }
    } finally {
      btn.disabled = false; btn.textContent = "ثبت سفارش";
      syncForm();
    }
  });
  $("#again").addEventListener("click", () => {
    $("#done").hidden = true;
    syncForm();
    openCart(false);
  });

  // product page: hash routing, gallery swipe
  window.addEventListener("hashchange", () => route(false));
  window.addEventListener("popstate", () => route(false));
  const dt = $("#detail");
  dt.addEventListener("pointerdown", e => { gx = e.target.closest("#dtMain") && DT.gal.length > 1 ? e.clientX : null; });
  dt.addEventListener("pointerup", e => {
    if (gx == null) return;
    const dx = e.clientX - gx; gx = null;
    if (Math.abs(dx) > 40) { DT.idx = clamp(DT.idx + (dx < 0 ? 1 : -1), 0, DT.gal.length - 1); drawGallery(); }
  });
  dt.addEventListener("pointercancel", () => { gx = null; });

  // hero: autoplay pauses on hover / focus / hidden tab; arrows; swipe
  const hero = $("#hero");
  hero.addEventListener("mouseenter", () => { hHover = true; hero.classList.add("paused"); });
  hero.addEventListener("mouseleave", () => { hHover = false; hero.classList.toggle("paused", heroPaused()); });
  hero.addEventListener("focusin", () => { hFocus = true; hero.classList.add("paused"); });
  hero.addEventListener("focusout", () => { hFocus = false; hero.classList.toggle("paused", heroPaused()); });
  document.addEventListener("visibilitychange", () => hero.classList.toggle("paused", heroPaused()));
  $("#hNext").addEventListener("click", () => goSlide(hIdx + 1));
  $("#hPrev").addEventListener("click", () => goSlide(hIdx - 1));
  let sx = null;
  hero.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; sx = e.clientX; });
  hero.addEventListener("pointerup", e => {
    if (sx == null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) goSlide(dx < 0 ? hIdx + 1 : hIdx - 1);
  });
  hero.addEventListener("pointercancel", () => { sx = null; });
  document.addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest("#hero") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      goSlide(e.key === "ArrowLeft" ? hIdx + 1 : hIdx - 1);
    }
  });
}

/* ---------- contact: WhatsApp + phone (config.whatsapp / config.phone) ---------- */
let CFG_C = null;
const WA_TEXT = "سلام، درباره سفارش عطر سوال داشتم";
const faDigits = s => String(s || "").replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
function applyContact(c) {
  const wa = String(c.whatsapp || "").replace(/\D/g, "");
  const tel = String(c.phone || "").replace(/[^\d+]/g, "");
  const waUrl = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(WA_TEXT)}` : "";
  const telUrl = tel ? `tel:${tel}` : "";
  $$("[data-wa]").forEach(a => { a.hidden = !waUrl; if (waUrl) a.href = waUrl; });
  $$("[data-tel]").forEach(a => { a.hidden = !telUrl; if (telUrl) a.href = telUrl; });
  $$("[data-contact]").forEach(box => { box.hidden = !(waUrl || telUrl); });
  const f2 = $("#footContact2"), c2 = c.contact2 || null, p2 = c2 ? String(c2.phone || "").replace(/[^\d+]/g, "") : "";
  const people = [{ name: "میلاد شیخ", phone: c.phone, whatsapp: c.whatsapp }, c2 ? { name: c2.name, phone: c2.phone, whatsapp: c2.whatsapp } : null].filter(x => x && String(x.phone || "").replace(/\D/g, ""));
  const more = $("#ctMore");
  if (more) more.innerHTML = people.map(x => {
    const ph = String(x.phone).replace(/[^\d+]/g, ""), w = String(x.whatsapp || "").replace(/\D/g, "");
    return `<div class="ct-p"><div class="ct-p-h"><b>${esc(x.name || "")}</b><span dir="ltr">${faDigits(String(x.phone).trim())}</span></div><div class="ct-p-b">${w ? `<a class="ct-btn wa" href="https://wa.me/${w}?text=${encodeURIComponent(WA_TEXT)}" target="_blank" rel="noopener">واتساپ</a>` : ""}<a class="ct-btn tel" href="tel:${ph}">تماس تلفنی</a></div></div>`;
  }).join("");
  if (f2) { f2.hidden = !p2; f2.innerHTML = p2 ? `${esc(c2.name || "")}: <a href="tel:${p2}" dir="ltr">${faDigits(c2.phone)}</a>` : ""; }
  $("#ctOpen").hidden = !people.length;
  if (!people.length) closeContact();
}
let ctLast = null;
function openContact() {
  const m = $("#ctModal");
  if (!m.hidden) return;
  ctLast = document.activeElement;
  m.hidden = false;
  $("#ctOpen").setAttribute("aria-expanded", "true");
  document.body.classList.add("lock");
  $(".ct-card", m).focus({ preventScroll: true });
}
function closeContact() {
  const m = $("#ctModal");
  if (m.hidden) return;
  m.hidden = true;
  $("#ctOpen").setAttribute("aria-expanded", "false");
  document.body.classList.remove("lock");
  const back = ctLast && ctLast.focus ? ctLast : $("#ctOpen");
  back.focus({ preventScroll: true });
}
function contact() {
  $("#ctOpen").addEventListener("click", openContact);
  $("#ctModal").addEventListener("click", e => { if (e.target.closest("[data-ct-close],[data-tel],[data-wa]")) closeContact(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#ctModal").hidden) { e.preventDefault(); closeContact(); }
  });
}

/* ---------- feedback dialog ---------- */
function feedback() {
  const fab = $("#fbOpen"), modal = $("#fbModal"), form = $("#fbForm");
  const ta = form.elements.text, nm = form.elements.name;
  const err = $("#fbErr"), send = $("#fbSend"), thanks = $("#fbThanks");
  let closeT = 0;
  const focusables = () => Array.from(modal.querySelectorAll("button, input, textarea"))
    .filter(el => !el.disabled && !el.closest("[hidden]"));

  function open() {
    if (!modal.hidden) return;
    form.hidden = false;
    thanks.hidden = true;
    err.textContent = "";
    modal.hidden = false;
    document.body.classList.add("lock");
    fab.setAttribute("aria-expanded", "true");
    ta.focus({ preventScroll: true });
  }
  function close() {
    clearTimeout(closeT);
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("lock");
    fab.setAttribute("aria-expanded", "false");
    fab.focus({ preventScroll: true });
  }

  fab.addEventListener("click", open);
  modal.addEventListener("click", e => { if (e.target.closest("[data-fb-close]")) close(); });
  modal.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    err.textContent = "";
    const text = ta.value.trim();
    if (text.length < 3) { err.textContent = "لطفاً نظرتان را کمی کامل‌تر بنویسید."; ta.focus(); return; }
    send.disabled = true;
    const label = send.textContent;
    send.textContent = "در حال ارسال…";
    try {
      const r = await apiF("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nm.value.trim(), text })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) { err.textContent = j.error || "ارسال انجام نشد. دوباره تلاش کنید."; return; }
      form.reset();
      form.hidden = true;
      thanks.hidden = false;
      thanks.focus({ preventScroll: true });
      closeT = setTimeout(close, 1800);
    } catch (_) {
      err.textContent = "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.";
    } finally {
      send.disabled = false;
      send.textContent = label;
    }
  });
}

/* ---------- boot ---------- */
document.documentElement.classList.add("js");
buildHero();
buildNotes();
wire();
contact();
feedback();
/* aurora and snow are off (calm theme, faster on phones) */
startHero();
(() => {
  const el = document.getElementById("swWord");
  if (!el || REDUCE) return;
  const W = ["اورجینال", "ماندگار", "مردانه", "زنانه", "خاص", "زمستانی", "دلبر"];
  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    el.classList.add("out");
    setTimeout(() => { i = (i + 1) % W.length; el.textContent = W[i]; el.classList.remove("out"); el.classList.add("in"); setTimeout(() => el.classList.remove("in"), 400); }, 320);
  }, 2400);
})();
reveal(document);
route(false);   // a #/p/<id> link shows the loading state until the data arrives
load().catch(() => {
  const msg = "خطا در دریافت اطلاعات. صفحه را دوباره بارگذاری کنید.";
  $("#closedBanner").textContent = msg;
  $("#closedBanner").hidden = false;
  $("#rails").innerHTML = `<div class="empty wrap">${FLAKE}<b>${msg}</b></div>`;
  const g = $("#grid");
  g.removeAttribute("aria-busy");
  g.innerHTML = `<div class="empty">${FLAKE}<b>خطا در دریافت اطلاعات</b></div>`;
  if (DT.open && !S) $("#detail").innerHTML = `<div class="empty dt-missing">${FLAKE}<b>${msg}</b></div>`;
});
})();

/* hide the bottom bar while scrolling down, show it when scrolling up (more room for perfumes) */
(() => { let y = scrollY; addEventListener("scroll", () => { const n = document.querySelector(".bnav"); if (!n) return; const d = scrollY - y; if (Math.abs(d) > 8) { n.classList.toggle("hide", d > 0 && scrollY > 200); y = scrollY; } }, { passive: true }); })();

/* day / night theme: automatic by the clock (07-18 = day), the button overrides and is remembered */
(() => { const b = document.getElementById("themeBtn"); if (!b) return; const root = document.documentElement;
  const paint = () => { b.firstElementChild.textContent = root.getAttribute("data-theme") === "day" ? "🌙" : "☀️"; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = root.getAttribute("data-theme") === "day" ? "#f3ead2" : "#082117"; };
  b.addEventListener("click", () => { const t = root.getAttribute("data-theme") === "day" ? "night" : "day"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} paint(); }); paint(); })();

// touch screens have no hover: a tap on the logo pours the name in, it drains after a moment
(() => { const b = document.querySelector(".brand"); if (!b) return; let t;
  b.addEventListener("touchstart", () => { b.classList.add("pour"); clearTimeout(t); t = setTimeout(() => b.classList.remove("pour"), 2600); }, { passive: true }); })();

// fuller spray: add fine droplets fanning out from the nozzle toward the name
(() => { const g = document.querySelector(".brand .mist"); if (!g) return; const NS = "http://www.w3.org/2000/svg";
  for (let i = 0; i < 34; i++) { const c = document.createElementNS(NS, "circle"), a = (Math.random() - .5) * 0.9, d = 22 + Math.random() * 70;
    c.setAttribute("cx", "28"); c.setAttribute("cy", "11"); c.setAttribute("r", (0.6 + Math.random() * 1.3).toFixed(2));
    c.style.cssText = `--dx:${(-Math.cos(a) * d).toFixed(1)}px;--dy:${(Math.sin(a) * d).toFixed(1)}px;--d:${(Math.random() * 1.3).toFixed(2)}s`;
    g.appendChild(c); } })();
