/* Story mode: people, chapters, scenes and endings. Pure functions of the saved game.
   A scene is { lines: [[who, text]], choices?: [{ l, reply, ...effects }], fx? }. The last choice never costs money. */
const Story = (() => {
  const CAST = {
    me: { n: "You" },
    kaka: { n: "Ramnik Kaka", r: "Tea stall owner, retired trader", skin: "#b9825a", hair: "#e9e4da", cloth: "#f2ead8", acc: "#c21f4e", tache: 1, cap: 1 },
    meera: { n: "Meera Shah", r: "Chartered accountant", skin: "#c99168", hair: "#231a1a", cloth: "#0b6e69", acc: "#f0b429", long: 1, specs: 1 },
    iyer: { n: "Lakshmi Iyer", r: "Bank manager", skin: "#99643f", hair: "#3a3232", cloth: "#5a2d82", acc: "#e8c15a", long: 1, bindi: 1 },
    vikram: { n: "Vikram Khanna", r: "Khanna Textiles, your rival", skin: "#d6a27a", hair: "#15110f", cloth: "#20304f", acc: "#d8d8d8", collar: 1 },
    salim: { n: "Salim", r: "Your floor master", skin: "#a8714a", hair: "#2a2420", cloth: "#3f7d4e", acc: "#f4efe2", beard: 1 },
    ba: { n: "Ba", r: "Your grandmother", skin: "#c08d66", hair: "#f1eeea", cloth: "#ffffff", acc: "#c21f4e", long: 1, veil: 1, bindi: 1 },
    riya: { n: "Riya", r: "A beginner, first week in the market", skin: "#bb8258", hair: "#1c1512", cloth: "#e2662b", acc: "#ffd772", long: 1 },
  };
  const sumMkt = (s) => s.mkt[0] + s.mkt[1] + s.mkt[2];
  // d = the department that helps with a goal. ok(s, c, A) looks at the saved game only.
  const CH = [
    { t: "The empty shelf", d: "April. You have the keys, the rent is due, and nothing to sell.", goals: [
      { t: (c) => (c.mfg ? "Buy yarn for the looms" : "Buy your first stock"), d: "purchase", ok: (s) => s.flag.bought },
      { t: (c) => (c.mfg ? "Run your first production" : "Set aside money for marketing"), d: (c) => (c.mfg ? "operations" : "marketing"), ok: (s, c) => (c.mfg ? s.flag.made : sumMkt(s) > 0) },
      { t: () => "End your first month", d: "next", ok: (s) => s.flag.month >= 1 },
    ], win: { brand: 4 }, gift: "Word gets round. Brand up." },
    { t: "Your name on a bill", d: "A business the government can see is a business a bank can trust.", goals: [
      { t: () => "File your first GST return", d: "tax", ok: (s) => s.flag.filed >= 1 },
      { t: () => "Hire one more person", d: "hr", ok: (s) => s.flag.hired },
      { t: (c, A) => "Sell " + A.inr(c.goals[0] * 0.45) + " in a month", d: "sales", ok: (s, c) => s.peak >= c.goals[0] * 0.45 },
    ], win: { compliance: 6 }, gift: "Compliance rating up." },
    { t: "People remember", d: "Anyone can sell once. The market is watching whether they come back.", goals: [
      { t: () => "Bring brand strength to 30", d: "marketing", ok: (s) => s.brand >= 30 },
      { t: () => "Bring customer satisfaction to 62", d: "cr", ok: (s) => s.sat >= 62 },
      { t: () => "End a month in profit", d: "accounts", ok: (s) => s.flag.profit >= 1 },
    ], win: { sat: 5, morale: 5 }, gift: "Customers and staff are happier." },
    { t: "Beyond Ring Road", d: "Surat knows you now. The next city does not.", goals: [
      { t: () => "Open the e-way bill desk", d: "logistics", ok: (s) => s.eway },
      { t: () => "Start selling in Ahmedabad", d: "logistics", ok: (s) => s.terr.ahd },
      { t: (c, A) => "Sell " + A.inr(c.goals[0] * 0.8) + " in a month", d: "sales", ok: (s, c) => s.peak >= c.goals[0] * 0.8 },
    ], win: { brand: 5 }, gift: "Ahmedabad is talking. Brand up." },
    { t: "The first March", d: "Everyone in the trade remembers their first year-end.", goals: [
      { t: () => "Close your first financial year", d: "next", ok: (s) => s.m >= 12 },
      { t: () => "File your income tax return", d: "tax", ok: (s) => s.flag.itr >= 1 },
      { t: () => "Hold a compliance rating of 75", d: "tax", ok: (s) => s.compliance >= 75 },
    ], win: { compliance: 5, brand: 3 }, gift: "The bank notices clean books." },
    { t: "Khanna's price war", d: "Someone has decided the street is too small for both of you.", goals: [
      { t: () => "Bring brand strength to 50", d: "marketing", ok: (s) => s.brand >= 50 },
      { t: (c, A) => "Sell " + A.inr(c.goals[0]) + " in a month", d: "sales", ok: (s, c) => s.peak >= c.goals[0] },
      { t: () => "Keep staff morale at 60 or more", d: "hr", ok: (s) => s.morale >= 60 },
    ], win: { brand: 6 }, gift: "You held your ground. Brand up." },
    { t: "Across the state line", d: "A new state means a new tax on the bill, a longer road and different habits.", goals: [
      { t: () => "Be on regular GST", d: "tax", ok: (s) => s.scheme === "reg" },
      { t: () => "Sell in three cities outside Surat", d: "logistics", ok: (s, c, A) => A.terrLive(s).length >= 3 },
      { t: () => "Meet every rule in every city", d: "logistics", ok: (s, c, A) => { const on = A.terrLive(s); return on.length >= 3 && on.every((t) => A.terrRules(s, c, t).every((r) => r.ok)); } },
    ], win: { brand: 5, morale: 5 }, gift: "Trucks with your name on them. Brand and morale up." },
    { t: "A name in the market", d: "People have started asking what you think cotton will do next month.", goals: [
      { t: (c, A) => "Sell " + A.inr(c.goals[1]) + " in a month", d: "sales", ok: (s, c) => s.peak >= c.goals[1] },
      { t: () => "Sell in four cities outside Surat", d: "logistics", ok: (s, c, A) => A.terrLive(s).length >= 4 },
      { t: () => "Bring brand strength to 65", d: "marketing", ok: (s) => s.brand >= 65 },
    ], win: { brand: 6, sat: 5 }, gift: "Buyers now come to you." },
    { t: "Seth", d: "There is a chair by Kaka's stall that nobody else sits in.", goals: [
      { t: (c, A) => "Sell " + A.inr(c.goals[2]) + " in a month", d: "sales", ok: (s, c) => s.peak >= c.goals[2] },
      { t: () => "Sell in five cities outside Surat", d: "logistics", ok: (s, c, A) => A.terrLive(s).length >= 5 },
      { t: () => "Close two financial years", d: "next", ok: (s) => s.m >= 24 },
    ], win: { morale: 10, brand: 5 }, gift: "The chair is yours." },
  ];
  const k = (c) => c.mktScale / 10000;
  const R1 = (x) => Math.round(x / 500) * 500;
  const S = {
    ch0: (s, c) => ({ lines: [
      ["ba", "You reached? You ate? Good. Now listen, {me}. Your grandfather sold cloth off a bicycle. You have four walls and a shutter. Start from there."],
      ["kaka", "So you are the one who took the " + (c.mfg ? "old shed in Sachin" : c.b2b ? "corner godown" : "empty shop on Ring Road") + ". I am Ramnik. Everybody says Kaka. Thirty-one years in cloth, four years in tea. Tea is more honest."],
      ["me", "I'm {me}. {biz} opens today."],
      ["kaka", c.mfg ? "Opens with what? Looms without yarn are furniture. Buy yarn first, then plan the looms." : "Opens with what? I can see your back wall from the road. Buy stock first, then talk about opening."],
      ["kaka", "Look at which fabric is moving before you buy. Then come and tell me I was wrong. People enjoy that."],
    ] }),
    ch1: (s) => ({ lines: [
      ["meera", "You must be {me}. Meera Shah. I do the books for half this lane, and I would like yours to be the boring half."],
      ["meera", s.scheme === "comp" ? "You are on the composition scheme: one percent of turnover, once a quarter. Simple. But you cannot give a tax invoice, claim credit or sell outside Gujarat. Come to me before you outgrow it." : "You are on regular GST. You collect tax on sales, take away what you paid on purchases, and send the rest by the 20th. Bills with no GST on them give you no credit, however cheap they look."],
      ["meera", "One late return costs you fifty rupees a day. Two late returns and your trucks stop moving, because the portal blocks your e-way bills. Nobody warns you about the second part."],
      ["me", "You just did."],
    ] }),
    ch2: () => ({ lines: [
      ["salim", "I heard you are hiring. Salim. Nineteen years on the floor. I can tell a bad dye lot by the smell."],
      ["me", "What do you see when you look at {biz}?"],
      ["salim", "People come in. I have not yet seen the same person come in twice. Fix that and I will stay a long time."],
    ] }),
    ch3: () => ({ lines: [
      ["kaka", "Ahmedabad. Two hundred and sixty kilometres. In my day that was a two-day argument with a truck driver."],
      ["meera", "Same state, so it is still CGST and SGST on the bill. But anything above fifty thousand rupees on the road needs an e-way bill. Get the desk running before the first truck leaves."],
    ] }),
    ch4: () => ({ lines: [
      ["meera", "March is coming. As sole proprietor, the profit of {biz} is your income. There is no company to hide behind."],
      ["meera", "You will have a choice: declare a fixed share of turnover, or your actual profit from the books. The cheaper one changes from year to year. Compare before you file."],
      ["me", "And the money I take home every month?"],
      ["meera", "Not an expense. Everyone asks. Everyone is disappointed."],
    ] }),
    ch5: () => ({ lines: [
      ["vikram", "{me}, yes? Vikram Khanna. My father built Khanna Textiles. I am going to be generous and tell you this in person."],
      ["vikram", "From this week I sell below your price. I can do it for three months. Can you?"],
      ["kaka", "He did this to me in '09. I matched him rupee for rupee. That is why I sell tea."],
      ["kaka", "Do not fight him on price. Be the shop they would miss."],
    ], fx: { fx: ["mkt", 0.9, 3] } }),
    ch6: (s) => ({ lines: [
      ["iyer", "I have had a call from a distributor in Mumbai asking whether you pay on time. I said yes. Please do not make a liar of me."],
      ["meera", "Outside Gujarat the bill carries IGST instead. Buyers there claim it as credit, so they check your filing record before they check your cloth." + (s.scheme === "comp" ? " And composition ends here, {me}. Switch to regular GST before you take one order from another state." : "")],
    ] }),
    ch7: () => ({ lines: [
      ["salim", "Yesterday a boy at the bus stand was selling a scarf. He said, this is {biz} quality. It was not ours."],
      ["me", "Someone is copying us?"],
      ["salim", "Someone is using your name to mean good. You should sit with that for a minute before you get angry."],
    ] }),
    ch8: () => ({ lines: [
      ["kaka", "See that chair? Hirabhai sat there till '98. Then nobody."],
      ["me", "Why nobody?"],
      ["kaka", "To sit there you must be big enough that people need you and decent enough that they do not mind. Usually it is one or the other."],
    ] }),
    ch9: () => ({ lines: [["kaka", "Sit."], ["me", "Kaka, that's Hirabhai's chair."], ["kaka", "It is a chair, {me}. Sit. Your tea is getting cold."]] }),
    rescue: () => ({ lines: [
      ["iyer", "I am sorry, {me}. The account cannot go further. I have to close it at five o'clock."],
      ["ba", "Do not argue with me. The bangles were sitting in a cupboard for forty years. Now they are doing some work."],
      ["me", "Ba, I can't take that."],
      ["ba", "You already have. I went to the bank at four. This happens one time only, so be cleverer now."],
    ] }),
    // life happens
    flood: (s, c) => ({ lines: [["salim", "The water came into our lane last night. The house is standing. Everything on the floor is gone. I will work today, only I may leave early."]], choices: [
      { l: "Give " + inr(R1(12000 * k(c))) + " and a week off", cost: R1(12000 * k(c)), morale: 12, vals: { kind: 2 }, reply: "Salim does not say anything for a while. Then: \"I will remember this, {me}.\"" },
      { l: "Send help from the staff, paid hours", morale: 5, vals: { kind: 1 }, reply: "By evening four of your people are knee-deep in Salim's front room with buckets." },
      { l: "Ask him to finish the shift", morale: -10, vals: { kind: -2, bold: 1 }, reply: "He finishes the shift. He finishes every shift after that too, exactly on time and not a minute more." },
    ] }),
    label: (s, c) => ({ lines: [["vikram", "Peace offering. I have rolls of \"pure silk\" labels. You have polyester blend. Nobody in this city owns a microscope."]], choices: [
      { l: "Tell him to leave", vals: { honest: 2 }, compliance: 2, reply: "\"Your loss,\" he says, and leaves the labels on your counter anyway. Kaka uses them to light the stove." },
      { l: "Use them on one lot for " + inr(R1(30000 * k(c))), gain: R1(30000 * k(c)), vals: { honest: -3, bold: 1 }, risk: { p: 0.5, pen: R1(70000 * k(c)), msg: "A buyer had the cloth tested. You refunded everyone and paid a fine." }, sat: -6, reply: "The lot sells in two days. You find you are listening for the phone." },
      { l: "Report it to the traders' association", brand: 3, vals: { honest: 2, bold: 1 }, reply: "The association sends Vikram a letter. He frames it." },
    ] }),
    wedding: (s, c) => ({ lines: [["ba", "Your cousin's wedding is on the 24th. I have already told everyone you are coming, so this is not a question."], ["salim", "The 24th is our busiest Saturday of the year."]], choices: [
      { l: "Close early and bring the whole staff (" + inr(R1(15000 * k(c))) + ")", cost: R1(15000 * k(c)), morale: 14, vals: { kind: 2 }, reply: "Salim dances. Nobody at {biz} speaks of anything else for a week." },
      { l: "Go for one evening, leave Salim in charge", morale: 4, skill: 5, reply: "You arrive during dessert. Ba saves you a plate and says nothing, loudly." },
      { l: "Stay and sell", brand: 5, morale: -4, vals: { bold: 1, kind: -1 }, reply: "Your best Saturday yet. At eleven at night your phone shows forty-one photos of a wedding." },
    ] }),
    iyer1: (s) => ({ lines: [["iyer", "I read your returns. All of them. It is a hobby. " + (s.compliance >= 75 ? "Yours are clean, so I can offer you a festival loan without asking for collateral." : "Yours are untidy. I can still offer a small loan, but I would rather you fixed the filing.")]], choices: [
      { l: "Take " + inr(R1(s.eq0 * (s.compliance >= 75 ? 0.5 : 0.2))), loan: R1(s.eq0 * (s.compliance >= 75 ? 0.5 : 0.2)), vals: { bold: 1 }, reply: "\"One percent a month,\" says the manager, sliding the form across. \"I also read repayment schedules.\"" },
      { l: "Not now, thank you", reply: "\"Good,\" says the manager. \"People who say no the first time usually pay the second time.\"" },
    ] }),
    poach: (s, c) => (s.st.vals.kind >= 2 ? { lines: [["salim", "Khanna offered me double. I told him about the flood, and what you did. He did not understand the story, so I came back."]], fx: { morale: 8, skill: 5 } }
      : { lines: [["salim", "Khanna offered me double. I wanted you to hear it from me."]], choices: [
        { l: "Match it (" + inr(R1(20000 * k(c))) + ")", cost: R1(20000 * k(c)), morale: 5, reply: "He stays. It is a good arrangement, and only an arrangement." },
        { l: "Ask him to stay, and say why", vals: { kind: 1 }, chance: 0.6, miss: "Salim thanked you, and left on Friday.", missStaff: "ops", morale: 6, reply: "He looks at the floor he has swept for a year. \"Ask me again on Monday,\" he says." },
        { l: "Wish him well", staff: { ops: -1 }, morale: -8, reply: "He leaves the keys on your desk, polished." },
      ] }),
    supplier: (s, c) => ({ lines: [["kaka", "Old Jivan, who sends you half your cloth. His wife is in hospital. He will not ask you for early payment. So I am asking."]], choices: [
      { l: "Send him " + inr(R1(25000 * k(c))) + " today", cost: R1(25000 * k(c)), vals: { kind: 2 }, fx: ["cost", 0.92, 4], reply: "For the next four months Jivan's rates come in lower than anyone's. He never mentions it. Nor do you." },
      { l: "Pay on the due date, not a day later", vals: { honest: 1 }, reply: "The money reaches Jivan the morning it is due. Kaka nods. It is a nod with a small gap in it." },
    ] }),
    gamble: (s, c) => ({ lines: [["riya", "Hello, I run a store in Dubai's Meena Bazaar and I need a festival collection in five weeks. Everyone else said no."]], choices: [
      { l: "Stake " + inr(R1(60000 * k(c))) + " on samples and overtime", cost: R1(60000 * k(c)), vals: { bold: 2 }, brand: 8, fx: ["boost", 1.35, 2], reply: "You sleep in the building for nine days. The collection flies out with an hour to spare, and the photographs reach Surat before the bill does." },
      { l: "Promise half of it, honestly", vals: { honest: 1 }, brand: 3, reply: "\"Half, on time, is more than anyone else offered,\" says the voice on the phone." },
      { l: "Say no", reply: "You say no kindly. You think about it on and off until Diwali." },
    ] }),
    bribe: (s, c) => ({ lines: [["me", "A man in a grey safari suit has been standing by the counter for ten minutes, admiring nothing."], ["meera", "I can hear him breathing on the phone. Whatever he is hinting at, {me}, the answer is that your returns are filed and he can read them."]], choices: [
      { l: "\"Please check whatever you like\"", vals: { honest: 2 }, compliance: 5, reply: "He checks for two hours, finds a missing comma, and leaves. Meera sends you a sticker." },
      { l: "Slip him " + inr(R1(8000 * k(c))), cost: R1(8000 * k(c)), vals: { honest: -3 }, risk: { p: 0.4, pen: R1(50000 * k(c)), msg: "The man in the safari suit was caught, and your name was in his diary. Your books were audited and you were fined." }, reply: "He smiles for the first time. He will be back in the spring. They always are." },
      { l: "Offer tea and wait him out", vals: { bold: 1 }, reply: "Four cups. Then he remembers an appointment." },
    ] }),
    visit: (s) => ({ lines: [["ba", "So this is it. " + (s.sat >= 60 ? "People are smiling. Good. And nobody knew I was your Ba, so they were not pretending." : "The girl at the counter did not look up when I came in. I am only telling you because nobody else will.")], ["ba", "Your grandfather would have complained about the lights. That is how you would know he was proud."]], fx: { morale: 5, brand: 2 } }),
    khanna: (s, c) => ({ lines: [["vikram", "I'll say it quickly. The bank has called my loans. Sixty people work for us. I have come to the last person I wanted to ask."]], choices: [
      { l: "Take on his staff and orders (" + inr(R1(80000 * k(c))) + ")", cost: R1(80000 * k(c)), vals: { kind: 3 }, brand: 8, skill: 8, fx: ["boost", 1.25, 3], reply: "Vikram hands you a list of names, not accounts. He knows every one of them by heart. That surprises you." },
      { l: "Buy his stock at a hard discount", vals: { bold: 2, kind: -1 }, fx: ["cost", 0.85, 3], reply: "He signs without reading. For three months your cost price is the envy of the lane." },
      { l: "\"You told me to survive three months\"", vals: { kind: -2 }, reply: "He laughs, a little. \"I did say that.\" The Khanna shutter comes down on a Tuesday." },
    ] }),
    mirror: () => ({ lines: [["riya", "Excuse me, are you {me}? I took the empty shop at the end. Everyone says I should ask you, but also that you are very busy."], ["me", "What do you have in the shop?"], ["riya", "...Nothing yet."]], choices: [
      { l: "\"Then sit. I'll order tea.\"", vals: { kind: 2 }, brand: 4, reply: "You talk until the shutters come down. From his stall Kaka watches, very pleased with himself." },
      { l: "Give one piece of advice", vals: { honest: 1 }, reply: "\"Look at what is moving before you buy.\" You hear whose voice it is as you say it." },
      { l: "Point at the queue and shrug", vals: { bold: 1, kind: -1 }, reply: "The beginner nods and goes. You see the light on in that empty shop until past midnight." },
    ] }),
  };
  // [month it can happen from, scene, extra condition]
  const TIMED = [[3, "flood"], [5, "label"], [7, "wedding"], [9, "iyer1"], [14, "poach", (s) => s.st.seen.flood], [16, "supplier"], [18, "gamble"], [21, "bribe"], [24, "visit"], [28, "khanna", (s) => s.st.seen.ch5], [33, "mirror"]];
  function inr(n) { let t = String(Math.round(n)); if (t.length > 3) t = t.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + t.slice(-3); return "₹" + t; }
  const goalKey = (i, j) => i + "." + j;
  function update(s, A) {
    const c = A.MODES[s.mode], st = s.st;
    if (s.phase !== "play") return;
    if (!st.seen.ch0 && !st.q.includes("ch0")) st.q.push("ch0");
    const ch = CH[st.ch];
    if (ch && !st.q.length) {
      ch.goals.forEach((g, j) => { if (g.ok(s, c, A)) st.done[goalKey(st.ch, j)] = 1; });
      if (ch.goals.every((_, j) => st.done[goalKey(st.ch, j)])) {
        for (const x in ch.win) s[x] = Math.min(100, s[x] + ch.win[x]);
        st.won = st.ch; st.ch++; st.q.push("ch" + st.ch);
      }
    }
    if (!st.q.length) { const t = TIMED.find(([m, id, ok]) => s.m >= m && !st.seen[id] && (!ok || ok(s))); if (t && (st.lastT == null || s.m > st.lastT)) { st.q.push(t[1]); st.lastT = s.m; } }
  }
  const fill = (s, t) => t.replaceAll("{me}", s.me.name).replaceAll("{biz}", s.name);
  function scene(s, A) {
    const id = s.st && s.st.q[0]; if (!id) return null;
    const c = (A || Game_()).MODES[s.mode], x = S[id](s, c);
    const won = /^ch[1-9]$/.test(id) ? CH[+id[2] - 1] : null, next = /^ch\d$/.test(id) ? CH[+id[2]] : null;
    return { ...x, id, lines: x.lines.map(([w, t]) => [w, fill(s, t)]), choices: x.choices ? x.choices.map((o) => ({ ...o, l: fill(s, o.l), reply: o.reply && fill(s, o.reply) })) : null, won: won && { n: +id[2], t: won.t, gift: won.gift }, next: next && { n: +id[2] + 1, t: next.t, d: next.d } };
  }
  const Game_ = () => (typeof Game !== "undefined" ? Game : require("./logic.js"));
  function status(s, A) {
    const c = A.MODES[s.mode], ch = CH[s.st.ch];
    return { n: Math.min(s.st.ch + 1, CH.length), total: CH.length, finished: !ch, t: ch ? ch.t : "The chair is yours", d: ch ? ch.d : "Every chapter is done. Trade on for as long as you like.",
      goals: ch ? ch.goals.map((g, j) => ({ t: g.t(c, A), d: typeof g.d === "function" ? g.d(c) : g.d, done: !!s.st.done[goalKey(s.st.ch, j)] })) : [], scene: scene(s, A), list: CH.map((x, i) => ({ t: x.t, done: i < s.st.ch })) };
  }
  function ending(s) {
    const v = s.st.vals, n = s.st.ch, out = [];
    if (s.bust) return { t: "The shutter comes down", p: ["The bank closed {biz} on a Thursday. By Friday Kaka had already found you a stool behind the tea stall, and by Monday you were telling a customer which fabric would move next month.", "\"You see?\" said Kaka. \"You still know things. Start again.\""].map((t) => fill(s, t)) };
    out.push(n >= 9 ? "Three years after you raised a rusty shutter, there is a chair by Ramnik Kaka's stall, and people wait for you to sit in it." : n >= 6 ? "Three years on, {biz} is a name drivers know without the address. You are not the biggest in the lane. You are the one people measure from." : n >= 3 ? "Three years on, {biz} is still open. In this market that is a longer sentence than it sounds." : "Three years went quickly. {biz} is small and yours, and the back wall still shows from the road.");
    out.push(v.kind >= 4 ? "Salim runs the floor now and has never once been late. On your birthday the whole staff pretends to have forgotten, badly." : v.kind <= -2 ? "Your people are efficient. Nobody lingers after six. You noticed that this winter, and then you were busy again." : "Your people work hard for you, and most of them would say you are fair.");
    out.push(v.honest >= 4 ? "Meera uses your books to train new accountants. She says it is the dullest compliment in the city, and she means it." : v.honest <= -2 ? "There is one drawer you do not open in front of Meera. She has never asked about it. She has stopped sending stickers." : "Your books are clean enough that you sleep, and untidy enough that Meera rings in March.");
    out.push(v.bold >= 4 ? "You still take the order everyone else refuses. Ba has stopped asking why and started asking when." : "Ba visits on Thursdays, checks the lights, and complains about them.");
    return { t: n >= 9 ? "Seth" : n >= 6 ? "A name in the market" : n >= 3 ? "Still open" : "A small shop, yours", p: out.map((t) => fill(s, t)) };
  }
  return { CAST, CH, S, TIMED, update, scene, status, ending };
})();
if (typeof module !== "undefined") module.exports = Story;
