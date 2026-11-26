/* Station 5-2, the Formula bench. A slope chart: one line for each patient, from before treatment
   to after, for one gene in one cell type. Under it a formula, ~, and five tiles that go in or
   come out: donor, visit, response, visit:response, run. The chart and the share left unexplained
   redraw with every tile, and a card asks a question that only one formula answers.
   Round 1: what treatment changed (~ donor + visit: with donor in, every patient is compared with
   their own baseline). Round 2: what changed in responders only (the interaction), with a second
   gene that is merely higher in responders at both visits. Round 3: a formula with every tile in
   it, which jams, because donor already tells response and run.
   Every formula is fitted by least squares to the log pseudobulks (see trial.fit). */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126, XB = PX + 48, XA = PX + 134;
const SIDE = [C.coral, '#6f8ff0'];
const TR = () => G.trial;
/* the tiles, in the order a formula is written: what each is called, how wide it is, and its colour */
const TILES = [
  { id: 'donor', name: "供体", code: 'donor', w: 38, c: C.cyan }, { id: 'visit', name: "访视", code: 'visit', w: 34, c: C.amber },
  { id: 'response', name: "应答", code: 'response', w: 54, c: C.pink }, { id: 'vr', name: "访视:应答", code: 'visit:response', w: 84, c: C.mint },
  { id: 'run', name: "批次", code: 'run', w: 28, c: C.lilac },
];
TILES.forEach((t, i) => { t.x = i ? TILES[i - 1].x + TILES[i - 1].w + 3 : 22; });
const tile = id => TILES.find(t => t.id === id);

/* why a tile that the others can spell out has to come off */
const JAM = {
  response: "每位患者要么是应答者，要么不是，因此“供体”已经决定了“应答”。这块必须拿下来。",
  run: "同一患者的两个样本来自同一测序批次，因此“供体”已经决定了“批次”。这块必须拿下来。",
};

let phase, load, beats, say, after, ri, terms, gi, foc, slips, res, rsel, shown, bar, told, lastSync, flash, passed;
/* the rounds, from the pack: the question on the card, the cells and genes, the formula that answers, and what is said */
let ROUNDS;
const round = () => ROUNDS[ri];
const gene = () => round().genes[gi];
const has = id => terms.indexOf(id) >= 0;
const fit = () => TR().fit(round().set, gene(), terms);
const stops = () => TILES.map(t => t.id).concat(round().genes.length > 1 ? ['gene'] : [], ['fit']);
const text = () => TILES.filter(t => has(t.id)).map(t => t.code).join(' + ') || '1';

/* ---------- the chart ---------- */
/* where every sample is drawn. With donor in the formula each line is moved to start from the
   same point, which is what "compared with their own baseline" looks like. */
let placed, placedFor;
function places() {
  const key = ri + '|' + gi + '|' + text();
  if (key === placedFor) return placed;
  const y = TR().series(round().set, gene()), f = fit(), n = TR().N, rebase = !f.jam && has('donor'), out = { y: new Float32Array(2 * n), line: null };
  let mb = 0; for (let d = 0; d < n; d++) mb += y[2 * d] / n;
  for (let d = 0; d < n; d++) for (let v = 0; v < 2; v++) out.y[2 * d + v] = rebase ? y[2 * d + v] - y[2 * d] + mb : y[2 * d + v];
  if (!f.jam) {
    /* what the formula makes of the two groups: its fitted values, averaged over each */
    out.line = [0, 1].map(g => [0, 1].map(v => { let s = 0; for (let d = g * TR().HALF; d < (g + 1) * TR().HALF; d++) s += (rebase ? f.fitted[2 * d + v] - f.fitted[2 * d] + mb : f.fitted[2 * d + v]) / TR().HALF; return s; }));
  }
  placedFor = key;
  return (placed = out);
}
let span;
function scale() { const y = TR().series(round().set, gene()); let lo = Infinity, hi = -Infinity; for (let i = 0; i < y.length; i++) { lo = Math.min(lo, y[i]); hi = Math.max(hi, y[i]); } span = [lo - 0.4, hi + 0.4]; }
const py = v => PY + PH - 14 - (v - span[0]) / (span[1] - span[0]) * (PH - 34);

