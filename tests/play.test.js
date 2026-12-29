// Plays every business for 36 months with three kinds of player and checks nothing breaks or gets stuck.
const G = require("../game/logic.js"), Story = require("../game/story.js"), a = require("node:assert");
const BG = ["weaver", "grad", "sales", "home"];
function run(mode, style, scheme, seed, months = 36) {
  let s = G.setup(seed), fails = {};
  const act = (x) => { const e = G.check(s, x); if (e) { fails[x.t] = e; return false; } s = G.apply(s, x); return true; };
  a.ok(act({ t: "start", mode, name: "Test", me: { name: "Asha", bg: BG[Math.abs(seed) % 4], look: {} }, scheme }));
  const ok = style !== "lazy", good = style === "good"; let scenes = 0;
  const talk = () => { let n = 0; while (s.st.q.length) { a.ok(++n < 12, "scene loop"); const sc = Story.scene(s); scenes++; for (const [w, t] of sc.lines) { a.ok(Story.CAST[w]); a.ok(!/[{}]|undefined|NaN/.test(t), t); } const last = sc.choices ? sc.choices.length - 1 : 0; if (!act({ t: "scene", o: good ? 0 : last })) a.ok(act({ t: "scene", o: last }), sc.id + " has no free way out"); } };
  while (s.phase === "play" && s.m < months) {
    talk();
    let { c, d } = G.view(s); a.ok(Number.isFinite(d.nw) && Number.isFinite(s.cash), "NaN");
    const f = good ? d.trend.reduce((b, x, k) => (x.v > d.trend[b].v ? k : b), 0) : 0;
    if (ok) { if (s.pending.length) act({ t: "fileGST" }); if (s.itr) act({ t: "itr", o: d.itr.best }); if (d.est.dueNow && d.est.need) act({ t: "adv", amt: d.est.need }); if (s.arrears) { act({ t: "reg", k: "pf" }); act({ t: "reg", k: "esi" }); } }
    if (ok && s.tickets >= 3) act({ t: "resolve" });
    for (const it of [...s.inbox]) act({ t: "decide", id: it.id, o: ok ? 0 : it.opts.length - 1 });
    if (good && s.m === 0) { for (let ch = 0; ch < 3; ch++) act({ t: "mkt", ch, amt: c.mktEff[ch] >= 1 ? c.mktScale : 0 }); act({ t: "cr", k: "service", v: 1 }); act({ t: "hire", role: "acct" }); if (c.mfg) { act({ t: "protect", v: 1 }); act({ t: "qc", v: 1 }); } else act({ t: "upi" }); }
    if (style === "ok") { const g = d.st.goals.find((x) => !x.done && x.d === "marketing"); if (g) act({ t: "mkt", ch: c.mktEff.indexOf(Math.max(...c.mktEff)), amt: c.mktScale }); if (s.m === 1) act({ t: "hire", role: "sales" }); if (d.st.goals.some((x) => !x.done && x.d === "logistics")) { act({ t: "eway", v: 1 }); if (s.cash > 4 * c.terrCost) act({ t: "enter", id: "ahd" }); } }
    if (good && s.last) {
      if (s.scheme === "comp" && s.st.ch >= 5) act({ t: "scheme", v: "reg" });
      if (s.einvNeed) act({ t: "einv" });
      const nt = d.terr.find((t) => !t.on && !(t.inter && s.scheme === "comp")); if (nt && s.cash > nt.cost * 3) act({ t: "enter", id: nt.id });
      const on = d.terrCount; if (on >= 1 || s.st.ch === 3) act({ t: "eway", v: 1 }); if (on >= 2 && s.logi < 1) act({ t: "logi", v: 1 }); if (on >= 3 && s.logi < 2 && d.terr.some((t) => t.on && !t.rules[0].ok)) act({ t: "logi", v: 2 });
      if (c.b2b && on >= 3 && s.credit < 2) act({ t: "credit", d: 2 });
      c.products.forEach((p, i) => { const l = s.last; if (l.lost[i] > l.dem[i] * 0.15) act({ t: "price", i, p: Math.round(s.price[i] * 1.04) }); else if (s.inv[i].q > l.dem[i] * 0.6 && s.price[i] > p.price * 0.95) act({ t: "price", i, p: Math.round(s.price[i] * 0.97) }); });
      if (s.cash < d.fixedCosts * 2 && d.loanLimit > s.loan) act({ t: "borrow", amt: Math.min(d.loanLimit - s.loan, 500000) });
      if (s.last.reach < 95) act({ t: "hire", role: c.mfg ? "sales" : s.m % 2 ? "sales" : "ops" });
      if (s.m % 6 === 0) { if (c.mfg && s.cash > 1500000) { act({ t: "loom" }); act({ t: "hire", role: "ops" }); } else if (!c.mfg && s.cash > d.storeUpCost * 3) { act({ t: "store" }); act({ t: "hire", role: "ops" }); } }
    }
    const sup = ok ? 1 : 0;
    if (c.mfg) { const q = Math.round(d.cap * 0.2 - s.yarn.q); if (q > 0) act({ t: "buy", i: 0, q, sup, f }); for (const i of [1, 0, 2]) { const w = Math.round((s.last ? s.last.dem[i] : c.products[i].dem * 0.6) * 1.1 - s.inv[i].q), q2 = Math.min(w, G.view(s).d.make[i]); if (q2 > 0) act({ t: "produce", i, q: q2 }); } }
    else c.products.forEach((p, i) => { const q = Math.round((s.last ? s.last.dem[i] : p.dem * 0.7) * 1.15 - s.inv[i].q); if (q > 0) act({ t: "buy", i, q, sup, f }); });
    talk();
    a.ok(act({ t: "next" }), "month will not close: " + fails.next);
  }
  const v = G.view(s), e = Story.ending(s); a.ok(e.p.every((t) => !/[{}]/.test(t)));
  return { s, line: [mode, style, scheme, s.bust ? "BUST m" + s.m : "ok", v.d.rank, "nw", Math.round(v.d.nw / 1e5) + "L", "peak", Math.round(s.peak / 1e5) + "L", "terr", v.d.terrCount, "mgmt", v.d.mgmt, "ch", s.st.ch, "scenes", scenes, "tax", Math.round(s.taxPaid / 1e5) + "L", s.rescued ? "rescued" : "", "vals", JSON.stringify(s.st.vals), e.t].join(" ") };
}
for (const m of ["retailer", "wholesaler", "manufacturer"]) for (const [st, sc] of [["good", "reg"], ["good", "comp"], ["ok", "reg"], ["lazy", "reg"]]) console.log(run(m, st, sc, 7).line);
// Overdrawn players can always answer for free and end the month.
for (const id of Object.keys(Story.S)) { let s = G.apply(G.setup(3), { t: "start", mode: "retailer", name: "T", me: { name: "A", bg: "home" }, scheme: "reg" }); s.st.q = [id]; s.cash = -5000; const sc = Story.scene(s), o = sc.choices ? sc.choices.length - 1 : 0; a.equal(G.check(s, { t: "scene", o }), null, id); a.ok(!sc.choices || !sc.choices[o].cost, id); for (const it of s.inbox) a.ok(it.opts.some((_, k) => !G.check({ ...s, st: { ...s.st, q: [] } }, { t: "decide", id: it.id, o: k }))); }
let done = {}, bust = {};
for (const m of ["retailer", "wholesaler", "manufacturer"]) for (const st of ["good", "ok"]) { const r = []; for (let k = 1; k <= 25; k++) { const x = run(m, st, "reg", k * 991); r.push(x.s.st.ch); if (x.s.bust) bust[m + st] = (bust[m + st] || 0) + 1; } done[m + " " + st] = r.sort((x, y) => x - y).join(","); }
console.log(done, "busts", bust);
module.exports = { run };
