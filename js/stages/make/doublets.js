/* Room 1-5, the doublet hunt. The doublets loaded in room 1-1 are hiding among the cells.
   The player makes artificial doublets from random pairs of cells, scores every real cell by the
   share of fakes among its nearest neighbours, and picks a cut-off. Same-type doublets cannot be
   caught this way, and cells in a real transition also sit between clusters. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;

const EX = 6, EY = 14, EW = 186, EH = 112, K = 12, NG = 150, SX = 198, SW = 118, HX = SX + 13;
const CL = [
  { x: 58, y: 44, sd: 9.5, n: 60, c: C.cyan }, { x: 150, y: 38, sd: 8, n: 34, c: C.lilac },
  { x: 146, y: 98, sd: 9.5, n: 46, c: C.amber }, { x: 56, y: 106, sd: 6.5, n: 26, c: C.mint },
];
/* where the name of each group goes; the names come from the cell system (js/systems) */
const NAMES = [[12, 18, 'left'], [186, 18, 'right'], [186, 116, 'right'], [12, 116, 'left']];

const INTRO = [
  { spot: [EX - 1, EY - 1, EW + 2, EH + 2], say: "你在 1-1 室带进来的双细胞还藏在里面。在这张图上，相似的细胞会聚在一起。" },
  { spot: [EX - 1, EY - 1, EW + 2, EH + 2], say: "由两种不同细胞类型混成的双细胞，会同时带着两套基因，所以往往落在两群细胞之间。" },
  { spot: [0, 130, VW, 50], say: "想把它们揪出来，就随机挑成对细胞合成人工双细胞，再看看它们落在什么位置。" },
];
const SCORE = "现在每个细胞都有了一个双细胞得分：也就是它周围近邻里人工双细胞所占的比例。调好阈值，把落在细胞群之间的细胞挑出来，然后点击“移除”。";
function verdict() {
  if (res.stars === 3) return res.missed ? G.fmtText("跨类型的双细胞已经清除干净，也没误伤真实单细胞。剩下的 {0} 个大多是同类型细胞组成的双细胞——那种谁也找不出来。", [res.missed])
    : "这种方法能找出来的双细胞已经一网打尽，而且没有误伤任何真实单细胞。";
  if (!res.okF) return res.tr ? "你误删了真实细胞。其中有些细胞正处于两种细胞类型之间的过渡状态，它们同样落在细胞群之间，但并不是双细胞。把阈值调高一点。"
    : "阈值设得太低了，你把健康细胞群内部的真实细胞也删掉了。调高一点。";
  return "阈值设得太高了。双细胞还混在里面，后面可能会被误认成一种新的细胞类型。调低一点。";
}


let phase, beats, pt, cells, ghosts, thr, res, rsel, lastSync, rate, nd, hist, tip;

