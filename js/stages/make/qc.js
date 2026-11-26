/* Room 1-3, the QC gate. Each called cell is a dot: genes detected across, mitochondrial share up.
   The player sets a minimum number of genes and a maximum mitochondrial share. The lines start at
   values copied from a tutorial, which lose healthy cells here. Lenient cut-offs read off the data,
   by hand or as a number of MADs from the median, keep the small populations. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;

const PX = 34, PY = 18, PW = 190, PH = 92, GLO = Math.log10(50), GHI = Math.log10(8000), MMAX = 60;
const gx = g => PX + (Math.log10(G.clamp(g, 50, 8000)) - GLO) / (GHI - GLO) * PW;
const my = m => PY + PH - Math.sqrt(G.clamp(m, 0, MMAX) / MMAX) * PH;
const invGx = x => Math.pow(10, GLO + (x - PX) / PW * (GHI - GLO));
const invMy = y => Math.pow(G.clamp((PY + PH - y) / PH, 0, 1), 2) * MMAX;
const KIND = {
  main: { col: C.mint, dim: '#2b6347', healthy: true }, small: { col: C.cyan, dim: '#1f6470', healthy: true },
  busy: { col: C.lilac, dim: '#57488c', healthy: true }, damaged: { col: C.coral, dim: '#6e3230', healthy: false },
  junk: { col: '#d6c9a8', dim: '#5d574a', healthy: false },
};

const INTRO = [
  { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: "每个点都是一个识别出的细胞。越靠右，说明检出的基因越多；越靠上，说明线粒体读段占比越高。" },
  { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: "受损细胞会漏掉胞质 RNA，却把线粒体留了下来，因此它们集中在左上角。" },
  { spot: [0, 130, VW, 50], say: "移动两条阈值线把受损细胞切掉。它们现在的初始值是从别的教程里照搬过来的。调好后点击“过滤”。" },
  { spot: [0, 130, VW, 50], say: "你也可以点“按 MAD 对齐”，让系统直接根据你自己的数据定出两条线——也就是距离中位细胞几个典型离散幅度的位置。" },
];
function verdict(s) {
  if (!s.okA) return "留下的受损细胞太多了，后面它们会自己抱团形成一个假细胞簇。把阈值线收紧一点。";
  if (s.busy < 0.8) return "你把天生线粒体占比就偏高的健康细胞（紫色的那群）给滤掉了。把线粒体阈值线调高一点。";
  if (s.small !== null && s.small < 0.8) return "你把偏小的健康细胞（蓝色的那群）给滤掉了。检出基因少不等于受损，它们的线粒体占比完全正常。把基因数阈值线调低一点。";
  if (s.stars === 3) return "受损细胞已经清干净了，所有健康细胞群也都完好留了下来——根据自身数据定出的宽松阈值就是管用。";
  return "大部分受损细胞确实清掉了，但也连带误删了太多健康细胞。把阈值线稍微放宽一点。";
}

let phase, beats, pt, actors, minG, maxM, nmad, sel, stats, rsel, st, drag, lastSync, wc, nSmall;

function build() {
  const rnd = G.rng(17), calls = G.state.calls, a = [];
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };
  const lu = (lo, hi) => Math.exp(G.lerp(Math.log(lo), Math.log(hi), rnd()));
  /* what you did at the Cliff decides who is in the room */
  nSmall = calls ? G.clamp(Math.round(calls.recall * 176 - 150), 0, 26) : 22;
  /* a little debris gets through any cell caller; empty droplets let in at the Cliff add to it */
  const nJunk = 6 + (calls ? Math.min(12, Math.round(calls.empties * 200)) : 0);
  const add = (kind, n, f) => { for (let i = 0; i < n; i++) { const v = f(); a.push({ kind, g: v[0], m: v[1], keep: true }); } };
  add('main', 150, () => [G.clamp(Math.exp(Math.log(1800) + 0.33 * gauss()), 750, 5200), G.clamp(3.6 + 1.3 * gauss(), 1, 7.5)]);
  add('small', nSmall, () => [lu(260, 640), G.lerp(2.2, 6, rnd())]);
  add('busy', 22, () => [lu(2000, 4500), G.lerp(9, 13, rnd())]);
  add('damaged', 36, () => [lu(110, 760), G.lerp(22, 58, rnd())]);
  add('damaged', 6, () => [lu(500, 1100), G.lerp(15, 21, rnd())]);
  add('junk', nJunk, () => [lu(60, 230), G.lerp(4, 11, rnd())]);
  a.forEach(o => { o.x = gx(o.g); o.y = my(o.m); });
  actors = a;
  wc = (calls ? calls.called : 4400) / a.length;
  /* the median and the scaled MAD of each measure, the way a robust filter sees the data */
  const med = v => { const s = v.slice().sort((p, q) => p - q), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const lg = a.map(o => Math.log(o.g)), mm = a.map(o => o.m);
  st = { lg: med(lg), m: med(mm) };
  st.dlg = 1.4826 * med(lg.map(v => Math.abs(v - st.lg)));
  st.dm = 1.4826 * med(mm.map(v => Math.abs(v - st.m)));
}
const madG = n => Math.round(Math.exp(st.lg - n * st.dlg)), madM = n => Math.round((st.m + n * st.dm) * 10) / 10;
function snap(n) { nmad = n; minG = G.clamp(madG(n), 50, 1700); maxM = G.clamp(madM(n), 2, 40); G.sfx('tick'); }