/* ---------- the tiles ---------- */
function toggle(id, on) {
  const want = on === undefined ? !has(id) : on;
  if (want === has(id)) return;
  terms = want ? terms.concat([id]) : terms.filter(t => t !== id); G.sfx(want ? 'drop' : 'tick'); sync();
  const f = fit();
  if (f.jam) {
    flash = G.t; G.sfx('bad');
    /* the first time a tile jams the bench, Amara says why */
    const why = f.extra.filter(t => JAM[t] && !told[t])[0];
    if (why && want) { told[why] = true; say = new G.Beats([{ say: G.fmtText("卡死了。{0}", [JAM[why]]) }]); after = false; phase = 'said'; }
  }
}
function setGene(k) { gi = k; scale(); shown = null; G.sfx('tick'); sync(); }

/* ---------- the check ---------- */
function verdict() {
  const f = fit(), r = round();
  if (f.jam) return G.fmtText("卡死了。{0}", [JAM[f.extra[0]] || "有块牌块说的东西，其余几块合起来早就说过了。"]);
  if (!has(r.term)) return r.term === 'visit' ? "这个公式里没有任何项区分“治疗前”和“治疗后”。治疗带来的变化看的是“访视”这块。"
    : "“访视”反映的是所有患者共有的变化。应答者在此之外多出来的变化，要靠“访视:应答”来捕捉。";
  if (has('vr') && !has('visit')) return "少了“访视”，公式就会默认其他患者完全没有变化。把“访视”放进去，“访视:应答”才代表应答者额外多出的变化。";
  if (!has('donor')) return r.unjam ? "模型现在能拟合了，但“供体”承载的信息比你保留的那几块更多。把那些不提供新信息的牌块拿掉吧。"
    : "剩下未解释的波动，大多来自不同患者之间的个体差异。每位患者都采了两次样：把“供体”放进去，就能把这部分差异剔除掉。";
  if (has('vr') && r.term === 'visit') return "放了“访视:应答”之后，单独的“访视”就只代表未应答的患者了。但题目问的是所有患者。";
  /* the formula is right. Where there are two genes, the one on the bench has to be the one that answers. */
  if (!f.fx[r.term].clear) return r.trapWhy || "公式对了，而它对这个基因给出的答案是“否”：没有任何明显变化凸显出来。";
  return null;
}
function check() {
  G.state.tries.formula++; G.save();
  const why = verdict();
  if (why) { slips++; G.sfx('bad'); say = new G.Beats([{ say: why }]); after = false; phase = 'said'; return; }
  G.sfx('ok'); passed = G.t; G.book.goal('r' + (ri + 1), true);
  say = new G.Beats([{ say: round().won }]); after = true; phase = 'said';
}
function advance() {
  say = null;
  if (!after) { phase = 'play'; return; }
  [[], ['f-inter'], ['f-nest', 'f-code', 'f-run', 'f-toy']][ri].forEach(id => G.book.unlock(id));
  if (ri < ROUNDS.length - 1) { ri++; start(); beats = new G.Beats(round().ask.map(s => ({ say: s }))); phase = 'ask'; return; }
  res = { stars: slips === 0 ? 3 : slips === 1 ? 2 : 1 }; phase = 'result'; rsel = 1; lights(); G.sfx('star');
}
function start() { terms = round().start.slice(); gi = 0; foc = 0; shown = null; bar = 1; flash = -9; scale(); sync(); }
function lights() { for (let i = 0; i < ROUNDS.length; i++) G.book.goal('r' + (i + 1), i < ri || phase === 'result' ? true : null); }
function keep() {
  const s = G.state;
  s.weigh = Object.assign({}, s.weigh, { formula: ROUNDS[1].want.map(id => tile(id).code).join(' + ') });
  s.rooms.formula = { done: true, stars: Math.max(s.rooms.formula.stars, res.stars) };
  G.save(); G.go('corridor', { from: 'formula' });
}
function restart() { ri = 0; slips = 0; res = null; told = {}; start(); beats = new G.Beats(intro()); phase = 'ask'; lights(); }

