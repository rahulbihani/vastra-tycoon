/* Department screens and small building blocks. Each PANELS entry turns the current game into a list of cards. */
"use strict";
// ── small helpers ──────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const grp = (n) => {
  let s = String(Math.abs(Math.round(n)));
  if (s.length > 3) s = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + s.slice(-3);
  return s;
};
const rs = (n) => (n < 0 ? "-₹" : "₹") + grp(n);
const rsc = (n) => {
  const a = Math.abs(n), sg = n < 0 ? "-" : "";
  if (a >= 1e7) return sg + "₹" + (a / 1e7).toFixed(2) + " Cr";
  if (a >= 1e5) return sg + "₹" + (a / 1e5).toFixed(2) + " L";
  return rs(n);
};
const rsShort = (n) => {
  const a = Math.abs(n), sg = n < 0 ? "-" : "";
  if (a >= 1e7) return sg + (a / 1e7).toFixed(1) + "Cr";
  if (a >= 1e5) return sg + (a / 1e5).toFixed(1) + "L";
  if (a >= 1e3) return sg + Math.round(a / 1e3) + "K";
  return sg + Math.round(a);
};
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(3)) if (kid != null && kid !== false) e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return e;
}
// ── UI pieces ──────────────────────────────────────────────────────────────
const card = (title, ...kids) => h("section", { class: "card" }, title && h("h3", { text: title }), kids);
const row = (label, value, cls) => h("div", { class: "row" + (cls === "tot" ? " tot" : "") }, h("span", { text: label }), h("b", { text: value, class: cls && cls !== "tot" ? cls : null }));
const note = (text) => h("p", { class: "note", text });
const btn = (label, fn, cls, disabled) => h("button", { class: "btn" + (cls ? " " + cls : ""), type: "button", disabled, onclick: () => { beep(520, 0.05); fn(); } }, label);
const meter = (label, pct, value, color) => h("div", { class: "meter" }, h("div", { class: "row" }, h("span", { text: label }), h("b", { text: value ?? Math.round(pct) + "%" })), h("div", { class: "bar" }, h("i", { style: `width:${clamp(pct, 0, 100)}%;${color ? "background:" + color : ""}` })));
const seg = (labels, cur, fn) => h("div", { class: "seg" }, labels.map((l, i) => h("button", { type: "button", class: i === cur ? "on" : null, "aria-pressed": String(i === cur), onclick: () => { if (i !== cur) { beep(520, 0.05); fn(i); } } }, l)));
const stars = (q) => "★".repeat(q < 0.9 ? 2 : q < 1.1 ? 3 : 4) + "☆".repeat(q < 0.9 ? 2 : q < 1.1 ? 1 : 0);
function qty(key, onChange, adds) {
  const inp = h("input", { type: "number", inputmode: "numeric", min: "0", placeholder: "Quantity", "aria-label": "Quantity", value: ui.q[key] || null });
  const set = (v) => { ui.q[key] = Math.max(0, Math.floor(v) || 0); inp.value = ui.q[key] || ""; onChange(); };
  inp.addEventListener("input", () => { ui.q[key] = Math.max(0, parseInt(inp.value, 10) || 0); onChange(); });
  return [h("div", { class: "step" }, inp, h("button", { type: "button", "aria-label": "Clear quantity", onclick: () => set(0) }, "×")),
    h("div", { class: "chips" }, adds.map((a) => (typeof a === "object" ? h("button", { type: "button", onclick: () => set(a.v) }, a.l) : h("button", { type: "button", onclick: () => set((ui.q[key] || 0) + a) }, "+" + grp(a)))))];
}
function stepper(value, step, fn, label) {
  const inp = h("input", { type: "number", inputmode: "numeric", value, "aria-label": label, onchange: () => { const v = parseInt(inp.value, 10); if (Number.isFinite(v)) fn(v); } });
  return h("div", { class: "step" }, h("button", { type: "button", "aria-label": "Decrease " + label, onclick: () => { beep(440, 0.04); fn(value - step); } }, "−"), inp, h("button", { type: "button", "aria-label": "Increase " + label, onclick: () => { beep(600, 0.04); fn(value + step); } }, "+"));
}
function chart(draw, hpx = 170) {
  const cv = h("canvas", { class: "chart", role: "img", "aria-label": "Chart", style: `height:${hpx}px` });
  requestAnimationFrame(() => {
    const w = cv.clientWidth || 340, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = w * dpr; cv.height = hpx * dpr;
    const g = cv.getContext("2d"); g.scale(dpr, dpr); draw(g, w, hpx);
  });
  return cv;
}
function plot(g, w, hh, o) {
  const all = [...(o.bars || []), ...(o.lines || [])].flatMap((s) => s.data);
  const mx = Math.max(1, ...all), mn = Math.min(0, ...all), n = o.labels.length;
  const L = 44, Rr = 6, T = 8, B = 20, pw = w - L - Rr, ph = hh - T - B, y = (v) => T + ph * (1 - (v - mn) / (mx - mn)), bw = pw / Math.max(1, n);
  g.font = "12px Hind, system-ui, sans-serif"; g.textBaseline = "middle"; g.lineWidth = 1;
  for (let k = 0; k <= 3; k++) {
    const v = mn + ((mx - mn) * k) / 3;
    g.strokeStyle = "rgba(70,35,25,.13)"; g.beginPath(); g.moveTo(L, y(v)); g.lineTo(w - Rr, y(v)); g.stroke();
    g.fillStyle = "#6d5a53"; g.textAlign = "right"; g.fillText(o.fmt(v), L - 5, y(v));
  }
  const nb = (o.bars || []).length;
  (o.bars || []).forEach((s, bi) => s.data.forEach((v, i) => { g.fillStyle = s.color; const x = L + i * bw + bw * 0.15 + (bi * bw * 0.7) / nb, y0 = y(0), y1 = y(v); g.fillRect(x, Math.min(y0, y1), Math.max(1, (bw * 0.7) / nb - 1), Math.max(1, Math.abs(y1 - y0))); }));
  (o.lines || []).forEach((s) => { g.strokeStyle = s.color; g.lineWidth = 2.5; g.beginPath(); s.data.forEach((v, i) => { const x = L + i * bw + bw / 2; if (i) g.lineTo(x, y(v)); else g.moveTo(x, y(v)); }); g.stroke(); });
  g.fillStyle = "#6d5a53"; g.textAlign = "center";
  const every = Math.ceil(n / 8);
  o.labels.forEach((l, i) => { if (i % every === 0) g.fillText(l, L + i * bw + bw / 2, hh - 8); });
}
const legend = (...items) => h("div", { class: "legend" }, items.map(([c, l]) => h("span", null, h("i", { style: "background:" + c }), l)));
const MON = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
const seasonBars = (d) => card("Season outlook", h("div", { class: "season" }, d.seasonAhead.map((x) => h("div", null, h("i", { style: `height:${Math.round((x.v - 0.6) * 62)}px;${x.v < 0.95 ? "background:#c3b3a4" : ""}` }), x.n))), note("Taller bars mean more buyers in the market that month."));
function decisions(v, dept) {
  return v.s.inbox.filter((x) => !dept || x.dept === dept).map((x) => card(deptName(x.dept) + " decision", h("h4", { text: x.title }), h("p", { style: "margin:0", text: x.body }), x.opts.map((o, i) => btn(o.l, () => act({ t: "decide", id: x.id, o: i }), i === 0 ? "pri" : ""))));
}

