/* Station 5-1, the Turntable. The cells of one lineage lie on the map as a band, uncoloured. A
   turntable stands below it, with a road to each end of the band and one to its middle. The
   player swings the bridge to a road and releases an engine: from where it arrives, a wave runs
   through the neighbour graph and numbers every cell by how far along it is. That number is
   pseudotime. Two rows of lamps show a gene of the stem cells and a gene of settled neurons along
   the order. From one end the stem-cell gene comes first. From the other the story runs
   backwards, and the cells fit that order just as well. The player sets the root from what is
   known about the cells.
   The ends of the band, the pseudotime and the lamps are worked out from the cells (see line.roads, line.order). */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126, PIT = [PX + 90, PY + 92], PR = 12, RUN = 0.6, WAVE = 2;
/* the colour of a cell by how far the wave had to come: from the root outwards */
const RAMP = ['#3f6fa8', '#4fd6e8', '#7be0a1', '#f6ba4c', '#f0655f'], LAMP = ['#232d4b', '#6a5a2a', '#a8822e', '#e0a83c', '#ffd27a'];
const L = () => G.lineage;

let phase, load, beats, say, after, W, pos, ids, tips, byX, road, ang, anim, shown, front, ran, sent, onSet, slips, guessed, res, rsel;

const angleTo = k => Math.atan2(tips[k][1] - PIT[1], tips[k][0] - PIT[0]);
const bothEnds = () => ran[0] && ran[2];

function build() {
  const d = L().build(), xy = L().map(), rd = L().roads();
  ids = d.cells.map((c, i) => i).filter(i => d.cells[i].type < L().LINE);
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; ids.forEach(i => { x0 = Math.min(x0, xy[i][0]); x1 = Math.max(x1, xy[i][0]); y0 = Math.min(y0, xy[i][1]); y1 = Math.max(y1, xy[i][1]); });
  pos = []; ids.forEach(i => { pos[i] = [Math.round(PX + 12 + (xy[i][0] - x0) / (x1 - x0) * (PW - 26)), Math.round(PY + 9 + (xy[i][1] - y0) / (y1 - y0) * 56)]; });
  /* a road ends where its root cells sit */
  tips = rd.map(q => { let x = 0, y = 0; q.root.forEach(i => { x += pos[i][0] / q.root.length; y += pos[i][1] / q.root.length; }); return [Math.round(x), Math.round(y)]; });
  byX = [0, 1, 2].sort((a, b) => tips[a][0] - tips[b][0]);
  road = -1; ang = Math.PI / 2; anim = null; shown = -1; front = 0; ran = [false, false, false]; sent = 0; onSet = false;
}
function point(k) { if (anim || k === road) return; road = k; onSet = false; G.sfx('door'); }
function turn(d) {
  if (road < 0) { point(byX[d < 0 ? 0 : 2]); return; }
  const at = byX.indexOf(road) + d; if (at >= 0 && at < 3) point(byX[at]);
}
function release() {
  if (anim || road < 0) { G.sfx('bad'); return; }
  anim = { road, t: 0 }; shown = -1; front = 0; sent++; G.sfx('ok'); lights();
}
function arrived() { ran[anim.road] = true; shown = anim.road; front = 1.2; anim = null; G.sfx('drop'); lights(); }
function setRoot() {
  if (shown < 0) { G.sfx('bad'); return; }
  if (!bothEnds()) { G.sfx('bad'); tell("这条细胞带有两个端点，你只向其中一端派出了机车。也往另一端派一辆，对比一下指示灯吧。", false); return; }
  G.state.tries.turntable++; G.save();
  const o = L().order(shown);
  if (shown !== L().stem()) {
    slips++; guessed = true; G.sfx('bad'); lights();
    tell(o.back ? G.fmtText("这里 {0} 在远端最亮。{1}才是干细胞，所以这个顺序把发育故事讲反了。", [W.early, W.Stem])
      : "从中间出发，编号会朝两头同时推进，左右两半的细胞就会拿到相同的拟时序编号。起点应当设在端点上。", false);
    return;
  }
  res = { stars: slips === 0 ? 3 : slips === 1 ? 2 : 1 }; phase = 'result'; rsel = 1; onSet = false;
  ['t-dpt', 't-many', 't-toy'].forEach(id => G.book.unlock(id)); lights(); G.sfx('star');
}
function tell(text, next) { say = new G.Beats([{ say: text }]); after = next; phase = 'said'; }
function lights() {
  G.book.goal('ends', bothEnds() ? true : null);
  G.book.goal('root', guessed ? false : phase === 'result' ? true : null);
}
function keep() {
  const s = G.state;
  s.yard = Object.assign({}, s.yard, { root: W.stem, sent });
  s.rooms.turntable = { done: true, stars: Math.max(s.rooms.turntable.stars, res.stars) };
  G.save(); G.go('corridor', { from: 'turntable' });
}
function restart() { slips = 0; guessed = false; res = null; build(); phase = 'play'; lights(); }

