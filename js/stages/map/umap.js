/* Station 2-5, the Map table. The neighbour graph is drawn flat by a live force layout: linked
   cells pull together, cells that crowd each other push apart. The start is random, set by a
   seed, so the player draws the same graph twice and compares the two maps. Which cells are
   grouped together is the same in both. Where the islands sit, and how far apart, is not.
   This is a simplified layout, not the UMAP algorithm, and real UMAP starts from a better first
   guess than random positions. The station says so. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126;
/* one gene per cell type to colour the map by (the cell system says which), and the depth */
let COLOURS;
const RAMP = ['#52639a', '#8a9bcb', '#d99a2e', '#ffd27a'];
const QUIZ = [
  { o: "每个岛屿都在相同的位置", no: "再仔细看看。在两张图谱里找到同一个岛屿——它还待在原来的位置吗？" },
  { o: "聚在一起的还是同一批细胞", yes: true },
  { o: "岛屿之间的距离保持不变", no: "再仔细看看。任选两个岛屿——它们在两张图谱里的间距一样吗？" },
];
const RIGHT = "没错。哪些细胞聚在同一个岛屿是由近邻图决定的，所以始终不变。至于每个岛屿落在哪里、离其他岛屿有多远、看起来有多大，全都是布局算法的结果，千万不要把这些当成生物学结论。真实的 UMAP 会从比这张制图台更靠谱的初始排布出发，所以图谱变动没这么剧烈，但需要警惕的原则完全一样。";
const FIRST = "这就是你的细胞图谱。同一个岛屿里的细胞，在近邻图中彼此相连。试着用标记基因上色，看看每个岛屿分别是什么细胞类型；然后点击打乱重展再画一遍——同样的近邻图，换一套全新的随机初始位置。";

let phase, beats, o, links, L, running, maps, seed, ci, level, sel, view, wrong, tried, qsel, tip, res, rsel, lastSync, told;

function colourBy(i) {
  const cl = G.cloud, e = cl.scores(), name = COLOURS[i][0];
  const v = name === 'DEPTH' ? cl.cells.map(c => Math.log(c.total)) : (j => e.M.map(r => r[j]))(cl.genes.findIndex(g => g.name === name));
  const lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
  level = v.map(x => Math.min(3, Math.floor((x - lo) / (hi - lo || 1) * 4)));
  ci = i;
}
/* positions scaled into a box, keeping the shape of the map */
function fit(P, x, y, w, h) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const n = P.length / 2;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, P[2 * i]); x1 = Math.max(x1, P[2 * i]); y0 = Math.min(y0, P[2 * i + 1]); y1 = Math.max(y1, P[2 * i + 1]); }
  const s = Math.min(w / (x1 - x0 || 1), h / (y1 - y0 || 1));
  return { s, ox: x + w / 2 - (x0 + x1) / 2 * s, oy: y + h / 2 - (y0 + y1) / 2 * s };
}
function start() {
  if (maps.length) seed++;
  L = G.cloud.layout(links, G.cloud.cells.length, seed, 'loose');
  running = true; G.sfx('door');
}
function settle() {
  running = false;
  maps.push({ seed, P: new Float32Array(L.P) }); if (maps.length > 3) maps.shift();
  G.book.goal('unfold', true); G.book.unlock('u-what');
  if (maps.length >= 2) { G.book.goal('shake', true); G.book.unlock('u-seed'); if (sel === 0) sel = 2; }
  /* the first map gets a word from the mentor, once */
  if (maps.length === 1 && !told) { told = true; tip = new G.Beats([{ say: FIRST }]); }
  G.sfx('ok');
}