function build() {
  const ld = G.state.load;
  rate = ld ? ld.rate : 0.036;
  /* The room is laid out from the rate in steps of 0.4%: six layouts, and a load of 2,250 or 3,333 cells in a lane gets
     the nearest of them. Two of the six could not be won with three stars at any cut-off (tests: sweep()), so those
     two have a seed of their own. */
  const k = Math.round(rate * 250), rnd = G.rng({ 5: 275, 8: 222 }[k] || 51 + 4 * k);
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };
  const c = [];
  CL.forEach((k, ci) => { for (let i = 0; i < k.n; i++) c.push({ x: k.x + gauss() * k.sd, y: k.y + gauss() * k.sd, kind: 's', from: ci }); });
  /* cells in a real transition between the first group and the last: between clusters, and not doublets */
  for (let i = 0; i < 10; i++) { const f = 0.12 + 0.76 * i / 9; c.push({ x: G.lerp(58, 56, f) + gauss() * 2.5, y: G.lerp(58, 97, f) + gauss() * 2, kind: 't', from: 0 }); }
  const singles = c.slice(0, 166);
  /* the more you loaded per lane, the more of these there are */
  nd = G.clamp(Math.round(rate * 250), 4, 24);
  for (let i = 0; i < nd; i++) {
    const a = singles[Math.floor(rnd() * 166)];
    if (i % 4 === 3) { c.push({ x: a.x + gauss() * 3, y: a.y + gauss() * 3, kind: 'hom', from: a.from }); continue; }
    let b = a, guard = 0;
    while (b.from === a.from && guard++ < 50) b = singles[Math.floor(rnd() * 166)];
    c.push({ x: (a.x + b.x) / 2 + gauss() * 2.5, y: (a.y + b.y) / 2 + gauss() * 2.5, kind: 'het', from: a.from });
  }
  c.forEach(o => {
    o.x = G.clamp(o.x, EX + 3, EX + EW - 3); o.y = G.clamp(o.y, EY + 3, EY + EH - 3); o.score = 0;
    /* coloured by its nearest cluster, the way a clustering would label it */
    let best = 1e9; CL.forEach((k, i) => { const d = (o.x - k.x) * (o.x - k.x) + (o.y - k.y) * (o.y - k.y); if (d < best) { best = d; o.cl = i; } });
  });
  cells = c; ghosts = [];
  /* the fakes: midpoints of random pairs, which is where the sum of two cells lands on a map */
  for (let i = 0; i < NG; i++) {
    const a = c[Math.floor(rnd() * c.length)], b = c[Math.floor(rnd() * c.length)];
    ghosts.push({ x: (a.x + b.x) / 2 + gauss() * 2, y: (a.y + b.y) / 2 + gauss() * 2, a, b, at: 0.2 + 2.0 * i / NG });
  }
  /* each real cell's score: the share of fakes among its K nearest neighbours */
  hist = new Array(K + 1).fill(0);
  c.forEach(o => {
    const d = [];
    ghosts.forEach(g => d.push([(o.x - g.x) * (o.x - g.x) + (o.y - g.y) * (o.y - g.y), 1]));
    c.forEach(p => { if (p !== o) d.push([(o.x - p.x) * (o.x - p.x) + (o.y - p.y) * (o.y - p.y), 0]); });
    d.sort((p, q) => p[0] - q[0]);
    let n = 0; for (let i = 0; i < K; i++) n += d[i][1];
    o.score = n / K; hist[n]++;
  });
}
const flagged = o => o.score >= thr - 1e-9;

function measure() {
  let het = 0, hetC = 0, hom = 0, homC = 0, fp = 0, tr = 0, n = 0;
  cells.forEach(o => {
    const f = flagged(o); if (f) n++;
    if (o.kind === 'het') { het++; if (f) hetC++; } else if (o.kind === 'hom') { hom++; if (f) homC++; }
    else if (f) { fp++; if (o.kind === 't') tr++; }
  });
  const caught = het ? hetC / het : 1, fpr = fp / 176;
  return { het, hetC, hom, homC, fp, tr, n, caught, missed: het - hetC + hom - homC,
    stars: caught >= 0.8 && fp <= 2 ? 3 : caught >= 0.65 && fp <= 6 ? 2 : caught >= 0.5 && fp <= 12 ? 1 : 0, okC: caught >= 0.8, okF: fp <= 2, fpr };
}

function sync() {
  const key = phase + '|' + thr;
  if (key === lastSync) return;
  lastSync = key;
  G.params.dbr = rate.toFixed(3); G.params.thr = thr.toFixed(2);
  G.book.sync();
}