function measure() {
  const c = { main: [0, 0], small: [0, 0], busy: [0, 0], damaged: [0, 0], junk: [0, 0] };
  actors.forEach(o => { o.keep = o.g >= minG && o.m <= maxM; c[o.kind][0]++; if (o.keep) c[o.kind][1]++; });
  const bad = c.damaged[0] + c.junk[0], badIn = c.damaged[1] + c.junk[1];
  const h = c.main[0] + c.small[0] + c.busy[0], hIn = c.main[1] + c.small[1] + c.busy[1];
  const small = c.small[0] ? c.small[1] / c.small[0] : null, busy = c.busy[1] / c.busy[0];
  const s = { junkOut: 1 - badIn / bad, healthy: hIn / h, small, busy, kept: Math.round((hIn + badIn) * wc), junkIn: Math.round(badIn * wc), removed: Math.round((actors.length - hIn - badIn) * wc) };
  const pop = Math.min(small === null ? 1 : small, busy);
  s.okA = s.junkOut >= 0.9; s.okB = s.healthy >= 0.95; s.okC = pop >= 0.8;
  s.stars = s.okA && s.okB && s.okC ? 3 : s.okA && s.healthy >= 0.9 && pop >= 0.5 ? 2 : s.okA && s.healthy >= 0.8 ? 1 : 0;
  s.lost = busy < 0.5 ? "代谢活跃细胞" : small !== null && small < 0.5 ? "小细胞" : '';
  return s;
}

function sync() {
  const key = [phase, minG, maxM, nmad].join('|');
  if (key === lastSync) return;
  lastSync = key;
  G.params.mode = nmad ? 'mad' : 'hand';
  G.params.genes = Math.round(minG); G.params.mito = String(Math.round(maxM * 10) / 10); G.params.nmad = nmad || 5;
  G.book.sync();
}