function sync() { const key = ri + '|' + gi + '|' + text(); if (key === lastSync) return; lastSync = key; G.params.wform = '~ ' + text(); G.params.wfgene = gene(); G.book.sync(); }
function showBook() {
  const W = G.sys.changes.bench, f = '<span class="p" data-b="wform"></span>';
  G.book.show({
    floor: "称重房 · 5-2 站", room: "公式台", aim: "搭建合适的设计公式，让统计检验准确回答卡片上的问题。",
    codeFirst: true, file: 'js/stages/changes/formula.js',
    goals: [
      { id: 'r1', text: "逐位患者对比，找出治疗引起的共同变化" },
      { id: 'r2', text: "找出仅在应答者中发生的变化" },
      { id: 'r3', text: "公式中不含可由其他项推导出的冗余项" },
    ],
    notes: [
      { id: 'f-what', open: true, html: "<b>设计公式</b>列出了模型可以用来解释各样本中基因表达水平的各项因素。检验其中某一项时，问的是“在其他项都已经解释完之后，这一项还能额外解释多少”。" },
      { id: 'f-pair', open: true, html: "每位患者都采集了两次样本，因此样本是成对出现的。在公式中加入<b>供体（donor）</b>后，每位患者都会与自己的基线做配对比较，不同患者之间的固有差异便不再被算作随机噪声。" },
      { id: 'f-inter', html: G.fmtText("<b>交互项</b>写作 a:b，用于检验因素 a 的效应是否依赖于因素 b。这里的 visit:response 表示治疗在应答者中引起的变化超出其他患者的那一部分。{0}", [W.note]) },
      { id: 'f-nest', html: "当设计矩阵的某一列可以由其他列线性组合得到时，公式就会卡死——此时矩阵<b>不满秩</b>。把 donor 放进公式后，模型无法再单独估计“应答者与其他患者在基线上是否不同”，因为每位供体要么是应答者、要么不是；但它依然可以检验两组在治疗前后的变化幅度是否不同。" },
      { id: 'f-code', html: "第 2 轮里的三块牌块表达的是统计模型思想，而不是直接照敲进代码的那一行。如果直接写 ~ donor + visit + visit:response，PyDESeq2 底层的公式库会为每个访视时间点都生成一个交互列，其中一列会与 donor 的信息完全共线重复。DESeq2 官方指南（vignette）与 edgeR 用户手册各自给出了“患者嵌套于分组内”的标准设计写法，下方代码标签页即遵循这些规范。" },
      { id: 'f-run', html: "这里无法估计测序批次（run）的效应，也不需要估计。因为每位患者的两个样本来自同一批次，患者内部的配对比较天然不受批次差异影响。但假如所有“治疗前”样本都在一个批次、所有“治疗后”样本都在另一个批次，那么批次和访视就会完全重合为同一列，任何设计公式都无力将它们拆开。" },
      { id: 'f-toy', html: "公式台会对 24 个样本的 log2 伪 bulk 表达水平用最小二乘法拟合每个公式。而真实分析工具会对每个基因的原始计数拟合负二项分布模型，并跨基因共享信息以更稳健地估计离散度（噪声）。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: G.fmtText("公式台当前公式：<b>{0}</b>。每个工具都需要传入伪 bulk 计数矩阵和设计公式；各标签页的第二段代码对应第 2 轮的问题。", [f]),
      tabs: [
        { id: 'de', label: "R · DESeq2", html:
          '<pre class="code"><span class="k">library</span>(DESeq2)\n' +
          '<span class="c"># "before" is the baseline of visit</span>\n' +
          'samples$visit &lt;- <span class="k">factor</span>(samples$visit,\n    levels = c(<span class="s">"before"</span>, <span class="s">"after"</span>))\n\n' +
          '<span class="c"># each donor against their own baseline</span>\n' +
          'dds &lt;- <span class="k">DESeqDataSetFromMatrix</span>(\n    countData = counts,\n    colData = samples,\n    design = ~ donor + visit)\n' +
          'dds &lt;- <span class="k">DESeq</span>(dds)\n' +
          '<span class="k">results</span>(dds, contrast = c(\n    <span class="s">"visit"</span>, <span class="s">"after"</span>, <span class="s">"before"</span>))</pre>' +
          '<pre class="code"><span class="c"># responders only. Donors are nested in\n# the response groups: number them 1 to 6\n# within their group, as ind.n. Make both\n# factors: a number is read as a quantity</span>\n' +
          'dds$response &lt;- <span class="k">factor</span>(dds$response)\n' +
          'dds$ind.n &lt;- <span class="k">factor</span>(dds$ind.n)\n' +
          '<span class="k">design</span>(dds) &lt;- ~ response +\n    response:ind.n + response:visit\n' +
          'dds &lt;- <span class="k">DESeq</span>(dds)\n' +
          '<span class="c"># the change in responders, against the\n# change in the other patients</span>\n' +
          '<span class="k">results</span>(dds, contrast = list(\n    <span class="s">"responseR.visitafter"</span>,\n    <span class="s">"responseN.visitafter"</span>))</pre>' },
        { id: 'ed', label: "R · edgeR", html:
          '<pre class="code"><span class="k">library</span>(edgeR)\n' +
          '<span class="c"># "before" is the baseline of visit</span>\n' +
          'samples$visit &lt;- <span class="k">factor</span>(samples$visit,\n    levels = c(<span class="s">"before"</span>, <span class="s">"after"</span>))\n' +
          'y &lt;- <span class="k">DGEList</span>(counts = counts)\n' +
          'design &lt;- <span class="k">model.matrix</span>(\n    ~ donor + visit, data = samples)\n' +
          '<span class="c"># drop genes with too few counts</span>\n' +
          'keep &lt;- <span class="k">filterByExpr</span>(y, design)\n' +
          'y &lt;- y[keep, , keep.lib.sizes = FALSE]\n' +
          'y &lt;- <span class="k">normLibSizes</span>(y)\n' +
          'y &lt;- <span class="k">estimateDisp</span>(y, design)\n' +
          'fit &lt;- <span class="k">glmQLFit</span>(y, design)\n' +
          'qlf &lt;- <span class="k">glmQLFTest</span>(fit,\n    coef = <span class="s">"visitafter"</span>)\n' +
          '<span class="k">topTags</span>(qlf)</pre>' +
          '<pre class="code"><span class="c"># responders only: one "after" column\n# for each group, added to the donors</span>\n' +
          'design &lt;- <span class="k">model.matrix</span>(\n    ~ donor, data = samples)\n' +
          'after &lt;- samples$visit == <span class="s">"after"</span>\n' +
          'resp &lt;- samples$response == <span class="s">"R"</span>\n' +
          'design &lt;- <span class="k">cbind</span>(design,\n    N.after = after &amp; !resp,\n    R.after = after &amp; resp)\n' +
          'y &lt;- <span class="k">estimateDisp</span>(y, design)\n' +
          'fit &lt;- <span class="k">glmQLFit</span>(y, design)\n' +
          'qlf &lt;- <span class="k">glmQLFTest</span>(fit,\n    contrast = <span class="k">makeContrasts</span>(\n        R.after - N.after,\n        levels = design))</pre>' },
        { id: 'py', label: "Python · PyDESeq2", html:
          '<pre class="code"><span class="k">import</span> numpy <span class="k">as</span> np\n<span class="k">import</span> pandas <span class="k">as</span> pd\n<span class="k">from</span> pydeseq2.dds <span class="k">import</span> DeseqDataSet\n<span class="k">from</span> pydeseq2.ds <span class="k">import</span> DeseqStats\n\n' +
          '<span class="c"># counts: samples by genes, for one cell\n# type. samples: donor, visit, response,\n# with "before" as the baseline of visit</span>\n' +
          'samples[<span class="s">"visit"</span>] = pd.<span class="k">Categorical</span>(\n    samples[<span class="s">"visit"</span>], [<span class="s">"before"</span>, <span class="s">"after"</span>])\n' +
          'dds = <span class="k">DeseqDataSet</span>(\n    counts=counts,\n    metadata=samples,\n    design=<span class="s">"~ donor + visit"</span>,\n)\n' +
          'dds.<span class="k">deseq2</span>()\n' +
          'res = <span class="k">DeseqStats</span>(dds, contrast=[\n    <span class="s">"visit"</span>, <span class="s">"after"</span>, <span class="s">"before"</span>])\n' +
          'res.<span class="k">summary</span>()\nres.results_df</pre>' +
          '<pre class="code"><span class="c"># responders only: donor_n numbers the\n# donors 1 to 6 within their group.\n# C() reads those numbers as labels</span>\n' +
          'dds = <span class="k">DeseqDataSet</span>(\n    counts=counts,\n    metadata=samples,\n    design=<span class="s">"~ response"</span>\n           <span class="s">" + response:C(donor_n)"</span>\n           <span class="s">" + response:visit"</span>,\n)\n' +
          'dds.<span class="k">deseq2</span>()\n' +
          '<span class="c"># +1 on the responders\' "after" column,\n# -1 on the other patients\'</span>\n' +
          'cols = <span class="k">list</span>(\n    dds.obsm[<span class="s">"design_matrix"</span>].columns)\n' +
          'c = np.<span class="k">zeros</span>(<span class="k">len</span>(cols))\n' +
          'c[cols.<span class="k">index</span>(\n    <span class="s">"response[R]:visit[T.after]"</span>)] = 1\n' +
          'c[cols.<span class="k">index</span>(\n    <span class="s">"response[N]:visit[T.after]"</span>)] = -1\n' +
          'res = <span class="k">DeseqStats</span>(dds, contrast=c)\nres.<span class="k">summary</span>()</pre>' },
      ],
      tip: "CyteArc 本身不提供带设计公式的差异模型。它会像在“天平”站那样汇总生成伪 bulk 计数，然后在文档中指引你交给 DESeq2 或 edgeR 来拟合模型。",
    },
  });
}
/* the briefing of the first round */
function intro() {
  const r = ROUNDS[0];
  return [
    { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: r.ask[0] },
    { spot: [0, 130, VW, 50], say: "下方是设计公式，用来告诉检验该把哪些因素纳入考量。放进牌块，看看还剩下多少未能解释的波动。" },
    { spot: [SX, 14, SW, 114], say: "卡片上写着一个问题。搭出能回答它的公式，然后按下“拟合”。" },
  ];
}

G.scenes.formula = {
  phase: () => phase,
  dbg: { round: () => ri, terms: () => terms.slice(), gene: () => gi, genes: () => round().genes.slice(), foc: () => stops()[foc], slips: () => slips, want: () => round().want.slice(),
    /* the gene of this round on which the question's term stands clear, under the formula that answers */
    answer: () => round().genes.findIndex(g => TR().fit(round().set, g, round().want).fx[round().term].clear),
    fit: () => { const f = fit(); return { jam: f.jam, extra: f.extra, left: f.left, cols: f.cols, rank: f.rank }; },
    spot: (id, k) => (id === 'fit' ? [295, 152] : id === 'gene' ? [PX + PW - 4 - (round().genes.length - k) * 44 + 21, PY + 9] : [tile(id).x + tile(id).w / 2, has(id) ? 141 : 159]) },
  enter() {
    phase = 'load'; load = 0; ri = 0; slips = 0; res = null; rsel = 0; say = null; told = {}; lastSync = null; passed = -9; placedFor = null;
    ROUNDS = G.sys.changes.bench.rounds;
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'formula' }); return; }
    if (phase === 'load') { if (++load < 3) return; TR().build(); start(); beats = new G.Beats(intro()); phase = G.state.tries.formula > 0 ? 'play' : 'ask'; lights(); return; }
    /* lines and the bar slide to where the formula puts them */
    const to = places(), k = Math.min(1, dt * 9);
    if (!shown) shown = { y: Float32Array.from(to.y), line: to.line && to.line.map(g => g.slice()) };
    else { for (let i = 0; i < to.y.length; i++) shown.y[i] += (to.y[i] - shown.y[i]) * k; if (to.line) shown.line = shown.line ? shown.line.map((g, a) => g.map((v, b) => v + (to.line[a][b] - v) * k)) : to.line.map(g => g.slice()); }
    const f = fit(); if (!f.jam) bar += (f.left - bar) * k;
    if (phase === 'ask') { if (beats.update(dt) === 'done') phase = 'play'; return; }
    if (phase === 'said') { if (say.update(dt) === 'done') advance(); return; }
    if (phase === 'result') { const r = G.resultKeys(rsel, true); rsel = r.rsel; if (r.act === 'keep') keep(); else if (r.act === 'retry') restart(); return; }
    const st = stops(), d = (G.rep('right') ? 1 : 0) - (G.rep('left') ? 1 : 0);
    if (d) { foc = G.clamp(foc + d, 0, st.length - 1); G.sfx('tick'); }
    const at = st[foc];
    if (G.hit('up') && tile(at)) toggle(at, true);
    if (G.hit('down') && tile(at)) toggle(at, false);
    /* a tap on a tile moves it */
    if (G.ptr.pressed && G.ptr.y > 130) TILES.forEach((t, i) => { if (G.over(t.x, has(t.id) ? 134 : 152, t.w, 15)) { foc = i; toggle(t.id); } });
    if (phase === 'play' && G.act()) { if (at === 'fit') check(); else if (at === 'gene') setGene((gi + 1) % round().genes.length); else toggle(at); }
  },
  draw() {
    R(0, 0, VW, VH, '#14100c');
    if (phase === 'load') { G.roomHeader("5-2  公式台", C.cyan, true); T("正在摆开牌块……", VW / 2, 84, C.fog, { a: 'center' }); return; }
    drawChart(); drawCard();
    G.roomHeader("5-2  公式台", C.cyan, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, "同样的 24 个样本，换了三条公式，给出了三种答案。真正决定你在问什么问题的，是设计公式本身。", true, rsel, "重新开始", "保留公式");
      if (act === 'keep') keep(); else if (act === 'retry') restart();
      G.stars(250, y0 + 7, res.stars); T(slips + (slips === 1 ? " 次失误" : " 次失误"), 310, y0 + 18, C.steel, { a: 'right' });
      return;
    }
    G.strip(y0);
    drawBench(y0);
    if (phase === 'ask') beats.draw();
    if (phase === 'said') say.draw();
  },
};

