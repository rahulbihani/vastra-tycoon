/* The business rules. Pure and repeatable: chance comes from s.seed, advanced inside act().
   Tax arithmetic is in tax.js; chapters and scenes are in story.js. */
const Game = (() => {
  const T = typeof Tax !== "undefined" ? Tax : require("./tax.js");
  const St = () => (typeof Story !== "undefined" ? Story : require("./story.js"));
const TOTAL_MONTHS = 36;
const R = Math.round;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const MONTHS = ["April", "May", "June", "July", "August", "September", "October", "November", "December", "January", "February", "March"];
// Retail demand by month, April first. B2B modes see it one or two months early.
const SEASON = [1.05, 1.05, 0.85, 0.8, 0.9, 1.0, 1.3, 1.25, 1.1, 1.1, 1.1, 0.95];
const SEASON_NOTE = [
  "Akshaya Tritiya and summer weddings", "Summer wedding season", "Slow summer month", "Monsoon lull",
  "Rakhi and early festive buying", "Navratri stocking", "Navratri and Diwali peak", "Diwali and wedding rush",
  "Winter weddings", "Uttarayan and wedding season", "Wedding season", "Holi and year-end closing",
];
const ROLES = ["ops", "sales", "acct", "cr"];
const RANKS = [
  { n: "Beginner", x: 0 }, { n: "Trader", x: 1.5 }, { n: "Vyapari", x: 3 }, { n: "Seth", x: 4 }, { n: "Textile Tycoon", x: 7 },
];
const SUP = [
  { n: "Small unregistered supplier", tag: "Unregistered small supplier. Cheapest, cash only, no GST bill, so no input credit.", pm: 0.88, q: 0.75, gst: false, credit: 0 },
  { n: "Registered trader", tag: "Fair price, 30-day credit, proper GST invoice.", pm: 1, q: 1, gst: true, credit: 1 },
  { n: "Premium mill", tag: "Best quality, 60-day credit, proper GST invoice.", pm: 1.1, q: 1.2, gst: true, credit: 2 },
];
const QC = [0.92, 1, 1.08];
const BAD = [0, 0.012, 0.035];
const RET = [0.003, 0.01, 0.025];
const FABRICS = ["Cotton", "Georgette", "Silk blend", "Linen", "Rayon", "Polyester"];
// How each fabric's demand moves through the year, April first.
const FAB_SEASON = [
  [1.15, 1.2, 1.15, 1.0, 0.95, 0.95, 0.9, 0.9, 0.85, 0.9, 0.95, 1.05],
  [1.0, 0.95, 0.9, 0.9, 1.0, 1.1, 1.2, 1.15, 1.05, 1.0, 1.0, 0.95],
  [1.05, 1.05, 0.85, 0.8, 0.9, 1.05, 1.2, 1.25, 1.2, 1.15, 1.15, 0.95],
  [1.15, 1.2, 1.1, 0.95, 0.9, 0.9, 0.9, 0.85, 0.85, 0.9, 1.0, 1.1],
  [1.0, 1.0, 1.05, 1.1, 1.1, 1.05, 1.0, 0.95, 0.9, 0.9, 0.95, 1.0],
  [0.95, 0.95, 1.05, 1.15, 1.1, 1.0, 1.0, 1.0, 1.0, 0.95, 0.95, 0.95],
];
// Markets outside Surat. tier = how far (which logistics partner delivers on time),
// size = extra buyers as a share of the home market, fr = freight as a share of sales.
const TERR = [
  { id: "ahd", n: "Ahmedabad", st: "Gujarat", inter: false, tier: 1, size: 0.22, credit: 1, fab: 0, comp: 0, cost: 1, fr: 0.02 },
  { id: "mum", n: "Mumbai", st: "Maharashtra", inter: true, tier: 2, size: 0.38, credit: 1, fab: 1, comp: 60, cost: 1.6, fr: 0.035 },
  { id: "jai", n: "Jaipur", st: "Rajasthan", inter: true, tier: 2, size: 0.26, credit: 2, fab: 4, comp: 50, cost: 1.3, fr: 0.04 },
  { id: "del", n: "Delhi", st: "Delhi", inter: true, tier: 3, size: 0.42, credit: 1, fab: 5, comp: 70, cost: 2.2, fr: 0.05 },
  { id: "kol", n: "Kolkata", st: "West Bengal", inter: true, tier: 3, size: 0.32, credit: 2, fab: 3, comp: 60, cost: 2, fr: 0.06 },
  { id: "che", n: "Chennai", st: "Tamil Nadu", inter: true, tier: 3, size: 0.3, credit: 1, fab: 2, comp: 65, cost: 2, fr: 0.06 },
];
const TERR_NEED = [0, 1, 2, 4, 6];

const MODES = {
  retailer: {
    label: "Retailer", place: "A showroom on Ring Road, Surat", diff: "Easiest start",
    blurb: "Buy from wholesalers, sell to families walking in. Cash sales, small numbers, quick feedback.",
    cash: 600000, loan: 200000, rent: 30000, living: 20000, lead: 0, elast: 2.0, b2b: false, mfg: false,
    salesCap: 200000, opsCap: 260, store: 700, storeUp: 120000, storeName: "showroom",
    wage: { ops: 11000, sales: 13000, acct: 18000, cr: 14000 }, staff: { ops: 1, sales: 1, acct: 0, cr: 0 },
    roleName: { ops: "Store helper", sales: "Salesperson", acct: "Accountant", cr: "Customer care" },
    mktScale: 10000, mktEff: [1.0, 1.2, 0.3], mktName: ["Hoardings & pamphlets", "Instagram & WhatsApp", "Exhibition stall"],
    onlineCost: 25000, onlineName: "List on online marketplaces", analyticsCost: [15000, 60000], ticketCost: 400, ticketUnit: 25, terrCost: 20000, logiCost: [0, 6000, 15000], ewayCost: 2500, goals: [400000, 700000, 1100000, 1600000],
    logiName: ["Local delivery", "Courier partner", "Pan-India courier"],
    serviceCost: [0, 5000, 14000], protectCost: [0, 2500, 6000], trainCost: [0, 4000, 12000], oppCost: 15000, oppBrand: 7,
    oppText: "A Surat fashion creator offers a reel shot inside your showroom.",
    products: [
      { n: "Sarees", u: "pc", cost: 600, price: 1100, dem: 140, sx: 1.3 },
      { n: "Kurtis", u: "pc", garment: true, cost: 350, price: 700, dem: 220, sx: 1 },
      { n: "Men's Shirts", u: "pc", garment: true, cost: 400, price: 800, dem: 170, sx: 0.8 },
      { n: "Festive Lehengas", u: "pc", garment: true, cost: 2400, price: 4200, dem: 9, sx: 1.6 },
    ],
  },
  wholesaler: {
    label: "Wholesaler", place: "A godown in the Surat Textile Market", diff: "Medium",
    blurb: "Buy lots from mills, supply retailers across India on credit. Thin margins, big volumes, collections matter.",
    cash: 1800000, loan: 800000, rent: 60000, living: 30000, lead: 1, elast: 3.8, b2b: true, mfg: false,
    salesCap: 900000, opsCap: 3200, store: 9000, storeUp: 300000, storeName: "godown",
    wage: { ops: 12000, sales: 16000, acct: 20000, cr: 15000 }, staff: { ops: 2, sales: 2, acct: 0, cr: 0 },
    roleName: { ops: "Godown helper", sales: "Sales agent", acct: "Accountant", cr: "Account manager" },
    mktScale: 25000, mktEff: [0.6, 0.8, 1.3], mktName: ["Agent network", "B2B portals", "Trade fairs"],
    onlineCost: 60000, onlineName: "Open a B2B portal storefront", analyticsCost: [30000, 120000], ticketCost: 1500, ticketUnit: 400, terrCost: 60000, logiCost: [0, 18000, 45000], ewayCost: 6000, goals: [1600000, 2600000, 4000000, 5800000],
    logiName: ["Local tempo", "Regional transporter", "National logistics"],
    serviceCost: [0, 10000, 28000], protectCost: [0, 6000, 14000], trainCost: [0, 8000, 22000], oppCost: 60000, oppBrand: 9,
    oppText: "A stall is open at the Surat textile expo next month.",
    products: [
      { n: "Saree Lots", u: "pc", cost: 450, price: 590, dem: 1300, sx: 1.3 },
      { n: "Dress Material", u: "set", cost: 220, price: 295, dem: 2200, sx: 1 },
      { n: "Shirting", u: "m", cost: 140, price: 188, dem: 3400, sx: 0.8 },
    ],
  },
  manufacturer: {
    label: "Manufacturer", place: "A weaving unit in Sachin GIDC, Surat", diff: "Hardest",
    blurb: "Buy yarn, run looms, sell fabric to wholesalers. Capacity, workers and quality decide everything.",
    cash: 1800000, loan: 1500000, rent: 60000, living: 30000, lead: 2, elast: 3.2, b2b: true, mfg: true,
    salesCap: 900000, opsCap: 0, store: 30000, storeUp: 400000, storeName: "finished goods store",
    wage: { ops: 14000, sales: 18000, acct: 22000, cr: 16000 }, staff: { ops: 8, sales: 2, acct: 0, cr: 0 },
    roleName: { ops: "Loom worker", sales: "Sales agent", acct: "Accountant", cr: "Account manager" },
    mktScale: 40000, mktEff: [0.4, 0.6, 1.5], mktName: ["Broker network", "B2B portals", "Trade fairs"],
    onlineCost: 80000, onlineName: "Open a B2B portal storefront", analyticsCost: [40000, 150000], ticketCost: 4000, ticketUnit: 2500, terrCost: 80000, logiCost: [0, 22000, 55000], ewayCost: 8000, goals: [2000000, 2800000, 3600000, 4400000],
    logiName: ["Local tempo", "Regional transporter", "National logistics"],
    serviceCost: [0, 12000, 32000], protectCost: [0, 15000, 35000], trainCost: [0, 12000, 30000], oppCost: 90000, oppBrand: 9,
    oppText: "A stall is open at the Surat textile expo next month.",
    looms: 8, loomCost: 300000, loomCap: 2800, yarnPrice: 240, qcCost: [0, 8000, 20000],
    products: [
      { n: "Grey Fabric", u: "m", yarn: 0.18, conv: 15, cap: 1, cost: 60, price: 90, dem: 20000, sx: 0.8 },
      { n: "Dyed Fabric", u: "m", yarn: 0.2, conv: 30, cap: 1.5, cost: 80, price: 135, dem: 11000, sx: 1 },
      { n: "Printed Sarees", u: "pc", yarn: 0.72, conv: 110, cap: 5, cost: 290, price: 450, dem: 2800, sx: 1.3 },
    ],
  },
};

// ── helpers ────────────────────────────────────────────────────────────────

function rnd(s) {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function inr(n) {
  n = R(n);
  let s = String(Math.abs(n));
  if (s.length > 3) s = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + s.slice(-3);
  return (n < 0 ? "-" : "") + "₹" + s;
}
const fx = (s, k) => (s.fx[k][1] > 0 ? s.fx[k][0] : 1);
const prodv = (s) => 0.6 + (0.4 * s.morale) / 100 + (0.2 * s.skill) / 100;
const staffTotal = (s) => ROLES.reduce((a, r) => a + s.staff[r], 0);
function wageBill(s, c) {
  let t = 0;
  for (const r of ROLES) t += s.staff[r] * c.wage[r];
  return R(t * [0.85, 1, 1.2][s.sal]);
}
const rentOf = (s, c) => R(c.rent * (1 + 0.35 * s.storeLvl));
const storeCap = (s, c) => R(c.store * (1 + 0.5 * s.storeLvl));
const storeUsed = (s) => s.inv.reduce((a, i) => a + i.q, 0);
const storeUpCost = (s, c) => R(c.storeUp * (1 + 0.5 * s.storeLvl));
const capTotal = (s, c) => (c.mfg ? Math.floor(Math.min(s.looms, s.staff.ops) * c.loomCap * prodv(s) * fx(s, "cap")) : 0);
const fabCost = (s, f) => 1 + 0.12 * (s.trend[f] - 1);
const unitCost = (s, c, i, sup, f) => R((c.mfg ? c.yarnPrice : c.products[i].cost) * SUP[sup].pm * fx(s, "cost") * fabCost(s, f));
const oneHot = (f) => FABRICS.map((_, k) => (k === f ? 1 : 0));
const mixOf = (s, i) => (s.inv[i].q > 0 ? s.inv[i].fb : oneHot(s.fab[MODES[s.mode].mfg ? 0 : i]));
const mixTrend = (s, i) => mixOf(s, i).reduce((a, w, f) => a + w * s.trend[f], 0);
const trendNow = (s, f, m) => R(clamp(s.fad[f] * FAB_SEASON[f][m % 12], 0.6, 1.6) * 100) / 100;
const baseSales = (c) => c.products.reduce((a, p) => a + p.dem * p.price, 0) * 0.5;
const terrCost = (c, t) => R(c.terrCost * t.cost);
const terrCount = (s) => TERR.filter((t) => s.terr[t.id]).length;
/** The rules of a territory, with whether the player meets each one right now. */
function terrRules(s, c, t) {
  return [
    { ok: s.logi + 1 >= t.tier, f: 0.55, t: t.tier === 1 ? "Any transporter delivers here on time" : t.tier === 2 ? "On-time delivery needs a regional partner or better" : "On-time delivery needs a national partner" },
    { ok: ewayOk(s), f: s.eway ? 0.35 : 1, t: s.eway && !ewayOk(s) ? "E-way bills are blocked: two GSTR-3B returns are pending" : "E-way bill on every consignment over ₹50,000" },
    { ok: s.compliance >= t.comp, f: 0.5, t: t.comp ? "Buyers want a GST compliance rating of " + t.comp + " or more, because their input credit depends on your filing" : "No minimum GST compliance rating" },
    c.b2b ? { ok: s.credit >= t.credit, f: 0.65, t: "Market norm: at least " + t.credit * 30 + "-day credit to buyers" } : { ok: s.returns >= 1, f: 0.65, t: "Distance selling: a Standard or Generous return policy" },
  ];
}
const terrFactor = (s, c, t) => terrRules(s, c, t).reduce((a, x) => a * (x.ok ? 1 : x.f), 1);
function initTrend(s) {
  for (let f = 0; f < FABRICS.length; f++) { s.fad[f] = 0.85 + 0.3 * rnd(s); s.tmom[f] = (rnd(s) - 0.5) * 0.1; s.trend[f] = trendNow(s, f, s.m); }
  s.thist = [s.trend.slice()];
}
const terrLive = (s) => TERR.filter((t) => s.terr[t.id] && !(t.inter && s.scheme === "comp"));
const ewayOk = (s) => s.eway && gstPending(s) < 2;
const gstPending = (s) => s.pending.filter((p) => !p.comp).length;
const yearTurn = (s) => Math.max(s.lastFy.rev, s.fy.rev);
/** Tax a buyer pays on one unit, by product and price. Composition dealers cannot charge GST. */
const rateOut = (s, c, i, price) => (s.scheme === "comp" ? 0 : T.gstRate(c.products[i], price));
const refPrice = (s, c, i) => R(c.products[i].price * fx(s, "mkt"));
function buyCost(s, c, a) {
  const unit = unitCost(s, c, c.mfg ? 0 : a.i, a.sup, a.f);
  const base = unit * a.q;
  const rate = SUP[a.sup].gst ? T.gstRate(c.mfg ? null : c.products[a.i], unit) : 0, gst = R(base * rate);
  return { unit, base, gst, rate, total: base + gst };
}
function demandFor(s, c, i) {
  const p = c.products[i], it = s.inv[i];
  const season = Math.pow(SEASON[(s.m + c.lead) % 12], p.sx);
  const priceF = clamp(Math.pow(refPrice(s, c, i) / s.price[i], c.elast), 0.02, 3);
  const qualF = 0.7 + 0.3 * (it.q > 0 ? it.ql : 1);
  return p.dem * season * (0.35 + (1.1 * s.brand) / 100) * priceF * qualF * (0.5 + (0.9 * s.sat) / 100) *
    (c.b2b ? [0.8, 1, 1.15][s.credit] : 1) * (s.online ? 1.2 : 1) * (s.loyalty ? 1.06 : 1) * [0.96, 1, 1.05][s.returns] *
    (1 + 0.15 * s.storeLvl) * (1 + 0.004 * s.m) * fx(s, "boost") * (0.4 + 0.6 * mixTrend(s, i)) *
    (s.scheme === "comp" ? (c.b2b ? 0.8 : 1.08) : 1) * (c.b2b && s.einvNeed && !s.einv ? 0.85 : 1);
}
function invValue(s) {
  let v = s.inv.reduce((a, i) => a + i.q * i.c, 0);
  if (s.yarn) v += s.yarn.q * s.yarn.c;
  return R(v);
}
const payTotal = (s) => s.payb[0] + s.payb[1] + s.payb[2];
const recvTotal = (s) => s.recv[0] + s.recv[1];
function gstDue(s) {
  const sum = (k, f) => s.pending.filter(f || (() => true)).reduce((a, p) => a + p[k], 0);
  const out = sum("out"), fee = sum("fee"), use = Math.min(s.itc, sum("out", (p) => !p.comp));
  return { out, fee, use, pay: out + fee - use };
}
/** Late fee and interest on every unfiled return at the close of month m. Returns what was added. */
function ageReturns(s, m) {
  let credit = s.itc, added = 0;
  for (const p of s.pending) {
    const late = m - p.m; // 1 = the month it was due in
    if (late < 1) continue;
    const days = 10 + 30 * (late - 1), use = p.comp ? 0 : Math.min(credit, p.out);
    credit -= use;
    p.int += T.interest(p.out - use, late === 1 ? 10 : 30);
    const fee = R(p.int + (p.comp ? 0 : T.lateFee(days, yearTurn(s), !p.out) + T.lateFee(days + 9, yearTurn(s), !p.out)));
    added += fee - p.fee; p.fee = fee;
    s.compliance = clamp(s.compliance - 8, 0, 100);
  }
  return added;
}
const sumv = (o) => o.pf + o.esi;
/** What the employer must add for staff this month, by law, whether or not the business has registered. */
function staffDues(s, c) {
  const n = staffTotal(s), k = [0.85, 1, 1.2][s.sal];
  let pf = 0, esi = 0;
  for (const r of ROLES) { const w = c.wage[r] * k; pf += s.staff[r] * Math.min(w, T.K.PF_CEIL) * T.K.PF_RATE; if (w <= T.K.ESI_CEIL) esi += s.staff[r] * w * T.K.ESI_RATE; }
  return { pf: s.reg.pf || n >= T.K.PF_AT ? R(pf) : 0, esi: s.reg.esi || n >= T.K.ESI_AT ? R(esi) : 0 };
}
const cashShare = (s, c) => (c.b2b ? 0 : s.upi ? 0.03 : 0.4);
/** Both ways to declare a year's income, for the closed year or the running one. */
function taxView(s, c, y) {
  return T.options({ turnover: y.rev, cash: y.rev ? y.cash / y.rev : cashShare(s, c), profit: y.profit + y.add, loss: s.lossCF, used: s.presUsed, locked: s.presLock > 0 });
}
const better = (o) => (o.pres.ok && o.pres.total <= o.books.total + (o.books.audit ? T.K.AUDIT_FEE : 0) ? "pres" : "books");
/** Estimate for the full running year from the months done so far. */
function taxEstimate(s, c) {
  const n = s.m % 12, k = n ? 12 / n : 0, y = { rev: s.fy.rev * k, profit: s.fy.profit * k, add: s.fy.add * k, cash: s.fy.cash * k };
  const o = taxView(s, c, y), pick = better(o), tax = o[pick].total;
  const slot = T.K.ADV_MONTH.findIndex((m) => m >= n), need = tax < 10000 ? 0 : pick === "pres" ? (slot === 3 ? tax : 0) : tax * T.K.ADV[slot];
  return { pick, tax, slot, dueNow: T.K.ADV_MONTH.includes(n), need: Math.max(0, Math.ceil((need - s.adv) / 100) * 100), o };
}
/** The return for a closed year: tax by each choice, interest, fee and what is left to pay. */
function itrView(s) {
  const y = s.itr; if (!y) return null;
  const out = {}, months = s.m - y.end; // April = 1
  for (const k of ["pres", "books"]) {
    const o = y.o[k], short = Math.max(0, o.total - y.adv), defer = T.deferment(o.total, y.log, k === "pres");
    const delay = o.total >= 10000 && y.adv < o.total * 0.9 ? R(short * 0.01 * months) : 0;
    const due = o.audit ? 7 : 5, fee = months > due ? (o.income > 500000 ? 5000 : 1000) : 0, audit = o.audit ? T.K.AUDIT_FEE : 0;
    out[k] = { ...o, defer, delay, fee, auditFee: audit, months: Math.max(0, due - months), late: months > due, pay: o.total + defer + delay + fee + audit - y.adv };
  }
  return { ...y, ...out, best: out.pres.ok && out.pres.pay <= out.books.pay ? "pres" : "books" };
}
function fileItr(s, k) {
  const v = itrView(s), o = v[k];
  s.cash -= o.pay;
  if (k === "books") { s.lossCF = o.late ? 0 : o.lossLeft; if (s.presUsed && v.pres.ok && o.income < v.pres.income) s.presLock = 6; }
  if (k === "pres") s.presUsed = true;
  s.compliance = clamp(s.compliance + (o.late ? -4 : 6), 0, 100);
  s.taxPaid += o.total; s.itr = null; s.flag.itr = (s.flag.itr || 0) + 1;
  return o;
}
const taxOwed = (s) => {
  const c = MODES[s.mode], v = itrView(s), o = taxView(s, c, s.fy);
  return R((v ? v[v.best].pay : 0) + (s.fy.rev ? o[better(o)].total : 0) - s.adv + s.arrears);
};
function netWorth(s) {
  const g = gstDue(s);
  return R(s.cash + invValue(s) + recvTotal(s) - s.recvBad[0] - s.recvBad[1] + s.fixed + s.itc - s.loan - payTotal(s) - g.out - g.fee - taxOwed(s));
}
function loanLimit(s) {
  if (s.compliance < 40) return s.loan;
  return Math.max(s.loan, R((s.eq0 * 1.2 + Math.max(0, netWorth(s) - s.eq0) * 0.5) / 50000) * 50000);
}
const creditLimit = (s) => R(Math.max(s.eq0, netWorth(s)) * 2.5);
const badRate = (s, d) => BAD[d] * (s.service >= 1 ? 0.8 : 1) * (s.staff.acct > 0 ? 0.7 : 1);
const rankOf = (s) => {
  const c = MODES[s.mode], n = terrLive(s).length;
  let k = 0;
  while (k < RANKS.length - 1 && s.peak >= c.goals[k] && n >= TERR_NEED[k + 1]) k++;
  return k;
};
function addStock(it, q, cost, ql, mix) {
  it.fb = it.fb.map((w, k) => R(((it.q * w + q * mix[k]) / (it.q + q)) * 1000) / 1000);
  it.c = R(((it.q * it.c + q * cost) / (it.q + q)) * 100) / 100;
  it.ql = R(((it.q * it.ql + q * ql) / (it.q + q)) * 1000) / 1000;
  it.q += q;
}
function fileGst(s) {
  const g = gstDue(s);
  s.itc -= g.use;
  s.cash -= g.pay;
  s.compliance = clamp(s.compliance + s.pending.reduce((a, p) => a + (p.fee ? 0 : p.comp ? 6 : 3), 0), 0, 100);
  s.flag.filed = (s.flag.filed || 0) + s.pending.length;
  s.pending = [];
  return g.pay;
}
/** A sale outside the monthly run (bulk enquiries). Counted in this month's books. */
function sellNow(s, c, i, q, price) {
  const it = s.inv[i];
  q = Math.min(q, it.q);
  if (q <= 0) return 0;
  const rev = q * price, gst = R(rev * rateOut(s, c, i, price));
  s.x.rev += rev; s.x.cogs += R(q * it.c); s.x.gst += gst; s.x.units += q;
  it.q -= q;
  if (c.b2b) { s.recv[1] += rev + gst; s.recvBad[1] += R((rev + gst) * badRate(s, 2) * (0.5 + rnd(s))); }
  else s.cash += rev + gst;
  return q;
}

const BGS = {
  weaver: { n: "Weaver's family", t: "You grew up beside a loom. Staff learn faster from you.", f: (s) => (s.skill += 20) },
  grad: { n: "Commerce graduate", t: "You read a balance sheet for fun. Billing software from day one.", f: (s) => (s.analytics = 1) },
  sales: { n: "Shop-floor salesperson", t: "Ten years behind someone else's counter. Buyers already know your face.", f: (s) => (s.brand += 12) },
  home: { n: "Home tailor", t: "Half the neighbourhood wears your stitching. Customers trust you.", f: (s) => (s.sat += 12) },
};
function newGame(seed, mode, name, me, scheme) {
  const c = MODES[mode];
  const fixed = c.mfg ? c.looms * c.loomCost : 0;
  const s = {
    v: 3, phase: "play", seed, mode, name: name || "Shree Vastra", m: 0, me,
    cash: c.cash, loan: c.loan, eq0: c.cash - c.loan + fixed, fixed,
    inv: c.products.map(() => ({ q: 0, c: 0, ql: 1, fb: oneHot(0) })), price: c.products.map((p) => p.price),
    yarn: c.mfg ? { q: 0, c: 0, ql: 1, fb: oneHot(0) } : null, looms: c.looms || 0, capUsed: 0,
    storeLvl: 0, protect: 0, qc: 0, credit: c.b2b ? 1 : 0, online: false,
    mkt: [0, 0, 0], brand: 10, sat: 60, staff: { ...c.staff }, sal: 1, training: 0, morale: 60, skill: 20,
    service: 0, returns: 1, loyalty: false, tickets: 0,
    recv: [0, 0], recvBad: [0, 0], payb: [0, 0, 0], itc: 0, pending: [], compliance: 70, analytics: 0,
    scheme, cq: 0, einv: false, einvNeed: false, upi: false, reg: { pf: false, esi: staffTotal({ staff: c.staff }) >= T.K.ESI_AT }, arrears: 0, regLate: 0,
    adv: 0, advLog: [0, 0, 0, 0], itr: null, lossCF: 0, presUsed: false, presLock: 0, taxPaid: 0, lastFy: { rev: 0, profit: 0 },
    flag: {}, free: false, rescued: false, st: { ch: 0, done: {}, seen: {}, q: [], vals: { honest: 0, kind: 0, bold: 0 }, log: [] },
    fx: { cost: [1, 0], mkt: [1, 0], boost: [1, 0], cap: [1, 0] },
    inbox: [], did: 0, x: { rev: 0, cogs: 0, gst: 0, units: 0, exp: 0, inc: 0, pen: 0 },
    fy: { rev: 0, profit: 0, add: 0, cash: 0 }, hist: [], last: null, odStreak: 0, flash: "", rank: 0, bust: false,
    fab: c.products.map(() => 0), auto: 0, autoSup: 1, logi: 0, eway: false, terr: {}, target: R(baseSales(c) * 0.75), peak: 0, util: 0, streak: 0,
    fad: [], tmom: [], trend: [], thist: [],
  };
  BGS[me.bg].f(s);
  initTrend(s);
  return s;
}

// ── the six exports ────────────────────────────────────────────────────────

const setup = (seed) => ({ v: 3, phase: "pick", seed: seed | 0 });

function optCash(o) {
  let need = o.cost || 0;
  if (o.buy) need += o.buy.total;
  return need;
}

function chk(s, a) {
  if (!a || typeof a !== "object" || typeof a.t !== "string") return "bad action";
  if (s.phase === "pick") {
    if (a.t !== "start") return "Choose a business first";
    if (!Object.prototype.hasOwnProperty.call(MODES, a.mode)) return "unknown business type";
    if (a.name != null && (typeof a.name !== "string" || a.name.length > 28)) return "That name is too long";
    const me = a.me || {};
    if (typeof me.name !== "string" || !me.name.trim() || me.name.length > 20) return "Tell us your name first";
    if (!Object.prototype.hasOwnProperty.call(BGS, me.bg)) return "Pick your background";
    if (a.scheme !== "reg" && a.scheme !== "comp") return "Pick a GST scheme";
    return null;
  }
  if (a.t === "goon") return s.phase === "over" && !s.bust ? null : "Nothing to continue";
  if (s.phase !== "play") return "This game has ended";
  const c = MODES[s.mode], n = c.products.length;
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  switch (a.t) {
    case "buy": {
      if (!int(a.sup, 0, 2)) return "Pick a supplier";
      if (!int(a.q, 1, 1000000)) return "Enter a quantity";
      if (!int(a.f, 0, FABRICS.length - 1)) return "Pick a fabric";
      if (!c.mfg) {
        if (!int(a.i, 0, n - 1)) return "unknown product";
        if (storeUsed(s) + a.q > storeCap(s, c)) return "Not enough space in the " + c.storeName;
      }
      const b = buyCost(s, c, a);
      if (SUP[a.sup].credit === 0) { if (s.cash < b.total) return "Not enough cash for this purchase"; }
      else if (payTotal(s) + b.total > creditLimit(s)) return "Suppliers will not extend more credit";
      return null;
    }
    case "produce": {
      if (!c.mfg) return "Only manufacturers produce";
      if (!int(a.i, 0, n - 1) || !int(a.q, 1, 1000000)) return "Enter a quantity";
      const p = c.products[a.i];
      if (s.capUsed + a.q * p.cap > capTotal(s, c) + 0.001) return "Not enough loom capacity left this month";
      if (a.q * p.yarn > s.yarn.q + 0.001) return "Not enough yarn";
      if (a.q * p.conv > s.cash) return "Not enough cash for dyes, power and job work";
      if (storeUsed(s) + a.q > storeCap(s, c)) return "Finished goods store is full";
      return null;
    }
    case "price": {
      if (!int(a.i, 0, n - 1)) return "unknown product";
      const base = c.products[a.i].price;
      if (!int(a.p, Math.ceil(base * 0.4), Math.floor(base * 3))) return "Price is outside what the market accepts";
      return null;
    }
    case "credit": return c.b2b && int(a.d, 0, 2) ? null : "Credit terms are not available";
    case "online": return s.online ? "Already set up" : s.cash < c.onlineCost ? "Not enough cash" : null;
    case "mkt": return int(a.ch, 0, 2) && int(a.amt, 0, c.mktScale * 10) ? null : "Budget out of range";
    case "hire":
      if (!ROLES.includes(a.role)) return "unknown role";
      if (a.role === "acct" && s.staff.acct >= 1) return "One accountant is enough";
      if (staffTotal(s) >= 80) return "You cannot manage more people yet";
      return s.cash < 3000 ? "Not enough cash for the hiring fee" : null;
    case "fire":
      if (!ROLES.includes(a.role) || s.staff[a.role] < 1) return "Nobody to let go";
      return s.cash < R(c.wage[a.role] * 0.5) ? "Not enough cash for severance" : null;
    case "sal": case "training": case "protect": return int(a.v, 0, 2) ? null : "bad level";
    case "qc": return c.mfg && int(a.v, 0, 2) ? null : "bad level";
    case "cr":
      if (a.k === "loyalty") return int(a.v, 0, 1) ? null : "bad value";
      return (a.k === "service" || a.k === "returns") && int(a.v, 0, 2) ? null : "bad value";
    case "resolve":
      if (s.tickets < 1) return "No open complaints";
      return s.cash < s.tickets * c.ticketCost ? "Not enough cash" : null;
    case "store":
      if (s.storeLvl >= 5) return "Already at the largest size";
      return s.cash < storeUpCost(s, c) ? "Not enough cash" : null;
    case "loom":
      if (!c.mfg) return "Only manufacturers buy looms";
      if (s.looms >= 40) return "The shed is full";
      return s.cash < c.loomCost ? "Not enough cash" : null;
    case "borrow":
      if (!int(a.amt, 1, 100000000)) return "bad amount";
      return s.loan + a.amt > loanLimit(s) ? (s.compliance < 40 ? "The bank refuses: poor GST compliance" : "Over your loan limit") : null;
    case "repay":
      if (!int(a.amt, 1, 100000000) || a.amt > s.loan) return "bad amount";
      return a.amt > s.cash ? "Not enough cash" : null;
    case "collect": return recvTotal(s) > 0 ? null : "Nothing to collect";
    case "fileGST":
      if (!s.pending.length) return "No return is pending";
      return gstDue(s).pay > 0 && gstDue(s).pay > s.cash ? "Not enough cash to pay the GST due" : null;
    case "analytics":
      if (s.analytics >= 2) return "Already at the top level";
      return s.cash < c.analyticsCost[s.analytics] ? "Not enough cash" : null;
    case "decide": {
      const d = s.inbox.find((x) => x.id === a.id);
      if (!d) return "That item is no longer open";
      if (!int(a.o, 0, d.opts.length - 1)) return "bad option";
      const o = d.opts[a.o];
      if (optCash(o) > 0 && optCash(o) > s.cash) return "Not enough cash for that option";
      if (o.buy && !c.mfg && storeUsed(s) + o.buy.q > storeCap(s, c)) return "Not enough space in the " + c.storeName;
      return null;
    }
    case "fab": return int(a.i, 0, n - 1) && int(a.f, 0, FABRICS.length - 1) ? null : "unknown fabric";
    case "auto": return int(a.v, 0, 1) && int(a.sup, 0, 2) ? null : "bad value";
    case "logi": return int(a.v, 0, 2) ? null : "bad level";
    case "eway": return int(a.v, 0, 1) ? null : "bad value";
    case "enter": {
      const t = TERR.find((x) => x.id === a.id);
      if (!t) return "unknown territory";
      if (s.terr[t.id]) return "You already sell there";
      if (t.inter && s.scheme === "comp") return "Composition dealers cannot sell to other states. Switch to regular GST first";
      if (s.compliance < t.comp) return "Distributors in " + t.n + " want a GST compliance rating of " + t.comp + " or more";
      return s.cash < terrCost(c, t) ? "Not enough cash" : null;
    }
    case "scheme":
      if (a.v === s.scheme) return "You are already on that scheme";
      if (a.v === "reg") return null;
      if (a.v !== "comp") return "unknown scheme";
      if (s.m % 12 !== 0) return "You can only join the composition scheme in April, when the year starts";
      if (s.lastFy.rev > T.K.COMP_LIMIT) return "Turnover was above ₹1.5 crore last year";
      if (TERR.some((t) => t.inter && s.terr[t.id])) return "Composition dealers cannot sell to other states";
      return s.pending.length ? "File your pending returns first" : null;
    case "upi": return c.b2b || s.upi ? "Already digital" : s.cash < 3000 ? "Not enough cash" : null;
    case "einv": return s.einv ? "Already set up" : s.cash < 25000 ? "Not enough cash" : null;
    case "reg": return !["pf", "esi"].includes(a.k) || s.reg[a.k] ? "Already registered" : !s.arrears && staffTotal(s) < (a.k === "pf" ? T.K.PF_AT : T.K.ESI_AT) ? "You do not have enough staff to need this" : s.arrears && s.cash < s.arrears ? "Not enough cash for the arrears" : null;
    case "adv": return !int(a.amt, 1, 100000000) ? "Enter an amount" : a.amt > s.cash ? "Not enough cash" : null;
    case "itr": {
      if (!s.itr) return "No income tax return is due";
      const v = itrView(s)[a.o];
      if (!v || (a.o !== "pres" && a.o !== "books")) return "Choose how to declare your income";
      return !v.ok ? v.why : v.pay > 0 && v.pay > s.cash ? "Not enough cash to pay the tax" : null;
    }
    case "scene": { const sc = St().scene(s); return !sc ? "No scene is open" : int(a.o, 0, Math.max(0, (sc.choices || []).length - 1)) ? (sc.choices && sc.choices[a.o].cost > s.cash ? "Not enough cash for that" : null) : "Pick an answer"; }
    case "next": return s.st.q.length ? "Someone is waiting to talk to you" : null;
    default: return "unknown action";
  }
}

const check = chk;

function applyOpt(s, c, o) {
  if (o.chance != null && rnd(s) > o.chance) { s.flash = o.miss || "It did not work out."; if (o.missStaff) s.staff[o.missStaff] = Math.max(0, s.staff[o.missStaff] - 1); return; }
  if (o.cost) { s.cash -= o.cost; s.x.exp += o.cost; }
  if (o.gain) { s.cash += o.gain; s.x.inc += o.gain; }
  if (o.buy) {
    addStock(c.mfg ? s.yarn : s.inv[o.buy.i], o.buy.q, o.buy.unit, 1, oneHot(o.buy.f));
    s.cash -= o.buy.total;
    if (s.scheme === "comp") { const it = c.mfg ? s.yarn : s.inv[o.buy.i]; it.c = R((it.c + o.buy.gst / it.q) * 100) / 100; } else s.itc += o.buy.gst;
  }
  if (o.sell) {
    const q = sellNow(s, c, o.sell.i, o.sell.q, o.sell.p);
    s.flash = q > 0 ? "Sold " + q + " " + c.products[o.sell.i].u + " of " + c.products[o.sell.i].n + "." : "You had no stock to supply.";
  }
  if (o.loan) { s.loan += o.loan; s.cash += o.loan; }
  if (o.skill) s.skill = clamp(s.skill + o.skill, 0, 100);
  if (o.fx) s.fx[o.fx[0]] = [o.fx[1], o.fx[2]];
  if (o.vals) for (const k in o.vals) s.st.vals[k] += o.vals[k];
  if (o.sat) s.sat = clamp(s.sat + o.sat, 0, 100);
  if (o.brand) s.brand = clamp(s.brand + o.brand, 0, 100);
  if (o.morale) s.morale = clamp(s.morale + o.morale, 0, 100);
  if (o.compliance) s.compliance = clamp(s.compliance + o.compliance, 0, 100);
  if (o.staff) for (const r of ROLES) if (o.staff[r]) s.staff[r] = Math.max(0, s.staff[r] + o.staff[r]);
  if (o.risk && rnd(s) < o.risk.p) {
    if (o.risk.cap) s.fx.cap = [o.risk.cap, 1];
    if (o.risk.pen) { s.cash -= o.risk.pen; s.x.pen += o.risk.pen; s.compliance = clamp(s.compliance - 30, 0, 100); }
    s.flash = o.risk.msg;
  } else if (o.msg) s.flash = o.msg;
}

function makeInbox(s, c) {
  const out = [];
  const add = (d) => { d.id = ++s.did; out.push(d); };
  const wages = wageBill(s, c);
  const P = c.products;
  if (s.m % 12 === 6 && wages > 0) add({ dept: "hr", title: "Diwali bonus", body: "Diwali is this month and your team is hoping for the customary bonus.", opts: [
    { l: "Pay one month's salary as bonus (" + inr(wages) + ")", cost: wages, morale: 20, vals: { kind: 1 } },
    { l: "Sweets and a small gift (" + inr(R(wages * 0.12)) + ")", cost: R(wages * 0.12), morale: 6 },
    { l: "Skip it this year", morale: -15, vals: { kind: -1 } },
  ] });
  if (rnd(s) < 0.35) {
    let bi = -1, bv = 0;
    s.inv.forEach((it, i) => { if (it.q * s.price[i] > bv) { bv = it.q * s.price[i]; bi = i; } });
    const q = bi >= 0 ? R(s.inv[bi].q * 0.4) : 0;
    if (q > 0) {
      const p1 = R(s.price[bi] * 0.9), p2 = R(s.price[bi] * 0.96), h = Math.max(1, R(q / 2));
      const who = c.b2b ? "A buyer from " + ["Ahmedabad", "Jaipur", "Kolkata", "Dubai", "Indore"][Math.floor(rnd(s) * 5)] : "A wedding family";
      add({ dept: "sales", title: "Bulk enquiry", body: who + " wants " + q + " " + P[bi].u + " of " + P[bi].n + " at " + inr(p1) + " each, 10% under your price" + (c.b2b ? ", payment in 60 days." : "."), opts: [
        { l: "Accept at " + inr(p1), sell: { i: bi, q, p: p1 } },
        { l: "Counter: " + h + " at " + inr(p2), sell: { i: bi, q: h, p: p2 }, chance: 0.6, miss: "The buyer walked away." },
        { l: "Decline" },
      ] });
    }
  }
  if (rnd(s) < 0.4) {
    const cost = c.ticketCost * 4;
    add({ dept: "cr", title: c.b2b ? "Defective lot returned" : "Colour bled in the first wash", body: (c.b2b ? "A regular buyer has sent back a lot with weaving defects and is upset." : "A customer is back at the counter with a faded saree and a crowd is watching.") + " How do you respond?", opts: [
      { l: "Replace it and apologise (" + inr(cost) + ")", cost, sat: 5 },
      { l: "Offer a discount on the next order (" + inr(R(cost / 3)) + ")", cost: R(cost / 3), sat: 1 },
      { l: "Refuse", sat: -5, brand: -2, vals: { kind: -1 } },
    ] });
  }
  if (rnd(s) < 0.3) {
    const i = c.mfg ? 0 : Math.floor(rnd(s) * P.length);
    const q = c.mfg ? 3000 : Math.max(10, R(P[i].dem * 0.5));
    const unit = R((c.mfg ? c.yarnPrice : P[i].cost) * 0.84 * fx(s, "cost"));
    const cf = s.trend.indexOf(Math.min(...s.trend));
    const base = unit * q, gst = R(base * T.gstRate(c.mfg ? null : P[i], unit));
    add({ dept: "purchase", title: "Clearance offer", body: "A mill is clearing its " + FABRICS[cf] + " stock, which is out of fashion right now: " + q + " " + (c.mfg ? "kg of yarn" : P[i].u + " of " + P[i].n) + " at " + inr(unit) + " each (16% off), cash on delivery with GST bill.", opts: [
      { l: "Buy for " + inr(base + gst), buy: { i, q, unit, gst, total: base + gst, f: cf }, msg: "Stock received at a bargain." },
      { l: "Pass" },
    ] });
  }
  if (s.staff.sales > 0 && rnd(s) < 0.2) {
    const x = R(c.wage.sales * 1.2);
    add({ dept: "hr", title: "Rival is poaching", body: "Your best " + c.roleName.sales.toLowerCase() + " has an offer from a competitor down the lane.", opts: [
      { l: "Match it with a retention bonus (" + inr(x) + ")", cost: x, morale: 3 },
      { l: "Let them go", staff: { sales: -1 }, morale: -4 },
    ] });
  }
  if (rnd(s) < 0.3) add({ dept: "marketing", title: c.b2b ? "Trade fair stall" : "Influencer reel", body: c.oppText, opts: [
    { l: "Book it (" + inr(c.oppCost) + ")", cost: c.oppCost, brand: c.oppBrand, msg: "Your name is getting around." },
    { l: "Skip" },
  ] });
  if (c.mfg && rnd(s) < 0.25) add({ dept: "operations", title: "Loom overhaul due", body: "The fitter says two looms are running on worn parts.", opts: [
    { l: "Overhaul now (" + inr(45000) + ")", cost: 45000 },
    { l: "Run them till they break", risk: { p: 0.45, cap: 0.7, msg: "The looms seized. Capacity is down 30% this month." }, msg: "The looms held. This time." },
  ] });
  if (rnd(s) < 0.22) {
    const x = R(s.eq0 * 0.02);
    add({ dept: "tax", title: "Sale without a bill?", body: "A buyer offers " + inr(x) + " extra profit if you sell in cash without a GST invoice.", opts: [
      { l: "Insist on a proper invoice", compliance: 3, vals: { honest: 1 }, msg: "Clean books. The bank and the department both notice." },
      { l: "Take the cash", gain: x, vals: { honest: -1 }, risk: { p: 0.35, pen: x * 4, msg: "A GST survey team found the unbilled sale. Penalty " + inr(x * 4) + "." }, msg: "Nobody noticed. Yet." },
    ] });
  }
  return out.slice(0, 3);
}

function endMonth(s) {
  const c = MODES[s.mode], P = c.products;
  const rep = { m: s.m, news: [], sold: [], dem: [], lost: [], exp: {} };
  // unanswered inbox items take their last (do-nothing) option
  for (const d of s.inbox) applyOpt(s, c, d.opts[d.opts.length - 1]);
  s.inbox = [];
  s.flash = "";
  const prod = prodv(s);
  // 1 ── sales
  // every territory adds buyers, scaled by its size, its rules and its taste in fabric
  const tOn = terrLive(s);
  const tW = tOn.map((t) => P.map((p, i) => t.size * terrFactor(s, c, t) * (0.6 + 0.8 * mixOf(s, i)[t.fab])));
  const tAll = P.map((p, i) => 1 + tW.reduce((a, w) => a + w[i], 0));
  const tRev = tOn.map(() => 0);
  const dem = P.map((p, i) => demandFor(s, c, i) * (0.9 + 0.2 * rnd(s)) * tAll[i]);
  let k = 1;
  const val = dem.reduce((a, d, i) => a + d * s.price[i], 0);
  const sCap = (s.staff.sales + 1) * c.salesCap * prod;
  if (val > sCap) k = sCap / val;
  if (!c.mfg) {
    const units = dem.reduce((a, d) => a + d, 0) * k, oCap = (s.staff.ops + 1) * c.opsCap * prod;
    if (units > oCap) k *= oCap / units;
  }
  rep.reach = R(k * 100);
  let rev = 0, cogs = 0, units = 0, qsum = 0, demVal = 0, lostVal = 0;
  P.forEach((p, i) => {
    const it = s.inv[i], want = R(dem[i]), sold = Math.min(R(dem[i] * k), it.q);
    rep.dem[i] = want; rep.sold[i] = sold; rep.lost[i] = Math.max(0, want - sold);
    rev += sold * s.price[i]; cogs += sold * it.c; units += sold; qsum += sold * it.ql;
    demVal += want * s.price[i]; lostVal += Math.max(0, want - sold) * s.price[i];
    it.q -= sold;
    tOn.forEach((t, ti) => { tRev[ti] += (sold * s.price[i] * tW[ti][i]) / tAll[i]; });
  });
  let freight = 0, late = 0;
  rep.terr = {};
  tOn.forEach((t, ti) => {
    tRev[ti] = R(tRev[ti]); rep.terr[t.id] = tRev[ti];

    freight += tRev[ti] * t.fr * [1.2, 1, 0.85][s.logi];
    if (tRev[ti] > 0 && s.logi + 1 < t.tier) late++;
  });
  rep.onTime = tOn.length ? R(100 * (1 - late / tOn.length)) : 100;
  const avgQ = units > 0 ? qsum / units : 1, lostShare = demVal > 0 ? lostVal / demVal : 0;
  cogs = R(cogs);
  let gst = 0, igst = 0;
  P.forEach((p, i) => {
    const g = rep.sold[i] * s.price[i] * rateOut(s, c, i, s.price[i]);
    gst += g; tOn.forEach((t, ti) => { if (t.inter) igst += (g * tW[ti][i]) / tAll[i]; });
  });
  gst = R(gst); igst = R(igst);
  const bill = rev + gst;
  // 2 ── collections, then this month's billing
  const bad = Math.min(s.recv[0], s.recvBad[0]);
  s.cash += s.recv[0] - bad;
  s.recv = [s.recv[1], 0]; s.recvBad = [s.recvBad[1], 0];
  if (s.credit === 0 || !c.b2b) s.cash += bill;
  else { s.recv[s.credit - 1] += bill; s.recvBad[s.credit - 1] += R(bill * badRate(s, s.credit) * (0.5 + rnd(s))); }
  rev += s.x.rev; cogs += s.x.cogs; units += s.x.units;
  const gstMonth = gst + s.x.gst;
  // 3 ── expenses
  const e = rep.exp;
  e["Rent"] = rentOf(s, c);
  e["Salaries"] = wageBill(s, c);
  const sd = staffDues(s, c), n = staffTotal(s);
  if (s.reg.pf) e["Provident fund"] = sd.pf;
  if (s.reg.esi) e["ESI"] = sd.esi;
  e["Owner's drawings"] = c.living;
  e["Marketing"] = s.mkt[0] + s.mkt[1] + s.mkt[2];
  e["Training"] = c.trainCost[s.training];
  e["Customer service"] = c.serviceCost[s.service];
  e[c.mfg ? "Maintenance" : "Insurance"] = c.protectCost[s.protect];
  if (c.mfg) e["Quality control"] = c.qcCost[s.qc];
  e["Returns & refunds"] = R(rev * RET[s.returns]);
  e["Loyalty rewards"] = s.loyalty ? R(rev * 0.015) : 0;
  e["Online commission"] = s.online ? R(rev * 0.025) : 0;
  e["Freight"] = R(freight);
  e["Logistics partner"] = c.logiCost[s.logi];
  e["E-way bill desk"] = s.eway ? c.ewayCost : 0;
  e["Interest"] = R(s.loan * 0.01) + (s.cash < 0 ? R(-s.cash * 0.02) : 0);
  let cashOut = 0;
  for (const key in e) cashOut += e[key];
  s.cash -= cashOut;
  const depr = R(s.fixed * 0.01);
  s.fixed -= depr;
  if (depr) e["Depreciation"] = depr;
  if (bad) e["Bad debts"] = bad;
  if (s.x.exp) e["Upgrades & one-offs"] = s.x.exp;
  if (s.x.pen) e["Penalties"] = s.x.pen;
  // 4 ── suppliers
  s.cash -= s.payb[0];
  rep.paidSuppliers = s.payb[0];
  s.payb = [s.payb[1], s.payb[2], 0];
  // 5 ── GST: last month's return was due this month
  if (s.pending.length && s.staff.acct > 0) { fileGst(s); rep.news.push("Your accountant filed the GST return on time."); }
  const fees = ageReturns(s, s.m);
  if (fees) { e["GST late fees"] = fees; s.fy.add += fees; rep.news.push("A GST return is late. Late fees of ₹50 a day and 18% yearly interest added " + inr(fees) + "."); }
  if (gstPending(s) === 2) rep.news.push("Two GSTR-3B returns are pending, so the portal has blocked your e-way bills.");
  if (s.pending.length >= 3) {
    const pen = Math.max(10000, R(gstDue(s).out * 0.1));
    fileGst(s); s.cash -= pen; s.fy.add += pen; s.compliance = 10; e["Penalties"] = (e["Penalties"] || 0) + pen;
    rep.news.push("Three GST returns were overdue. The department recovered the dues from your bank account with a penalty of " + inr(pen) + ".");
  }
  if (s.scheme === "comp") {
    s.cq += rev;
    if (s.m % 3 === 2) { s.pending.push({ m: s.m, out: R(s.cq * T.K.COMP_RATE), fee: 0, int: 0, ig: 0, comp: true }); s.cq = 0; }
    if (s.fy.rev + rev > T.K.COMP_LIMIT) { toRegular(s); rep.news.push("Turnover crossed ₹1.5 crore this year. You are out of the composition scheme and on regular GST from now."); }
  } else s.pending.push({ m: s.m, out: gstMonth, fee: 0, int: 0, ig: igst });
  tOn.forEach((t, ti) => {
    if (!ewayOk(s) && tRev[ti] > T.K.EWAY && rnd(s) < 0.3) {
      const pen = Math.max(10000, R(tRev[ti] * 0.05 * 2));
      s.cash -= pen; s.fy.add += pen; e["Penalties"] = (e["Penalties"] || 0) + pen; s.compliance = clamp(s.compliance - 5, 0, 100);
      rep.news.push("A consignment to " + t.n + " was stopped at a check post without an e-way bill. Penalty of 200% of the tax: " + inr(pen) + ".");
    }
  });
  if (late) rep.news.push(late + (late > 1 ? " territories" : " territory") + " got late deliveries. Your logistics partner cannot cover that distance.");
  // 5b ── e-invoicing and staff schemes
  if (c.b2b && s.einvNeed && !s.einv) { e["Penalties"] = (e["Penalties"] || 0) + 10000; s.cash -= 10000; s.fy.add += 10000; rep.news.push("Your turnover needs e-invoices. Without them buyers cannot claim credit, orders fall and a ₹10,000 penalty was charged."); }
  const miss = (s.reg.pf ? 0 : sd.pf) + (s.reg.esi ? 0 : sd.esi);
  if (miss) {
    s.arrears += R(miss * 1.25); s.regLate++;
    rep.news.push("You have " + n + " people. " + (sd.pf && !s.reg.pf ? "Provident fund" : "ESI") + " registration is now compulsory. Do it in HR; arrears so far are " + inr(s.arrears) + ".");
    if (s.regLate >= 4) { s.cash -= s.arrears; e["Staff scheme arrears"] = s.arrears; s.arrears = 0; s.regLate = 0; s.reg.pf = s.reg.pf || n >= T.K.PF_AT; s.reg.esi = true; s.compliance = clamp(s.compliance - 10, 0, 100); rep.news.push("A labour inspector registered you and collected the arrears."); }
  }
  // 6 ── people, brand, customers
  let gain = 0;
  for (let ch = 0; ch < 3; ch++) gain += c.mktEff[ch] * 4 * Math.sqrt(s.mkt[ch] / c.mktScale);
  s.brand = clamp(s.brand * 0.93 + gain + (s.sat - 60) * 0.03, 0, 100);
  const made = R(Math.sqrt(units / c.ticketUnit) * (1.6 - avgQ) * [1.25, 1, 0.75][s.service]) + (lostShare > 0.2 ? 2 : 0);
  s.tickets = clamp(s.tickets + made + late - (2 + s.staff.cr * 5 + s.service), 0, 12);
  const satT = 58 + (avgQ - 1) * 60 + s.service * 6 + [-5, 0, 5][s.returns] + (s.loyalty ? 5 : 0) - lostShare * 25 - s.tickets * 1.5;
  s.sat = clamp(s.sat + (clamp(satT, 5, 100) - s.sat) * 0.3, 0, 100);
  s.morale = clamp(s.morale + ([35, 60, 80][s.sal] + s.training * 5 - s.morale) * 0.35, 0, 100);
  s.skill = clamp(s.skill + [-0.5, 2, 5][s.training], 0, 100);
  if (s.morale < 40 && rnd(s) < 0.5) {
    const r = ROLES.filter((x) => s.staff[x] > 0)[0];
    if (r) { s.staff[r]--; rep.news.push("A " + c.roleName[r].toLowerCase() + " quit. Morale is low."); }
  }
  // 7 ── the outside world
  for (const key in s.fx) if (s.fx[key][1] > 0) s.fx[key][1]--;
  let loss = 0;
  const r = rnd(s);
  if (r < 0.1) { s.fx.cost = [1.12, 2]; rep.news.push("Yarn prices jump after a weak cotton crop. Supplier rates are up 12% for two months."); }
  else if (r < 0.18) { s.fx.cost = [0.92, 2]; rep.news.push("Crude oil eases and polyester yarn gets cheaper. Supplier rates are down 8% for two months."); }
  else if (r < 0.28) { s.fx.mkt = [0.93, 2]; rep.news.push("A rival is dumping stock. Market prices are about 7% lower for two months."); }
  else if (r < 0.38) { s.fx.boost = [1.25, 1]; rep.news.push("An auspicious muhurat stretch is coming. Expect about 25% more demand next month."); }
  else if (r < 0.46) {
    if (c.b2b) { s.fx.boost = [1.15, 1]; rep.news.push("Export enquiries are picking up. Demand should be about 15% higher next month."); }
    else { s.brand = clamp(s.brand + 6, 0, 100); rep.news.push("A customer's wedding photos in your saree went viral locally. Brand up."); }
  }
  if (c.mfg) {
    if (rnd(s) < [0.16, 0.07, 0.02][s.protect]) { s.fx.cap = [0.75, 1]; rep.news.push("A loom breakdown will cost you 25% of capacity next month. Maintenance prevents this."); }
    if (s.morale < 30 && rnd(s) < 0.35) { s.fx.cap = [0.5, 1]; rep.news.push("Workers have gone on a flash strike. Capacity is halved next month."); }
  } else if (rnd(s) < 0.05) {
    const hit = R(invValue(s) * 0.15), cover = [0, 0.6, 1][s.protect];
    for (const it of s.inv) it.q = R(it.q * 0.85);
    loss = R(hit * (1 - cover));
    if (hit > 0) { rep.news.push("Monsoon water got into the " + c.storeName + " and spoiled 15% of your stock." + (cover ? " Insurance paid " + inr(hit - loss) + "." : " You had no insurance.")); s.cash += hit - loss; if (loss) e["Stock loss"] = loss; }
  }
  // 8 ── the books
  let exp = 0;
  for (const key in e) exp += e[key];
  let profit = rev + s.x.inc - cogs - exp;
  rep.rev = rev; rep.cogs = cogs; rep.other = s.x.inc; rep.units = units; rep.gst = gstMonth;
  rep.target = s.target; rep.hit = rev > 0 && rev >= s.target;
  if (rep.hit) { s.streak++; s.brand = clamp(s.brand + 1.5, 0, 100); s.morale = clamp(s.morale + 2, 0, 100); rep.news.push("Sales target met. The market is talking and the team is proud."); }
  else s.streak = 0;
  s.peak = Math.max(s.peak, rev);
  s.target = R((Math.max(rev, baseSales(c) * 0.4) * 1.05 * SEASON[(s.m + 1 + c.lead) % 12]) / SEASON[(s.m + c.lead) % 12] / 1000) * 1000;
  s.fy.rev += rev; s.fy.profit += profit; s.fy.add += e["Owner's drawings"] + s.x.pen; s.fy.cash += rev * cashShare(s, c);
  if (profit > 0) s.flag.profit = (s.flag.profit || 0) + 1;
  s.flag.month = (s.flag.month || 0) + 1;
  const slot = T.K.ADV_MONTH.indexOf(s.m % 12);
  if (slot >= 0) s.advLog[slot] = s.adv;
  if (s.itr) {
    const v = itrView(s), k = v.best, late = s.m - s.itr.end;
    if (late === (v[k].audit ? 7 : 5)) rep.news.push("The last date for your income tax return has passed. A late fee now applies.");
    if (late >= 9) { const o = fileItr(s, k); s.compliance = clamp(s.compliance - 10, 0, 100); rep.news.push("The window for a late income tax return closed. The department assessed you and took " + inr(o.pay) + "."); }
  }
  if (s.m % 12 === 11) {
    s.itr = { fy: s.m >= 11 ? 2026 + (s.m - 11) / 12 : 2026, end: s.m, turnover: s.fy.rev, profit: s.fy.profit + s.fy.add, adv: s.adv, log: s.advLog.slice(), o: taxView(s, c, s.fy) };
    s.lastFy = { rev: s.fy.rev, profit: s.fy.profit };
    if (s.fy.rev > T.K.EINV) { if (!s.einvNeed && c.b2b) rep.news.push("Turnover passed ₹5 crore. E-invoicing is compulsory from April. Set it up in GST & Tax."); s.einvNeed = true; }
    s.adv = 0; s.advLog = [0, 0, 0, 0]; if (s.presLock) s.presLock--;
    rep.news.push("The financial year has closed. File your income tax return by 31 August.");
    s.fy = { rev: 0, profit: 0, add: 0, cash: 0 };
  }
  rep.profit = profit;
  s.x = { rev: 0, cogs: 0, gst: 0, units: 0, exp: 0, inc: 0, pen: 0 };
  s.util = c.mfg ? clamp(s.capUsed / Math.max(1, capTotal(s, c)), 0, 1) : 0;
  s.capUsed = 0;
  const nw = netWorth(s);
  const rk = rankOf(s);
  if (rk > s.rank) rep.news.push("You are now known in the market as a " + RANKS[rk].n + ".");
  s.rank = Math.max(s.rank, rk);
  rep.cash = s.cash; rep.nw = nw;
  s.hist.push({ m: s.m, rev, profit, cash: s.cash, nw, brand: R(s.brand), sat: R(s.sat), sold: rep.sold, dem: rep.dem });
  s.last = rep;
  // 9 ── survival
  s.odStreak = s.cash < -R(s.eq0 * 0.3) ? s.odStreak + 1 : 0;
  if (s.cash < 0 && s.odStreak === 1) rep.news.push("Your account is deep in overdraft. One more month like this and the bank will shut you down.");
  s.m++;
  let sunk = s.odStreak >= 2 || nw < -s.eq0 * 0.2;
  if (sunk && !s.rescued) { // once only: family steps in
    s.rescued = true; sunk = false; s.odStreak = 0;
    s.cash += Math.max(0, -s.cash) + Math.max(0, -nw - Math.max(0, -s.cash)) + R(s.eq0 * 0.35);
    s.st.q.push("rescue");
  }
  if (sunk) { s.phase = "over"; s.bust = true; }
  else if (s.m >= TOTAL_MONTHS && !s.free) s.phase = "over";
  else {
    for (let f = 0; f < FABRICS.length; f++) {
      s.tmom[f] = s.tmom[f] * 0.6 + (rnd(s) - 0.5) * 0.16;
      s.fad[f] = clamp(s.fad[f] + s.tmom[f] + (1 - s.fad[f]) * 0.12, 0.7, 1.4);
      s.trend[f] = trendNow(s, f, s.m);
    }
    s.thist.push(s.trend.slice());
    if (s.thist.length > 8) s.thist.shift();
    s.inbox = makeInbox(s, c);
    if (s.auto) autoBuy(s, c, rep);
  }
}

/** Leaving composition: input credit opens up on the stock in hand. */
function toRegular(s) {
  if (s.cq) s.pending.push({ m: s.m, out: R(s.cq * T.K.COMP_RATE), fee: 0, int: 0, ig: 0, comp: true });
  s.cq = 0; s.scheme = "reg";
  const g = R((invValue(s) * 5) / 105), left = 1 - 5 / 105;
  s.itc += g; for (const it of [...s.inv, s.yarn]) if (it) it.c = R(it.c * left * 100) / 100;
}
function doBuy(s, c, a) {
  const b = buyCost(s, c, a), sp = SUP[a.sup];
  addStock(c.mfg ? s.yarn : s.inv[a.i], a.q, b.unit, sp.q, oneHot(a.f));
  s.flag.bought = 1;
  if (s.scheme === "comp" && b.gst) { const it = c.mfg ? s.yarn : s.inv[a.i]; it.c = R((it.c + b.gst / it.q) * 100) / 100; } // no credit, so it is a cost
  else s.itc += b.gst;
  if (sp.credit === 0) s.cash -= b.total; else s.payb[sp.credit] += b.total;
}
/** Standing orders: top stock up to cover next month, shrinking the order until cash, credit and space allow it. */
function autoBuy(s, c, rep) {
  const got = [];
  const order = (i, q) => {
    const a = { t: "buy", i, q, sup: s.autoSup, f: s.fab[i] };
    while (a.q >= 1 && chk(s, a)) a.q = Math.floor(a.q / 2);
    if (a.q >= 1) { doBuy(s, c, a); got.push(a.q + " " + (c.mfg ? "kg of yarn" : c.products[i].u + " of " + c.products[i].n)); }
  };
  if (c.mfg) order(0, R(capTotal(s, c) * 0.17 - s.yarn.q));
  else c.products.forEach((p, i) => order(i, R(rep.dem[i] * 1.1 - s.inv[i].q)));
  rep.news.push(got.length ? "Standing order delivered: " + got.join(", ") + "." : "Standing order: nothing was needed, or cash, credit or space ran out.");
}

/** Everything the player needs to steer by: trends, territories, department scores and advice. */
function extras(s, c, todo, fixed) {
  const P = c.products, l = s.last, play = s.phase === "play";
  const trend = FABRICS.map((n, f) => {
    const prev = s.thist.length > 1 ? s.thist[s.thist.length - 2][f] : s.trend[f];
    const nf = clamp(s.fad[f] + s.tmom[f] * 0.6 + (1 - s.fad[f]) * 0.12, 0.7, 1.4) * FAB_SEASON[f][(s.m + 1) % 12];
    return { n, v: s.trend[f], ch: R((s.trend[f] - prev) * 100), hist: s.thist.map((x) => x[f]), next: s.analytics >= 1 ? (nf > s.trend[f] + 0.03 ? 1 : nf < s.trend[f] - 0.03 ? -1 : 0) : null };
  });
  const hold = FABRICS.map((_, f) => {
    let q = 0, t = 0;
    s.inv.forEach((it) => { q += it.q * it.fb[f]; t += it.q; });
    return t ? q / t : c.mfg && s.yarn.q > 0 ? s.yarn.fb[f] : 0;
  });
  const terr = TERR.map((t) => {
    const rules = terrRules(s, c, t);
    return { id: t.id, n: t.n, st: t.st, inter: t.inter, size: t.size, fab: FABRICS[t.fab], fr: t.fr, comp: t.comp, on: !!s.terr[t.id], cost: terrCost(c, t), rules, ok: rules.every((x) => x.ok), last: l && l.terr ? l.terr[t.id] || 0 : 0 };
  });
  const onT = terr.filter((t) => t.on && !(t.inter && s.scheme === "comp"));
  if (play) onT.forEach((t) => { if (!t.ok) todo.push({ d: "logistics", t: "You are breaking a rule in " + t.n + "." }); });
  let dv = 0, lv = 0, qs = 0, qn = 0;
  if (l) P.forEach((p, i) => { dv += l.dem[i] * s.price[i]; lv += l.lost[i] * s.price[i]; });
  s.inv.forEach((it) => { qs += it.q * it.ql; qn += it.q; });
  const lostShare = dv ? lv / dv : 0, avgQ = qn ? qs / qn : 1, stock = storeUsed(s);
  const score = {
    purchase: l ? (1 - lostShare) * 70 + clamp((avgQ - 0.6) / 0.6, 0, 1) * 30 : 40,
    logistics: onT.length ? (onT.filter((t) => t.ok).length / onT.length) * 60 + (l && l.onTime != null ? l.onTime : 100) * 0.2 + (s.auto ? 20 : 8) : 20 + (s.auto ? 15 : 0),
    operations: c.mfg ? (l ? s.util * 80 : 30) + s.protect * 10 : 45 + s.protect * 15 + (stock < storeCap(s, c) * 0.92 ? 25 : 0),
    sales: l ? l.reach * 0.5 + clamp(l.rev / Math.max(1, l.target || 1), 0, 1) * 50 : 40,
    marketing: s.brand * 1.1 + 10,
    hr: (s.morale + clamp(s.skill + 30, 0, 100)) / 2,
    cr: s.sat - s.tickets * 3,
    accounts: (s.cash >= 0 ? 55 : 15) + (s.cash > fixed * 2 ? 25 : 0) + (s.odStreak ? 0 : 20),
    tax: s.compliance - (s.pending.some((p) => p.fee > 0) ? 30 : 0),
    analytics: [35, 70, 100][s.analytics],
  };
  let sum = 0, cnt = 0;
  for (const k in score) { score[k] = R(clamp(score[k], 0, 100)); sum += score[k]; cnt++; }
  const tips = [], tip = (p, d, t, w, g) => tips.push({ p, d, t, w, g: !!g });
  if (play) {
    if (stock === 0 && (!c.mfg || s.yarn.q < 1)) tip(100, "purchase", "You have nothing to sell", c.mfg ? "Buy yarn in Procurement, then plan production in Operations." : "Open Procurement, pick a supplier and a fabric, and buy about a month of stock.");
    if (s.cash < 0) tip(95, "accounts", "You are in overdraft", "Collect dues early, borrow within your limit or cut costs. Two months deep in overdraft ends the game.");
    if (l) P.forEach((p, i) => { if (l.lost[i] > l.dem[i] * 0.15) tip(90, c.mfg ? "operations" : "purchase", p.n + " ran short last month", "Buyers wanted " + l.dem[i] + " and you supplied " + l.sold[i] + ", so " + inr(l.lost[i] * s.price[i]) + " of sales walked away. Stock more, turn on standing orders in Supply Chain, or raise the price if you cannot supply more."); });
    if (l && l.reach < 97) tip(85, "hr", "Your team cannot serve every buyer", "Only " + l.reach + "% of buyers were served last month. Hire more " + c.roleName.sales.toLowerCase() + "s" + (c.mfg ? "" : " or " + c.roleName.ops.toLowerCase() + "s") + " in HR.", true);
    if (s.itr) tip(82, "tax", "File your income tax return", "Compare the two ways to declare your income and pick the cheaper one. The late fee starts after 31 August.");
    const te = taxEstimate(s, c);
    if (te.dueNow && te.need > 0) tip(81, "tax", "Advance tax is due this month", "Pay about " + inr(te.need) + " by the 15th. Falling short costs 1% a month.");
    if (s.arrears) tip(83, "hr", "Register your staff", "The law requires it at your team size, and arrears grow every month you wait.");
    if (s.scheme === "comp" && terr[0].on) tip(71, "tax", "Composition keeps you inside Gujarat", "You cannot sell to other states on this scheme. Switch to regular GST when you are ready to grow.", true);
    if (s.pending.length) tip(80, "tax", "File your GST return", "On-time filing keeps your compliance rating up. The bank and out-of-state buyers both check it.");
    onT.forEach((t) => { if (!t.ok) tip(78, "logistics", "You are breaking a rule in " + t.n, "Orders there are being cut. Fix: " + t.rules.filter((x) => !x.ok).map((x) => x.t).join("; ") + "."); });
    const hot = trend.reduce((a, b) => (b.v > a.v ? b : a)), cold = trend.reduce((a, b) => (b.v < a.v ? b : a));
    if (hot.v >= 1.1 && hold[FABRICS.indexOf(hot.n)] < 0.3) tip(75, "trends", hot.n + " is in trend", "Demand for it is running " + R((hot.v - 1) * 100) + "% above normal and it is under a third of your stock. Make it your next purchase.", true);
    if (cold.v <= 0.9 && hold[FABRICS.indexOf(cold.n)] > 0.4) tip(70, "trends", "You are heavy on " + cold.n, "It is out of fashion right now. Stop buying it and trim its price to clear the stock.");
    const nt = terr.find((t) => !t.on && !(t.inter && s.scheme === "comp"));
    if (nt && l && l.rev > 0) tip(s.cash > nt.cost * 2 && s.compliance >= nt.comp ? 72 : 40, "logistics", "Start selling in " + nt.n, "It adds about " + R(nt.size * 100) + "% more buyers for " + inr(nt.cost) + (s.compliance < nt.comp ? ", but first raise your GST compliance rating to " + nt.comp : "") + ". Read its rules in Supply Chain before you enter.", true);
    if (s.mkt[0] + s.mkt[1] + s.mkt[2] === 0) tip(68, "marketing", "Nobody knows you yet", "Set a monthly budget on the channel marked Strongly. Brand is the biggest multiplier on sales.", true);
    else if (s.brand < 45) tip(50, "marketing", "Push the brand harder", "Brand strength is " + R(s.brand) + ". Every point brings about 1% more buyers.", true);
    if (c.mfg && l && s.util < 0.7 && s.yarn.q > 0) tip(66, "operations", "Looms are standing idle", "Only " + R(s.util * 100) + "% of capacity was planned last month. Plan production up to the Max.");
    if (c.mfg && l && s.util > 0.92 && lostShare > 0.15) tip(64, "operations", "You are out of capacity", "Buy a loom and hire a worker for it, or raise prices.", true);
    if (!c.mfg && s.storeLvl < 5 && stock > storeCap(s, c) * 0.85) tip(62, "operations", "The " + c.storeName + " is nearly full", "Expand it for more space and about 15% more buyers.", true);
    if (s.tickets >= 3) tip(60, "cr", "Clear the complaint backlog", s.tickets + " complaints are open. Settle them or hire customer care.");
    if (s.sat < 50) tip(58, "cr", "Customers are unhappy", "Buy better quality, avoid stock-outs and raise the service level.");
    if (s.morale < 45) tip(57, "hr", "Morale is low", "Pay the market rate or better and start training. Low morale cuts productivity.");
    if (!s.auto && s.m >= 1) tip(55, "logistics", "Put buying on standing order", "Supply Chain can reorder every month to cover demand, so you never open with empty shelves.");
    if (s.analytics === 0 && s.m >= 2) tip(45, "analytics", "You are pricing blind", "Billing software shows exact market prices, demand forecasts and where each fabric trend is heading.", true);
    if (!s.online && s.m >= 3) tip(44, "sales", "Open the online channel", "About 20% more buyers for a 2.5% commission.", true);
    if (l && s.cash > fixed * 5) tip(42, "accounts", "Cash is sitting idle", inr(s.cash) + " in the bank earns nothing. Put it into stock, a new territory or marketing, or repay the loan.", true);
  }
  tips.sort((a, b) => b.p - a.p);
  return { trend, hold, terr, score, mgmt: R(sum / cnt), tips: tips.slice(0, 10), fabrics: FABRICS, peak: s.peak, terrCount: onT.length, target: s.target };
}

const clean = (t) => String(t || "").replace(/[<>]/g, "").trim();
function apply(state, a) {
  const s = JSON.parse(JSON.stringify(state));
  if (s.phase === "pick") {
    const g = newGame(s.seed, a.mode, clean(a.name), { name: clean(a.me.name), bg: a.me.bg, look: a.me.look || {} }, a.scheme);
    St().update(g, api); return g;
  }
  step(s, a);
  St().update(s, api);
  return s;
}
function step(s, a) {
  const c = MODES[s.mode];
  s.flash = "";
  switch (a.t) {
    case "buy": {
      doBuy(s, c, a);
      break;
    }
    case "produce": {
      const p = c.products[a.i];
      addStock(s.inv[a.i], a.q, p.yarn * s.yarn.c + p.conv, s.yarn.ql * QC[s.qc], s.yarn.fb);
      s.yarn.q = Math.max(0, R((s.yarn.q - a.q * p.yarn) * 100) / 100);
      s.cash -= a.q * p.conv;
      s.capUsed += a.q * p.cap; s.flag.made = 1;
      break;
    }
    case "price": s.price[a.i] = a.p; break;
    case "credit": s.credit = a.d; break;
    case "online": s.online = true; s.cash -= c.onlineCost; s.x.exp += c.onlineCost; break;
    case "mkt": s.mkt[a.ch] = a.amt; break;
    case "hire": { const t = staffTotal(s); s.skill = R((s.skill * t + 15) / (t + 1)); s.staff[a.role]++; s.flag.hired = 1; s.cash -= 3000; s.x.exp += 3000; break; }
    case "fire": { const f = R(c.wage[a.role] * 0.5); s.staff[a.role]--; s.cash -= f; s.x.exp += f; s.morale = clamp(s.morale - 4, 0, 100); break; }
    case "sal": s.sal = a.v; break;
    case "training": s.training = a.v; break;
    case "protect": s.protect = a.v; break;
    case "qc": s.qc = a.v; break;
    case "cr": if (a.k === "loyalty") s.loyalty = a.v === 1; else s[a.k] = a.v; break;
    case "resolve": { const f = s.tickets * c.ticketCost; s.cash -= f; s.x.exp += f; s.sat = clamp(s.sat + s.tickets * 0.6, 0, 100); s.tickets = 0; break; }
    case "store": { const f = storeUpCost(s, c); s.cash -= f; s.fixed += f; s.storeLvl++; break; }
    case "loom": s.cash -= c.loomCost; s.fixed += c.loomCost; s.looms++; break;
    case "borrow": s.loan += a.amt; s.cash += a.amt; break;
    case "repay": s.loan -= a.amt; s.cash -= a.amt; break;
    case "collect": { const t = recvTotal(s), f = R(t * 0.02); s.cash += t - f; s.x.exp += f; s.recv = [0, 0]; s.recvBad = [0, 0]; s.flash = "Collected " + inr(t - f) + " early."; break; }
    case "fileGST": { const paid = fileGst(s); s.flash = "GSTR-3B filed. Paid " + inr(paid) + " in cash."; break; }
    case "analytics": { const f = c.analyticsCost[s.analytics]; s.cash -= f; s.x.exp += f; s.analytics++; break; }
    case "decide": { const i = s.inbox.findIndex((x) => x.id === a.id); const d = s.inbox[i]; s.inbox.splice(i, 1); applyOpt(s, c, d.opts[a.o]); break; }
    case "fab": s.fab[a.i] = a.f; break;
    case "auto": s.auto = a.v; s.autoSup = a.sup; break;
    case "logi": s.logi = a.v; break;
    case "eway": s.eway = a.v === 1; break;
    case "enter": { const t = TERR.find((x) => x.id === a.id), f = terrCost(c, t); s.cash -= f; s.x.exp += f; s.terr[t.id] = true; s.flash = "You now have buyers in " + t.n + ". Keep to its rules."; break; }
    case "goon": s.phase = "play"; s.free = true; s.inbox = makeInbox(s, c); break;
    case "scheme": if (a.v === "reg") { toRegular(s); s.flash = "You are on regular GST. Stock in hand now carries input credit."; } else { const g = s.itc; s.itc = 0; const q = s.inv.reduce((x, i) => x + i.q, 0) + (s.yarn ? s.yarn.q : 0); if (q) for (const it of [...s.inv, s.yarn]) if (it && it.q) it.c = R((it.c + g / q) * 100) / 100; s.scheme = "comp"; s.flash = "You are on the composition scheme."; } break;
    case "upi": s.upi = true; s.cash -= 3000; s.x.exp += 3000; s.flash = "QR codes are up at the counter."; break;
    case "einv": s.einv = true; s.cash -= 25000; s.x.exp += 25000; s.flash = "E-invoicing is live."; break;
    case "reg": s.reg[a.k] = true; s.cash -= s.arrears; s.x.exp += s.arrears; s.arrears = 0; s.regLate = 0; s.morale = clamp(s.morale + 4, 0, 100); s.compliance = clamp(s.compliance + 4, 0, 100); s.flash = "Registered. Your team is covered."; break;
    case "adv": s.adv += a.amt; s.cash -= a.amt; s.flag.adv = 1; s.flash = "Advance tax of " + inr(a.amt) + " paid."; break;
    case "itr": { const o = fileItr(s, a.o); s.flash = "Income tax return filed. " + (o.pay >= 0 ? "Paid " : "Refund of ") + inr(Math.abs(o.pay)) + "."; break; }
    case "scene": { const sc = St().scene(s), ch = sc.choices && sc.choices[a.o]; s.st.q.shift(); s.st.seen[sc.id] = s.m + 1; const fx = ch || sc.fx; if (fx) { s.st.log.push([sc.id, a.o]); applyOpt(s, c, { ...fx, msg: null, l: null }); } break; }
    case "next": endMonth(s); break;
  }
}

function view(s) {
  const c = MODES[s.mode], P = c.products, g = gstDue(s), nw = netWorth(s), e = c.elast;
  const stock = storeUsed(s), cap = capTotal(s, c);
  const todo = [];
  if (s.phase === "play") {
    if (s.inbox.length) todo.push({ d: "inbox", t: s.inbox.length + " decision" + (s.inbox.length > 1 ? "s are" : " is") + " waiting on your desk." });
    if (c.mfg && s.yarn.q < 1 && stock === 0) todo.push({ d: "purchase", t: "Buy yarn so the looms can run." });
    else if (c.mfg && s.yarn.q >= 1 && s.capUsed === 0) todo.push({ d: "operations", t: "You have yarn but nothing is planned on the looms." });
    if (!c.mfg && stock === 0) todo.push({ d: "purchase", t: "Your shelves are empty. Buy stock to sell this month." });
    else if (stock > 0) P.forEach((p, i) => { if (s.inv[i].q === 0) todo.push({ d: c.mfg ? "operations" : "purchase", t: p.n + " is out of stock." }); });
    if (c.mfg && s.staff.ops < s.looms) todo.push({ d: "hr", t: s.looms - s.staff.ops + " looms are idle. Hire workers." });
    if (s.pending.length) todo.push({ d: "tax", t: (s.pending[0].comp ? "Composition tax for the quarter to " : "GST return for ") + MONTHS[s.pending[0].m % 12] + (s.pending[0].fee ? " is late." : " is due this month.") });
    const te = taxEstimate(s, c);
    if (te.dueNow && te.need > 0) todo.push({ d: "tax", t: "Advance tax of about " + inr(te.need) + " is due by the 15th." });
    if (s.itr) todo.push({ d: "tax", t: "Income tax return for " + s.itr.fy + "-" + (s.itr.fy + 1 - 2000) + " is waiting." });
    if (s.arrears) todo.push({ d: "hr", t: "Staff scheme registration is overdue." });
    if (c.b2b && s.einvNeed && !s.einv) todo.push({ d: "tax", t: "E-invoicing is compulsory now. Set it up." });
    if (s.mkt[0] + s.mkt[1] + s.mkt[2] === 0) todo.push({ d: "marketing", t: "No marketing budget. Your brand fades about 7% a month." });
    if (s.tickets >= 4) todo.push({ d: "cr", t: s.tickets + " complaints are open and hurting satisfaction." });
    if (s.morale < 40) todo.push({ d: "hr", t: "Morale is low. People may quit." });
    if (s.cash < 0) todo.push({ d: "accounts", t: "Cash is negative. Overdraft costs 2% a month." });
  }
  const fixedCosts = rentOf(s, c) + wageBill(s, c) + c.living + s.mkt[0] + s.mkt[1] + s.mkt[2] + c.trainCost[s.training] +
    c.serviceCost[s.service] + c.protectCost[s.protect] + (c.mfg ? c.qcCost[s.qc] : 0) + R(s.loan * 0.01) + c.logiCost[s.logi] + (s.eway ? c.ewayCost : 0);
  const ex = extras(s, c, todo, fixedCosts);
  let gain = 0;
  for (let ch = 0; ch < 3; ch++) gain += c.mktEff[ch] * 4 * Math.sqrt(s.mkt[ch] / c.mktScale);
  const d = {
    month: MONTHS[s.m % 12], year: Math.floor(s.m / 12) + 1, monthsLeft: TOTAL_MONTHS - s.m, seasonNote: SEASON_NOTE[s.m % 12],
    seasonAhead: [0, 1, 2, 3, 4, 5].map((k) => ({ n: MONTHS[(s.m + k) % 12].slice(0, 3), v: SEASON[(s.m + k + c.lead) % 12] })),
    ...ex, nw, taxOwed: taxOwed(s), rank: RANKS[s.rank].n, ranks: RANKS.map((x, k) => ({ n: x.n, sales: k ? c.goals[k - 1] : 0, terr: TERR_NEED[k] })), nextRank: RANKS[s.rank + 1] ? { n: RANKS[s.rank + 1].n, sales: c.goals[s.rank], terr: TERR_NEED[s.rank + 1] } : null,
    invValue: invValue(s), recv: recvTotal(s), payb: payTotal(s), gst: g, loanLimit: loanLimit(s), creditLimit: creditLimit(s), od: R(s.eq0 * 0.3),
    storeCap: storeCap(s, c), storeUsed: stock, storeUpCost: storeUpCost(s, c), rent: rentOf(s, c), wages: wageBill(s, c),
    prod: R(prodv(s) * 100), cap, capLeft: Math.max(0, Math.floor(cap - s.capUsed)), fixedCosts, brandGain: R((gain - s.brand * 0.07) * 10) / 10,
    salesCap: R((s.staff.sales + 1) * c.salesCap * prodv(s)), opsCap: c.mfg ? 0 : R((s.staff.ops + 1) * c.opsCap * prodv(s)),
    buy: SUP.map((sp, k) => ({ n: sp.n, tag: sp.tag, q: sp.q, gst: sp.gst, credit: sp.credit, unit: P.map((p, i) => FABRICS.map((_, f) => unitCost(s, c, i, k, f))) })),
    ref: P.map((p, i) => (s.analytics >= 1 ? refPrice(s, c, i) : R(refPrice(s, c, i) / (p.price > 300 ? 50 : 5)) * (p.price > 300 ? 50 : 5))),
    forecast: s.analytics >= 1 ? P.map((p, i) => R(demandFor(s, c, i))) : null,
    best: s.analytics >= 2 ? P.map((p, i) => R(((s.inv[i].q > 0 ? s.inv[i].c : p.cost * fx(s, "cost")) * e) / (e - 1))) : null,
    runway: fixedCosts > 0 ? Math.max(0, Math.floor(s.cash / fixedCosts)) : 99,
    make: c.mfg ? P.map((p) => Math.max(0, Math.floor(Math.min((cap - s.capUsed) / p.cap, s.yarn.q / p.yarn, s.cash / p.conv, storeCap(s, c) - stock)))) : null,
    todo, total: TOTAL_MONTHS, cal: 2026 + Math.floor((s.m + 3) / 12), est: taxEstimate(s, c), itr: itrView(s), fyNow: taxView(s, c, s.fy), dues: staffDues(s, c), staffN: staffTotal(s),
    ewayBlocked: s.eway && !ewayOk(s), outRate: P.map((p, i) => rateOut(s, c, i, s.price[i])), buyRate: SUP.map((sp, k) => P.map((p, i) => (sp.gst ? T.gstRate(c.mfg ? null : p, unitCost(s, c, i, k, s.fab[i])) : 0))),
  };
  d.st = St().status(s, api);
  return { phase: s.phase, s, c, d };
}
const api = { MODES, BGS, SUP, TERR, RANKS, ROLES, MONTHS, setup, check, apply, view, inr, terrCount, terrLive, terrRules, staffTotal, yearTurn, rnd, netWorth, taxEstimate };
return api;
})();
if (typeof module !== "undefined") module.exports = Game;
