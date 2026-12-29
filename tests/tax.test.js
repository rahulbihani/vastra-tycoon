const T = require("../game/tax.js"), a = require("node:assert"), L = 1e5;
// worked by hand
a.equal(T.income(4 * L).total, 0); a.equal(T.income(12 * L).total, 0);
a.equal(T.income(16 * L).total, 124800);           // 20k+40k+60k = 1.2L, +4%
a.equal(T.income(24 * L).total, 312000);           // 3L +4%
a.equal(T.income(1210000).total, 10400);           // marginal relief: tax = 10,000
a.equal(T.income(1300000).total, 78000);           // 75,000 +4%, relief over
a.equal(T.income(50 * L).total, 1123200);          // 3L + 7.8L = 10.8L +4%
a.equal(T.income(60 * L).total, Math.round(13.8 * L * 1.1 * 1.04));
a.equal(T.income(5010000).total, Math.round((10.8 * L + 10000) * 1.04)); // surcharge relief
for (let x = 0, p = 0; x < 3e7; x += 5000) { const t = T.income(x).total; a.ok(t >= p && t - p <= 5000 * 1.04 + 2, "cliff at " + x); p = t; }
a.equal(T.lateFee(10, 50 * L), 500); a.equal(T.lateFee(100, 50 * L), 2000); a.equal(T.lateFee(300, 6e7), 10000); a.equal(T.lateFee(100, 1, true), 500);
a.equal(T.gstRate({ garment: true }, 2500), 0.05); a.equal(T.gstRate({ garment: true }, 2501), 0.18); a.equal(T.gstRate({}, 9000), 0.05);
let o = T.options({ turnover: 1e7, cash: 0, profit: 20 * L }); a.ok(o.pres.ok); a.equal(o.pres.income, 6 * L); a.equal(o.books.income, 20 * L);
a.ok(!T.options({ turnover: 2.5e7, cash: 0.4, profit: 1 }).pres.ok); a.ok(T.options({ turnover: 2.5e7, cash: 0.03, profit: 1 }).pres.ok); a.ok(!T.options({ turnover: 3.1e7, cash: 0, profit: 1 }).pres.ok);
a.equal(T.deferment(100000, [15000, 45000, 75000, 100000]), 0); a.equal(T.deferment(100000, [0, 0, 0, 0]), 450 + 1350 + 2250 + 1000); a.equal(T.deferment(100000, [0, 0, 0, 0], true), 1000);
console.log("tax tests pass");
