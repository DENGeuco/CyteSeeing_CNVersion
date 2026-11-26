/* Station 3-3, the Name desk. Names are filed in drawers inside drawers: lineage, then cell type,
   then subtype. For three clusters the player works down the drawers and files each one where
   the evidence stops. Each file has its own lesson, taught here and nowhere else on the floor:
   a cluster that looks like its neighbour until a gene it should lack is checked (in blood,
   cytotoxic T cells and NK cells), a cluster whose evidence reaches a subtype, and one where a
   subtype would be a guess.
   Every percentage is computed from the cells in the cluster. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126;
const NEED = 0.6, LACK = 0.3;
const at = () => G.atlas;

/* The drawers, the clusters the player files and the names already on file are in the pack of the
   cell system (js/systems/<id>.who.js, name), and are read each time the station is entered.
   TREE: need are genes that should be in most of the cluster, lack are genes that should be in few,
   opts are the drawers inside. CASES: the three clusters, in order. GIVEN: on file before the
   player arrives. */
let TREE, CASES, GIVEN;
/* the one thing Ida adds when each is filed. The first lesson is about the cells, so the pack words it. */
const DONE = [
  k => k.done,
  k => G.fmtText("比“{0}”多往下归了一层抽屉，因为证据也足以支持到这里。", [k.broad]),
  () => "已归档，适可而止。仅在少数细胞里表达的基因，撑不起一个亚型。",
];
const pc = v => G.atlas.pc(v);
const frac = (c, g) => at().stats(c)[g].in;

let phase, load, beats, say, after, ci, path, oi, btn, mistakes, names, pos, f, res, rsel, lastSync, slide;

const cs = () => CASES[ci];
const cluster = () => f.role[cs().role];
const here = () => TREE[path.length ? path[path.length - 1] : 'root'];
const opts = () => here().opts || [];
const fits = (c, id) => { const n = TREE[id]; return (n.need || []).every(g => frac(c, g) >= NEED) && (n.lack || []).every(g => frac(c, g) <= LACK); };

function choose() {
  const c = cluster(), id = opts()[oi], n = TREE[id];
  if (!fits(c, id)) {
    mistakes++; G.state.tries.name++; G.save(); G.sfx('bad');
    /* the numbers are on the screen, so Ida gives the reason only */
    /* of everything that does not fit, name the gene that misses by the most */
    const bad = (n.need || []).map(g => [NEED - frac(c, g), g, 0]).concat((n.lack || []).map(g => [frac(c, g) - LACK, g, 1])).sort((x, y) => y[0] - x[0])[0];
    tell(bad[2] ? G.fmtText("那个抽屉要求不能表达 {0}，可这个簇里满是它。", [bad[1]]) : G.fmtText("那个抽屉需要表达 {0}，可这个簇里的表达量太少了。", [bad[1]]), false);
    return;
  }
  /* the drawer slides open before what is inside it shows */
  slide = 0; phase = 'open'; G.sfx('door');
}
function opened() {
  const id = opts()[oi], n = TREE[id];
  path.push(id); oi = 0; btn = 0; phase = 'pick';
  if (!(n.opts && n.opts.length)) file();
}
function stop() {
  if (!path.length) return;
  const c = cluster(), deeper = opts().find(id => fits(c, id));
  if (deeper) {
    mistakes++; G.state.tries.name++; G.save(); G.sfx('bad');
    tell("有更深一层的抽屉适合这个簇。笼统的名称固然保险，却白白浪费了已有证据。", false);
    return;
  }
  file();
}
function file() {
  const c = cluster(), n = here();
  names[c] = n.name; G.sfx('ok');
  tell(DONE[ci](cs()), true);
}
function tell(text, next) { say = new G.Beats([{ say: text }]); after = next; phase = 'said'; }
function advance() {
  say = null;
  if (!after) { phase = 'pick'; return; }
  [['n-neg'], [], ['n-depth']][ci].forEach(id => G.book.unlock(id));
  if (ci < CASES.length - 1) { ci++; path = []; oi = 0; btn = 0; phase = 'pick'; return; }
  const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
  res = { pass: true, stars }; phase = 'result'; rsel = 1;
  G.book.goal('named', true); G.book.goal('depth', mistakes <= 1); G.book.unlock('n-onto'); G.sfx('star');
}
function keep() {
  const s = G.state;
  s.bureau = Object.assign({}, s.bureau, { names: names.slice() });
  s.rooms.name = { done: true, stars: Math.max(s.rooms.name.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'name' });
}
function start() { names = new Array(f.k).fill(null); Object.keys(GIVEN).forEach(r => { names[f.role[r]] = GIVEN[r]; }); }
function restart() { ci = 0; path = []; oi = 0; btn = 0; mistakes = 0; res = null; start(); phase = 'pick'; G.book.goal('named', null); G.book.goal('depth', null); }

