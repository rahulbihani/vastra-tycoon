/* The shell around the panels: saving, top bar, dock, conversations, start and end screens. */
"use strict";
const SAVE = "vastra2:save", PHOTO = "vastra2:photo";
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return null; } };
const ui = { open: null, sup: 1, q: {}, sound: store("vastra2:sound") !== "0", modal: null, busy: false, wide: innerWidth > 760, itr: null };
let S = null, view = null, photo = store(PHOTO) || null, cloud = null, saveT = 0;

const DEPTS = [
  { id: "inbox", name: "Desk", color: 0xb0193f }, { id: "trends", name: "Trends", color: 0xd0457f }, { id: "purchase", name: "Procurement", color: 0xc8501e },
  { id: "logistics", name: "Supply Chain", color: 0x5f7d1f }, { id: "operations", name: "Operations", color: 0x2d5fa8 }, { id: "sales", name: "Sales", color: 0x1c8a72 },
  { id: "marketing", name: "Marketing", color: 0xe0568f }, { id: "hr", name: "HR", color: 0x1b8fa3 }, { id: "cr", name: "Customers", color: 0x7a52b3 },
  { id: "accounts", name: "Accounts", color: 0xb9791a }, { id: "tax", name: "GST & Tax", color: 0x3b4a7c }, { id: "analytics", name: "Analytics", color: 0xa5492f },
];
const deptName = (id) => DEPTS.find((d) => d.id === id)?.name || id;
const GROUPS = [
  { n: "Desk", d: ["inbox"], p: "M4 11h16M6 11v8M18 11v8M8 7h8v4H8z" }, { n: "Buy", full: "Buy & make", d: ["purchase", "operations", "logistics"], p: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" },
  { n: "Sell", d: ["sales", "marketing", "cr", "trends"], p: "M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2" }, { n: "Team", d: ["hr"], p: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19c.6-3.200 2.700-5 5.500-5s4.900 1.800 5.500 5M16 5.500a3 3 0 0 1 0 5.200M17 14.300c1.900.700 3.100 2.300 3.500 4.700" },
  { n: "Money", d: ["accounts", "tax", "analytics"], p: "M7 5h10M7 9h10M7 5c7 0 7 8 0 8l7 7" },
];

// ── sound and messages ──
let actx = null, toastT = 0;
function beep(f = 660, d = 0.07, type = "sine", vol = 0.05) {
  if (!ui.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch { /* sound is optional */ }
}
const coin = () => { beep(880, 0.08); setTimeout(() => beep(1320, 0.12), 70); };
const chime = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.35, "triangle", 0.07), i * 110));
function toast(text, err) { const t = $("toast"); t.textContent = text; t.className = err ? "err" : ""; t.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(() => (t.style.display = "none"), err ? 3200 : 3800); }