function showBook() {
  const num = w => '<input class="p" data-p="thr" id="d-thr-' + w + '" type="number" step="0.05" min="0.3" max="1" inputmode="decimal" aria-label="score cut-off">';
  const dbr = '<span class="p" data-b="dbr"></span>';
  G.book.show({
    floor: "核心设施 · 1-5 室", room: "双细胞缉捕", aim: "找出包进两个细胞的液滴，把它们剔除，同时别误删真实的单细胞。", codeFirst: true, file: 'js/stages/make/doublets.js',
    goals: [
      { id: 'catch', text: "捕获至少 80% 的跨类型双细胞" },
      { id: 'spare', text: "误删的真实单细胞不超过 2 个" },
    ],
    notes: [
      { id: 'x-what', open: true, html: "由两种不同细胞类型组成的双细胞会同时表达<b>两者的标记基因</b>，并落在细胞簇之间。如果不加剔除，很容易被误认为一种新的细胞类型。" },
      { id: 'x-sim', html: "双细胞识别工具会随机配对细胞来构建<b>人工双细胞</b>，再根据每个真实细胞的最近邻中人工双细胞所占的比例进行打分。Scrublet 直接将该比例作为得分，而 scDblFinder 会把这一特征输入分类器中判别。" },
      { id: 'x-rate', html: "把检出的双细胞数量与上样量对应的预期比例做个核对：大约<b>每 1,000 个细胞对应 0.8%</b>。此外，务必对<b>每个通道单独</b>运行双细胞识别，切勿把多个通道合并后再跑。" },
      { id: 'x-homo', html: "由两个<b>同类型</b>细胞组成的双细胞几乎无法检出，因为它们看起来就像一个偏大的单细胞。另外，处于两种类型真实过渡态的细胞也会落在细胞簇之间，所以千万别把中间地带的细胞一刀切全部删光。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "预期双细胞率来自你在 1-1 室的上样设置。<b>阈值</b>与游戏实时联动。",
      tabs: [
        { id: 'sd', label: "R · scDblFinder", html:
          '<pre class="code"><span class="k">library</span>(scDblFinder)\n' +
          '<span class="c"># one lane at a time; picks its own cut-off\n# from the expected rate</span>\n' +
          'sce &lt;- <span class="k">scDblFinder</span>(sce, samples = <span class="s">"lane"</span>,\n                   dbr = ' + dbr + ')\n' +
          '<span class="k">table</span>(sce$scDblFinder.class)\n' +
          'sce &lt;- sce[, sce$scDblFinder.class == <span class="s">"singlet"</span>]</pre>' },
        { id: 'sr', label: "Python · Scrublet", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n' +
          'sc.pp.<span class="k">scrublet</span>(\n    adata, batch_key=<span class="s">"lane"</span>,\n    expected_doublet_rate=' + dbr + ',\n    threshold=' + num('sr') + ')\n' +
          'adata = adata[~adata.obs.predicted_doublet].copy()</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code">doublets = ds.qc.<span class="k">doublets</span>(\n    cluster_ref, graph_ref,\n    sample_column=<span class="s">"lane"</span>,\n    expected_doublet_rate=' + dbr + ',\n    threshold=' + num('ca') + ')\n\n' +
          'singlets = ds.<span class="k">select_cells</span>(\n    doublets, value=<span class="s">"predicted_doublets"</span>,\n    include=[False])</pre>' },
        { id: 'se', label: 'Seurat', html:
          '<pre class="code"><span class="c"># Seurat has no doublet caller of its own.\n# Convert, and use scDblFinder.</span>\n' +
          'sce &lt;- <span class="k">as.SingleCellExperiment</span>(obj)\n' +
          'sce &lt;- <span class="k">scDblFinder</span>(sce, samples = <span class="s">"lane"</span>)\n' +
          'obj$doublet &lt;- sce$scDblFinder.class</pre>' },
      ],
    },
  });
  G.book.onParam = (k, v) => { if (k === 'thr' && phase === 'score') { thr = G.clamp(Math.round(v * 20) / 20, 0.3, 1); lastSync = null; } };
}

function simulate() { phase = 'sim'; pt = 0; G.book.unlock('x-sim'); G.sfx('ok'); }
function remove() {
  G.state.tries.doublet++; G.save();
  res = measure(); phase = 'result'; rsel = res.stars ? 1 : 0;
  G.book.goal('catch', res.okC); G.book.goal('spare', res.okF);
  G.book.unlock('x-homo');
  G.sfx(res.stars ? 'star' : 'bad');
}
function retry() { phase = 'score'; res = null; ['catch', 'spare'].forEach(g => G.book.goal(g, null)); }
function keep() {
  const s = G.state, per = (s.load ? s.load.R : 4500) / 176;
  s.dbl = { removed: Math.round(res.n * per), missed: Math.round(res.missed * per / 2), fp: res.fp, thr: thr.toFixed(2) };
  s.rooms.doublet = { done: true, stars: Math.max(s.rooms.doublet.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'doublet', toast: res.missed ? G.fmtText("有 {0} 个双细胞溜走了——它们总能漏网。", [res.missed]) : "一网打尽" });
}

G.scenes.doublet = {
  phase: () => phase,
  /* test hook: the outcome at every cut-off */
  sweep() { const keepThr = thr, out = []; for (let t = 0.3; t <= 1.001; t += 0.05) { thr = t; const m = measure(); out.push([t.toFixed(2), m.hetC + '/' + m.het, m.fp, m.stars]); } thr = keepThr; return { nd, out }; },
  enter() {
    build();
    thr = 0.5; pt = 0; res = null; rsel = 0; lastSync = null; tip = null;
    beats = new G.Beats(INTRO);
    phase = G.state.tries.doublet > 0 ? 'score' : 'intro';
    showBook(); sync();
  },
  leave() { G.book.onParam = null; },
  update(dt) {
    pt += dt;
    if (G.hit('b') && phase !== 'sim') { G.go('corridor', { from: 'doublet' }); return; }
    if (phase === 'intro') { if (beats.update(dt) === 'done') { phase = 'ready'; pt = 0; } }
    else if (phase === 'ready') { if (G.hit('a')) simulate(); }
    else if (phase === 'sim') { if (pt > 2.9 || (G.skip() && pt > 0.3) || G.reduced) { phase = 'score'; pt = 0; G.book.unlock('x-rate'); if (G.state.tries.doublet === 0) tip = new G.Beats([{ spot: [SX, 14, SW, 114], say: SCORE }]); } }
    else if (phase === 'score' && tip) { if (tip.update(dt) === 'done') tip = null; }
    else if (phase === 'score') {
      const step = (G.rep('right') ? 1 : 0) - (G.rep('left') ? 1 : 0);
      if (step) { thr = G.clamp(Math.round((thr + step * 0.05) * 20) / 20, 0.3, 1); G.sfx('tick'); }
      if (G.ptr.down && G.over(HX - 3, 28, 98, 58) && !G.uiBusy()) thr = G.clamp(Math.round((G.ptr.x - HX) / 92 * 20) / 20, 0.3, 1);
      if (G.hit('a')) remove();
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, res.stars > 0); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') retry();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#0b1122');
    drawMap(); drawSide();
    G.roomHeader("1-5 双细胞缉捕", C.pink, phase !== 'sim');
    const y0 = 130;
    if (phase === 'intro' || phase === 'ready') {
      G.strip(y0);
      T("第 1 / 2 步", 14, y0 + 8, C.mist);
      if (G.button('sim', 14, y0 + 22, 180, 18, "生成人工双细胞", { primary: true, focus: true }) && phase === 'ready') simulate();
      if (phase === 'intro') beats.draw();
    } else if (phase === 'sim') {
      G.strip(y0);
      T("正在将随机细胞两两混合", 14, y0 + 8, C.white, { f: 'smb' });
      R(14, y0 + 22, 240, 6, C.slate); R(14, y0 + 22, Math.round(240 * G.clamp(pt / 2.4, 0, 1)), 6, C.pink);
      T(G.kt("空格：跳过", "点击：跳过"), 306, y0 + 36, C.steel, { a: 'right' });
    } else if (phase === 'score') {
      G.strip(y0);
      T("第 2 / 2 步：设定得分阈值", 14, y0 + 5, C.mist);
      thr = G.slider('thr', 14, y0 + 22, 176, thr, 0.3, 1, 0.05, { focus: true, c: C.coral });
      T(thr.toFixed(2), 240, y0 + 17, C.coral, { a: 'right', f: 'lg' });
      T(G.kt("左右键移动阈值线", "可在此处或柱状图上拖动阈值线"), 14, y0 + 36, C.steel);
      if (G.button('rm', 250, y0 + 6, 64, 28, "移除", { primary: true, fill: '#b94a45', accent: C.coral, focus: true })) remove();
      if (tip) tip.draw();
    } else {
      const msg = verdict();
      const act = G.resultDraw(y0, msg, res.stars > 0, rsel, "调整阈值", "保留这些细胞");
      if (act === 'keep') keep(); else if (act === 'retry') retry();
    }
  },
};