function showBook() {
  const num = (k, w, step) => '<input class="p" data-p="' + k + '" id="q-' + k + '-' + w + '" type="number" step="' + (step || 1) + '" inputmode="decimal" aria-label="' + k + '">';
  G.book.show({
    floor: "核心设施 · 1-3 室", room: "质控门", aim: "剔除受损细胞，同时保住所有健康细胞——哪怕是看起来不太寻常的细胞群。", codeFirst: true, file: 'js/stages/make/qc.js',
    goals: [
      { id: 'junk', text: "去除至少 90% 的受损细胞和碎片" },
      { id: 'healthy', text: "保留至少 95% 的健康细胞" },
      { id: 'pop', text: "不丢失任何完整细胞群" },
    ],
    notes: [
      { id: 'q-why', open: true, html: "受损细胞会漏出胞质 RNA，但仍保留线粒体，表现为<b>检出基因少且线粒体占比高</b>。这两个指标必须结合起来一起看。" },
      { id: 'q-tut', html: "从教程里照抄来的阈值只适合那篇教程用的组织。有些健康细胞天生检出基因就少，有些则天然具有较高的线粒体占比。<b>阈值必须根据你自己的数据来定。</b>" },
      { id: 'q-mad', html: "推荐做法：用偏离中位数的<b>中位数绝对偏差（MAD）</b>来标记离群细胞，且阈值宜松不宜紧——基因数和总计数通常取 5 倍 MAD 左右，线粒体占比可略微收紧。过于严苛的阈值会最先把小细胞群误删掉。" },
      { id: 'q-after', html: "质控并非一锤定音。如果后续分析发现某个细胞簇其实是受损细胞，随时可以回来收紧阈值。环境游离 RNA 和双细胞是另外两步，对应 1-4 室和 1-5 室。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "<b>高亮数值</b>与游戏实时联动，在这里或画面中修改都会同步生效。",
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> numpy <span class="k">as</span> np, scanpy <span class="k">as</span> sc\n' +
          '<span class="k">from</span> scipy.stats <span class="k">import</span> median_abs_deviation <span class="k">as</span> mad\n\n' +
          'adata.var[<span class="s">"mt"</span>] = adata.var_names.str.startswith(<span class="s">"MT-"</span>)\n' +
          'sc.pp.<span class="k">calculate_qc_metrics</span>(\n    adata, qc_vars=[<span class="s">"mt"</span>], inplace=True)\n' +
          'g = adata.obs.n_genes_by_counts\nm = adata.obs.pct_counts_mt\n\n' +
          '<span class="hl" data-on="mode=hand"><span class="c"># cut-offs set by hand</span>\n' +
          'keep = (g &gt;= ' + num('genes', 'sc') + ') &amp; (m &lt;= ' + num('mito', 'sc', 0.5) + ')</span>\n\n' +
          '<span class="hl" data-on="mode=mad"><span class="c"># or read off the data: n MADs from the median</span>\n' +
          'n, lg = ' + num('nmad', 'sc') + ', np.log(g)\n' +
          'keep = (lg &gt; lg.median() - n * mad(lg, scale=<span class="s">"normal"</span>)) &amp; \\\n' +
          '       (m &lt; m.median() + n * mad(m, scale=<span class="s">"normal"</span>))</span>\n\n' +
          'adata = adata[keep].copy()</pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          'obj[[<span class="s">"percent.mt"</span>]] &lt;- <span class="k">PercentageFeatureSet</span>(\n    obj, pattern = <span class="s">"^MT-"</span>)\n' +
          '<span class="k">VlnPlot</span>(obj, c(<span class="s">"nFeature_RNA"</span>, <span class="s">"percent.mt"</span>))\n\n' +
          '<span class="c"># the PBMC tutorial uses 200 genes and 5% here.\n# your tissue is not that tutorial.</span>\n' +
          'obj &lt;- <span class="k">subset</span>(obj, subset =\n    nFeature_RNA &gt;= ' + num('genes', 'se') + ' &amp;\n    percent.mt &lt;= ' + num('mito', 'se', 0.5) + ')</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="hl" data-on="mode=hand"><span class="c"># cut-offs set by hand</span>\n' +
          'kept = ds.qc.<span class="k">filter</span>(\n    attrs=[<span class="s">"RNA_nFeatures"</span>, <span class="s">"RNA_percentMito"</span>],\n' +
          '    lows=[' + num('genes', 'ca') + ', None],\n    highs=[None, ' + num('mito', 'ca', 0.5) + '],\n    cell_selection=cells,\n    keep_bounds=True)</span>\n\n' +
          '<span class="hl" data-on="mode=mad"><span class="c"># or robust bounds: n scaled MADs from the median</span>\n' +
          'kept = ds.qc.<span class="k">auto_filter</span>(\n    attrs=[<span class="s">"RNA_nFeatures"</span>, <span class="s">"RNA_percentMito"</span>],\n    cell_selection=cells, n_mads=' + num('nmad', 'ca') + ')</span></pre>' },
      ],
      tip: "变灰的代码块是你当前未启用的方案。",
    },
  });
  G.book.onParam = (k, v) => {
    if (phase !== 'set') return;
    if (k === 'genes') { minG = G.clamp(Math.round(v), 50, 1700); nmad = null; }
    if (k === 'mito') { maxM = G.clamp(v, 2, 40); nmad = null; }
    if (k === 'nmad') snap(G.clamp(Math.round(v), 2, 8));
    lastSync = null;
  };
}