/* ---------- drawing ---------- */
function drawBench(y0) {
  const f = fit(), live = phase === 'play', at = stops()[foc], shake = f.jam && G.t - flash < 0.4 ? Math.round(Math.sin(G.t * 60)) : 0;
  /* a tilde, the rail a formula stands on, and the tray under it */
  [[0, 3], [2, 1], [4, 1], [6, 3], [8, 5], [10, 5], [12, 3]].forEach(q => R(6 + q[0], y0 + 7 + q[1], 2, 2, C.paper));
  R(20, y0 + 19, 252, 1, f.jam ? C.coral : C.slate);
  let first = true;
  TILES.forEach(t => {
    const on = has(t.id), y = on ? y0 + 5 : y0 + 23, extra = f.jam && f.extra.indexOf(t.id) >= 0, x = t.x + (extra ? shake : 0), hot = live && at === t.id;
    if (on && !first) T('+', t.x - 4, y0 + 7, C.fog, { a: 'center' });
    if (on) first = false;
    R(x, y, t.w, 13, extra ? C.coral : hot ? C.white : '#0c1329'); R(x + 1, y + 1, t.w - 2, 11, on ? t.c : '#2a3350'); R(x + 1, y + 1, t.w - 2, 1, 'rgba(255,255,255,.35)');
    T(t.name, x + t.w / 2, y + 2, on ? C.ink : C.mist, { a: 'center' });
    /* an arrow on the tile in hand: up into the formula, or down out of it */
    if (hot && Math.floor(G.t * 3) % 2 === 0) { const cx = Math.round(x + t.w / 2), ay = on ? y + 15 : y - 5; for (let i = 0; i < 3; i++) R(cx - i, on ? ay + 2 - i : ay + i, 1 + 2 * i, 1, C.amber); }
  });
  if (G.button('fit', 276, y0 + 8, 38, 28, "拟合", { primary: true, focus: live && at === 'fit' }) && live) { foc = stops().length - 1; check(); }
  T(G.kt("左右键：选牌块   空格：移入/移出", "点击牌块即可移入或移出"), 22, y0 + 40, C.steel);
  if (live && !verdict() && at !== 'fit') G.cue(295, y0 + 7, true);
}
function drawChart() {
  const r = round(), f = fit(), n = TR().N, dim = f.jam;
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  G.vdash(XB, PY + 16, PY + PH - 12, '#1c2748', 1, 3); G.vdash(XA, PY + 16, PY + PH - 12, '#1c2748', 1, 3);
  T("治疗前", XB, PY + PH - 10, C.steel, { a: 'center' }); T("治疗后", XA, PY + PH - 10, C.steel, { a: 'center' });
  if (!shown) return;
  for (let d = n - 1; d >= 0; d--) {
    const c = dim ? '#3a4468' : SIDE[d < TR().HALF ? 0 : 1], a = py(shown.y[2 * d]), b = py(shown.y[2 * d + 1]);
    G.line(XB, a, XA, b, c); R(XB - 1, a - 1, 3, 3, c); R(XA - 1, b - 1, 3, 3, c);
  }
  /* what the formula makes of each group, drawn over the patients */
  if (!dim && shown.line) [1, 0].forEach(g => { const a = py(shown.line[g][0]), b = py(shown.line[g][1]); G.line(XB, a + 1, XA, b + 1, C.ink); G.line(XB, a, XA, b, C.white); G.line(XB, a - 1, XA, b - 1, g ? '#b9c6ff' : '#ffc9c4'); });
  if (dim) { const w = Math.ceil(G.tw("卡死了", 'lg')) + 12, x = Math.round(PX + PW / 2 - w / 2); R(x, PY + 44, w, 20, C.coral); R(x + 2, PY + 46, w - 4, 16, '#0e1630'); T("卡死了", PX + PW / 2, PY + 46, C.coral, { a: 'center', f: 'lg' }); }
  /* the gene on the bench, and the other one where a round has two */
  if (r.genes.length > 1) {
    r.genes.forEach((g, k) => {
      const w = Math.ceil(G.tw(g, 'sm')) + 10, x = PX + PW - 4 - (r.genes.length - k) * 44, hot = phase === 'play' && stops()[foc] === 'gene';
      if (G.button('gene' + k, x, PY + 3, 42, 12, g, { primary: k === gi, focus: hot && k === gi, accent: C.amber, fill: C.deep }) && phase === 'play' && k !== gi) { foc = stops().indexOf('gene'); setGene(k); }
    });
    T(r.cells, PX + 4, PY + 4, C.fog);
  } else { T(gene(), PX + 4, PY + 4, C.amber, { f: 'smb' }); T(G.fmtText("在 {0} 中", [r.cells]), PX + 8 + Math.ceil(G.tw(gene(), 'smb')), PY + 4, C.fog); }
  R(PX + 4, PY + 17, 4, 4, SIDE[0]); T("应答者", PX + 11, PY + 15, C.steel); R(PX + 78, PY + 17, 4, 4, SIDE[1]); T("其他患者", PX + 85, PY + 15, C.steel);
}
/* the card: the question, what is left unexplained, and what each term comes to */
function drawCard() {
  const x = SX, wd = SW, r = round(), f = fit();
  G.panel(x, 14, wd, 114, { border: G.t - passed < 1.2 ? C.mint : C.slate, fill: '#0e1630' });
  T(G.fmtText("第 {0}{1} / {2} 轮", [ri + 1, '', ROUNDS.length]), x + 6, 17, C.amber, { f: 'smb' });
  r.card.forEach((l, i) => T(l, x + 6, 28 + i * 9, C.white));
  R(x + 5, 49, wd - 10, 1, C.slate);
  T("未解释波动", x + 6, 52, C.fog); T(f.jam ? '?' : TR().pc(f.left), x + wd - 6, 52, f.jam ? C.coral : C.white, { a: 'right' });
  R(x + 6, 62, wd - 12, 5, C.slate);
  if (f.jam) for (let i = 0; i < wd - 12; i += 4) R(x + 6 + i, 62, 2, 5, C.coral); else R(x + 6, 62, Math.round((wd - 12) * G.clamp(bar, 0, 1)), 5, C.amber);
  R(x + 5, 71, wd - 10, 1, C.slate);
  /* each term that is one column: its estimate and 95% interval on an axis with nothing in the middle */
  const mid = x + 6 + Math.round((wd - 12) / 2), px = 20;
  ['visit', 'response', 'vr'].filter(has).forEach((id, i) => {
    const y = 74 + i * 14, t = tile(id), e = !f.jam && f.fx[id], ask = id === r.term;
    T(t.name, x + 6, y, ask ? C.white : C.mist); if (ask) T('?', x + wd - 6, y, C.amber, { a: 'right', f: 'smb' });
    R(x + 6, y + 10, wd - 12, 1, '#1c2748'); R(mid, y + 8, 1, 5, C.steel);
    if (!e) return;
    const c = e.clear ? C.mint : C.steel, lo = G.clamp(mid + Math.round(e.lo * px), x + 6, x + wd - 7), hi = G.clamp(mid + Math.round(e.hi * px), x + 6, x + wd - 7);
    R(lo, y + 10, hi - lo + 1, 1, c); R(lo, y + 9, 1, 3, c); R(hi, y + 9, 1, 3, c); R(G.clamp(mid + Math.round(e.est * px), x + 6, x + wd - 8) - 1, y + 8, 3, 5, c);
  });
  T(G.fmtText("列数 {0}", [f.cols]), x + 6, 118, f.jam ? C.coral : C.steel); T(G.fmtText("秩 {0}", [f.rank]), x + wd - 6, 118, f.jam ? C.coral : C.steel, { a: 'right' });
}
})();