function drawMap() {
  R(EX - 1, EY - 1, EW + 2, EH + 2, C.slate); R(EX, EY, EW, EH, '#0e1630');
  CL.forEach((k, i) => T(G.sys.doublets.names[i], NAMES[i][0], NAMES[i][1], k.c, { a: NAMES[i][2] }));
  const simT = phase === 'sim' ? pt : phase === 'score' || phase === 'result' ? 99 : -1, blink = Math.floor(G.t * 4) % 2 === 0;
  if (simT >= 0) ghosts.forEach(g => {
    const age = simT - g.at;
    if (age < 0) return;
    if (age < 0.25) { G.line(g.a.x, g.a.y, g.x, g.y, 'rgba(242,154,194,.5)'); G.line(g.b.x, g.b.y, g.x, g.y, 'rgba(242,154,194,.5)'); }
    R(g.x - 1, g.y - 1, 3, 3, phase === 'sim' ? '#8a6f9e' : '#4b4468'); R(g.x, g.y, 1, 1, '#0e1630');
  });
  cells.forEach(o => {
    const col = CL[o.cl].c, f = (phase === 'score' || phase === 'result') && flagged(o), dbl = o.kind === 'het' || o.kind === 'hom';
    if (phase === 'result') {
      if (f && dbl) { G.line(o.x - 2, o.y - 2, o.x + 2, o.y + 2, C.coral); G.line(o.x - 2, o.y + 2, o.x + 2, o.y - 2, C.coral); return; }
      R(o.x - 1, o.y - 1, 2, 2, f ? C.white : col);
      if (f && blink) G.ring(o.x, o.y, 3, C.mint);
      if (!f && dbl && blink) G.ring(o.x, o.y, 3, C.amber);
      return;
    }
    R(o.x - 1, o.y - 1, 2, 2, col);
    if (f) G.ring(o.x, o.y, 3, C.coral);
  });
  if (phase === 'sim' || phase === 'score') T("空心：人工双细胞", EX + EW / 2, EY + 3, '#8a6f9e', { a: 'center' });
}