function showBook() {
  const cell = W.label;
  G.book.show({
    floor: "编组站 · 5-1 站", room: "转盘", aim: "细胞排成一条带状。找出轨迹起始的那一端，并将起点设在那里。",
    file: 'js/stages/order/turntable.js',
    goals: [
      { id: 'ends', text: "已从细胞带两端各派出一辆机车" },
      { id: 'root', text: "起点已设在干细胞基因率先亮起的那一端" },
    ],
    notes: [
      { id: 't-snap', open: true, html: "组织在某一刻被解离，每个细胞都被定格在它当时走到的位置。沿着它们正在经历的生物学过程将这些细胞排成顺序，称为<b>轨迹推断</b>；而单个细胞在这个顺序中所处的位置，就是它的<b>拟时序</b>。" },
      { id: 't-root', open: true, html: "拟时序从一个<b>起点</b>（根节点）开始计算，大多数方法都需要由人指定起点所在——可以是一个细胞，也可以是一个细胞簇。Slingshot 的作者建议依据先验知识来指定起点，例如样本采集时间或公认的标记基因。" },
      { id: 't-dpt', html: "<b>扩散拟时序</b>（DPT）通过在近邻图上进行随机游走来衡量细胞到起点的距离，从而兼顾所有可能路径，而不仅仅是最短路径。Monocle 3 沿其拟合穿过细胞的主图计算距离，Slingshot 则沿穿过各细胞簇的平滑主曲线计算距离。" },
      { id: 't-many', html: G.fmtText("不同方法对同一批细胞给出的排序不尽相同。在以此为基础展开后续分析前，先拿它与已知事实对照：在这里，已知{0}排在最前面。", [W.stem]) },
      { id: 't-toy', html: "在本游戏中，拟时序定义为在近邻图中从起点细胞出发的最短路径长度占最长此类路径的比例。细胞带的两个端点仅由近邻图自动找出：先找到离任意细胞最远的那个细胞，再找到离它最远的细胞。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: G.fmtText("每个工具都需要被告知轨迹从哪里开始。在这里，起点是名为 <b>{0}</b> 的细胞簇。", [cell]),
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> numpy <span class="k">as</span> np\n<span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          'sc.pp.<span class="k">neighbors</span>(adata, n_pcs=10)\nsc.tl.<span class="k">diffmap</span>(adata)\n\n' +
          '<span class="c"># the root: one cell of the cluster\n# that is known to come first</span>\n' +
          'adata.uns[<span class="s">"iroot"</span>] = np.<span class="k">flatnonzero</span>(\n    adata.obs[<span class="s">"cell_type"</span>]\n    == <span class="s">"' + cell + '"</span>)[0]\n\n' +
          'sc.tl.<span class="k">dpt</span>(adata)\n\n' +
          '<span class="c"># look: does the stem-cell gene come\n# first, and the late gene last?</span>\n' +
          'sc.pl.<span class="k">umap</span>(adata, color=[\n    <span class="s">"dpt_pseudotime"</span>,\n    <span class="s">"' + W.early + '"</span>, <span class="s">"' + W.late + '"</span>])</pre>' },
        { id: 'sl', label: "R · Slingshot", html:
          '<pre class="code"><span class="k">library</span>(slingshot)\n' +
          '<span class="c"># a tree through the clusters, then a\n# smooth curve along each lineage</span>\n' +
          'sce &lt;- <span class="k">slingshot</span>(sce,\n    clusterLabels = <span class="s">"cell_type"</span>,\n    reducedDim = <span class="s">"PCA"</span>,\n    start.clus = <span class="s">"' + cell + '"</span>)\n\n' +
          '<span class="c"># one column of pseudotime per lineage</span>\n' +
          '<span class="k">head</span>(<span class="k">slingPseudotime</span>(sce))</pre>' },
        { id: 'mo', label: "R · Monocle 3", html:
          '<pre class="code"><span class="k">library</span>(monocle3)\n' +
          'cds &lt;- <span class="k">cluster_cells</span>(cds)\n' +
          '<span class="c"># a graph fitted through the cells</span>\n' +
          'cds &lt;- <span class="k">learn_graph</span>(cds)\n\n' +
          '<span class="c"># the root: cells known to come first</span>\n' +
          'first &lt;- <span class="k">colnames</span>(cds)[\n    <span class="k">colData</span>(cds)$cell_type ==\n        <span class="s">"' + cell + '"</span>]\n' +
          'cds &lt;- <span class="k">order_cells</span>(cds,\n    root_cells = first)\n' +
          '<span class="k">head</span>(<span class="k">pseudotime</span>(cds))</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># CyteArc is told where cells enter the\n# process and where they leave it</span>\n' +
          'run = ds.pipeline.<span class="k">open</span>(label=<span class="s">"rna"</span>)\n' +
          'graph = run[<span class="s">"connectivity_map"</span>]\n' +
          'labels = ds.<span class="k">snapshot_cluster_labels</span>(\n    <span class="s">"cell_type"</span>,\n    cell_selection=run[\n        <span class="s">"analysis_cell_selection"</span>])\n' +
          'pt = ds.trajectory.<span class="k">pseudotime</span>(\n    graph,\n    source_sink=labels,\n    sources=[<span class="s">"' + cell + '"</span>],\n    sinks=[<span class="s">"' + W.sink + '"</span>],\n)\n' +
          '<span class="c"># 0 at the source, 1 at the sinks</span>\n' +
          'ds.trajectory.<span class="k">load_pseudotime</span>(pt).values</pre>' },
      ],
    },
  });
}