function sync() {
  const key = phase + '|' + ci + '|' + path.join('>');
  if (key === lastSync || !f) return;
  lastSync = key; G.params.nd = String(cluster() + 1); G.params.ndn = path.length ? here().name.toLowerCase() : '?'; G.book.sync();
}
function showBook() {
  const c = '<span class="p" data-b="nd"></span>', n = '<span class="p" data-b="ndn"></span>', w = G.sys.who.name;
  /* the code names the pack's known markers, and the genes that decide between two names */
  const str = t => '<span class="s">"' + t + '"</span>', list = gs => gs.map(str).join(', ');
  G.book.show({
    floor: "身份鉴定局 · 站点 3-3", room: "命名台", aim: "根据标记基因为三个细胞簇命名：证据支持到哪一层，就细化到哪一层，绝不过度推断。",
    codeFirst: true, file: 'js/stages/who/namedesk.js',
    goals: [
      { id: 'named', text: "为每个细胞簇赋予标记基因所能支持的名称" },
      { id: 'depth', text: "走岔次数不超过 1 次" },
    ],
    notes: [
      { id: 'n-what', open: true, html: "在本游戏中，只要某个抽屉要求的“+”基因在簇内至少 60% 的细胞中表达、而“-”基因不超过 30%，就说明匹配。真实的细胞注释会综合权衡多得多的基因，并从该组织中预期存在的细胞类型出发。" },
      { id: 'n-neg', html: G.fmtText("{0} 不仅要看某种细胞类型应当表达哪些基因，更要核查它应当不表达哪些基因。", [w.neg]) },
      { id: 'n-depth', html: "命名要细化到哪一层，取决于对证据强度的判断。有些工具会明确给出依据：CyteType 会将每个细胞簇定位在细胞类型层级树中，并说明最终停留在哪一层以及原因。" },
      { id: 'n-onto', html: G.fmtText("细胞本体（Cell Ontology）为每种细胞类型都分配了统一编号（如{0}）。CyteType 会在返回每个名称的同时附上对应的本体术语。", [w.onto]) },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "<b>高亮数值</b>对应当前案头上的细胞簇和你所归入的名称。在代码里，细胞注释其实就是先检查标记基因，再套用一个映射字典。",
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          '<span class="c"># known markers, by cell type</span>\n' +
          'known = {\n' + w.known.map(k => '    ' + str(k[0]) + ': [' + list(k[1]) + '],\n').join('') + '}\n' +
          'sc.pl.<span class="k">dotplot</span>(adata, known, groupby=<span class="s">"leiden"</span>)\n\n' +
          '<span class="c"># one name per cluster</span>\n' +
          'names = {<span class="s">"' + c + '"</span>: <span class="s">"' + n + '"</span>}\n' +
          'adata.obs[<span class="s">"cell_type"</span>] = (\n    adata.obs[<span class="s">"leiden"</span>].map(names))</pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          'known &lt;- <span class="k">list</span>(\n' + w.known.map(k => '    ' + str(k[0]) + ' = <span class="k">c</span>(' + list(k[1]) + ')').join(',\n') + ')\n' +
          '<span class="k">DotPlot</span>(obj, features = known)\n\n' +
          '<span class="c"># one name per cluster</span>\n' +
          'obj &lt;- <span class="k">RenameIdents</span>(obj,\n    <span class="s">"' + c + '"</span> = <span class="s">"' + n + '"</span>)\n' +
          'obj$cell_type &lt;- <span class="k">Idents</span>(obj)</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># every gene of every cluster, filters off</span>\n' +
          'all_markers = ds.markers.<span class="k">load</span>(\n    marker=markers, min_frac_exp=None,\n    min_auc=None, max_p_adj=None)\n\n' +
          '<span class="c"># detection inside and outside the cluster,\n# for the genes that decide between two names</span>\n' +
          'rows = all_markers[\n    (all_markers[<span class="s">"group_id"</span>] == <span class="s">"' + c + '"</span>)\n    &amp; all_markers[<span class="s">"feature_name"</span>].isin(\n        [' + list(w.decide) + '])]\n' +
          'rows[[<span class="s">"feature_name"</span>, <span class="s">"frac_exp"</span>,\n      <span class="s">"frac_exp_rest"</span>, <span class="s">"auc"</span>]]\n\n' +
          '<span class="c"># save one label per cell</span>\n' +
          'ds.cells.<span class="k">insert</span>(\n    <span class="s">"cell_type"</span>, labels, overwrite=True)</pre>' },
      ],
    },
  });
}

