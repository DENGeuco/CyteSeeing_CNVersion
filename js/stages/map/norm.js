/* Station 2-1, the Leveller. Normalisation. The cells are drawn on the first two principal
   components of the count matrix in cloud.js. Before normalisation that picture is arranged by
   sequencing depth. The player switches on the two steps of the standard normalisation (divide
   each cell by its total count, then take logs) and watches what each one does. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126;
const RAMP = ['#22355f', '#3f6fa8', '#7fc4e8', '#ffffff'];

const TOUR = [
  { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: "每个点代表一个细胞，相似的细胞聚在一起。越亮的点测序越深，也就是在里面计数的 RNA 分子越多。" },
  { spot: [SX, 14, SW, 114], say: () => G.fmtText("眼下决定细胞位置的是测序深度，而不是细胞类型。柱状图对比的是深测序与浅测序的两个{0}。", [G.sys.norm.cell]) },
  { spot: [0, 130, VW, 50], say: "拨动这两个开关，观察画面的变化。等两项指标都变绿后，点击“检查”。" },
];

let phase, beats, depthOn, logOn, sel, pts, met, res, rsel, checks, lastSync, mono, vals, level;

function compute() {
  const cl = G.cloud, M = cl.normalise({ depth: depthOn, log: logOn }), all = cl.genes.map((g, j) => j);
  const pc = cl.pca(M, all, 6, false), S = pc.S;
  /* the sign of a principal component is arbitrary: fix it so the picture does not flip between settings */
  [0, 1].forEach(c => { let m = 0; S.forEach((s, i) => { if (cl.cells[i].type === (c ? 2 : 3)) m += s[c]; }); if (m < 0) S.forEach(s => { s[c] = -s[c]; }); });
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  S.forEach(s => { for (let c = 0; c < 2; c++) { lo[c] = Math.min(lo[c], s[c]); hi[c] = Math.max(hi[c], s[c]); } });
  S.forEach((s, i) => {
    pts[i].tx = PX + 8 + (s[0] - lo[0]) / (hi[0] - lo[0] || 1) * (PW - 16);
    pts[i].ty = PY + PH - 10 - (s[1] - lo[1]) / (hi[1] - lo[1] || 1) * (PH - 24);
    if (pts[i].x === undefined) { pts[i].x = pts[i].tx; pts[i].y = pts[i].ty; }
  });
  /* how much of the first components is explained by depth, and by the per-cell level of the
     most abundant genes (squared correlation) */
  const ld = cl.cells.map(c => Math.log(c.depth)), lr = cl.cells.map(c => Math.log(c.ribo));
  const mx = (v, d) => Math.max.apply(null, Array.from({ length: d }, (_, c) => cl.r2(S.map(s => s[c]), v)));
  const pu = cl.purity(S, 6);
  met = { depth: mx(ld, 4), ribo: mx(lr, 2), by: pu.by, common: Math.min(pu.by[0], pu.by[1], pu.by[2], pu.by[3]) };
  met.okD = met.depth < 0.25; met.okR = met.ribo < 0.5; met.okP = met.common >= 0.95;
  const genes = G.sys.norm.genes.map(nm => cl.genes.findIndex(g => g.name === nm));
  vals = mono.map(i => genes.map(j => M[i][j]));
}

function verdict() {
  if (res.pass) return "现在每一群都对应一种细胞类型，测序深度不再左右画面。至于那 8 个稀有细胞，留给下一站处理。";
  if (!met.okD) return "测序深度仍在决定细胞的位置。请打开“除以深度”。";
  if (!met.okR) return "深度的影响已经消除了，但少数超高丰度基因占据了主导。请打开“取对数”——对数变换可以压缩过大的数值。";
  return "细胞类型仍然混叠在一起。两步开关都要打开。";
}

function sync() {
  const key = [phase, depthOn, logOn].join('|');
  if (key === lastSync) return;
  lastSync = key;
  G.params.depth = depthOn ? 'on' : 'off'; G.params.logt = logOn ? 'on' : 'off';
  G.book.sync();
}