// ── portraits ──
const LOOK = { skin: ["#e0b088", "#c99168", "#b07a50", "#8d5a38", "#6d4229"], cloth: ["#0b6e69", "#b0193f", "#2d3a8c", "#e2662b", "#6b3f8f", "#f4ead6"], hair: ["#1c1512", "#4a2c1c", "#7b7470"], style: ["Short", "Long", "Bun", "Turban"], extra: ["None", "Glasses", "Moustache", "Beard", "Bindi"] };
const at = (a, i) => a[Math.min(a.length - 1, Math.max(0, i | 0))];
function meLook(l) { l = l || {}; const st = l.style | 0, x = l.extra | 0; return { skin: at(LOOK.skin, l.skin ?? 1), hair: at(LOOK.hair, l.hair), cloth: at(LOOK.cloth, l.cloth), acc: (l.cloth | 0) === 1 ? "#ffe3a3" : "#f0a51e", long: st === 1, bun: st === 2, turban: st === 3, specs: x === 1, tache: x === 2, beard: x === 3, bindi: x === 4 }; }
function face(o) {
  const hair = o.hair, dark = "#2a1712";
  const back = o.veil ? `<path d="M38 150C22 84 44 18 90 18s68 66 52 132z" fill="${o.cloth}"/><path d="M38 150C22 84 44 18 90 18" fill="none" stroke="${o.acc}" stroke-width="5"/>` : o.long ? `<path d="M50 132C38 74 48 26 90 26s52 48 40 106z" fill="${hair}"/>` : o.bun ? `<circle cx="90" cy="24" r="17" fill="${hair}"/>` : "";
  const top = o.turban ? `<path d="M49 66C44 24 68 10 92 12s46 18 40 54C112 46 70 46 49 66z" fill="${o.acc}"/><path d="M52 52C72 28 104 24 130 44M50 62C74 40 108 34 132 56" stroke="rgba(0,0,0,.18)" stroke-width="3" fill="none"/>` : o.cap ? `<path d="M54 54C56 28 70 22 90 22s34 6 36 32C106 46 74 46 54 54z" fill="${o.acc}"/><path d="M53 58c4-16 14-14 37-14s33-2 37 14l-3 14c-2-14-8-16-34-16s-32 2-34 16z" fill="${hair}"/>` : o.long || o.bun || o.veil ? `<path d="M52 82C46 44 66 30 90 30s44 14 38 52c-4-20-16-30-38-34-22 4-34 14-38 34z" fill="${hair}"/>` : `<path d="M52 76C44 40 64 24 92 26s44 18 36 50c-4-12-8-18-14-22-16 4-40 4-52-2-5 6-8 14-10 24z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 180 200" aria-hidden="true">${back}<path d="M74 118h32v30H74z" fill="${o.skin}"/><path d="M74 128c10 10 22 10 32 0v8c-10 9-22 9-32 0z" fill="rgba(60,20,10,.22)"/><path d="M14 200c2-40 26-54 60-60 8 12 24 12 32 0 34 6 58 20 60 60z" fill="${o.cloth}"/>${o.long || o.veil || o.bun ? `<path d="M118 142c24 6 44 20 48 58h-30c0-26-6-44-18-58z" fill="${o.acc}"/>` : `<path d="M74 140l16 26 16-26" fill="none" stroke="${o.acc}" stroke-width="6"/>${o.collar ? `<path d="M74 138l16 30 16-30 10 6-18 40h-16l-18-40z" fill="#fff"/><path d="M86 164h8l3 36H83z" fill="${o.acc}"/>` : ""}`}<ellipse cx="53" cy="88" rx="7" ry="10" fill="${o.skin}"/><ellipse cx="127" cy="88" rx="7" ry="10" fill="${o.skin}"/><path d="M54 74c0-26 14-38 36-38s36 12 36 38c0 34-16 54-36 54S54 108 54 74z" fill="${o.skin}"/>${o.beard ? `<path d="M54 82c2 34 14 54 36 54s34-20 36-54c-4 14-10 20-20 20-6-4-26-4-32 0-10 0-16-6-20-20z" fill="${hair}"/>` : ""}${top}<path d="M64 74q9-6 18-1M98 73q9-5 18 1" stroke="${o.cap || o.veil ? "#a59c92" : hair}" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="73" cy="85" rx="4.200" ry="5" fill="${dark}"/><ellipse cx="107" cy="85" rx="4.200" ry="5" fill="${dark}"/><circle cx="74.500" cy="83" r="1.400" fill="#fff"/><circle cx="108.500" cy="83" r="1.400" fill="#fff"/><path d="M90 84c-1 8-5 12-4 15 2 2 6 2 8 0" stroke="rgba(70,25,10,.5)" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M78 110q12 9 24 0" stroke="#7c2a26" stroke-width="3.500" fill="none" stroke-linecap="round"/>${o.tache ? `<path d="M70 106c6-8 16-7 20-3 4-4 14-5 20 3-8 2-14 1-20-1-6 2-12 3-20 1z" fill="${hair}"/>` : ""}${o.specs ? `<g fill="rgba(255,255,255,.18)" stroke="#33211d" stroke-width="3"><circle cx="73" cy="86" r="13"/><circle cx="107" cy="86" r="13"/><path d="M86 85h8"/></g>` : ""}${o.bindi ? `<circle cx="90" cy="66" r="3.500" fill="#b0193f"/>` : ""}</svg>`;
}
function pic(who, cls) { // only markup built here from fixed colours goes in as HTML
  const e = h("div", { class: cls || "pic" });
  if (who === "me" && photo) e.append(h("img", { src: photo, alt: "" })); else e.innerHTML = face(who === "me" ? meLook(S?.me?.look || pick.look) : Story.CAST[who]);
  return e;
}