function filter() {
  G.state.tries.qc++; G.save();
  stats = measure(); phase = 'result'; pt = 0; rsel = stats.stars ? 1 : 0;
  G.book.goal('junk', stats.okA); G.book.goal('healthy', stats.okB); G.book.goal('pop', stats.okC);
  G.book.unlock('q-tut');
  if (nmad || stats.stars) G.book.unlock('q-mad');
  if (stats.stars) G.book.unlock('q-after');
  G.sfx(stats.stars ? 'star' : 'bad');
}
function retry() { phase = 'set'; stats = null; actors.forEach(o => { o.keep = true; }); ['junk', 'healthy', 'pop'].forEach(g => G.book.goal(g, null)); }
function keep() {
  const s = G.state;
  s.qc = { kept: stats.kept, junkIn: stats.junkIn, lost: stats.lost, healthy: stats.healthy, minG: Math.round(minG), maxM: Math.round(maxM * 10) / 10, nmad };
  s.rooms.qc = { done: true, stars: Math.max(s.rooms.qc.stars, stats.stars) };
  G.save();
  G.go('corridor', { from: 'qc', toast: G.fmtText("已有 {0} 个细胞通过质控门", [G.fmt(stats.kept)]) });
}

G.scenes.qc = {
  phase: () => phase,
  /* test hooks: the outcome for a pair of cut-offs, and where each number of MADs falls */
  test(g, m) { const a = minG, b = maxM; minG = g; maxM = m; const s = measure(); minG = a; maxM = b; actors.forEach(o => { o.keep = true; }); return s; },
  mads() { return [3, 4, 5, 6].map(n => [n, madG(n), madM(n)]); },
  enter() {
    build();
    minG = 200; maxM = 5; nmad = null; sel = 0; pt = 0; stats = null; rsel = 0; drag = null; lastSync = null;
    beats = new G.Beats(INTRO);
    phase = G.state.tries.qc > 0 ? 'set' : 'intro';
    showBook(); sync();
  },
  leave() { G.book.onParam = null; },
  update(dt) {
    pt += dt;
    if (G.hit('b')) { G.go('corridor', { from: 'qc' }); return; }
    if (phase === 'intro') { if (beats.update(dt) === 'done') { phase = 'set'; pt = 0; } }
    else if (phase === 'set') {
      if (G.hit('up')) sel = (sel + 2) % 3;
      if (G.hit('down')) sel = (sel + 1) % 3;
      const step = (G.rep('right') ? 1 : 0) - (G.rep('left') ? 1 : 0);
      if (step && sel === 0) { minG = G.clamp(Math.round(minG * Math.pow(1.04, step)) + step, 50, 1700); nmad = null; G.sfx('tick'); }
      if (step && sel === 1) { maxM = G.clamp(Math.round(maxM * 2 + step) / 2, 2, 40); nmad = null; G.sfx('tick'); }
      if (sel === 2 && (G.hit('left') || G.hit('right'))) snap(G.clamp((nmad || 4) + (G.hit('right') ? 1 : -1), 3, 6));
      /* drag either line straight on the plot */
      if (G.ptr.pressed && G.over(PX - 3, PY - 3, PW + 6, PH + 6) && !G.uiBusy()) drag = Math.abs(G.ptr.x - gx(minG)) < Math.abs(G.ptr.y - my(maxM)) ? 'g' : 'm';
      if (!G.ptr.down) drag = null;
      if (drag === 'g') { minG = G.clamp(Math.round(invGx(G.ptr.x)), 50, 1700); nmad = null; }
      if (drag === 'm') { maxM = G.clamp(Math.round(invMy(G.ptr.y) * 2) / 2, 2, 40); nmad = null; }
      if (G.hit('a')) filter();
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, stats.stars > 0); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') retry();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#0b1122');
    drawPlot(); drawSide();
    G.roomHeader("1-3 质控门", C.amber, true);
    if (phase === 'intro') { drawControls(); beats.draw(); }
    else if (phase === 'set') drawControls();
    else {
      const s = stats, msg = verdict(s);
      const act = G.resultDraw(130, msg, s.stars > 0, rsel, "重新调整阈值线", "保留这些细胞");
      if (act === 'keep') keep(); else if (act === 'retry') retry();
    }
  },
};