// ── department panels ─────────────────────────────────────────────────────
const PANELS = {
  operations(v) {
    const { s, c, d } = v, out = decisions(v, "operations");
    if (c.mfg) {
      out.push(card("Loom capacity this month", meter("Used", d.cap ? (s.capUsed / d.cap) * 100 : 0, grp(s.capUsed) + " / " + grp(d.cap)),
        note(s.looms + " looms, " + s.staff.ops + " workers, productivity " + d.prod + "%. A loom needs a worker to run."), row("Yarn in stock", grp(s.yarn.q) + " kg")));
      c.products.forEach((p, i) => {
        const key = "mk" + i, info = h("b", { text: "—" });
        const upd = () => { const q = ui.q[key] || 0; info.textContent = q ? grp(Math.ceil(q * p.yarn)) + " kg yarn + " + rs(q * p.conv) : "—"; };
        out.push(card(p.n, row("In stock", grp(s.inv[i].q) + " " + p.u), row("Each " + p.u + " needs", p.yarn + " kg yarn, " + rs(p.conv) + " processing, " + p.cap + " loom units"),
          qty(key, upd, [{ l: "Max " + grp(d.make[i]), v: d.make[i] }, { l: "Half", v: Math.floor(d.make[i] / 2) }]), h("div", { class: "row" }, h("span", { text: "Uses" }), info),
          btn("Produce", () => { const q = ui.q[key] || 0; if (!q) return toast("Enter a quantity first.", true); act({ t: "produce", i, q }); ui.q[key] = 0; }, "pri")));
        upd();
      });
      out.push(card("Looms", row("Installed", s.looms), btn("Buy a loom for " + rsc(c.loomCost), () => act({ t: "loom" }), "", s.cash < c.loomCost), note("Each loom adds about " + grp(c.loomCap) + " loom units a month.")));
      out.push(card("Quality control", seg(["Basic", "Standard " + rsShort(c.qcCost[1]), "Strict " + rsShort(c.qcCost[2])], s.qc, (x) => act({ t: "qc", v: x })), note("Better checking lifts fabric quality, which lifts demand and cuts complaints.")));
      out.push(card("Maintenance", seg(["None", "Regular " + rsShort(c.protectCost[1]), "Preventive " + rsShort(c.protectCost[2])], s.protect, (x) => act({ t: "protect", v: x })), note("Without it, about one month in six a breakdown takes a quarter of your capacity.")));
    } else {
      out.push(card("Handling", row("Your team can dispatch", grp(d.opsCap) + " units a month"), note("Hire " + c.roleName.ops.toLowerCase() + "s in HR to move more stock.")));
      out.push(card("Insurance", seg(["None", "Basic " + rsShort(c.protectCost[1]), "Full " + rsShort(c.protectCost[2])], s.protect, (x) => act({ t: "protect", v: x })), note("Covers stock lost to monsoon flooding or fire. Basic pays 60%, Full pays all.")));
    }
    out.push(card(c.mfg ? "Finished goods store" : "Your " + c.storeName, meter("Space used", (d.storeUsed / d.storeCap) * 100, grp(d.storeUsed) + " / " + grp(d.storeCap)), row("Rent", rs(d.rent) + " a month"),
      s.storeLvl < 5 ? btn("Expand for " + rsc(d.storeUpCost), () => act({ t: "store" }), "", s.cash < d.storeUpCost) : note("This is the largest size available."),
      note("Each expansion adds half the original space and brings about 15% more buyers, but rent rises by about a third.")));
    return out;
  },
  sales(v) {
    const { s, c, d } = v, out = decisions(v, "sales");
    c.products.forEach((p, i) => {
      const it = s.inv[i], cost = it.q > 0 ? it.c : c.mfg ? p.cost : d.buy[1].unit[i][s.fab[i]], margin = Math.round(((s.price[i] - cost) / s.price[i]) * 100);
      out.push(card(p.n, stepper(s.price[i], Math.max(1, Math.round(p.price * 0.02)), (x) => act({ t: "price", i, p: Math.round(x) }), "price of " + p.n),
        row("Market price", (s.analytics ? "" : "about ") + rs(d.ref[i])), row("Your cost", rs(cost) + "  (margin " + margin + "%)", margin < 5 ? "neg" : null),
        s.scheme === "comp" ? null : row("GST added to the bill", Math.round(d.outRate[i] * 100) + "%"), p.garment && s.scheme !== "comp" && s.price[i] > 2300 && s.price[i] < 3200 ? note("Garments priced above ₹2,500 carry 18% GST. At ₹2,500 or less they carry 5%.") : null, row("In stock", grp(it.q) + " " + p.u), it.q ? row("Fabric trend", fabEffect(v, i)) : null, d.forecast ? row("Expected demand", grp(d.forecast[i]) + " " + p.u) : null, d.best ? row("Analyst's suggested price", rs(d.best[i])) : null,
        s.last ? row("Last month", "sold " + grp(s.last.sold[i]) + " of " + grp(s.last.dem[i]) + " wanted") : null));
    });
    if (!d.forecast) out.push(note("Demand forecasts unlock in Analytics."));
    if (c.b2b) out.push(card("Credit terms for buyers", seg(["Cash only", "30 days", "60 days"], s.credit, (x) => act({ t: "credit", d: x })), note("Longer credit wins about 15% more orders, but the money arrives later and more buyers default.")));
    out.push(card("Selling capacity", row("Your team can handle", rsc(d.salesCap) + " a month"), s.last && s.last.reach < 100 ? h("p", { class: "note neg", text: "Last month your team could serve only " + s.last.reach + "% of buyers. Hire more people in HR." }) : note("Each " + c.roleName.sales.toLowerCase() + " adds capacity.")));
    out.push(card("Online channel", s.online ? note("Live. It adds about 20% more buyers for a 2.5% commission on sales.") : [btn(c.onlineName + " for " + rsc(c.onlineCost), () => act({ t: "online" }), "", s.cash < c.onlineCost), note("Adds about 20% more buyers. Costs a 2.5% commission on sales.")]));
    return out;
  },
  marketing(v) {
    const { s, c, d } = v, out = decisions(v, "marketing");
    out.push(card("Brand", meter("Brand strength", s.brand), row("Change next month", (d.brandGain >= 0 ? "+" : "") + d.brandGain + " points", d.brandGain < 0 ? "neg" : "pos"), note("A stronger brand brings more buyers at any price. It fades about 7% a month unless you keep spending.")));
    c.mktName.forEach((n, ch) => out.push(card(n, row("Works for your business", c.mktEff[ch] >= 1 ? "Strongly" : c.mktEff[ch] >= 0.6 ? "Fairly" : "Weakly"), stepper(s.mkt[ch], c.mktScale / 4, (x) => act({ t: "mkt", ch, amt: clamp(Math.round(x), 0, c.mktScale * 10) }), "monthly budget for " + n), note("Monthly budget in rupees. The first rupees work hardest."))));
    out.push(card("", row("Total marketing spend", rs(s.mkt[0] + s.mkt[1] + s.mkt[2]) + " a month", "tot")));
    return out;
  },
  hr(v) {
    const { s, c, d } = v, out = decisions(v, "hr");
    const what = { ops: c.mfg ? "Runs one loom" : "Moves stock in and out", sales: "Finds and serves buyers", acct: "Files GST on time, cuts bad debts", cr: "Clears five complaints a month" };
    out.push(card("Your team", ["ops", "sales", "acct", "cr"].map((r) => h("div", { class: "card", style: "padding:10px" }, row(c.roleName[r], s.staff[r] + " on the rolls"), note(what[r] + ". " + rs(c.wage[r]) + " a month at market pay."),
      h("div", { class: "btns" }, btn("Let one go", () => act({ t: "fire", role: r }), "", s.staff[r] < 1), btn("Hire", () => act({ t: "hire", role: r }), "pri", r === "acct" && s.staff.acct >= 1)))), row("Salary bill", rs(d.wages) + " a month", "tot")));
    const must = (k, at) => d.staffN >= at || (s.arrears > 0 && !s.reg[k] && (k === "esi" || s.reg.esi));
    const reg = (k, n, at, txt) => [row(n, s.reg[k] ? "Registered" : must(k, at) ? "Compulsory now" : "Needed from " + at + " people", s.reg[k] ? "pos" : must(k, at) ? "neg" : null), s.reg[k] ? row("Your share each month", rs(d.dues[k])) : must(k, at) ? btn("Register" + (s.arrears ? " and clear " + rs(s.arrears) + " arrears" : ""), () => act({ t: "reg", k }), "pri", s.arrears > 0 && s.cash < s.arrears) : null, note(txt)];
    out.push(card("Staff schemes", row("People on the rolls", d.staffN), reg("esi", "ESI (health cover)", 10, "3.25% of pay for staff earning up to ₹21,000 a month."), reg("pf", "Provident fund", 20, "12% of pay, counted up to ₹25,000 a month.")));
    out.push(card("Pay policy", seg(["15% under market", "Market rate", "20% above"], s.sal, (x) => act({ t: "sal", v: x })), note("Pay moves morale. Low morale cuts productivity and people quit.")));
    out.push(card("Training", seg(["None", "Basic " + rsShort(c.trainCost[1]), "Intensive " + rsShort(c.trainCost[2])], s.training, (x) => act({ t: "training", v: x })), note("Training builds skill month after month.")));
    out.push(card("People health", meter("Morale", s.morale), meter("Skill", s.skill), meter("Productivity", d.prod - 20, d.prod + "%")));
    return out;
  },
  cr(v) {
    const { s, c } = v, out = decisions(v, "cr");
    out.push(card("Customer satisfaction", meter("Satisfaction", s.sat), note("Happy customers come back and bring others. Quality, stock on the shelf and how you treat complaints all count.")));
    out.push(card("Complaints", row("Open complaints", s.tickets), s.tickets ? btn("Settle all for " + rs(s.tickets * c.ticketCost), () => act({ t: "resolve" }), "pri", s.cash < s.tickets * c.ticketCost) : note("Nothing open. You handle two a month yourself."), note("Each open complaint drags satisfaction down every month.")));
    out.push(card("Service level", seg(["Basic", "Standard " + rsShort(c.serviceCost[1]), "Premium " + rsShort(c.serviceCost[2])], s.service, (x) => act({ t: "cr", k: "service", v: x })), note("Better service lifts satisfaction, generates fewer complaints and reduces bad debts.")));
    out.push(card("Return policy", seg(["Strict", "Standard", "Generous"], s.returns, (x) => act({ t: "cr", k: "returns", v: x })), note("Generous returns win about 5% more buyers but cost 2.5% of sales. Strict costs almost nothing and puts buyers off.")));
    out.push(card("Loyalty programme", seg(["Off", "On"], s.loyalty ? 1 : 0, (x) => act({ t: "cr", k: "loyalty", v: x })), note("Rewards repeat buyers: about 6% more demand for 1.5% of sales.")));
    return out;
  },
  accounts(v) {
    const { s, d } = v, out = decisions(v, "accounts"), stepAmt = Math.max(50000, Math.round(s.eq0 / 8 / 50000) * 50000), l = s.last;
    out.push(card("Balance sheet", row("Cash", rs(s.cash), s.cash < 0 ? "neg" : null), row("Stock at cost", rs(d.invValue)), row("Buyers owe you", rs(d.recv)), row("Machines and fit-out", rs(s.fixed)), row("GST input credit", rs(s.itc)),
      row("Bank loan", "-" + rs(s.loan)), row("You owe suppliers", "-" + rs(d.payb)), row("GST payable", "-" + rs(d.gst.out + d.gst.fee)), d.taxOwed ? row("Income tax still to pay (estimate)", d.taxOwed > 0 ? "-" + rs(d.taxOwed) : rs(-d.taxOwed)) : null, row("Net worth", rs(d.nw), "tot")));
    out.push(card("Bank loan", row("Outstanding", rs(s.loan)), row("Limit", rsc(d.loanLimit)), h("div", { class: "btns" }, btn("Repay " + rsShort(Math.min(stepAmt, s.loan)), () => act({ t: "repay", amt: Math.min(stepAmt, s.loan) }), "", s.loan < 1 || s.cash < Math.min(stepAmt, s.loan)), btn("Borrow " + rsShort(stepAmt), () => act({ t: "borrow", amt: stepAmt }), "pri", s.loan + stepAmt > d.loanLimit)), note("Interest is 1% a month. Overdraft, when cash goes negative, costs 2%. The bank will not lend if your GST compliance is poor.")));
    if (v.c.b2b) out.push(card("Collections", row("Arriving at this month end", rs(s.recv[0])), row("Next month", rs(s.recv[1])), btn("Collect it all now for a 2% discount", () => act({ t: "collect" }), "", d.recv < 1), note("Some buyers never pay. An accountant and better service reduce that.")));
    if (l) {
      out.push(card("Profit and loss: " + MON[l.m % 12], row("Sales", rs(l.rev)), row("Cost of goods sold", "-" + rs(l.cogs)), row("Gross profit", rs(l.rev - l.cogs), "tot"),
        Object.entries(l.exp).filter(([, x]) => x).map(([k, x]) => row(k, "-" + rs(x))), l.other ? row("Other income", rs(l.other)) : null, row("Net profit", rs(l.profit), "tot")));
    } else out.push(note("Your first profit and loss statement appears after the first month."));
    out.push(card("This financial year", row("Sales so far", rs(s.fy.rev)), row("Profit so far", rs(s.fy.profit), s.fy.profit < 0 ? "neg" : "pos"), row("Fixed costs each month", rs(d.fixedCosts))));
    return out;
  },
  tax(v) {
    const { s, c, d } = v, out = decisions(v, "tax"), g = d.gst, comp = s.scheme === "comp", fy = (y) => y + "-" + String(y + 1).slice(2), yNow = 2026 + Math.floor(s.m / 12);
    out.push(calendar(v));
    if (s.pending.length) {
      const ig = s.pending.reduce((a, p) => a + (p.ig || 0), 0), cg = g.out - ig;
      out.push(card("Returns to file", s.pending.map((p) => row((p.comp ? "Quarter to " : "") + MON[p.m % 12] + (p.comp ? ", composition" : ", GSTR-1 and 3B"), rs(p.out) + (p.fee ? " + " + rs(p.fee) + " late" : ""), p.fee ? "neg" : null)),
        s.pending[0].comp ? null : [row("CGST collected", rs(Math.ceil(cg / 2))), row("SGST collected", rs(Math.floor(cg / 2))), ig ? row("IGST collected, other states", rs(ig)) : null], g.fee ? row("Late fees and 18% interest", rs(g.fee), "neg") : null, g.use ? row("Input credit set off", "-" + rs(g.use)) : null, row("Pay in cash", rs(g.pay), "tot"),
        btn((s.pending[0].comp ? "File and pay " : "File GST returns and pay ") + rs(g.pay), () => act({ t: "fileGST" }), "pri", g.pay > 0 && s.cash < g.pay), note(comp ? "Due on the 18th of the month after each quarter." : "GSTR-1 is due by the 11th and GSTR-3B by the 20th. Each late return costs ₹50 a day. With two pending, your e-way bills are blocked.")));
    }
    if (d.itr) {
      const y = d.itr, pick = ui.itr || y.best;
      const side = (k, t, how) => { const o = y[k]; return h("button", { type: "button", class: "pick" + (pick === k ? " on" : ""), disabled: !o.ok, "aria-pressed": String(pick === k), onclick: () => { ui.itr = k; renderPanel(); } }, h("b", { text: t + (y.best === k ? " (costs less)" : "") }), h("small", { text: o.ok ? how : o.why }), o.ok ? [row("Income", rs(o.income)), row("To pay now", o.pay < 0 ? "refund " + rs(-o.pay) : rs(o.pay), "tot")] : null); }, o = y[pick];
      out.push(card("Income tax return for " + fy(y.fy), row("Turnover", rs(y.turnover)), row("Profit, with your drawings added back", rs(y.profit)), side("pres", "Presumptive", c.b2b || s.upi ? "6% of digital turnover counts as income. No books to defend." : "6% of digital and 8% of cash turnover counts as income."), side("books", "Actual profit from books", o && y.books.audit ? "Needs a tax audit, ₹40,000 in this game." : "Income is your real profit. Losses carry forward if you file on time."),
        h("b", { text: "How the tax is worked out" }), row("Tax by slab", rs(o.slab)), o.rebate ? row("Rebate and marginal relief", "-" + rs(o.rebate)) : null, o.surcharge ? row("Surcharge", rs(o.surcharge)) : null, row("Health and education cess, 4%", rs(o.cess)), o.auditFee ? row("Audit fee", rs(o.auditFee)) : null, o.defer + o.delay ? row("Interest, 1% a month", rs(o.defer + o.delay), "neg") : null, o.fee ? row("Late filing fee", rs(o.fee), "neg") : null, row("Advance tax already paid", "-" + rs(y.adv)), row(o.pay < 0 ? "Refund" : "To pay", rs(Math.abs(o.pay)), "tot"),
        btn("File this return", () => { ui.itr = null; act({ t: "itr", o: pick }); }, "pri", !o.ok || (o.pay > 0 && s.cash < o.pay)), note(o.late ? "The last date has passed." : "Last date: " + (o.audit ? "31 October, because an audit is needed." : "31 August."))));
    }
    const e = d.est;
    out.push(card("Income tax this year, " + fy(yNow), row("Profit so far, drawings added back", rs(s.fy.profit + s.fy.add)), s.fy.rev ? [row("Full-year tax at this pace", rs(e.tax)), row("Cheaper way so far", e.pick === "pres" ? "Presumptive" : "Actual profit")] : note("An estimate appears after the first month."), row("Advance tax paid", rs(s.adv)), s.lossCF ? row("Loss carried forward", rs(s.lossCF)) : null,
      e.need > 0 && e.dueNow ? btn("Pay " + rs(e.need) + " advance tax", () => act({ t: "adv", amt: e.need }), "pri", s.cash < e.need) : null,
      note("You are a sole proprietor, so the business profit is your own income. No tax up to ₹12 lakh. Advance tax falls due on 15 June, 15 September, 15 December and 15 March when the year's tax is ₹10,000 or more.")));
    out.push(card("Your GST scheme", h("b", { text: comp ? "Composition scheme, 1% of turnover" : "Regular GST" }), note(comp ? "One payment a quarter. No input credit, no tax invoice, and no sales outside Gujarat. You leave it when turnover passes ₹1.5 crore in a year." : "You charge GST, set off the GST you paid on purchases, and pay the difference. You can sell in every state."),
      comp ? row("Turnover this year", rsc(s.fy.rev) + " of ₹1.50 Cr") : null, btn(comp ? "Switch to regular GST" : "Join the composition scheme", () => act({ t: "scheme", v: comp ? "reg" : "comp" })), comp ? null : note("Open only in April, up to ₹1.5 crore turnover, with no sales to other states.")));
    out.push(card("Ledger and rating", row("Input credit balance", rs(s.itc)), meter("Compliance rating", s.compliance), note(s.staff.acct ? "Your accountant files GST returns on time. Income tax and advance tax still need you." : "Hire an accountant in HR and GST returns are filed for you.")));
    if (c.b2b) out.push(card("E-invoicing", s.einv ? h("p", { class: "note pos", text: "Live. Every invoice gets its number from the portal." }) : [note(d.einvNeed || s.einvNeed ? "Compulsory now: your turnover passed ₹5 crore." : "Compulsory for business sales once yearly turnover passes ₹5 crore."), btn("Set up for ₹25,000", () => act({ t: "einv" }), s.einvNeed ? "pri" : "", s.cash < 25000)]));
    else out.push(card("Digital payments", s.upi ? h("p", { class: "note pos", text: "QR codes are at the counter. Only about 3% of sales are cash." }) : [note("About 40% of your sales are in cash. Presumptive tax counts 8% of cash sales as income but only 6% of digital sales."), btn("Put up QR codes for ₹3,000", () => act({ t: "upi" }), "", s.cash < 3000)]));
    out.push(card("The rules this game follows", Tax.RULES.map((r) => h("details", null, h("summary", null, r.h + " ", h("span", { class: "tag " + (r.unsure ? "sim" : r.real ? "real" : ""), text: r.unsure ? "Partly unconfirmed" : r.real ? "Real rule" : "Simplified" })), h("p", { text: r.t + (r.unsure ? " Not confirmed: " + r.unsure : "") }))), note("Tax year 2026-27, for learning. Check with a chartered accountant before using any of this for a real business.")));
    return out;
  },
  analytics(v) {
    const { s, c, d } = v, out = decisions(v, "analytics"), hs = s.hist, names = ["Notebook", "Billing software", "Analyst dashboard"];
    out.push(card("Your tools", row("Current", names[s.analytics]), s.analytics < 2 ? btn("Upgrade to " + names[s.analytics + 1].toLowerCase() + " for " + rsc(c.analyticsCost[s.analytics]), () => act({ t: "analytics" }), "pri", s.cash < c.analyticsCost[s.analytics]) : null,
      note(s.analytics === 0 ? "Billing software shows exact market prices and this month's expected demand." : s.analytics === 1 ? "The analyst dashboard adds a suggested price for each product and your cash runway." : "You see everything the market offers.")));
    if (hs.length) {
      const labels = hs.map((x) => MON[x.m % 12]);
      out.push(card("Sales and profit", chart((g, w, hh) => plot(g, w, hh, { labels, bars: [{ data: hs.map((x) => x.rev), color: "#b0193f" }], lines: [{ data: hs.map((x) => x.profit), color: "#0b7a5e" }], fmt: rsShort })), legend(["#b0193f", "Sales"], ["#0b7a5e", "Net profit"])));
      out.push(card("Net worth and cash", chart((g, w, hh) => plot(g, w, hh, { labels, lines: [{ data: hs.map((x) => x.nw), color: "#b0193f" }, { data: hs.map((x) => x.cash), color: "#3b4a9c" }], fmt: rsShort })), legend(["#b0193f", "Net worth"], ["#3b4a9c", "Cash"])));
      out.push(card("Brand and customers", chart((g, w, hh) => plot(g, w, hh, { labels, lines: [{ data: hs.map((x) => x.brand), color: "#d0457f" }, { data: hs.map((x) => x.sat), color: "#0b7a5e" }], fmt: (x) => Math.round(x) }), 130), legend(["#d0457f", "Brand"], ["#0b7a5e", "Satisfaction"])));
      if (s.analytics >= 1) {
        const l = s.last;
        out.push(card("Demand against sales, last month", chart((g, w, hh) => plot(g, w, hh, { labels: c.products.map((p) => p.n), bars: [{ data: l.dem, color: "#c3b3a4" }, { data: l.sold, color: "#b0193f" }], fmt: rsShort }), 150), legend(["#c3b3a4", "Wanted"], ["#b0193f", "Sold"]),
          c.products.map((p, i) => (l.lost[i] ? note(p.n + ": " + grp(l.lost[i]) + " " + p.u + " of demand went unserved, worth " + rs(l.lost[i] * s.price[i]) + ".") : null))));
      }
    } else out.push(note("Charts appear after your first month."));
    if (d.forecast) out.push(card("Expected demand this month", c.products.map((p, i) => row(p.n, grp(d.forecast[i]) + " " + p.u + "  (you hold " + grp(s.inv[i].q) + ")", s.inv[i].q < d.forecast[i] ? "neg" : null)), note("At your current prices, brand and service. Real demand varies by about 10%.")));
    if (d.best) out.push(card("Analyst's notes", c.products.map((p, i) => row(p.n + " best price", rs(d.best[i]))), row("Cash runway", d.runway + " months of fixed costs"), note("Best price assumes you have enough stock. If you are short of stock, charge more.")));
    out.push(seasonBars(d));
    return out;
  },
};