function showBook() {
  G.book.show({
    floor: "点云楼 · 2-1 站", room: "均衡器", aim: "消除测序深度的影响，让细胞间保留下来的差异真正反映生物学区别。",
    codeFirst: true, file: 'js/stages/map/norm.js',
    goals: [
      { id: 'depth', text: "测序深度对整体分布的解释度低于 25%" },
      { id: 'ribo', text: "少数高丰度基因对其解释度低于 50%" },
      { id: 'kind', text: "四种主要细胞类型各自聚成独立群体" },
    ],
    notes: [
      { id: 'n-what', open: true, html: "<b>测序深度</b>是指在单个细胞中计数到的 RNA 分子总数。测序深度翻倍的细胞，每个基因的计数也大致翻倍。在消除这一影响之前，测序深度会成为细胞间最大的差异来源。" },
      { id: 'n-depth', html: "<b>第 1 步：</b>将每个细胞中各基因的计数除以该细胞的总计数，再乘以一个统一常数（此处取总计数的中位数）。这样一来，无论各自测序多深，同类型的两个细胞都会拥有相近的表达值。" },
      { id: 'n-log', html: "<b>第 2 步：</b>取 log(1 + x)。如果不做对数变换，少数丰度最高的基因就会拥有极其悬殊的数值，从而主导所有细胞间的比较。" },
      { id: 'n-alt', html: "这两步是最常见的默认归一化流程。还有其他方法会更精细地对测序深度建模，例如 <b>scran</b> 的大小因子（size factors）和 <b>Pearson 残差</b>（sctransform）。在一项基准测试中，朴素的对数变换表现不亚于、甚至优于这些替代方法。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "变灰的代码行对应你尚未开启的步骤。",
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          '<span class="c"># keep the raw counts: later steps need them</span>\n' +
          'adata.layers[<span class="s">"counts"</span>] = adata.X.copy()\n\n' +
          '<span class="hl" data-on="depth=on"><span class="c"># divide by depth, scale to the median total</span>\n' +
          'sc.pp.<span class="k">normalize_total</span>(adata)</span>\n\n' +
          '<span class="hl" data-on="logt=on"><span class="c"># log(1 + x)</span>\n' +
          'sc.pp.<span class="k">log1p</span>(adata)</span></pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          '<span class="c"># both steps in one call</span>\n' +
          'obj &lt;- <span class="k">NormalizeData</span>(obj,\n    normalization.method = <span class="s">"LogNormalize"</span>,\n    scale.factor = 10000)\n\n' +
          '<span class="c"># or model depth with Pearson residuals</span>\n' +
          'obj &lt;- <span class="k">SCTransform</span>(obj)</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># CyteArc selects the variable genes first\n# (station 2-2), then normalises by library\n# size over those genes and takes logs</span>\n' +
          'features   = ds.features.<span class="k">hvgs</span>(cells)\n' +
          'normalized = ds.features.<span class="k">normalize</span>(cells, features)</pre>' },
      ],
    },
  });
}

function check() {
  checks++; G.state.tries.norm++; G.save();
  const pass = met.okD && met.okR && met.okP;
  res = { pass, stars: pass ? (checks <= 1 ? 3 : checks === 2 ? 2 : 1) : 0 };
  phase = 'result'; rsel = pass ? 1 : 0;
  G.book.goal('depth', met.okD); G.book.goal('ribo', met.okR); G.book.goal('kind', met.okP);
  G.book.unlock('n-depth'); if (depthOn) G.book.unlock('n-log'); if (pass) G.book.unlock('n-alt');
  G.sfx(pass ? 'star' : 'bad');
}
function retry() { phase = 'set'; res = null; ['depth', 'ribo', 'kind'].forEach(g => G.book.goal(g, null)); }
function keep() {
  const s = G.state;
  s.cloud = Object.assign({}, s.cloud, { depth: true, log: true });
  s.rooms.norm = { done: true, stars: Math.max(s.rooms.norm.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'norm', toast: "计数已归一化" });
}
function toggle(i) { if (i === 0) depthOn = !depthOn; else logOn = !logOn; compute(); G.sfx('tick'); }

G.scenes.norm = {
  phase: () => phase,
  enter() {
    const cl = G.cloud; cl.build();
    pts = cl.cells.map(() => ({}));
    /* a deep and a shallow monocyte, and each cell's depth as one of four brightness levels */
    const ms = cl.cells.map((c, i) => [c.depth, i, c.type]).filter(c => c[2] === 3).sort((a, b) => b[0] - a[0]);
    mono = [ms[2][1], ms[ms.length - 3][1]];
    const ld = cl.cells.map(c => Math.log(c.depth)), lo = Math.min.apply(null, ld), hi = Math.max.apply(null, ld);
    level = ld.map(v => Math.min(3, Math.floor((v - lo) / (hi - lo) * 4)));
    depthOn = false; logOn = false; sel = 0; res = null; rsel = 0; checks = 0; lastSync = null;
    compute();
    beats = new G.Beats(TOUR);
    phase = G.state.tries.norm > 0 ? 'set' : 'intro';
    showBook(); sync();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'norm' }); return; }
    pts.forEach(p => { p.x += (p.tx - p.x) * Math.min(1, dt * 7); p.y += (p.ty - p.y) * Math.min(1, dt * 7); });
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'set'; }
    else if (phase === 'set') {
      if (G.hit('up')) sel = (sel + 2) % 3;
      if (G.hit('down')) sel = (sel + 1) % 3;
      if (sel < 2 && (G.hit('left') || G.hit('right'))) toggle(sel);
      if (G.hit('a')) { if (sel < 2) toggle(sel); else check(); }
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, res.pass); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') retry();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#0b1122');
    drawPlot(); drawSide();
    G.roomHeader("2-1 均衡器", C.cyan, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, verdict(), res.pass, rsel, "再试一次", "保留此矩阵");
      if (act === 'keep') keep(); else if (act === 'retry') retry();
      return;
    }
    G.strip(y0);
    const sw = (i, y, label, on) => {
      T(label, 14, y + 2, sel === i ? C.white : C.mist);
      if (sel === i && Math.floor(G.t * 3) % 2 === 0) T('>', 6, y + 2, C.cyan);
      ['ON', 'OFF'].forEach((txt, k) => {
        const bx = 120 + k * 58, act = (k === 0) === on, over = G.over(bx, y, 54, 13);
        if (over && G.ptr.pressed && !act) { sel = i; toggle(i); }
        G.panel(bx, y, 54, 13, { border: act ? C.amber : over ? C.cyan : C.slate, fill: act ? '#3a2f12' : C.ink });
        T(txt, bx + 27, y + 2, act ? C.amber : C.mist, { a: 'center' });
      });
    };
    sw(0, y0 + 6, "除以深度", depthOn);
    sw(1, y0 + 24, "取对数", logOn);
    if (G.button('chk', 250, y0 + 8, 62, 28, "检查", { primary: true, focus: sel === 2 })) check();
    /* an arrow at the next thing to press */
    if (phase === 'set') { if (!depthOn) G.cue(118, y0 + 12); else if (!logOn) G.cue(118, y0 + 30); else G.cue(281, y0 + 7, true); }
    if (phase === 'intro') beats.draw();
  },
};

