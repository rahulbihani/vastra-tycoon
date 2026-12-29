// Paste into the browser console on the running game: plays 36 months through the real screens.
window.runBot = async (mode, scheme = "reg", monkey = 3) => {
  const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => real(f, (ms || 0) / 12, ...a);
  const out = { mode, errs: [], bad: [], scenes: 0, months: 0 }, wait = (ms) => new Promise((r) => setTimeout(r, ms)), rnd = (n) => Math.floor(Math.random() * n);
  const onErr = (e) => out.errs.push((e.message || e.reason) + " " + (e.filename || "").split("/").pop() + ":" + (e.lineno || "")); addEventListener("error", onErr); addEventListener("unhandledrejection", onErr);
  const vis = (r) => [...r.querySelectorAll("button")].filter((b) => b.offsetParent && !b.disabled), check = (where, el) => { const t = el.innerText; if (/undefined|NaN|\[object|Infinity|null/.test(t)) out.bad.push(where + ": " + t.match(/.{0,30}(undefined|NaN|\[object|Infinity|null).{0,20}/)[0]); for (const e of el.querySelectorAll("*")) if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).overflowX === "visible" && getComputedStyle(e).display !== "inline") { out.wide = out.wide || {}; out.wide[where + "|" + (e.className || e.tagName)] = e.textContent.slice(0, 40); } };
  const settle = async () => { for (let k = 0; k < 90; k++) {
    if (!$("talk").hidden) { check("talk", $("talk")); const b = vis($("talk")).filter((x) => x.textContent !== "Skip"); if (b.length) { if ($("talk").querySelector(".opts")) out.scenes++; b[$("talk").querySelector(".opts") ? rnd(b.length) : b.length - 1].click(); } await wait(60); continue; }
    if (ui.modal === "report") { check("report", $("modalCard")); vis($("modalCard")).pop().click(); await wait(60); continue; }
    if (ui.modal === "over") { check("over", $("modalCard")); return; }
    if (ui.modal) closeModal(); if (!ui.busy) { await wait(20); if (!ui.busy && !ui.modal && $("talk").hidden) return; } await wait(60); } out.errs.push("stuck: " + ui.modal + " busy " + ui.busy + " talk " + $("talk").innerText.slice(0, 90)); };
  S = Game.setup(rnd(1e9)); closeModal(); act({ t: "start", mode, name: "A very long shop name Surat", me: { name: "Zoë 'O <b>", bg: "home", look: { style: rnd(4), extra: rnd(5) } }, scheme }); await settle();
  while (view.phase === "play" && out.months < 37) {
    const { s, c, d } = view, tryA = (a) => { if (!Game.check(S, a)) act(a); };
    tryA({ t: "fileGST" }); if (d.itr && Math.random() < 0.7) tryA({ t: "itr", o: d.itr.best }); if (d.est.dueNow && d.est.need) tryA({ t: "adv", amt: d.est.need });
    if (s.m === 0) { tryA({ t: "mkt", ch: c.mktEff.indexOf(Math.max(...c.mktEff)), amt: c.mktScale }); tryA({ t: "auto", v: 1, sup: 1 }); } if (s.m === 1) { tryA({ t: "hire", role: "sales" }); tryA({ t: "cr", k: "service", v: 1 }); } if (s.last && s.last.reach < 95) tryA({ t: "hire", role: s.m % 2 && !c.mfg ? "ops" : "sales" }); if (s.arrears) { tryA({ t: "reg", k: "esi" }); tryA({ t: "reg", k: "pf" }); } if (s.brand < 50 && s.m > 6) tryA({ t: "mkt", ch: c.mktEff.indexOf(Math.max(...c.mktEff)), amt: c.mktScale * 2 }); if (s.st.ch >= 5) tryA({ t: "scheme", v: "reg" }); if (s.st.ch >= 3) { tryA({ t: "eway", v: 1 }); if (s.cash > c.terrCost * 5) { const t = d.terr.find((x) => !x.on); if (t) tryA({ t: "enter", id: t.id }); tryA({ t: "logi", v: 2 }); } }
    if (c.mfg) { tryA({ t: "buy", i: 0, q: Math.max(1, Math.round(d.cap * 0.2 - s.yarn.q)), sup: 1, f: 0 }); [1, 0, 2].forEach((i) => tryA({ t: "produce", i, q: Math.min(view.d.make[i], Math.round((s.last ? s.last.dem[i] : c.products[i].dem * 0.6) - s.inv[i].q)) })); } else c.products.forEach((p, i) => tryA({ t: "buy", i, q: Math.round((s.last ? s.last.dem[i] : p.dem * 0.7) * 1.1 - s.inv[i].q), sup: 1, f: rnd(6) }));
    await settle();
    for (const id of DEPTS.map((x) => x.id)) { openDept(id); if (ui.open !== id) out.errs.push("did not open " + id); check(id, $("panelBody")); }
    for (let k = 0; k < monkey; k++) { openDept(DEPTS[rnd(12)].id); const b = vis($("panelBody")).filter((x) => !/Let one go|composition|Reply/.test(x.textContent)); if (b.length) b[rnd(b.length)].click(); await wait(5); if (ui.modal) closeModal(); if (ui.busy) await settle(); }
    showHelp(); check("help", $("modalCard")); closeModal(); showMe(); check("me", $("modalCard")); closeModal(); showMenu(); check("menu", $("modalCard")); closeModal();
    await wait(700); await settle(); const m = S.m; $("nextBtn").click(); await wait(5); if (ui.modal === "confirm") { check("confirm", $("modalCard")); vis($("modalCard")).pop().click(); } await wait(950); await settle(); if (S.m === m) { out.errs.push("month did not close " + m); break; } out.months++; window.botNow = out;
  }
  window.setTimeout = real; removeEventListener("error", onErr); removeEventListener("unhandledrejection", onErr);
  Object.assign(out, { bust: S.bust, ch: S.st.ch, terr: view.d.terrCount, nw: view.d.nw, taxPaid: S.taxPaid, end: $("modalCard").querySelector("h1")?.textContent, code: !!dec(enc(S)), saved: !!readSave() }); return out;
};