// ── game actions and saving ──
function act(a) {
  const err = Game.check(S, a);
  if (err) { toast(err, true); beep(200, 0.12, "square", 0.03); return false; }
  const prev = S; S = Game.apply(S, a); save(); changed(prev, a); return true;
}
function save() {
  const text = JSON.stringify(S), when = Date.now();
  if (S && S.phase !== "pick") { if (!store(SAVE, JSON.stringify({ at: when, s: S })) && !ui.warned) { ui.warned = true; toast("This browser will not keep your game after you close it. Copy a save code from the menu.", true); } }
  if (cloud && S.phase !== "pick") { clearTimeout(saveT); saveT = setTimeout(async () => { try { await cloud.set({ at: when, s: text }); } catch { /* the copy on this device is still there */ } }, 2500); }
}
const good = (s) => { try { return s && s.v === 3 && s.phase !== "pick" && !!Game.view(s).d.st; } catch { return false; } };
const readSave = () => { try { const x = JSON.parse(store(SAVE)); return x && good(x.s) ? x : null; } catch { return null; } };
const enc = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s))));
const dec = (t) => { try { const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim()), (c) => c.charCodeAt(0)))); return good(s) ? s : null; } catch { return null; } };
function load(s) { S = s; ui.open = null; ui.busy = false; closeModal(); document.body.classList.remove("talking"); $("talk").hidden = true; World.talk(null); World.select(null); World.setLook(meLook(S.me.look)); refresh(); beat(); }
async function linkCloud() { // when opened as a page on claude.ai, the same game follows you between devices
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]); if (!db || !user) return;
    const ref = db.doc("data/users/" + (await user.id()) + "/main"), snap = await ref.get(), far = snap.exists ? snap.data() : null, near = readSave();
    if (snap.metadata?.fromCache) return;
    cloud = ref;
    if (far && far.at > (near ? near.at : 0) + 3000) { const s = JSON.parse(far.s); if (!good(s) || (S.phase !== "pick" && JSON.stringify(S) === far.s)) return;
      const go = () => { ui.newer = null; load(s); save(); };
      if (S.phase === "pick") { ui.newer = go; if (ui.modal === "pick") showStart(); } else modal("newer", h("h1", { text: "Newer game found" }), h("p", { text: "You played " + s.name + " further on another device, up to month " + (s.m + 1) + "." }), btn("Continue that game", go, "pri"), btn("Keep this one", () => { closeModal(); save(); })); }
  } catch { /* playing on one device works without this */ }
}