function drawPlot() {
  const cl = G.cloud, shown = phase === 'result';
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  T("PC 2", PX + 3, PY + 3, C.steel); T("PC 1", PX + PW - 3, PY + PH - 10, C.steel, { a: 'right' });
  pts.forEach((p, i) => R(p.x - 1, p.y - 1, 2, 2, shown ? cl.TYPES[cl.cells[i].type].col : RAMP[level[i]]));
  if (!shown) {
    /* the colour key */
    T("深度：", PX + 34, PY + 3, C.steel); T("低", PX + 70, PY + 3, RAMP[1]);
    for (let k = 0; k < 4; k++) R(PX + 92 + k * 6, PY + 5, 5, 4, RAMP[k]);
    T("高", PX + 119, PY + 3, RAMP[3]);
  }
}

function drawSide() {
  const x = SX, w = SW, cl = G.cloud;
  G.panel(x, 14, w, 114, { border: C.slate, fill: '#0e1630' });
  if (phase === 'result') {
    T("同细胞类型", x + 6, 18, C.mist); T("近邻占比", x + 6, 27, C.mist);
    cl.TYPES.forEach((t, i) => {
      const y = 40 + i * 11, v = met.by[i];
      R(x + 6, y + 2, 4, 4, t.col); T(i === 4 ? "稀有细胞" : t.name, x + 13, y, C.fog);
      T(i === 4 ? "稍后处理" : Math.floor(v * 100) + '%', x + w - 6, y, i === 4 ? C.steel : v >= 0.95 ? C.mint : C.coral, { a: 'right' });
    });
    R(x + 5, 98, w - 10, 1, C.slate);
    if (res.pass) { G.stars(x + 6, 106, res.stars); T(checks + (checks === 1 ? " 次检查" : " 次检查"), x + w - 6, 106, C.steel, { a: 'right' }); }
    else T("目标：95% 及以上", x + 6, 106, C.steel);
    return;
  }
  T("细胞位置分布的", x + 6, 18, C.mist); T("主要解释因素", x + 6, 27, C.mist);
  const bar = (y, label, v, ok, aim) => {
    T(label, x + 6, y, C.fog); T(Math.round(v * 100) + '%', x + w - 6, y, ok ? C.mint : C.coral, { a: 'right', f: 'smb' });
    R(x + 6, y + 10, w - 12, 3, C.slate); R(x + 6, y + 10, Math.round((w - 12) * Math.min(1, v)), 3, ok ? C.mint : C.coral);
    T(aim, x + 6, y + 15, C.steel);
  };
  bar(38, "测序深度", met.depth, met.okD, "目标：低于 25%");
  bar(63, "高丰度基因", met.ribo, met.okR, "目标：低于 50%");
  R(x + 5, 87, w - 10, 1, C.slate);
  T(G.sys.norm.title, x + 6, 90, C.mist);
  const top = Math.max.apply(null, vals[0].concat(vals[1])) || 1;
  vals.forEach((v, k) => {
    const bx = x + 8 + k * 60;
    v.forEach((q, j) => { const h = Math.round(q / top * 16); R(bx + j * 9, 117 - h, 7, h, k ? C.amber : '#d99a2e'); });
    R(bx - 1, 117, 46, 1, C.slate);
    T(k ? "浅测序" : "深测序", bx, 119, C.steel);
  });
}
})();