function drawPlot() {
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  [[100, '100'], [300, '300'], [1000, '1K'], [3000, '3K']].forEach(k => { R(gx(k[0]), PY, 1, PH, '#16224a'); T(k[1], gx(k[0]), PY + PH + 2, C.steel, { a: 'center' }); });
  [0, 5, 10, 20, 40].forEach(m => { R(PX, my(m), PW, 1, '#16224a'); T(String(m), PX - 3, my(m) - 5, C.steel, { a: 'right' }); });
  T("线粒体 %", 3, PY - 7, C.mist);
  T("单细胞检出基因数", PX + PW / 2, PY + PH + 11, C.mist, { a: 'center' });
  const set = phase === 'set', shown = phase === 'result', lx = Math.round(gx(minG)), ly = Math.round(my(maxM));
  if (phase !== 'intro') {
    R(PX, PY, lx - PX, PH, 'rgba(240,101,95,.10)'); R(lx, PY, PX + PW - lx, ly - PY, 'rgba(240,101,95,.10)');
    /* where 3 to 6 MADs fall, as ticks on each axis */
    for (let n = 3; n <= 6; n++) { R(gx(madG(n)), PY + PH - 3, 1, 3, C.amber); R(PX + PW - 3, my(madM(n)), 3, 1, C.amber); }
    T("MAD 标尺", PX + PW - 3, my(madM(6)) - 9, C.amber, { a: 'right' });
  }
  const blink = Math.floor(G.t * 4) % 2 === 0;
  actors.forEach(o => {
    const k = KIND[o.kind];
    if (!shown) { const out = !set ? false : !(o.g >= minG && o.m <= maxM); R(o.x - 1, o.y - 1, 2, 2, out ? '#4f5f88' : C.fog); return; }
    const wrong = o.keep !== k.healthy;
    if (o.keep) R(o.x - 1, o.y - 1, wrong && blink ? 3 : 2, wrong && blink ? 3 : 2, k.col);
    else if (wrong && blink) G.ring(o.x, o.y, 2, k.col);
    else R(o.x - 1, o.y - 1, 2, 2, k.dim);
  });
  if (phase !== 'intro') {
    R(lx, PY, 1, PH, C.cyan); R(PX, ly, PW, 1, C.amber);
    if (set) { R(lx - 2, PY - 3, 5, 4, C.cyan); R(PX + PW - 1, ly - 2, 4, 5, C.amber); }
    T("基因数过少", Math.max(PX + 2, lx - 72), PY + PH - 10, '#b8605c');
    T("线粒体占比过高", PX + PW - 3, PY + 3, '#b8605c', { a: 'right' });
  }
}