// ── trends, supply chain, the desk and the help box ───────────────────────
const pct = (x) => (x >= 1 ? "+" : "") + Math.round((x - 1) * 100) + "%";
const arrow = (x) => (x >= 1.05 ? "▲" : x <= 0.95 ? "▼" : "•");
const tcls = (x) => (x >= 1.05 ? "pos" : x <= 0.95 ? "neg" : null);
const FABCOL = ["#c98400", "#d0457f", "#7a52b3", "#0b7a5e", "#3b4a9c", "#d9622b"];
function fabEffect(v, i) {
  const it = v.s.inv[i], tr = v.d.trend;
  let eff = 0, top = 0;
  it.fb.forEach((w, f) => { eff += w * tr[f].v; if (w > it.fb[top]) top = f; });
  return pct(0.4 + 0.6 * eff) + " demand, mostly " + tr[top].n;
}
function fabPicker(v, i) {
  const { s, d } = v, cur = d.trend[s.fab[i]];
  return [h("div", { class: "chips" }, d.trend.map((t, f) => h("button", { type: "button", class: f === s.fab[i] ? "on" : null, "aria-pressed": String(f === s.fab[i]), onclick: () => { if (f !== s.fab[i]) act({ t: "fab", i, f }); } }, t.n + " ", h("span", { class: tcls(t.v), text: arrow(t.v) + " " + pct(t.v) })))),
    note(cur.n + " is selling " + pct(cur.v) + " against normal this month. Fabrics in trend cost a little more to buy.")];
}
PANELS.inbox = function (v) {
  const { s, d } = v, out = [];
  const st = d.st;
  out.push(card(st.finished ? "Your story" : "Chapter " + st.n + " of " + st.total, h("h4", { text: st.t }), note(st.d), st.goals.map(goalRow), st.finished ? null : note("Finish these to move your story forward.")));
  out.push(calendar(v));
  out.push(card("Your goal: sell more, in more places", row("Known in the market as", d.rank),
    d.nextRank ? [meter("Best month's sales. " + d.nextRank.n + " needs " + rsc(d.nextRank.sales), (d.peak / d.nextRank.sales) * 100, rsc(d.peak)), meter("Territories outside Surat. " + d.nextRank.n + " needs " + d.nextRank.terr, (d.terrCount / d.nextRank.terr) * 100, d.terrCount + " of " + d.nextRank.terr)] : note("You are at the top of the market."),
    row("This month's sales target", rsc(d.target)), row("Time left", d.monthsLeft + " of " + d.total + " months"), row("This month", d.seasonNote)));
  out.push(...decisions(v));
  out.push(card("Kaka's checklist", d.todo.length ? d.todo.map((t) => h("button", { class: "pick", type: "button", onclick: () => openDept(t.d) }, h("span", { text: t.t }), t.d !== "inbox" && h("small", { text: "Open " + deptName(t.d) + " ›" }))) : note("Everything is in order. End the month when you are ready."),
    btn("Stuck? Open the help box", () => showHelp())));
  out.push(card("How well each department is run", meter("Overall management score", d.mgmt, d.mgmt + " / 100"),
    DEPTS.filter((x) => d.score[x.id] != null).map((x) => h("button", { class: "pick", type: "button", onclick: () => openDept(x.id) }, meter(x.name, d.score[x.id], d.score[x.id] + " / 100", d.score[x.id] < 45 ? "#c0341d" : d.score[x.id] < 70 ? null : "#0b7a5e")))));
  if (s.last) out.push(card("Last month", row("Sales", rs(s.last.rev)), row("Net profit", rs(s.last.profit), s.last.profit < 0 ? "neg" : "pos"), s.last.news.map(note), btn("See the full report", () => showReport(v, false))));
  return out;
};
PANELS.purchase = function (v) {
  const { s, c, d } = v, out = decisions(v, "purchase"), sup = d.buy[ui.sup];
  out.push(card("Supplier", d.buy.map((b, k) => h("button", { class: "pick" + (k === ui.sup ? " on" : ""), type: "button", "aria-pressed": String(k === ui.sup), onclick: () => { ui.sup = k; renderPanel(); } }, h("b", { text: b.n + "  " + stars(b.q) }), h("small", { text: b.tag })))));
  const items = c.mfg ? [{ n: "Yarn", u: "kg", it: s.yarn, i: 0 }] : c.products.map((p, i) => ({ n: p.n, u: p.u, it: s.inv[i], i }));
  for (const x of items) {
    const key = "buy" + x.i, f = s.fab[x.i], unit = sup.unit[x.i][f], total = h("b", { text: "—" });
    const upd = () => { const q = ui.q[key] || 0, base = q * unit; total.textContent = q ? rs(base + Math.round(base * d.buyRate[ui.sup][x.i])) + (sup.gst ? " incl. " + Math.round(d.buyRate[ui.sup][x.i] * 100) + "% GST" : " (no bill)") : "—"; };
    const b = c.mfg ? Math.max(500, Math.round((d.cap * 0.2) / 400) * 100) : Math.max(5, Math.round((d.forecast ? d.forecast[x.i] : c.products[x.i].dem * 0.45) / 4 / 5) * 5);
    out.push(card(x.n, row("In stock", grp(x.it.q) + " " + x.u + (x.it.q ? " at " + rs(x.it.c) : "")), h("b", { text: "Which fabric?" }), fabPicker(v, x.i),
      row("Rate for " + d.trend[f].n, rs(unit) + " per " + x.u), qty(key, upd, [b, b * 2, b * 4]), h("div", { class: "row" }, h("span", { text: "You pay" }), total),
      btn(sup.credit ? "Buy on " + sup.credit * 30 + "-day credit" : "Buy for cash", () => { const q = ui.q[key] || 0; if (!q) return toast("Enter a quantity first.", true); act({ t: "buy", i: x.i, q, sup: ui.sup, f }); ui.q[key] = 0; }, "pri")));
    upd();
  }
  if (!c.mfg) out.push(card("Storage", meter("Space used in the " + c.storeName, (d.storeUsed / d.storeCap) * 100, grp(d.storeUsed) + " / " + grp(d.storeCap)), note("Expand it in Operations.")));
  out.push(card("Standing orders", note(s.auto ? "On. Stock is reordered every month from " + d.buy[s.autoSup].n.toLowerCase() + " in the fabrics picked above." : "Off. You are buying by hand every month."), btn("Manage in Supply Chain", () => openDept("logistics"))));
  out.push(card("Supplier dues", row("Due at this month end", rs(s.payb[0])), row("Next month", rs(s.payb[1])), row("Month after", rs(s.payb[2])), row("Credit limit", rsc(d.creditLimit))));
  out.push(seasonBars(d));
  return out;
};
PANELS.trends = function (v) {
  const { s, d } = v, out = [], n = d.trend[0].hist.length;
  const sorted = d.trend.map((t, f) => ({ t, f })).sort((a, b) => b.t.v - a.t.v);
  out.push(card("What buyers want this month", sorted.map(({ t, f }) => h("div", { class: "card", style: "padding:10px" },
    meter(t.n, ((t.v - 0.6) / 1) * 100, arrow(t.v) + " " + pct(t.v), t.v >= 1.05 ? "#0b7a5e" : t.v <= 0.95 ? "#c0341d" : null),
    note((t.ch ? (t.ch > 0 ? "Up " : "Down ") + Math.abs(t.ch) + " points on last month. " : "Unchanged on last month. ") + (t.next == null ? "" : t.next > 0 ? "Heading up next month. " : t.next < 0 ? "Cooling next month. " : "Holding steady next month. ") + "It is " + Math.round(d.hold[f] * 100) + "% of your stock."))),
    note("The percentage is how that fabric sells against a normal month. Stock what is in trend and your whole range sells faster." + (d.trend[0].next == null ? " Billing software in Analytics shows where each trend is heading next." : ""))));
  if (n > 1) out.push(card("How the trends have moved", chart((g, w, hh) => plot(g, w, hh, { labels: d.trend[0].hist.map((_, k) => MON[(((s.m - (n - 1 - k)) % 12) + 12) % 12]), lines: d.trend.map((t, f) => ({ data: t.hist.map((x) => (x - 1) * 100), color: FABCOL[f] })), fmt: (x) => Math.round(x) + "%" })), legend(...d.trend.map((t, f) => [FABCOL[f], t.n]))));
  out.push(card("What each territory likes", row("Surat", "follows the trend"), d.terr.map((t) => row(t.n, t.fab + (t.on ? "" : "  (not entered)"))), note("A territory orders more when its favourite fabric is a big share of your stock.")));
  out.push(card("Reading the seasons", note("Cotton and linen peak in the summer. Georgette and silk blends peak around Navratri, Diwali and the wedding months. Rayon and polyester hold up through the monsoon. On top of the seasons, fashion swings month to month.")));
  return out;
};
PANELS.logistics = function (v) {
  const { s, c, d } = v, out = decisions(v, "logistics"), l = s.last;
  const outside = l && l.terr ? Object.values(l.terr).reduce((a, b) => a + b, 0) : 0;
  out.push(card("Distribution at a glance", row("Markets served", "Surat + " + d.terrCount + " more"), l ? row("Sold outside Surat last month", rs(outside)) : null, l && l.onTime != null ? row("Territories delivered on time", l.onTime + "%", l.onTime < 100 ? "neg" : "pos") : null, l && l.exp.Freight ? row("Freight paid", rs(l.exp.Freight)) : null, meter("Supply chain score", d.score.logistics, d.score.logistics + " / 100")));
  out.push(card("Logistics partner", seg(c.logiName.map((n, k) => n + (k ? " " + rsShort(c.logiCost[k]) : "")), s.logi, (x) => act({ t: "logi", v: x })), note("The first delivers on time within Gujarat, the second to neighbouring states, the third anywhere in India with cheaper freight per consignment. Monthly retainer.")));
  out.push(card("E-way bill desk", seg(["Off", "On " + rsShort(c.ewayCost) + " a month"], s.eway ? 1 : 0, (x) => act({ t: "eway", v: x })), d.ewayBlocked ? h("p", { class: "note neg", text: "Blocked: two or more GSTR-3B returns are pending. File them to unblock." }) : null, note("Goods worth more than ₹50,000 moving by road need an e-way bill. Without one a consignment can be stopped at a check post and fined 200% of the tax, or ₹10,000 if that is more.")));
  out.push(card("Standing orders", seg(["Off", "On"], s.auto, (x) => act({ t: "auto", v: x, sup: s.autoSup })), s.auto ? [h("b", { text: "Reorder from" }), seg(d.buy.map((b) => b.n), s.autoSup, (x) => act({ t: "auto", v: 1, sup: x }))] : null,
    note(c.mfg ? "Reorders yarn after every month so the looms stay fed, in the fabric picked in Procurement. You still plan production yourself." : "Reorders every product after each month to cover the demand you just saw, in the fabrics picked in Procurement. It orders less if cash, credit or space runs short.")));
  d.terr.forEach((t) => out.push(card(t.n + ", " + t.st, row("Market size", "+" + Math.round(t.size * 100) + "% buyers"), row("Favourite fabric", t.fab), row("Tax on the invoice", t.inter ? "IGST (another state)" : "CGST + SGST, half each"), row("Freight", Math.round(t.fr * 1000) / 10 + "% of sales"),
    h("b", { text: t.on ? "Rules here" : "Rules you must keep" }), t.rules.map((x) => h("p", { class: "note " + (x.ok ? "pos" : "neg"), text: (x.ok ? "✓ " : "✗ ") + x.t })),
    t.on ? [row("Sales here last month", rs(t.last)), t.ok ? null : note("Each broken rule cuts your orders here until you fix it.")] : [btn("Start selling here for " + rsc(t.cost), () => act({ t: "enter", id: t.id }), "pri", s.cash < t.cost || s.compliance < t.comp || (t.inter && s.scheme === "comp")), t.inter && s.scheme === "comp" ? note("You are on the composition scheme, which does not allow sales to other states. Switch to regular GST in GST & Tax.") : null, s.compliance < t.comp ? note("Your GST compliance rating is " + Math.round(s.compliance) + ". File returns on time to raise it.") : null])));
  return out;
};
const goalRow = (g) => h("button", { class: "goal" + (g.done ? " done" : ""), type: "button", disabled: g.done, onclick: () => goGoal(g) }, h("i", { "aria-hidden": "true" }), h("span", { text: g.t }), g.done ? h("small", { text: "Done" }) : h("small", { text: g.d === "next" ? "End month" : deptName(g.d) }));
function calendar(v) {
  const { s, d } = v, mo = s.m % 12, comp = s.scheme === "comp", items = [], filed = s.pending.length === 0;
  if (!comp && s.m > 0) items.push(["11", "GSTR-1 for " + MON[(mo + 11) % 12], filed], ["20", "GSTR-3B for " + MON[(mo + 11) % 12], filed]);
  if (comp && mo % 3 === 0 && s.m > 0) items.push(["18", "Composition tax for the quarter", filed]);
  if ([2, 5, 8, 11].includes(mo)) items.push(["15", d.est.need > 0 ? "Advance tax, about " + rs(d.est.need) : "Advance tax: nothing due", d.est.need <= 0]);
  if (d.itr) { const o = d.itr[d.itr.best]; items.push([o.months === 0 && !o.late ? "31" : "—", "Income tax return, " + (o.late ? "late" : "by 31 " + (o.audit ? "October" : "August")), false]); }
  if (mo === 11) items.push(["31", "Financial year closes", false]);
  items.sort((a, b) => (parseInt(a[0], 10) || 40) - (parseInt(b[0], 10) || 40));
  return card("Tax dates in " + d.month + " " + d.cal, items.length ? h("div", { class: "cal" }, items.map(([a, b, ok]) => h("div", { class: ok ? "ok" : null }, h("b", { text: a }), h("span", { text: b }), ok ? h("small", { text: "Done" }) : null))) : note("Nothing is due this month."));
}
const FAQ = [
  ["How do I win?", "Finish all nine chapters. To get there, grow your monthly sales and sell in more territories. Each reputation level needs a best-month sales figure and a number of territories outside Surat. The Desk shows both bars. You have 36 months, and running out of cash and credit ends the game early."],
  ["What should I do every month?", "Check the trend ticker, buy or produce stock in the fabrics that are in demand, set prices, answer the decisions on your Desk, check the tax dates, then press End month. The red dots show which departments need you."],
  ["How do I boost sales fastest?", "Four levers multiply each other: brand (Marketing), stock on the shelf in trending fabrics (Procurement, Trends), enough people to serve buyers (HR), and more territories (Supply Chain). Fix whichever is weakest first. The scorecard on the Desk shows it."],
  ["What is the fabric trend ticker?", "It shows how each fabric is selling against a normal month. Plus 20% means a fifth more buyers for stock in that fabric. Trends move every month with the seasons and with fashion. Your stock keeps the fabric you bought it in, so a wrong bet stays on the shelf until it sells."],
  ["How do I sell in other cities and states?", "Open Supply Chain and pay the entry cost for a territory. Each one brings extra buyers but has rules: a logistics partner who can deliver there on time, e-way bills, a minimum GST compliance rating, and either the local credit norm or a fair return policy. A broken rule cuts your orders there."],
  ["What is an e-way bill?", "A document generated online before goods worth more than ₹50,000 move by road. Trucks without one can be stopped and fined. Turn on the e-way bill desk in Supply Chain before you ship to another territory."],
  ["What is the difference between IGST and CGST plus SGST?", "A sale inside Gujarat carries CGST and SGST, half each. A sale to another state carries IGST at the same total rate. The right one goes on the invoice for you. You see the split when you file."],
  ["How does the story work?", "The card at the top left shows your chapter and its goals. Tap a goal to go to the right department. Finish all of them and the story moves on. Your answers to people change who stays with you and how it ends."],
  ["Regular GST or the composition scheme?", "Composition is simple: 1% of turnover each quarter. You get no input credit, buyers cannot claim credit from you, and you cannot sell to other states. It suits a small shop selling locally. Switch to regular GST before you grow beyond Gujarat or past ₹1.5 crore."],
  ["Why do lehengas carry more GST?", "Readymade garments up to ₹2,500 a piece carry 5% GST. Above that they carry 18%. Sarees are taxed as fabric in this game, so they stay at 5% at any price. Sources disagree on costly sarees, so check with an accountant in real life."],
  ["How is my income tax worked out?", "You are a sole proprietor, so profit is your income. Each April you file for the year before and choose: presumptive income (6% of digital and 8% of cash turnover) or actual profit from your books. Income up to ₹12 lakh pays no tax. The return is due by 31 August."],
  ["What is advance tax?", "Income tax paid during the year: 15% by 15 June, 45% by 15 September, 75% by 15 December and all of it by 15 March. If you will use presumptive income, one payment by 15 March is enough. Falling short costs 1% a month."],
  ["When must I register for PF and ESI?", "ESI from 10 people and provident fund from 20. Register in HR. If you wait, arrears build up."],
  ["What is GST input credit?", "The GST you paid on purchases that came with a proper bill. It is set off against the GST you collected on sales, and you pay only the difference. The unregistered supplier gives no bill, so no credit."],
  ["Why is my profit positive but my cash falling?", "Stock you bought, credit you gave buyers and loan repayments all use cash without being expenses. Watch Buyers owe you and Supplier dues in Accounts, and collect early if you are tight."],
  ["What are standing orders?", "An instruction in Supply Chain to reorder stock automatically after each month, from the supplier you choose, in the fabric picked for each product. It saves you from opening a month with empty shelves."],
  ["Which supplier should I use?", "The unregistered supplier is cheapest but lower quality, cash only and with no GST bill. The registered trader is the balanced choice. The premium mill costs more, lifts quality and satisfaction, and gives 60 days to pay."],
  ["How should I price?", "Near the market price sells steadily. Go higher when you cannot keep up with demand, lower to clear slow or out-of-fashion stock. Analytics upgrades show the exact market price and a suggested price."],
  ["Why are buyers not being served?", "Your sales and handling staff can only deal with so much business a month. If the report says your team served under 100% of buyers, hire in HR."],
  ["How do I raise my management score?", "Each department has a score out of 100 on the Desk. Tap a low one to open that department. The score rewards full shelves, on-time deliveries, happy staff and customers, clean GST filing and healthy cash."],
  ["How do I move around?", "Tap the street to walk there, or use the arrow keys or W A S D. Tap a stall to walk up and open it. Drag to look around, pinch or scroll to zoom. The buttons at the bottom open any department straight away."],
];
function showHelp() {
  const box = h("div", { style: "display:grid;gap:10px" });
  const search = h("input", { class: "field", type: "search", placeholder: "Search help: GST, trend, credit, e-way…", "aria-label": "Search help" });
  const go = (id) => () => { closeModal(); openDept(id); };
  const draw = () => {
    const q = search.value.trim().toLowerCase(), kids = [], d = view && view.d;
    if (d && view.phase === "play" && !q) {
      const fix = d.tips.filter((t) => !t.g), grow = d.tips.filter((t) => t.g);
      const list = (arr) => arr.map((t) => h("button", { class: "pick", type: "button", onclick: go(t.d) }, h("b", { text: t.t }), h("span", { text: t.w }), h("small", { text: "Open " + deptName(t.d) + " ›" })));
      kids.push(card("Do this first", fix.length ? list(fix) : note("Nothing is on fire. Look at the growth ideas below.")));
      if (grow.length) kids.push(card("Ways to speed up your business", list(grow)));
      const weak = DEPTS.filter((x) => d.score[x.id] != null).sort((a, b) => d.score[a.id] - d.score[b.id]).slice(0, 3);
      kids.push(card("Your weakest departments", weak.map((x) => h("button", { class: "pick", type: "button", onclick: go(x.id) }, meter(x.name, d.score[x.id], d.score[x.id] + " / 100", d.score[x.id] < 45 ? "#c0341d" : null)))));
    }
    const hits = FAQ.filter(([a, b]) => !q || (a + " " + b).toLowerCase().includes(q));
    kids.push(card(q ? "Answers" : "How things work", hits.length ? hits.map(([a, b]) => h("details", { open: !!q && hits.length < 4 }, h("summary", { text: a }), h("p", { text: b }))) : note("Nothing matches that. Try a shorter word.")));
    box.replaceChildren(...kids);
  };
  search.addEventListener("input", draw);
  draw();
  modal("help", h("h1", null, "Help"),
    search, box, btn("Back to the game", closeModal, "pri"));
}
function showReport(v, fresh) {
  const { s, c, d } = v, l = s.last, tsum = l.terr ? Object.values(l.terr).reduce((a, b) => a + b, 0) : 0;
  modal("report", h("h1", null, MON[l.m % 12] + ", Year " + (Math.floor(l.m / 12) + 1) + " closed"),
    h("div", null, h("div", { class: "note", text: "Sales for the month" }), h("div", { class: "big", text: rs(l.rev) }), l.target ? h("div", { class: l.hit ? "pos" : "neg", text: l.hit ? "Target of " + rs(l.target) + " met" : "Target of " + rs(l.target) + " missed" }) : null),
    card("The month in numbers", row("Sales", rs(l.rev)), row("Cost of goods sold", "-" + rs(l.cogs)), row("Running costs", "-" + rs(Object.values(l.exp).reduce((a, b) => a + b, 0))), row("Net profit", rs(l.profit), l.profit < 0 ? "neg" : "pos"), row("Cash in the bank", rs(l.cash), "tot")),
    card("What sold", c.products.map((p, i) => row(p.n, "sold " + grp(l.sold[i]) + " of " + grp(l.dem[i]) + " wanted", l.lost[i] > l.dem[i] * 0.15 ? "neg" : null)), l.reach < 100 ? note("Your team could only serve " + l.reach + "% of the buyers who came.") : null),
    tsum > 0 ? card("Where it sold", row("Surat", rs(l.rev - tsum)), d.terr.filter((t) => l.terr[t.id] != null).map((t) => row(t.n, rs(l.terr[t.id]))), row("Territories delivered on time", l.onTime + "%", l.onTime < 100 ? "neg" : "pos")) : null,
    l.news.length ? card("News", l.news.map((n) => h("p", { style: "margin:0", text: n }))) : null,
    btn(fresh && v.phase === "over" ? "See how your story ends" : "Continue", () => { closeModal(); if (fresh) beat(); }, "pri"));
}