G.scenes.turntable = {
  phase: () => phase,
  dbg: { road: () => road, shown: () => shown, ran: () => ran.slice(), sent: () => sent, onSet: () => onSet, slips: () => slips, busy: () => !!anim, stem: () => L().stem(),
    /* the roads from left to right, with where each one ends on the screen */
    roads: () => byX.map(k => ({ road: k, x: tips[k][0], y: tips[k][1], right: L().order(k).right, back: L().order(k).back })),
    spot: what => (what === 'release' ? [155, 152] : [262, 152]) },
  enter() {
    phase = 'load'; load = 0; slips = 0; guessed = false; res = null; rsel = 0; say = null; anim = null; shown = -1; road = -1; ran = [false, false, false];
    W = G.sys.order.turntable;
    beats = new G.Beats([
      { spot: [PX - 1, PY - 1, PW + 2, 72], say: "每个圆点代表同一谱系中的一个细胞。它们连成一条细胞带，因为这些细胞恰好定格在同一发育过程的各个节点上。" },
      { spot: [PIT[0] - 40, PIT[1] - 22, 80, 40], say: "把转盘桥转到一端，放出一辆机车。一道推进波会按每个细胞沿线的远近为其编号——这就是它的拟时序。" },
      { spot: [SX, 14, SW, 114], say: G.fmtText("指示灯沿这一顺序显示两个基因：{0}，{1}；以及 {2}，{3}。", [W.early, W.earlyIs, W.late, W.lateIs]) },
    ]);
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'turntable' }); return; }
    if (phase === 'load') { if (++load < 3) return; build(); phase = G.state.tries.turntable > 0 ? 'play' : 'intro'; lights(); return; }
    /* the bridge swings to the road it is pointed at */
    const to = road < 0 ? Math.PI / 2 : angleTo(road); ang += (to - ang) * Math.min(1, dt * 7);
    if (anim) {
      anim.t += dt; if (G.skip() && phase === 'play') anim.t = RUN + WAVE;
      front = Math.max(0, (anim.t - RUN) / WAVE) * 1.1;
      if (anim.t >= RUN + WAVE) arrived();
    }
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'play'; return; }
    if (phase === 'said') { if (say.update(dt) === 'done') { say = null; phase = 'play'; } return; }
    if (phase === 'result') { const r = G.resultKeys(rsel, true); rsel = r.rsel; if (r.act === 'keep') keep(); else if (r.act === 'retry') restart(); return; }
    if (anim) return;
    if (G.hit('left')) turn(-1); if (G.hit('right')) turn(1);
    if (G.hit('down') && shown >= 0) { onSet = true; G.sfx('tick'); }
    if (G.hit('up') && onSet) { onSet = false; G.sfx('tick'); }
    /* a tap on the end of a road swings the bridge to it */
    if (G.ptr.pressed && G.over(PX, PY, PW, PH)) { let best = -1, bd = 22; tips.forEach((q, k) => { const v = Math.hypot(q[0] - G.ptr.x, q[1] - G.ptr.y); if (v < bd) { bd = v; best = k; } }); if (best >= 0) point(best); }
    if (G.act()) { if (onSet) setRoot(); else release(); }
  },
  draw() {
    R(0, 0, VW, VH, '#0f1118');
    if (phase === 'load') { G.roomHeader("5-1 转盘", C.cyan, true); T("正在将细胞调车入站……", VW / 2, 84, C.fog, { a: 'center' }); return; }
    drawYard(); drawLamps();
    G.roomHeader("5-1 转盘", C.cyan, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, G.fmtText("正反两种顺序都同样契合这批细胞。细胞本身并没有写明轨迹从哪头开始，真正能给出答案的，是关于{0}的已知知识。", [W.stem]), true, rsel, "重新开始", "保留此起点");
      if (act === 'keep') keep(); else if (act === 'retry') restart();
      G.stars(250, y0 + 7, res.stars); T(slips + (slips === 1 ? " 次失误" : " 次失误"), 310, y0 + 18, C.steel, { a: 'right' });
      return;
    }
    G.strip(y0);
    const live = phase === 'play' && !anim;
    T("已派机车", 10, y0 + 5, C.fog); T(String(sent), 10, y0 + 14, C.white, { f: 'lg' });
    T(G.kt("方向键：转动", "点击一条轨道"), 10, y0 + 31, C.steel); T(G.kt("下键：设起点", "的末端"), 10, y0 + 40, C.steel);
    if (G.button('release', 106, y0 + 8, 98, 28, "放出机车", { primary: true, focus: live && !onSet, disabled: road < 0 }) && live) { onSet = false; release(); }
    if (G.button('set', 212, y0 + 8, 100, 28, "设定起点", { focus: live && onSet, disabled: shown < 0, accent: C.amber }) && live) { onSet = true; setRoot(); }
    if (live && road < 0) G.cue(PIT[0], PIT[1] - PR - 4, true);
    else if (live && bothEnds() && !onSet) G.cue(262, y0 + 7, true);
    if (phase === 'intro') beats.draw();
    if (phase === 'said') say.draw();
  },
};

