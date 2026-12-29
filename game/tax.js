/* Indian tax rules used by the game. Pure functions, no game state.
   RULES is shown to the player: `real` is a rule in force for tax year 2026-27, `game` is a simplification. */
const Tax = (() => {
  const L = 100000, CR = 100 * L;
  const SLABS = [[4 * L, 0], [8 * L, 0.05], [12 * L, 0.1], [16 * L, 0.15], [20 * L, 0.2], [24 * L, 0.25], [Infinity, 0.3]];
  const SUR = [[2 * CR, 0.25], [CR, 0.15], [50 * L, 0.1], [0, 0]];
  const K = {
    COMP_LIMIT: 1.5 * CR, COMP_RATE: 0.01, EINV: 5 * CR, INTEREST: 0.18, EWAY: 50000,
    PRES_LIMIT: 2 * CR, PRES_LIMIT_DIGITAL: 3 * CR, AUDIT: CR, AUDIT_DIGITAL: 10 * CR,
    PF_AT: 20, PF_RATE: 0.12, PF_CEIL: 25000, ESI_AT: 10, ESI_RATE: 0.0325, ESI_CEIL: 21000,
    ADV: [0.15, 0.45, 0.75, 1], ADV_MONTH: [2, 5, 8, 11], AUDIT_FEE: 40000,
  };
  const slabTax = (x) => { let t = 0, lo = 0; for (const [hi, r] of SLABS) { if (x > lo) t += (Math.min(x, hi) - lo) * r; lo = hi; } return t; };
  const withSur = (x, r) => slabTax(x) * (1 + r);
  /** Income tax for an individual in the new regime, with rebate, surcharge, marginal relief and cess. */
  function income(raw) {
    const x = Math.max(0, Math.round(raw / 10) * 10), slab = slabTax(x);
    let tax = slab, rebate = 0, surcharge = 0;
    if (x <= 12 * L) { rebate = slab; tax = 0; }
    else if (slab > x - 12 * L) { rebate = slab - (x - 12 * L); tax = x - 12 * L; }
    const i = SUR.findIndex(([lo]) => x > lo);
    if (i >= 0 && SUR[i][1]) {
      const [lo, r] = SUR[i], below = SUR[i + 1][1];
      surcharge = Math.min(tax * (1 + r), withSur(lo, below) + (x - lo)) - tax;
    }
    const cess = (tax + surcharge) * 0.04;
    return { income: x, slab, rebate, surcharge, cess, total: Math.round(tax + surcharge + cess) };
  }
  /** Fabric (sarees included) is 5% at any price. Readymade garments are 18% above Rs 2,500 a piece. */
  const gstRate = (p, price) => (p && p.garment && price > 2500 ? 0.18 : 0.05);
  /** Late fee for one GST return: Rs 50 a day (Rs 20 if nil), capped by yearly turnover. */
  const lateFee = (days, turnover, nil) => (days <= 0 ? 0 : nil ? Math.min(20 * days, 500) : Math.min(50 * days, turnover <= 1.5 * CR ? 2000 : turnover <= 5 * CR ? 5000 : 10000));
  const interest = (amount, days) => (Math.max(0, amount) * K.INTEREST * days) / 365;
  /** What each way of declaring business income gives. cash = share of turnover received in cash. */
  function options(o) {
    const digital = o.cash <= 0.05, can = !o.locked && o.turnover <= (digital ? K.PRES_LIMIT_DIGITAL : K.PRES_LIMIT);
    const presInc = o.turnover * ((1 - o.cash) * 0.06 + o.cash * 0.08);
    const booksInc = Math.max(0, o.profit - (o.loss || 0));
    const audit = o.turnover > (digital ? K.AUDIT_DIGITAL : K.AUDIT) || (!!o.used && can && o.profit < presInc && o.profit > 4 * L);
    return {
      pres: { ok: can, why: can ? "" : o.locked ? "Closed for five years after you left it" : "Turnover is above the limit", ...income(presInc), audit: false },
      books: { ok: true, ...income(booksInc), audit, lossLeft: Math.max(0, (o.loss || 0) - o.profit) },
    };
  }
  /** Interest for paying advance tax late. paid = running totals at 15 June, September, December and March. */
  function deferment(tax, paid, presumptive) {
    if (tax < 10000) return 0;
    if (presumptive) return Math.round(Math.max(0, tax - paid[3]) * 0.01);
    const ok = [0.12, 0.36, 0.75, 1];
    return Math.round(K.ADV.reduce((a, need, i) => a + (paid[i] >= tax * ok[i] ? 0 : (tax * need - paid[i]) * 0.01 * (i < 3 ? 3 : 1)), 0));
  }
  const RULES = [
    { real: true, unsure: "sources disagree on sarees above ₹2,500.", h: "GST rates", t: "Fabric, yarn and sarees 5%. Readymade garments 5% up to ₹2,500 a piece, 18% above." },
    { real: true, h: "Returns", t: "GSTR-1 by the 11th and GSTR-3B by the 20th of the next month." },
    { real: true, h: "Late returns", t: "₹50 a day for each return, capped at ₹2,000, ₹5,000 or ₹10,000 by turnover, plus 18% yearly interest on unpaid tax." },
    { real: true, h: "Composition scheme", t: "Up to ₹1.5 crore turnover: flat 1%, paid every quarter. No input credit, no tax invoice, no sales to other states." },
    { real: true, unsure: "the penalty amount comes from one source.", h: "E-way bills", t: "Needed above ₹50,000 a consignment. Blocked when two GSTR-3B returns are pending. Penalty for moving without one: 200% of the tax or ₹10,000, whichever is higher." },
    { real: true, unsure: "the ₹5 crore line was not rechecked for 2026-27.", h: "E-invoicing", t: "Required for business buyers once yearly turnover passes ₹5 crore." },
    { real: true, unsure: "sources differ on the surcharge between ₹50 lakh and ₹1 crore.", h: "Income tax", t: "New regime: nil to ₹4 lakh, then 5, 10, 15, 20 and 25% in ₹4 lakh steps, 30% above ₹24 lakh. No tax up to ₹12 lakh. 4% cess, surcharge above ₹50 lakh." },
    { real: true, h: "Presumptive income", t: "Declare 6% of digital and 8% of cash turnover as income, up to ₹2 crore, or ₹3 crore if cash is 5% or less." },
    { real: true, h: "Advance tax", t: "15, 45, 75 and 100% by the 15th of June, September, December and March. Presumptive: all by 15 March. 1% a month if short." },
    { real: true, h: "Income tax return", t: "31 August, or 31 October when an audit is needed. Late fee ₹5,000, or ₹1,000 up to ₹5 lakh income." },
    { real: true, unsure: "the ESI 3.25% rate and 10-staff line come from older sources.", h: "Staff contributions", t: "Provident fund from 20 staff: 12% on pay up to ₹25,000. ESI from 10 staff: 3.25% for pay up to ₹21,000." },
    { real: false, h: "Compliance rating", t: "The score out of 100, and the minimum each city asks for, are game rules." },
    { real: false, h: "Raids and recoveries", t: "How often a truck is stopped or a survey team visits, the fine for unbilled sales, and recovery after three missed returns are simplified." },
    { real: false, h: "Unregistered staff schemes", t: "The extra 25% charged when you register late is simplified." },
    { real: false, h: "Left out", t: "TDS, professional tax, credit on rent and services, reverse charge, and the yearly GST returns. Audit is a flat ₹40,000." },
  ];
  return { K, RULES, income, gstRate, lateFee, interest, options, deferment, slabTax };
})();
if (typeof module !== "undefined") module.exports = Tax;