function sync() {
  const key = [phase, seed, ci].join('|');
  if (key === lastSync) return;
  lastSync = key;
  const g = COLOURS[ci][0];
  G.params.useed = seed; G.params.udims = o.dims;
  G.params.ugene = g === 'DEPTH' ? 'total_counts' : g; G.params.ugener = g === 'DEPTH' ? 'nCount_RNA' : g;
  G.book.sync();
}
function showBook() {
  const b = k => '<span class="p" data-b="' + k + '"></span>';
  G.book.show({
    floor: "点云楼 · 2-5 站", room: "制图台", aim: "将近邻图绘制成两张平面图谱，弄清楚图谱上哪些特征真正可信。",
    codeFirst: true, file: 'js/stages/map/umap.js',
    goals: [
      { id: 'unfold', text: "展开图谱并等待其稳定下来" },
      { id: 'shake', text: "从新的随机位置重新绘制一遍" },
      { id: 'same', text: "指出两张图谱中保持不变的特征" },
    ],
    notes: [
      { id: 'u-what', open: true, html: "UMAP 将近邻图绘制在平面上：相连的细胞彼此拉近，其余细胞相互推开，直到画面趋于稳定。<b>图谱只是近邻图的一种画法。</b>真正用于分析的是近邻图本身。" },
      { id: 'u-seed', html: "布局算法总得从某个初始位置出发，且优化过程中也会用到随机数。换一个随机种子，同一张近邻图就会画出不一样的画面。<b>请固定随机种子并在论文中报告它。</b>" },
      { id: 'u-trust', html: "<b>你可以相信</b>哪些细胞同属一个岛屿；<b>切勿过度解读</b>岛屿所在的位置、彼此之间的距离或看起来的面积大小——这些都取决于布局算法及其参数设置。" },
      { id: 'u-colour', html: "按标记基因给图谱上色，可以辨认各个岛屿对应的细胞类型；按测序深度上色，则可以检查各岛屿是否其实是被测序深度拆开的。" },
      { id: 'u-init', html: "这张制图台直接从随机位置起步，因此把波动效果放大了。真实的 UMAP 会先从一个粗略的初始排布出发（谱布局，或前几个主成分），所以不同次运行之间的变化较小，也能保留更多全局排列特征——但它们本质上依然只是二维图示。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "<b>高亮显示的数值</b>会随制图台实时同步：即随机种子以及当前用于给图谱上色的基因。",
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          '<span class="c"># draw the neighbour graph flat</span>\n' +
          'sc.tl.<span class="k">umap</span>(\n    adata,\n    min_dist=0.5,\n    random_state=' + b('useed') + ',\n)\n\n' +
          '<span class="c"># which island is which cell type?</span>\n' +
          'sc.pl.<span class="k">umap</span>(adata, color=<span class="s">"</span>' + b('ugene') + '<span class="s">"</span>)</pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          'obj &lt;- <span class="k">RunUMAP</span>(obj,\n    dims = 1:' + b('udims') + ',\n    min.dist = 0.3,\n    seed.use = ' + b('useed') + ')\n\n' +
          '<span class="c"># which island is which cell type?</span>\n' +
          '<span class="k">FeaturePlot</span>(obj, <span class="s">"</span>' + b('ugener') + '<span class="s">"</span>)</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># start from the principal components,\n# not from random positions</span>\n' +
          'init = ds.embeddings.<span class="k">initialization</span>(pca)\n\n' +
          'umap = ds.embeddings.<span class="k">umap</span>(graph, init)</pre>' },
      ],
    },
  });
}

function answer(i) {
  if (tried[i]) return;
  tried[i] = true;
  if (QUIZ[i].yes) {
    res = { stars: Math.max(1, 3 - wrong) }; phase = 'result'; rsel = 1;
    G.state.tries.umap++; G.save();
    G.book.goal('same', true); G.book.unlock('u-trust'); G.book.unlock('u-colour'); G.book.unlock('u-init');
    G.sfx('star');
  } else { wrong++; tip = new G.Beats([{ say: QUIZ[i].no }]); G.sfx('bad'); }
}
function keep() {
  const s = G.state, m = maps[maps.length - 1];
  s.cloud = Object.assign({}, s.cloud, { seed: m.seed, pack: 'loose' });
  s.rooms.umap = { done: true, stars: Math.max(s.rooms.umap.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'umap', toast: G.fmtText("已用种子 {0} 绘制图谱", [m.seed]) });
}
function act() {
  if (sel === 2 && maps.length >= 2 && !running) { phase = res ? 'result' : 'quiz'; rsel = 1; qsel = 0; G.sfx('blip'); return; }
  if (sel === 1) { colourBy((ci + 1) % COLOURS.length); G.sfx('tick'); return; }
  if (!running) start();
}