/* ---------- drawing ---------- */
const ramp = v => RAMP[Math.min(RAMP.length - 1, Math.floor(G.clamp(v, 0, 0.999) * RAMP.length))];
function drawYard() {
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  /* the three roads: sleepers, and a rail down the middle of each */
  tips.forEach((q, k) => {
    const a = angleTo(k), x0 = PIT[0] + Math.cos(a) * PR, y0 = PIT[1] + Math.sin(a) * PR, n = Math.round(Math.hypot(q[0] - x0, q[1] - y0) / 5), hot = k === road;
    for (let i = 0; i <= n; i++) R(Math.round(G.lerp(x0, q[0], i / n)) - 1, Math.round(G.lerp(y0, q[1], i / n)) - 1, 3, 3, '#3a2c1e');
    G.line(x0, y0, q[0], q[1], hot ? C.white : '#6b748c');
  });
  /* the cells: grey until a wave has reached them, then coloured by how far it came */
  const o = anim ? L().order(anim.road) : shown >= 0 ? L().order(shown) : null;
  ids.forEach(i => { const p = pos[i], v = o ? o.pt[i] : 2; R(p[0], p[1], 2, 2, o && v <= front ? ramp(v) : '#56628a'); });
  /* the end of each road: a post with a lamp, lit where the bridge points and ticked once an engine has been there */
  tips.forEach((q, k) => {
    const hot = k === road;
    R(q[0] - 3, q[1] - 3, 7, 7, hot ? C.white : C.ink); R(q[0] - 2, q[1] - 2, 5, 5, hot ? (Math.floor(G.t * 4) % 2 ? C.amber : '#b8862c') : ran[k] ? C.steel : '#2a3350');
    if (ran[k]) R(q[0] - 1, q[1] - 1, 3, 3, C.ink);
  });
  /* the pit, the bridge and the engine */
  G.disc(PIT[0], PIT[1], PR + 2, '#4a4d57'); G.disc(PIT[0], PIT[1], PR, '#14161b');
  const cx = Math.cos(ang), sy = Math.sin(ang);
  G.line(PIT[0] - cx * PR, PIT[1] - sy * PR, PIT[0] + cx * PR, PIT[1] + sy * PR, C.fog); G.line(PIT[0] - cx * PR + 1, PIT[1] - sy * PR, PIT[0] + cx * PR + 1, PIT[1] + sy * PR, '#6b748c');
  /* the way in, from the bottom of the yard */
  R(PIT[0] - 1, PIT[1] + PR + 2, 3, PY + PH - PIT[1] - PR - 2, '#3a2c1e'); R(PIT[0], PIT[1] + PR + 2, 1, PY + PH - PIT[1] - PR - 2, '#6b748c');
  let ex = PIT[0], ey = PIT[1];
  if (anim && anim.t < RUN) { const f = G.ease(anim.t / RUN), q = tips[anim.road]; ex = G.lerp(PIT[0], q[0], f); ey = G.lerp(PIT[1], q[1], f); }
  if (!anim || anim.t < RUN) { R(ex - 3, ey - 3, 7, 7, '#2f6e62'); R(ex - 2, ey - 2, 5, 5, '#3f9a88'); R(ex - 1, ey - 1, 2, 2, '#f6dc8c'); }
  T(G.fmtText("{0} 个细胞", [G.fmt(ids.length)]), PX + PW - 4, PY + PH - 10, C.steel, { a: 'right' });
}
function drawLamps() {
  const x = SX, wd = SW, o = anim ? L().order(anim.road) : shown >= 0 ? L().order(shown) : null, B = L().BINS;
  G.panel(x, 14, wd, 114, { border: C.slate, fill: '#0e1630' });
  T("沿排序方向", x + 6, 17, C.mist);
  [[W.early, 30], [W.late, 62]].forEach((q, r) => {
    T(q[0], x + 6, q[1], C.white, { f: 'smb' });
    for (let b = 0; b < B; b++) {
      /* a lamp lights once the wave has passed its stretch of the order */
      const on = o && front >= (b + 1) / B, v = on ? o.lamps[r][b] : 0;
      R(x + 6 + b * 9, q[1] + 11, 8, 8, C.ink); R(x + 7 + b * 9, q[1] + 12, 6, 6, on ? LAMP[Math.min(4, Math.round(v * 4))] : '#161d35');
    }
  });
  /* what the colours of the cells mean: from the root outwards */
  T("起点", x + 6, 94, C.steel); T("远端", x + wd - 6, 94, C.steel, { a: 'right' });
  RAMP.forEach((c, i) => R(x + 36 + i * 8, 96, 7, 5, c));
  R(x + 5, 106, wd - 10, 1, C.slate);
  T(o ? (anim ? "正在编号……" : "全部细胞已编号") : "尚未派出机车", x + 6, 112, o && !anim ? C.fog : C.steel);
}
})();