// ── drawing the screen ──
function refresh() {
  const play = S.phase !== "pick"; view = play ? Game.view(S) : null;
  for (const id of ["hud", "ticker", "dock"]) $(id).hidden = !play;
  document.body.classList.toggle("open", play && !!ui.open);
  World.update(view); if (!play) { $("story").hidden = $("panel").hidden = $("nearBtn").hidden = true; return layout(); }
  const { s, d, c } = view;
  $("mePic").replaceChildren(...pic("me").childNodes); $("bizName").textContent = s.name; $("rank").textContent = d.rank + ", " + c.label;
  $("cash").textContent = rsc(s.cash); $("cash").className = s.cash < 0 ? "neg" : ""; $("date").textContent = d.month.slice(0, 3) + " " + d.cal; $("dateSub").textContent = s.free ? "Month " + (s.m + 1) : "Month " + Math.min(s.m + 1, d.total) + " of " + d.total;
  const lr = s.last ? s.last.rev : 0; $("tgtSub").textContent = "Last month " + rsc(lr) + ", target " + rsc(d.target); $("tgt").style.width = clamp((lr / d.target) * 100, 0, 100) + "%";
  renderTicker(d); renderDock(); renderStory(); renderPanel(); near(World.near);
}
function renderTicker(d) {
  const items = () => [h("b", { text: "Fabric trends" }), ...d.trend.map((t) => h("span", { class: tcls(t.v), text: t.n + " " + arrow(t.v) + " " + pct(t.v) + (t.next == null ? "" : t.next > 0 ? " rising" : t.next < 0 ? " cooling" : " steady") }))];
  const key = d.trend.map((t) => t.v + ":" + t.next).join(); if (key === ui.tick) return; ui.tick = key; $("tickerIn").replaceChildren(...items(), ...items(), ...items(), ...items());
}
const counts = () => { const n = {}; for (const t of view.d.todo) n[t.d] = (n[t.d] || 0) + (t.d === "inbox" ? view.s.inbox.length : 1); return n; };
function renderDock() {
  const n = counts();
  $("dock").replaceChildren(...GROUPS.map((g) => { const k = g.d.reduce((a, d) => a + (n[d] || 0), 0), on = g.d.includes(ui.open), b = h("button", { class: "dk" + (on ? " on" : ""), type: "button", "aria-label": (g.full || g.n) + (k ? ", " + k + " to look at" : ""), "aria-expanded": String(on), onclick: () => openDept(on ? null : g.d.find((d) => n[d]) || g.d[0]) }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${g.p}"/></svg>`; b.append(innerWidth > 760 ? g.full || g.n : g.n); if (k) b.append(h("span", { class: "dot", text: k })); return b; }),
    (() => { const b = h("button", { class: "dk go", type: "button", id: "nextBtn", disabled: view.phase !== "play", onclick: endMonth }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h12v14H6zM6 9h12M10 14l2 2 3-4"/></svg>`; b.append("End month"); return b; })());
}
function goGoal(g) { if (g.d === "next") { openDept(null); return endMonth(); } openDept(g.d); }
function renderStory() {
  const st = view.d.st, box = $("story"), left = st.goals.find((g) => !g.done); box.hidden = false;
  box.replaceChildren(h("button", { class: "top", type: "button", "aria-expanded": String(ui.wide), onclick: () => { ui.wide = !ui.wide; renderStory(); layout(); } }, h("div", null, h("small", { text: st.finished ? "Story complete" : "Chapter " + st.n + " of " + st.total }), h("h3", { text: ui.wide || !left ? st.t : left.t })), h("small", { text: ui.wide ? "Hide" : "Show" })), ...(ui.wide ? st.goals.map(goalRow) : []));
}
function renderPanel() {
  const p = $("panel"), show = !!ui.open; p.hidden = !show; document.body.classList.toggle("open", show);
  if (show) {
    const body = $("panelBody"), top = body.scrollTop, g = GROUPS.find((x) => x.d.includes(ui.open)), n = counts(), f = document.activeElement, idx = body.contains(f) ? [...body.querySelectorAll("button,input")].indexOf(f) : -1, open = [...body.querySelectorAll("details")].map((x) => x.open);
    $("panelTitle").textContent = deptName(ui.open);
    $("tabs").replaceChildren(...(g.d.length > 1 ? g.d.map((d) => h("button", { type: "button", class: "tab" + (d === ui.open ? " on" : ""), "aria-current": d === ui.open ? "page" : null, onclick: () => openDept(d) }, deptName(d), n[d] ? h("span", { class: "dot", text: n[d] }) : null)) : []));
    body.replaceChildren(...PANELS[ui.open](view).filter(Boolean)); body.scrollTop = top;
    if (ui.shown === ui.open) { [...body.querySelectorAll("details")].forEach((x, i) => (x.open = !!open[i])); if (idx >= 0) body.querySelectorAll("button,input")[idx]?.focus({ preventScroll: true }); }
    ui.shown = ui.open;
  }
  layout();
}
function openDept(id) {
  if (!view || ui.busy) return; if (id !== ui.open) beep(700, 0.05); const was = ui.open; ui.open = id; World.select(id); renderDock(); renderPanel(); near(World.near);
  if (id && id !== was) { $("panelBody").scrollTop = 0; $("tabs").querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "center" }); }
}
function layout() {
  const W = innerWidth, H = innerHeight, p = $("panel"), play = view && !document.body.classList.contains("talking"), r = { x: 0, y: play ? 110 : 0, w: W, h: play ? H - 200 : H };
  if (!p.hidden) { const b = p.getBoundingClientRect(); if (b.width > W * 0.8) { r.y = 60; r.h = Math.max(80, b.top - 60); } else r.w = b.left; }
  World.layout(r);
}
function near(id) { const b = $("nearBtn"); b.hidden = !id || !view || view.phase !== "play" || ui.busy || !!ui.modal || ui.open === id; if (id) { b.textContent = "Open " + deptName(id); b.onclick = () => openDept(id); } }

// ── windows ──
let back = null;
function modal(kind, ...kids) { if (!ui.modal) back = document.activeElement; ui.modal = kind; const m = $("modalCard"); m.replaceChildren(...kids.flat(3).filter(Boolean)); const t = m.querySelector("h1"); if (t) m.setAttribute("aria-label", t.textContent); $("modal").hidden = false; m.scrollTop = 0; m.focus({ preventScroll: true }); $("nearBtn").hidden = true; }
function closeModal() { ui.modal = null; $("modal").hidden = true; if (back?.isConnected) back.focus({ preventScroll: true }); back = null; near(World.near); }
function endMonth() {
  if (!view || view.phase !== "play" || ui.busy) return;
  if (view.d.st.scene) return beat();
  const warn = view.d.todo.filter((t) => t.d !== "marketing"), go = () => { closeModal(); act({ t: "next" }); };
  if (!warn.length) return go();
  modal("confirm", h("h1", { text: "End " + view.d.month + "?" }), h("p", { class: "note", text: "Kaka has a few things on his mind." }), warn.map((t) => h("button", { class: "pick", type: "button", onclick: () => { closeModal(); openDept(t.d); } }, h("span", { text: t.t }), h("small", { text: "Open " + deptName(t.d) }))), h("div", { class: "btns" }, btn("Go back", closeModal), btn("End the month", go, "pri")));
}
function changed(prev, a) {
  if (a.t === "start") { World.setLook(meLook(S.me.look)); closeModal(); refresh(); chime(); return beat(); }
  if (a.t === "scene") return refresh();
  const closed = a.t === "next";
  if (closed) { ui.open = null; World.select(null); World.night(); }
  refresh(); if (S.flash) toast(S.flash);
  if (closed) { coin(); ui.busy = true; setTimeout(() => { ui.busy = false; showReport(view, true); }, 900); return; }
  if (prev.cash !== S.cash && !S.flash) beep(S.cash > prev.cash ? 880 : 380, 0.06);
  if (a.t === "goon") return beat();
  if (view.d.st.scene) setTimeout(() => !ui.busy && !ui.modal && beat(), 650);
}
/** Whatever comes next in the story: a conversation, the ending, or nothing. */
function beat() { if (view.phase === "over") return showOver(view); if (view.d.st.scene) return playScene(view.d.st.scene); near(World.near); }

// ── conversations ──
function playScene(sc) {
  ui.busy = true; document.body.classList.add("talking"); layout(); if (ui.open) { ui.open = null; World.select(null); renderPanel(); renderDock(); } $("nearBtn").hidden = true; back = document.activeElement;
  const box = $("talk"), steps = []; let i = -1, timer = 0;
  if (sc.won) steps.push({ plate: ["Chapter " + sc.won.n + " complete", sc.won.t, sc.won.gift], won: 1 });
  sc.lines.forEach(([w, t]) => steps.push({ w, t })); if (sc.choices) steps.push({ choose: sc.choices }); else steps.push({ done: 0 });
  if (sc.next) steps.push({ plate: ["Chapter " + sc.next.n, sc.next.t, sc.next.d] });
  const other = sc.lines.map((l) => l[0]).find((w) => w !== "me") || "kaka", end = () => { clearInterval(timer); World.talk(null); box.hidden = true; ui.busy = false; document.body.classList.remove("talking"); refresh(); if (view.d.st.scene) return beat(); if (sc.id === "ch0" && !ui.open) toast("Follow the goals in the chapter card. Tap one to go there."); near(World.near); };
  const commit = (o) => { act({ t: "scene", o }); };
  const show = (node) => { box.replaceChildren(node); box.hidden = false; box.querySelector("[data-go]")?.focus({ preventScroll: true }); };
  function say(w, text, foot) {
    World.talk(other, w === "me" ? null : Story.CAST[w]); clearInterval(timer);
    const c = Story.CAST[w], p = h("p"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, full = h("span", { style: "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)", text });
    const seen = h("span", { "aria-hidden": "true" }), rest = h("span", { "aria-hidden": "true", style: "visibility:hidden", text }); p.append(full, seen, rest); let n = calm ? text.length : 0;
    const put = () => { seen.textContent = text.slice(0, n); rest.textContent = text.slice(n); }; put();
    if (!calm) timer = setInterval(() => { n = Math.min(text.length, n + 2); put(); if (n >= text.length) clearInterval(timer); }, 28);
    show(h("div", { class: "say" + (w === "me" ? " mine" : "") }, pic(w), h("div", { class: "bub" }, w === "none" ? null : h("div", null, h("h4", { text: w === "me" ? S.me.name : c.n }), w === "me" ? null : h("small", { text: c.r })), p, foot(() => { if (n < text.length) { n = text.length; put(); clearInterval(timer); return false; } return true; }))));
  }
  function next() {
    const s = steps[++i]; if (!s) return end();
    if (s.done === 0) { commit(0); return next(); }
    if (s.plate) { World.talk(null); if (s.won) chime(); return show(h("div", { class: "plate" }, h("small", { text: s.plate[0] }), h("h1", { text: s.plate[1] }), h("p", { text: s.plate[2] }), btn("Continue", next, ""))), box.querySelector(".btn").focus({ preventScroll: true }); }
    if (s.choose) {
      const l = sc.lines[sc.lines.length - 1];
      return say(l[0], l[1], () => h("div", { class: "opts" }, s.choose.map((o, k) => btn(o.l, () => { const before = S.cash; commit(k); const say2 = [o.reply, S.flash].filter(Boolean); if (S.cash !== before) coin(); steps.splice(i + 1, 0, ...say2.map((t) => ({ tell: t }))); next(); }, "", !!o.cost && o.cost > S.cash))));
    }
    if (s.tell) { clearInterval(timer); return show(h("div", { class: "say", style: "grid-template-columns:1fr" }, h("div", { class: "bub" }, h("p", { text: s.tell }), h("div", { class: "foot" }, h("span"), h("button", { class: "btn pri", type: "button", "data-go": "", onclick: next }, "Continue"))))); }
    if (sc.choices && i === steps.findIndex((x) => x.choose) - 1) return next(); // the last line is shown with its answers
    say(s.w, s.t, (ready) => h("div", { class: "foot" }, h("button", { class: "link", type: "button", onclick: () => { while (steps[i + 1] && steps[i + 1].w) i++; next(); } }, "Skip"), h("button", { class: "btn pri", type: "button", "data-go": "", onclick: () => ready() && next() }, "Continue")));
  }
  next();
}

// ── starting out ──
const pick = { step: 0, mode: "retailer", biz: "", name: "", bg: "weaver", scheme: "reg", look: { skin: 1, cloth: 0, hair: 0, style: 0, extra: 0 } };
function showStart() {
  const step = pick.step, go = (n) => { pick.step = n; beep(620, 0.05); showStart(); };
  const field = (lab, key, max, ph) => { const i = h("input", { maxlength: max, placeholder: ph, value: pick[key], autocomplete: "off", oninput: () => { pick[key] = i.value; } }); return h("label", { class: "fl" }, lab, i); };
  if (step === 0) {
    const saved = readSave();
    return modal("pick", h("h1", { class: "title", text: "Vastra Tycoon" }), h("p", { style: "font-size:19px;margin:0", text: "You have arrived in Surat with some savings, a bank loan and the keys to an empty building. You have three years to make your name in cloth." }),
      ui.newer ? btn("Continue from your other device", ui.newer, "pri") : null, saved ? btn("Continue " + saved.s.name, () => load(saved.s), "pri") : null, btn(saved ? "Start a new story" : "Begin", () => (saved ? modal("confirm", h("h1", { text: "Start a new story?" }), h("p", { text: "This replaces " + saved.s.name + ". It cannot be undone." }), h("div", { class: "btns" }, btn("Go back", showStart), btn("Start new", () => go(1), "pri"))) : go(1)), saved ? "" : "pri"), btn("I have a save code", showImport));
  }
  if (step === 1) {
    const p = h("div", { class: "pic" }), draw = () => { p.replaceChildren(...pic("me").childNodes); World.setLook(meLook(pick.look)); };
    const sw = (lab, key) => h("fieldset", null, h("legend", { text: lab }), h("div", { class: "sw" }, LOOK[key].map((c, k) => h("button", { type: "button", style: "background:" + c, class: pick.look[key] === k ? "on" : null, "aria-label": lab + " " + (k + 1), "aria-pressed": String(pick.look[key] === k), onclick: (e) => { pick.look[key] = k; [...e.target.parentNode.children].forEach((b, j) => { b.className = j === k ? "on" : ""; b.setAttribute("aria-pressed", j === k); }); draw(); } }))));
    const ch = (lab, key) => h("fieldset", null, h("legend", { text: lab }), h("div", { class: "chips" }, LOOK[key].map((c, k) => h("button", { type: "button", class: pick.look[key] === k ? "on" : null, "aria-pressed": String(pick.look[key] === k), text: c, onclick: (e) => { pick.look[key] = k; [...e.target.parentNode.children].forEach((b, j) => { b.className = j === k ? "on" : ""; b.setAttribute("aria-pressed", j === k); }); draw(); } }))));
    const file = h("input", { type: "file", accept: "image/*", hidden: true, onchange: () => { const f = file.files[0]; if (!f) return; const img = new Image(), url = URL.createObjectURL(f); img.onload = () => { const cv = document.createElement("canvas"); cv.width = 180; cv.height = 200; const k = Math.max(180 / img.width, 200 / img.height); cv.getContext("2d").drawImage(img, (180 - img.width * k) / 2, (200 - img.height * k) / 2, img.width * k, img.height * k); photo = cv.toDataURL("image/jpeg", 0.82); store(PHOTO, photo); URL.revokeObjectURL(url); showStart(); }; img.onerror = () => { URL.revokeObjectURL(url); toast("That picture could not be opened.", true); }; img.src = url; } });
    draw();
    return modal("pick", h("h1", { text: "Who are you?" }), h("div", { class: "maker" }, p, h("div", { style: "display:grid;gap:12px" }, field("Your name", "name", 20, "What people call you"), file, photo ? btn("Remove photo", () => { photo = null; store(PHOTO, null); showStart(); }) : btn("Use my photo", () => file.click()))), note("A photo is optional. It is kept on this device only."),
      sw("Skin", "skin"), sw("Clothes", "cloth"), sw("Hair colour", "hair"), ch("Hair", "style"), ch("Details", "extra"),
      h("fieldset", null, h("legend", { text: "Where you come from" }), h("div", { class: "modes" }, Object.entries(Game.BGS).map(([id, b]) => h("button", { type: "button", class: "mode" + (pick.bg === id ? " on" : ""), "aria-pressed": String(pick.bg === id), onclick: (e) => { pick.bg = id; [...e.currentTarget.parentNode.children].forEach((x) => { const on = x === e.currentTarget; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); } }, h("b", { text: b.n }), h("span", { text: b.t }))))),
      h("div", { class: "btns" }, btn("Back", () => go(0)), btn("Next", () => (pick.name.trim() ? go(2) : toast("Tell us your name first.", true)), "pri")));
  }
  if (step === 2) return modal("pick", h("h1", { text: "Your business" }), h("div", { class: "modes" }, Object.entries(Game.MODES).map(([id, m]) => h("button", { class: "mode" + (id === pick.mode ? " on" : ""), type: "button", "aria-pressed": String(id === pick.mode), onclick: () => { pick.mode = id; showStart(); } }, h("b", { text: m.label }), h("span", { text: m.blurb }), h("small", { text: m.place + ". " + m.diff + "." }), h("small", { text: "Sells " + m.products.map((p) => p.n).join(", ") + ". Starts with " + rsc(m.cash) + " cash and a " + rsc(m.loan) + " loan." })))), field("Name on the signboard", "biz", 24, "Shree Vastra"), h("div", { class: "btns" }, btn("Back", () => go(1)), btn("Next", () => go(3), "pri")));
  const sch = (id, t, a, b) => h("button", { class: "mode" + (id === pick.scheme ? " on" : ""), type: "button", "aria-pressed": String(id === pick.scheme), onclick: () => { pick.scheme = id; showStart(); } }, h("b", { text: t }), h("span", { text: a }), h("small", { text: b }));
  modal("pick", h("h1", { text: "Register for GST" }), h("p", { style: "margin:0", text: "Meera, your chartered accountant, slides two forms across the table. You can change your mind later." }), h("div", { class: "modes" }, sch("reg", "Regular GST", "Charge GST on sales, take credit for GST on purchases, file every month. You can sell in every state.", "Best if you plan to grow across India."), sch("comp", "Composition scheme", "Pay 1% of turnover each quarter. No input credit, no tax invoice, and no sales to other states.", pick.mode === "retailer" ? "Simple for a small local shop, up to ₹1.5 crore a year." : "Business buyers cannot claim credit from you, so expect about a fifth fewer orders.")),
    h("div", { class: "btns" }, btn("Back", () => go(2)), btn("Open for business", () => { pick.step = 0; act({ t: "start", mode: pick.mode, name: pick.biz.trim(), scheme: pick.scheme, me: { name: pick.name.trim(), bg: pick.bg, look: { ...pick.look } } }); }, "pri")));
}
function showImport() {
  const t = h("textarea", { rows: 4, "aria-label": "Save code", placeholder: "Paste your save code here" });
  modal("import", h("h1", { text: "Load a save code" }), t, h("div", { class: "btns" }, btn("Back", () => (S.phase === "pick" ? showStart() : showMenu())), btn("Load game", () => { const s = dec(t.value); if (!s) return toast("That code did not work. Copy the whole code and try again.", true); load(s); save(); }, "pri")));
}
function showMenu() {
  const code = h("textarea", { rows: 3, readonly: true, "aria-label": "Save code" }); code.value = enc(S);
  modal("menu", h("h1", { text: "Menu" }), card("Saving", note(cloud ? "Saved after every move, on this device and to your Claude account." : "Saved after every move on this device. To play on another one, copy this code and load it there."), code, h("div", { class: "btns" }, btn("Copy save code", () => { navigator.clipboard?.writeText(code.value).then(() => toast("Save code copied."), () => { code.focus(); code.select(); toast("Copy the selected code."); }); }), btn("Load a code", showImport))),
    h("div", { class: "btns" }, btn("Sound: " + (ui.sound ? "on" : "off"), () => { ui.sound = !ui.sound; store("vastra2:sound", ui.sound ? "1" : "0"); showMenu(); }), btn("Help", showHelp)),
    btn("Start a new story", () => modal("confirm", h("h1", { text: "Start a new story?" }), h("p", { text: "This closes " + S.name + " for good. It cannot be undone." }), h("div", { class: "btns" }, btn("Keep playing", closeModal), btn("Start new", restart, "pri")))), btn("Back to the game", closeModal, "pri"));
}
function restart() { S = Game.setup((Math.random() * 2 ** 31) | 0); store(SAVE, null); ui.open = null; World.select(null); refresh(); pick.step = 1; showStart(); }
function showMe() {
  const { s, d } = view, v = s.st.vals, word = (n, a, b, c) => (n >= 4 ? a : n <= -2 ? c : b);
  modal("me", h("div", { class: "maker" }, pic("me"), h("div", { style: "display:grid;gap:4px" }, h("h1", { text: s.me.name }), h("span", { text: Game.BGS[s.me.bg].n + ", now " + d.rank.toLowerCase() + " at " + s.name }))),
    card("What the market says about you", row("With people", word(v.kind, "Generous", "Fair", "Hard")), row("With the truth", word(v.honest, "Straight as thread", "Mostly honest", "Watch the scales")), row("With risk", word(v.bold, "Fearless", "Careful", "Timid"))),
    card("Your story", d.st.list.map((c, i) => row(i + 1 + ". " + (i <= d.st.n - 1 || c.done ? c.t : "Not yet told"), c.done ? "Done" : i === d.st.n - 1 ? "Now" : "", c.done ? "pos" : null))),
    card("Reputation ladder", d.ranks.map((x) => row(x.n, x.sales ? rsc(x.sales) + " a month, " + x.terr + (x.terr > 1 ? " cities" : " city") : "where everyone starts", x.n === d.rank ? "pos" : null))), btn("Back to the game", closeModal, "pri"));
}
function showOver(v) {
  const { s, d } = v, hs = s.hist, e = Story.ending(s);
  modal("over", h("h1", { text: e.t }), e.p.map((t) => h("p", { style: "margin:0;font-size:18px", text: t })), card("Three years in numbers", row("Known in the market as", d.rank), row("Chapters finished", s.st.ch + " of 9"), row("Best month's sales", rsc(d.peak)), row("Cities outside Surat", d.terrCount), row("Income tax paid", rs(s.taxPaid)), row("Management score", d.mgmt + " / 100"), row("Net worth", rsc(d.nw), "tot")),
    hs.length ? card("Your monthly sales", chart((g, w, hh) => plot(g, w, hh, { labels: hs.map((x) => MON[x.m % 12]), bars: [{ data: hs.map((x) => x.rev), color: "#b0193f" }], fmt: rsShort }))) : null, s.bust ? null : btn("Keep trading", () => { closeModal(); act({ t: "goon" }); }, "pri"), btn("Start a new story", restart, s.bust ? "pri" : ""));
}

// ── go ──
$("helpBtn").onclick = showHelp; $("menuBtn").onclick = showMenu; $("meBtn").onclick = showMe; $("ticker").onclick = () => openDept(ui.open === "trends" ? null : "trends"); $("panelClose").onclick = () => openDept(null);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (ui.modal) { if (!["pick", "over", "report"].includes(ui.modal) && S.phase !== "pick") closeModal(); } else if (ui.open) openDept(null); }
  if (e.key.toLowerCase() === "e" && !$("nearBtn").hidden && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) $("nearBtn").click();
  if (e.key === "Tab" && (ui.modal || !$("talk").hidden)) { const f = [...$(ui.modal ? "modalCard" : "talk").querySelectorAll("button:not(:disabled),input:not([hidden]),textarea,summary")], a = document.activeElement; if (!f.length) return; if (!f.includes(a) || (e.shiftKey ? a === f[0] : a === f[f.length - 1])) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
});
let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (view) renderDock(); }, 60); });
S = Game.setup((Math.random() * 2 ** 31) | 0);
World.init($("scene"), { depts: DEPTS, cast: Story.CAST, open: (id) => view && openDept(id), near, ground: () => ui.open && openDept(null), busy: () => ui.busy || !!ui.modal, relayout: (fonts) => { layout(); if (fonts && view) World.update(view); } });
document.body.classList.toggle("flat", !World.ok);
function boot(kept) { // kept = the game in progress when the page itself was updated
  refresh(); if (kept && good(kept.s)) load(kept.s); else showStart(); linkCloud();
}
window.claude?.hot?.snapshot?.(() => (S.phase === "pick" ? {} : { s: S }));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