G.scenes.umap = {
  phase: () => phase,
  enter() {
    COLOURS = G.sys.umap.colours.concat([["深度", "测序深度"]]);
    const cl = G.cloud; cl.scores();
    o = cl.settings(); links = cl.web(o.k, o.dims).links;
    seed = 1; maps = []; L = null; running = false; sel = 0; wrong = 0; tried = {}; tip = null; told = G.state.tries.umap > 0; res = null; rsel = 0; lastSync = null; view = null;
    colourBy(0);
    beats = new G.Beats([
      { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: G.fmtText("这张近邻图位于 {0} 维空间中。UMAP 会将它展平到二维平面上：相连的细胞彼此拉近，拥挤的细胞相互推开。", [o.dims]) },
      { spot: [0, 130, VW, 50], say: "这张制图台运行的是简化版 UMAP，会从随机位置出发。点击“展开图谱”试试。" },
    ]);
    phase = G.state.tries.umap > 0 ? 'play' : 'intro';
    showBook(); sync();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'umap' }); return; }
    if (running && G.cloud.layoutStep(L, G.reduced ? 9999 : 2)) settle();
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'play'; }
    else if (tip) { if (tip.update(dt) === 'done') tip = null; }
    else if (phase === 'play') {
      const n = maps.length >= 2 ? 3 : 2;
      if (G.hit('up')) { sel = (sel + n - 1) % n; G.sfx('tick'); }
      if (G.hit('down')) { sel = (sel + 1) % n; G.sfx('tick'); }
      if (sel === 1 && (G.hit('left') || G.hit('right'))) { colourBy((ci + (G.hit('right') ? 1 : COLOURS.length - 1)) % COLOURS.length); G.sfx('tick'); }
      if (G.hit('a')) act();
    } else if (phase === 'quiz') {
      if (G.hit('up')) { qsel = (qsel + 2) % 3; G.sfx('tick'); }
      if (G.hit('down')) { qsel = (qsel + 1) % 3; G.sfx('tick'); }
      if (G.hit('a')) answer(qsel);
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, true); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') { phase = 'play'; sel = 0; }
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#0b1122');
    if (phase === 'quiz' || phase === 'result') drawPair(); else drawTable();
    drawSide();
    G.roomHeader("2-5 制图台", C.pink, true);
    const y0 = 130;
    if (phase === 'result') {
      const act2 = G.resultDraw(y0, RIGHT, true, rsel, "再画几张图谱", "保留这张图谱");
      if (act2 === 'keep') keep(); else if (act2 === 'retry') { phase = 'play'; sel = 0; }
      return;
    }
    if (phase === 'quiz') {
      G.strip(y0 - 20);
      T("哪一项在两张图谱中都成立？", 12, y0 - 14, C.white, { f: 'smb' });
      QUIZ.forEach((q, i) => {
        const y = y0 + 1 + i * 16;
        if (tried[i]) { G.panel(12, y, 296, 14, { border: C.slate, fill: C.night }); T(q.o, 22, y + 3, C.steel); T("不成立", 300, y + 3, C.coral, { a: 'right' }); }
        else if (G.button('q' + i, 12, y, 296, 14, q.o, { focus: qsel === i })) { qsel = i; answer(i); }
      });
      if (tip) tip.draw();
      return;
    }
    G.strip(y0);
    T("细胞上色依据", 14, y0 + 8, sel === 1 ? C.white : C.mist); if (sel === 1 && Math.floor(G.t * 3) % 2 === 0) T('>', 6, y0 + 8, C.cyan);
    const over = G.over(104, y0 + 5, 84, 13);
    G.panel(104, y0 + 5, 84, 13, { border: sel === 1 || over ? C.cyan : C.slate, fill: C.ink });
    T('<', 108, y0 + 7, C.steel); T('>', 180, y0 + 7, C.steel); T(COLOURS[ci][0], 146, y0 + 7, C.amber, { a: 'center' });
    if (over && G.ptr.pressed) { sel = 1; colourBy((ci + (G.ptr.x < 146 ? COLOURS.length - 1 : 1)) % COLOURS.length); G.sfx('tick'); }
    T(COLOURS[ci][1], 104, y0 + 23, C.steel);
    if (G.button('go', 202, y0 + 5, 112, 15, maps.length ? "打乱重展" : "展开图谱", { primary: maps.length < 2, focus: sel === 0, disabled: running })) { sel = 0; act(); }
    if (G.button('ans', 202, y0 + 25, 112, 15, "对比两张图谱", { primary: maps.length >= 2, focus: sel === 2, disabled: maps.length < 2 || running })) { sel = 2; act(); }
    /* an arrow at the next thing to press */
    if (phase === 'play' && !running && !tip) G.cue(200, maps.length >= 2 ? y0 + 32 : y0 + 12);
    if (phase === 'intro') beats.draw(); else if (tip) tip.draw();
  },
};