function drawSide() {
  const x = 232, w = 84;
  G.panel(x, 14, w, 114, { border: C.slate, fill: '#0e1630' });
  if (phase !== 'result') {
    let kept = 0;
    actors.forEach(o => { if (o.g >= minG && o.m <= maxM) kept++; });
    T("保留", x + 6, 18, C.mist); T(G.fmt(kept * wc), x + 6, 27, C.mint, { f: 'smb' });
    T("去除", x + 6, 41, C.mist); T(G.fmt((actors.length - kept) * wc), x + 6, 50, C.coral, { f: 'smb' });
    R(x + 5, 63, w - 10, 1, C.slate);
    T("中位细胞", x + 6, 68, C.mist);
    T(G.fmtText("{0} 个基因", [G.fmt(Math.exp(st.lg))]), x + 6, 78, C.fog); T(G.fmtText("{0}% 线粒体", [st.m.toFixed(1)]), x + 6, 87, C.fog);
    T("1 个 MAD 代表", x + 6, 102, C.steel); T("典型离散幅度", x + 6, 111, C.steel);
    return;
  }
  const s = stats, pc = v => Math.floor(v * 100) + '%';
  const row = (y, label, col, val, ok, goal) => {
    R(x + 6, y + 3, 3, 3, col); T(label, x + 12, y, C.mist);
    T(val, x + 6, y + 9, ok ? C.mint : C.coral, { f: 'smb' }); if (goal) T(goal, x + w - 6, y + 9, C.steel, { a: 'right' });
  };
  row(17, "已去除受损细胞", C.coral, pc(s.junkOut), s.okA, '90%+');
  row(39, "已保留健康细胞", C.mint, pc(s.healthy), s.okB, '95%+');
  row(61, "小细胞", C.cyan, s.small === null ? "无" : pc(s.small), s.small === null || s.small >= 0.8, s.small === null ? '' : '80%+');
  row(83, "活跃细胞", C.lilac, pc(s.busy), s.busy >= 0.8, '80%+');
  G.stars(x + 6, 110, s.stars);
  if (s.small === null) T("已在 1-2 室丢失", x + w - 6, 110, C.steel, { a: 'right' });
}

function drawControls() {
  const y0 = 130;
  G.strip(y0);
  T("最低基因数", 14, y0 + 5, sel === 0 ? C.white : C.mist);
  const lg = G.slider('qg', 88, y0 + 8, 96, Math.log10(minG), Math.log10(50), Math.log10(1700), 0.01, { focus: sel === 0 });
  if (Math.abs(lg - Math.log10(minG)) > 1e-6) { minG = Math.round(Math.pow(10, lg)); nmad = null; sel = 0; }
  T(G.fmt(minG), 246, y0 + 5, C.cyan, { a: 'right', f: 'smb' });
  T("最高线粒体 %", 14, y0 + 19, sel === 1 ? C.white : C.mist);
  const mm = G.slider('qm', 88, y0 + 22, 96, maxM, 2, 40, 0.5, { focus: sel === 1, c: C.amber });
  if (Math.abs(mm - maxM) > 1e-6) { maxM = mm; nmad = null; sel = 1; }
  T((Math.round(maxM * 10) / 10) + '%', 246, y0 + 19, C.amber, { a: 'right', f: 'smb' });
  T("按 MAD 对齐", 14, y0 + 34, sel === 2 ? C.white : C.mist);
  if (sel === 2 && Math.floor(G.t * 3) % 2 === 0) T('>', 6, y0 + 34, C.cyan);
  for (let n = 3; n <= 6; n++) {
    const bx = 88 + (n - 3) * 25, over = G.over(bx, y0 + 31, 22, 13), on = nmad === n;
    if (over && G.ptr.pressed) { snap(n); sel = 2; }
    G.panel(bx, y0 + 31, 22, 13, { border: on ? C.amber : over ? C.cyan : C.slate, fill: on ? '#3a2f12' : C.ink });
    T(String(n), bx + 11, y0 + 33, on ? C.amber : C.mist, { a: 'center' });
  }
  if (G.button('qf', 256, y0 + 4, 58, 28, "过滤", { primary: true, focus: true })) filter();
}
})();