function drawSide() {
  const x = SX, w = SW;
  G.panel(x, 14, w, 114, { border: C.slate, fill: '#0e1630' });
  if (phase === 'intro' || phase === 'ready' || phase === 'sim') {
    T("图上的细胞", x + 6, 18, C.mist); T(String(cells.length), x + 6, 27, C.white, { f: 'smb' });
    T("你的上样对应", x + 6, 44, C.mist); T(G.fmtText("{0}% 双细胞", [(rate * 100).toFixed(1)]), x + 6, 53, C.pink, { f: 'smb' });
    T("因此预计约有", x + 6, 70, C.mist); T(G.fmtText("{0} 个双细胞", [nd]), x + 6, 79, C.pink, { f: 'smb' });
    T(rate <= 0.03 ? "低上样量：" : rate >= 0.045 ? "高上样量：" : "双细胞看起来", x + 6, 100, C.steel);
    T(rate <= 0.03 ? "双细胞很少" : rate >= 0.045 ? "双细胞较多" : "像一个单细胞", x + 6, 109, C.steel);
    return;
  }
  if (phase === 'score') {
    T("双细胞得分", x + 6, 18, C.mist);
    const bx = HX, by = 84;
    for (let i = 0; i <= K; i++) { const h = Math.min(50, Math.round(7 * Math.sqrt(hist[i]))), on = i / K >= thr - 1e-9; R(bx + i * 7, by - h, 6, h, on ? C.coral : C.steel); }
    R(bx, by, 92, 1, C.slate);
    const tx = bx + Math.round(thr * 92);
    R(tx, 28, 1, by - 28, C.white); R(tx - 2, 26, 5, 3, C.white);
    T('0', bx, by + 3, C.steel); T('1', bx + 88, by + 3, C.steel); T("得分", bx + 46, by + 3, C.steel, { a: 'center' });
    const n = cells.filter(flagged).length;
    T("已标记", x + 6, 100, C.mist); T(String(n), x + 58, 100, C.coral, { f: 'smb' });
    T("预期", x + 6, 111, C.mist); T(G.fmtText("约 {0}", [nd]), x + 58, 111, C.pink, { f: 'smb' });
    return;
  }
  const s = res;
  T("跨类型双细胞", x + 6, 18, C.mist);
  T(G.fmtText("捕获 {0} / {1}", [s.hetC, s.het]), x + 6, 27, s.okC ? C.mint : C.coral, { f: 'smb' });
  T("真实单细胞", x + 6, 43, C.mist);
  T(G.fmtText("移除 {0} 个", [s.fp]), x + 6, 52, s.okF ? C.mint : C.coral, { f: 'smb' });
  T("同类型双细胞", x + 6, 68, C.mist);
  T(G.fmtText("漏检 {0} / {1}", [s.hom - s.homC, s.hom]), x + 6, 77, C.amber, { f: 'smb' });
  R(x + 5, 90, w - 10, 1, C.slate);
  G.stars(x + 6, 95, s.stars);
  T("X 已捕获  O 漏检", x + 6, 110, C.steel);
}
})();