function drawTable() {
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  const P = L ? L.P : null;
  if (!P) {
    T("制图台还是空的", PX + PW / 2, PY + 44, C.steel, { a: 'center' });
    T(G.fmtText("待绘制 {0} 条连边", [links.length]), PX + PW / 2, PY + 56, C.steel, { a: 'center' });
    return;
  }
  /* the view follows the map as it spreads, without jumping */
  const f = fit(P, PX + 8, PY + 12, PW - 16, PH - 22);
  if (!view) view = f; else { const a = running ? 0.12 : 0.3; view.s += (f.s - view.s) * a; view.ox += (f.ox - view.ox) * a; view.oy += (f.oy - view.oy) * a; }
  const X = i => view.ox + P[2 * i] * view.s, Y = i => view.oy + P[2 * i + 1] * view.s;
  if (running) {
    const step = Math.ceil(links.length / 700);
    links.forEach((l, n) => { if (n % step === 0) G.line(X(l[0]), Y(l[0]), X(l[1]), Y(l[1]), '#22315c'); });
  }
  for (let i = 0; i < P.length / 2; i++) {
    const x = X(i), y = Y(i);
    if (x < PX + 1 || x > PX + PW - 3 || y < PY + 1 || y > PY + PH - 3) continue;
    R(x - 1, y - 1, 2, 2, RAMP[level[i]]);
  }
  T(running ? "绘制中" : G.fmtText("随机种子 {0}", [seed]), PX + 3, PY + 3, running ? C.amber : C.steel);
  if (running) { R(PX + 50, PY + 6, 60, 3, C.slate); R(PX + 50, PY + 6, Math.round(60 * L.it / L.total), 3, C.amber); }
}

function dots(m, x, y, w, h, colour, size) {
  const f = fit(m.P, x, y, w, h);
  for (let i = 0; i < m.P.length / 2; i++) R(f.ox + m.P[2 * i] * f.s, f.oy + m.P[2 * i + 1] * f.s, size, size, colour(i));
}
/* the last two maps side by side, every cell in the colour of its true type */
function drawPair() {
  const cl = G.cloud, a = maps[maps.length - 2], b = maps[maps.length - 1], h = phase === 'quiz' ? 90 : 110;
  [a, b].forEach((m, i) => {
    const x = PX + i * 92;
    R(x - 1, PY - 1, 90, h + 2, C.slate); R(x, PY, 88, h, '#0e1630');
    dots(m, x + 6, PY + 14, 76, h - 22, n => cl.TYPES[cl.cells[n].type].col, 2);
    T(G.fmtText("种子 {0}", [m.seed]), x + 3, PY + 3, C.steel);
  });
}

function drawSide() {
  const x = SX, w = SW, cl = G.cloud;
  G.panel(x, 14, w, phase === 'quiz' ? 94 : 114, { border: C.slate, fill: '#0e1630' });
  if (phase === 'quiz' || phase === 'result') {
    T("真实细胞类型", x + 6, 18, C.mist);
    cl.TYPES.forEach((t, i) => { R(x + 6, 32 + i * 10, 4, 4, t.col); T(i === 4 ? "稀有细胞" : t.name, x + 13, 30 + i * 10, C.fog); });
    if (phase === 'result') { R(x + 5, 84, w - 10, 1, C.slate); G.stars(x + 6, 92, res.stars); T(wrong ? G.fmtText("答错 {0} 次", [wrong]) : "一次答对", x + w - 6, 92, C.steel, { a: 'right' }); }
    else T("同一批细胞，两张图谱", x + 6, 88, C.steel);
    return;
  }
  T("已绘图谱", x + 6, 18, C.mist); T(String(maps.length), x + w - 6, 18, C.fog, { a: 'right' });
  for (let i = 0; i < 3; i++) {
    const bx = x + 6 + i * 39, m = maps[i];
    R(bx, 29, 36, 28, m ? C.slate : '#1c2748'); R(bx + 1, 30, 34, 26, '#0b1122');
    if (m) dots(m, bx + 3, 32, 30, 22, n => RAMP[level[n]], 1);
  }
  R(x + 5, 63, w - 10, 1, C.slate);
  T("当前着色依据", x + 6, 68, C.fog); T(COLOURS[ci][0], x + 6, 78, C.amber, { f: 'smb' });
  T("低", x + 6, 92, RAMP[1]); for (let i = 0; i < 4; i++) R(x + 28 + i * 6, 94, 5, 4, RAMP[i]); T("高", x + 56, 92, RAMP[3]);
  R(x + 5, 105, w - 10, 1, C.slate);
  T(G.fmtText("近邻图共 {0} 条连边", [links.length]), x + 6, 111, C.steel);
}
})();