G.scenes.name = {
  phase: () => phase,
  dbg: { state: () => ({ ci, path: path.slice(), opts: opts().map(id => ({ id, fits: fits(cluster(), id) })), mistakes }) },
  enter() {
    const w = G.sys.who.name;
    TREE = w.tree; CASES = w.cases;
    /* Ida has filed every cluster that the player does not */
    GIVEN = {}; Object.keys(w.filed).forEach(r => { if (!CASES.some(k => k.role === r)) GIVEN[r] = w.filed[r]; });
    phase = 'load'; load = 0; ci = 0; path = []; oi = 0; btn = 0; mistakes = 0; res = null; rsel = 1; say = null; lastSync = null; f = null;
    /* no name has been reached yet, whatever the last visit or the last project left in the notebook */
    G.params.ndn = '?';
    beats = new G.Beats([
      { spot: [PX - 1, PY + 47, PW + 2, PH - 46], say: "细胞名称收在层层嵌套的档案抽屉里：先是谱系，再是细胞类型，然后是亚型。" },
      { spot: [SX, 14, SW, 114], say: "每个抽屉上都标明了所需的基因证据。打开匹配的那一个；如果里面没有更深一层符合条件，就把这个簇归档在这里。" },
    ]);
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'name' }); return; }
    if (phase === 'load') {
      if (++load < 3) return;
      f = at().final(); pos = at().place(PX + 6, PY + 6, 60, 36); start();
      phase = G.state.tries.name > 0 || G.state.rooms.name.done ? 'pick' : 'intro'; sync();
      return;
    }
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'pick'; }
    else if (phase === 'pick') {
      const n = opts().length;
      if (n && G.rep('down')) { oi = (oi + 1) % n; G.sfx('tick'); }
      if (n && G.rep('up')) { oi = (oi + n - 1) % n; G.sfx('tick'); }
      if (G.hit('left') || G.hit('right')) { btn = path.length ? 1 - btn : 0; G.sfx('tick'); }
      if (G.ptr.pressed) for (let k = 0; k < n; k++) if (G.over(PX + 2, PY + 60 + k * 12, PW - 4, 12) && oi !== k) { oi = k; G.sfx('tick'); }
      if (G.act()) { if (btn) stop(); else choose(); }
    } else if (phase === 'open') { slide += dt; if (slide >= 0.22) opened(); }
    else if (phase === 'said') { if (say.update(dt) === 'done') advance(); }
    else if (phase === 'result') {
      const r = G.resultKeys(rsel, true); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') restart();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#150f0d');
    if (phase === 'load') { G.roomHeader("3-3 命名台", C.amber, true); T("正在打开档案……", VW / 2, 84, C.fog, { a: 'center' }); return; }
    if (phase === 'result') drawFiles(); else { drawDesk(); drawEvidence(); }
    G.roomHeader("3-3 命名台", C.amber, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, "已归档。尽量采用同行通用的标准名称，这样别人的数据才能和你的数据互相比较。", true, rsel, "重新开始", "保留这些名称");
      if (act === 'keep') keep(); else if (act === 'retry') restart();
      return;
    }
    G.strip(y0);
    T(G.fmtText("第 {0}{1} / {2} 份档案", [ci + 1, '', CASES.length]), 12, y0 + 7, C.white);
    for (let i = 0; i < CASES.length; i++) R(12 + i * 9, y0 + 20, 7, 4, i < ci ? C.mint : i === ci ? C.amber : C.slate);
    T(G.kt("上下键：切换抽屉", "点击抽屉查看"), 12, y0 + 34, C.steel);
    const live = phase === 'pick';
    if (G.button('open', 126, y0 + 8, 88, 28, "打开抽屉", { primary: true, focus: btn === 0 && live }) && live) { btn = 0; choose(); }
    if (G.button('file', 220, y0 + 8, 92, 28, "归档于此", { focus: btn === 1 && live, disabled: !path.length }) && live && path.length) { btn = 1; stop(); }
    if (phase === 'intro') beats.draw();
    if (phase === 'said') say.draw();
  },
};

