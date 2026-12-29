const G = require("../game/logic.js"), Tax = require("../game/tax.js"), a = require("node:assert");
const start = (mode, scheme = "reg") => { let s = G.apply(G.setup(5), { t: "start", mode, name: "T", me: { name: "Asha", bg: "sales", look: {} }, scheme }); s.st.q = []; s.st.ch = 99; s.inbox = []; s.fx = { cost: [1, 0], mkt: [1, 0], boost: [1, 0], cap: [1, 0] }; return s; };
const go = (s, x) => { const e = G.check(s, x); if (e) throw new Error(x.t + ": " + e); s = G.apply(s, x); s.st.q = []; return s; };
// purchase credit and sales tax
let s = start("retailer"); s = go(s, { t: "buy", i: 0, q: 100, sup: 1, f: 0 });
a.equal(s.itc, Math.round(s.inv[0].c * 100 * 0.05));
let c0 = s.inv[0].c; s = go(s, { t: "next" }); let p = s.pending[0], l = s.last;
a.equal(p.out, Math.round(l.sold[0] * s.price[0] * 0.05)); a.equal(p.fee, 0);
// one month late: 3B 10 days, GSTR-1 19 days, plus interest on net tax
const net = Math.max(0, p.out - s.itc); s.inbox = []; s = go(s, { t: "next" });
a.equal(s.pending[0].fee, Math.round(500 + 950 + net * 0.18 * 10 / 365)); a.equal(s.last.exp["GST late fees"], s.pending[0].fee);
// two pending returns block e-way bills
s.eway = true; a.ok(G.view(s).d.ewayBlocked);
const cash = s.cash, due = G.view(s).d.gst; s = go(s, { t: "fileGST" }); a.equal(s.cash, cash - due.pay); a.ok(!G.view(s).d.ewayBlocked);
// 18% only on dear garments
s = start("retailer"); let v = G.view(s); a.deepEqual(v.d.outRate, [0.05, 0.05, 0.05, 0.18]); s = go(s, { t: "price", i: 3, p: 2500 }); a.equal(G.view(s).d.outRate[3], 0.05); s = go(s, { t: "price", i: 0, p: 3000 }); a.equal(G.view(s).d.outRate[0], 0.05);
// composition: no credit, GST is a cost, 1% a quarter, no other states
s = start("retailer", "comp"); s = go(s, { t: "buy", i: 0, q: 100, sup: 1, f: 0 }); a.equal(s.itc, 0); const base = G.view(s).d.buy[1].unit[0][0]; a.ok(Math.abs(s.inv[0].c - base * 1.05) < 0.02);
s.compliance = 100; s.cash = 5e6; a.match(G.check(s, { t: "enter", id: "mum" }), /Composition/); a.equal(G.check(s, { t: "enter", id: "ahd" }), null);
let rev = 0; for (let i = 0; i < 3; i++) { s.inbox = []; s = go(s, { t: "next" }); rev += s.last.rev; a.equal(s.pending.length, i === 2 ? 1 : 0); } a.equal(s.pending[0].out, Math.round(rev * 0.01));
s = go(s, { t: "fileGST" }); a.match(G.check(s, { t: "scheme", v: "reg" }) || "", /^$/); s = go(s, { t: "scheme", v: "reg" }); a.match(G.check(s, { t: "scheme", v: "comp" }), /April/);
// crossing 1.5 crore throws you out
s = start("wholesaler", "comp"); s.fy.rev = 1.49e7; for (let i = 0; i < 3; i++) s = go(s, { t: "buy", i, q: 900, sup: 1, f: 0 }); s = go(s, { t: "next" }); a.equal(s.scheme, "reg"); a.ok(s.itc >= 0);
// year end: drawings added back, return compares both, paying settles it
s = start("wholesaler"); s.m = 11; s.fy = { rev: 1.8e7, profit: 25e5, add: 3e5, cash: 0 }; s.adv = 100000; s.advLog = [0, 0, 0, 0]; s.staff.acct = 0; s = go(s, { t: "next" });
const r = G.view(s).d.itr; a.equal(r.profit, 28e5 + s.last.profit + 30000); a.equal(r.pres.income, Math.round(r.turnover * 0.06 / 10) * 10); a.equal(r.best, "pres"); a.equal(r.adv, 100000);
let k = s.cash, pay = r.pres.pay; s = go(s, { t: "itr", o: "pres" }); a.equal(s.cash, k - pay); a.equal(s.itr, null);
// staff laws
s = start("wholesaler"); s.staff.ops = 11; s = go(s, { t: "next" }); a.ok(s.arrears > 0); s.cash = 1e6; s = go(s, { t: "reg", k: "esi" }); a.equal(s.arrears, 0); s.inbox = []; s = go(s, { t: "next" }); a.ok(s.last.exp.ESI > 0);
// a fine is added back to taxable profit once, not twice
s = start("wholesaler"); s.inbox = [{ id: 9, dept: "tax", title: "", body: "", opts: [{ l: "x", risk: { p: 1, pen: 50000, msg: "caught" } }] }]; s = go(s, { t: "decide", id: 9, o: 0 }); s = go(s, { t: "next" }); a.equal(s.last.exp.Penalties, 50000); a.equal(s.fy.add, 50000 + 30000);
// arrears can be cleared even after the team shrinks
s = start("wholesaler"); s.arrears = 5000; s.reg.esi = false; s.staff = { ops: 1, sales: 1, acct: 0, cr: 0 }; s = go(s, { t: "reg", k: "esi" }); a.equal(s.arrears, 0);
// after month 36 you may trade on
s = start("retailer"); s.m = 35; s = go(s, { t: "next" }); a.equal(s.phase, "over"); a.ok(s.itr); s = go(s, { t: "goon" }); s = go(s, { t: "next" }); a.equal(s.phase, "play");
a.ok(G.check({ phase: "pick" }, { t: "start", mode: "retailer", scheme: "reg", me: { name: " ", bg: "home" } }));
console.log("in-game tax tests pass");