function drawDesk() {
  const c = cluster(), col = at().COLS[c];
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  /* where the cluster is on the map */
  R(PX + 3, PY + 3, 68, 44, '#0a1024');
  pos.forEach((q, i) => R(q[0], q[1], 1, 1, f.lab[i] === c ? col : '#2f3a5c'));
  f.mem[c].forEach(i => R(pos[i][0], pos[i][1], 2, 2, col));
  T(G.fmtText("簇 {0}{1}", [c + 1, '']), PX + 77, PY + 4, col, { f: 'smb' }); T(G.fmtText("{0} 个细胞", [f.mem[c].length]), PX + 77, PY + 14, C.fog);
  /* the drawers opened so far */
  if (!path.length) T("尚未归档", PX + 77, PY + 27, C.steel);
  /* the stamp, once the cluster is filed */
  if (phase === 'said' && after) { const ww = Math.ceil(G.tw("已归档", 'smb')) + 8; R(PX + 37 - ww / 2, PY + 17, ww, 13, C.mint); R(PX + 38 - ww / 2, PY + 18, ww - 2, 11, '#0a1024'); T("已归档", PX + 37, PY + 19, C.mint, { a: 'center', f: 'smb' }); }
  R(PX + 4, PY + 49, PW - 8, 1, C.slate);
  /* a long name leaves no room for the first word */
  const inside = path.length ? G.fmtText("（{0}内）", [here().name]) : '';
  T(!path.length ? "选哪个抽屉？" : G.tw(G.fmtText("下级抽屉{0}", [inside]), 'sm') <= PW - 10 ? G.fmtText("下级抽屉{0}", [inside]) : inside, PX + 5, PY + 51, C.fog);
  /* the drawers of a filing cabinet. The one being opened slides out. */
  opts().forEach((id, k) => {
    const on = k === oi, out = phase === 'open' && on ? Math.round(slide / 0.22 * 12) : 0, x = PX + 12 + out, y = PY + 61 + k * 12, w = PW - 28;
    R(x - 1, y - 1, w + 2, 11, on ? C.amber : '#1a2038'); R(x, y, w, 9, on ? '#a9b59b' : '#6f7a66'); R(x, y + 8, w, 1, on ? '#7f8a72' : '#565f4f');
    R(x + 5, y + 3, 9, 3, C.ink); R(x + 6, y + 4, 7, 1, on ? C.amber : C.steel);
    T(TREE[id].name, x + 19, y, C.ink, { f: on ? 'smb' : 'sm' });
    if (on && phase === 'pick' && Math.floor(G.t * 3) % 2 === 0) T('>', PX + 4, y, C.amber);
  });
  if (!opts().length) T("此抽屉内已无更深一层", PX + 13, PY + 63, C.steel);
}

function drawEvidence() {
  const x = SX, wd = SW, c = cluster(), id = opts()[oi], n = id && TREE[id];
  G.panel(x, 14, wd, 114, { border: C.slate, fill: '#0e1630' });
  T("证据", x + 6, 18, C.mist);
  if (!n) { T("已到最底层", x + 6, 34, C.steel); T("无需再查", x + 6, 43, C.steel); return; }
  const rows = (n.need || []).map(g => ['+', g]).concat((n.lack || []).map(g => ['-', g]));
  rows.forEach((r, k) => {
    const y = 31 + k * 15, v = frac(c, r[1]), plus = r[0] === '+', bx = x + 8, bw = wd - 44;
    T(r[0], x + 6, y, plus ? C.mint : C.coral, { f: 'smb' }); T(r[1], x + 15, y, C.white);
    T(pc(v), x + wd - 6, y + 3, C.white, { a: 'right' });
    R(bx, y + 9, bw, 3, C.slate); R(bx, y + 9, Math.round(bw * v), 3, plus ? C.mint : C.coral);
    R(bx + Math.round(bw * (plus ? NEED : LACK)), y + 7, 1, 7, C.white);
  });
  R(x + 5, 106, wd - 10, 1, C.slate);
  T("+ 多数细胞表达", x + 6, 109, C.mint); T("- 少数细胞表达", x + 6, 118, C.coral);
}

/* the result: the finished files */
function drawFiles() {
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  T("已归档", PX + 5, PY + 3, C.mist);
  const gone = f.dbl;
  names.forEach((n, c) => {
    const y = PY + 15 + c * 11, out = c === gone, mine = CASES.some(k => f.role[k.role] === c), col = out ? at().GONE : at().COLS[c];
    R(PX + 5, y + 1, 6, 6, col); T(String(c + 1), PX + 20, y, col, { a: 'right', f: 'smb' });
    T(n, PX + 26, y, out ? C.steel : C.white);
    if (out) T("已移除", PX + PW - 5, y, C.steel, { a: 'right' }); else if (!mine) T("艾达", PX + PW - 5, y, C.steel, { a: 'right' });
  });
  const x = SX, wd = SW;
  G.panel(x, 14, wd, 114, { border: C.slate, fill: '#0e1630' });
  T("案情板", x + 6, 18, C.mist);
  const q = at().place(x + 8, 32, wd - 18, 50);
  q.forEach((v, i) => R(v[0], v[1], 2, 2, f.lab[i] === gone ? at().GONE : at().COLS[f.lab[i]]));
  R(x + 5, 90, wd - 10, 1, C.slate);
  T("走岔次数", x + 6, 95, C.fog); T(String(mistakes), x + wd - 6, 95, mistakes ? C.amber : C.mint, { a: 'right' });
  G.stars(x + 6, 111, res.stars);
}
})();
