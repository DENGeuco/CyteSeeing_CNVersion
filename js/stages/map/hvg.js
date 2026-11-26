/* Station 2-2, the Gene Picker. Feature selection. Every gene is a dot: its mean expression
   against how much it varies between cells. The player chooses how genes are ranked, how many
   to keep, and whether to leave out mitochondrial and ribosomal genes. CHECK runs a real PCA on
   the kept genes and asks whether cells of one type still sit next to each other. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126;
const NS = [12, 24, 40, 64, 100, 207];
/* the toy matrix has 207 genes; the terminal shows the matching number for a real one of about 20,000 */
const REAL = { 12: 500, 24: 1000, 40: 2000, 64: 3000, 100: 5000, 207: 20000 };
/* one known marker for each cell type: the cell system says which (js/systems) */
const known = () => G.sys.hvg.known;

const TOUR = [
  { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: "每个点代表一个基因。越靠右，基因表达量越高；越靠上，基因在不同细胞间的变异越大。" },
  { spot: [0, 130, VW, 50], say: "选择基因的排序方式以及保留数量。被你保留下来的基因会变成黄色。" },
  { spot: [SX, 14, SW, 114], say: "这个清单会核对五个标记基因，每种细胞类型各一个。让它们全部入选，同时保持列表精简，然后点击“检查”。" },
];

let phase, beats, st, M, dots, method, ni, block, sel, picked, cut, res, rsel, checks, lastSync, range, missing, nuis;

function layout() {
  const key = method === 'raw' ? 'lv' : 'ls', r = range[key];
  st.forEach((g, i) => {
    dots[i].tx = PX + 6 + (g.lm - range.lm[0]) / (range.lm[1] - range.lm[0]) * (PW - 12);
    dots[i].ty = PY + PH - 14 - (g[key] - r[0]) / (r[1] - r[0]) * (PH - 28);
    if (dots[i].x === undefined) { dots[i].x = dots[i].tx; dots[i].y = dots[i].ty; }
  });
}
const countKind = kind => Object.keys(picked).filter(j => G.cloud.genes[j].kind === kind).length;
function repick() {
  const cl = G.cloud, cols = cl.pick(st, method, NS[ni], block), key = method === 'raw' ? 'lv' : 'ls', r = range[key];
  picked = {}; cols.forEach(j => { picked[j] = true; });
  const low = Math.min.apply(null, cols.map(j => st[j][key]));
  cut = PY + PH - 14 - (low - r[0]) / (r[1] - r[0]) * (PH - 28);
  missing = known().filter(k => !picked[cl.genes.findIndex(g => g.name === k[0])]);
  nuis = countKind('ribo');
  return cols;
}

/* ready to be checked: ranked sensibly, every marker in, and not too long */
const ready = () => method === 'trend' && !missing.length && NS[ni] < 100;
function verdict() {
  if (res.stars === 3) return "用这份基因列表，全部五种细胞类型都能分开，连那 8 个稀有细胞也不例外。";
  if (res.stars === 2) return "这确实有效，但列表里混进了线粒体基因和核糖体基因。在这份数据里它们属于技术噪声，后面会白白占掉你一个主成分。";
  if (res.stars === 1) {
    const lead = "四种主要细胞类型分开了，但那 8 个稀有细胞丢失了。";
    if (method === 'raw') return G.fmtText("{0}单按方差排序永远选不到它们的标记基因。", [lead]);
    if (!res.rareIn) return G.fmtText("{0}它们的标记基因一个都没进列表。", [lead]);
    return G.fmtText("{0}它们的标记基因虽然在列表里，但被 {1} 个噪声基因淹没了。", [lead, res.noise]);
  }
  if (method === 'raw') return "只按方差挑出来的往往只是高表达基因，而不是富含信息的基因。请改按“高于趋势”排序。";
  if (NS[ni] <= 24) return "列表太短了，有些细胞类型的标记基因一个都没选进来。多保留一些基因吧。";
  if (NS[ni] === 207) return "把所有基因都留在列表里，噪声就会压过标记基因。少保留一些基因吧。";
  return "部分细胞类型仍然重叠在一起。看看清单里哪些标记基因旁边打着叉。";
}

function sync() {
  const key = [phase, method, ni, block].join('|');
  if (key === lastSync) return;
  lastSync = key;
  G.params.hmethod = method; G.params.hn = REAL[NS[ni]]; G.params.hblock = block ? 'on' : 'off';
  G.book.sync();
}

function showBook() {
  const n = '<span class="p" data-b="hn"></span>';
  G.book.show({
    floor: "点云楼 · 2-2 站", room: "基因筛选器", aim: "保留在细胞类型之间存在差异的基因，剔除只会引入噪声的基因。",
    codeFirst: true, file: 'js/stages/map/hvg.js',
    goals: [
      { id: 'common', text: "四种主要细胞类型各自独立分开" },
      { id: 'rare', text: "那 8 个稀有细胞也能独立分开" },
      { id: 'nuis', text: "列表中不含线粒体基因和核糖体基因" },
    ],
    notes: [
      { id: 'h-what', open: true, html: "在约 20,000 个基因中，只有几千个在不同细胞类型间存在差异，其余基因只会给每次细胞间比较平添噪声。<b>特征选择保留信息量丰富的基因</b>，通常称为高变基因。" },
      { id: 'h-trend', html: "无论功能如何，高表达基因的绝对方差天生就更大。因此不能只按原始方差排序，而要看它们的方差<b>高出平均表达量预期值的程度</b>。" },
      { id: 'h-many', html: "常见选择是保留 <b>1,000 到 5,000</b> 个基因。留得太少，某些细胞类型就没有标记基因入选；留得太多，噪声又会卷土重来。在本数据集中，无论偏少还是偏多，这 8 个稀有细胞都是最先丢失的。" },
      { id: 'h-scale', html: "在 PCA 之前，许多流程会将每个基因缩放至单位方差，以防高表达基因占据主导。但并非所有人都这么做：代价是列表中缺乏信息量的基因会和标记基因获得同样大的权重。" },
      { id: 'h-check', html: "筛选完成后，<b>核查几个你熟知的标记基因</b>。如果你关心的细胞群的标记基因榜上无名，后续分析中很可能就找不到这个群体了。" },
      { id: 'h-skip', html: "线粒体基因和核糖体基因常常排名靠前，因为它们随细胞质量和文库组成而波动。许多流程会按基因名将它们直接剔除。这取决于你的研究判断：如果它们本身与你的科学问题相关，就应当保留。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "这个示例矩阵共有 207 个基因。<b>高亮显示的数字</b>对应真实数据（约 20,000 个基因）中的等效选择。现实中的分析工具不会提供单按方差排序的选项。",
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          'sc.pp.<span class="k">highly_variable_genes</span>(\n    adata,\n    n_top_genes=' + n + ',\n' +
          '<span class="hl" data-on="hmethod=trend">    <span class="c"># variance above the trend</span>\n    flavor=<span class="s">"seurat_v3"</span>,</span>\n' +
          '    layer=<span class="s">"counts"</span>,  <span class="c"># reads raw counts</span>\n)\n\n' +
          '<span class="hl" data-on="hblock=on"><span class="c"># leave mito and ribosomal genes out</span>\n' +
          'skip = adata.var_names.str.<span class="k">match</span>(\n    <span class="s">r"^MT-|^RP[SL]"</span>)\n' +
          'adata.var.loc[skip, <span class="s">"highly_variable"</span>] = <span class="k">False</span></span></pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          'obj &lt;- <span class="k">FindVariableFeatures</span>(obj,\n' +
          '<span class="hl" data-on="hmethod=trend">    selection.method = <span class="s">"vst"</span>,</span>\n' +
          '    nfeatures = ' + n + ')\n\n' +
          '<span class="hl" data-on="hblock=on"><span class="c"># leave mito and ribosomal genes out</span>\n' +
          'hvg &lt;- <span class="k">VariableFeatures</span>(obj)\n' +
          '<span class="k">VariableFeatures</span>(obj) &lt;-\n    hvg[!<span class="k">grepl</span>(<span class="s">"^MT-|^RP[SL]"</span>, hvg)]</span>\n\n' +
          '<span class="c"># look up a marker you know</span>\n' +
          '<span class="s">"' + known()[4][0] + '"</span> %in% <span class="k">VariableFeatures</span>(obj)</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="hl" data-on="hblock=on"><span class="c"># by default a name blacklist leaves out mito,\n# ribosomal and a few other gene families</span>\n' +
          'features = ds.features.<span class="k">hvgs</span>(\n    cells, top_n=' + n + ')</span>\n\n' +
          '<span class="hl" data-on="hblock=off"><span class="c"># an empty blacklist keeps every gene name</span>\n' +
          'features = ds.features.<span class="k">hvgs</span>(\n    cells, top_n=' + n + ', blacklist=<span class="s">""</span>)</span>\n\n' +
          '<span class="hl" data-on="hmethod=trend"><span class="c"># the same score as Seurat and Scanpy</span>\n' +
          'features = ds.features.<span class="k">hvgs</span>(\n    cells, top_n=' + n + ',\n    flavor=<span class="s">"seurat_v3"</span>)</span></pre>' },
      ],
    },
  });
}

function check() {
  checks++; G.state.tries.hvg++; G.save();
  const cl = G.cloud, cols = repick(), pc = cl.pca(M, cols, 6, true), pu = cl.purity(pc.S, 6);
  const common = Math.min(pu.by[0], pu.by[1], pu.by[2], pu.by[3]), pass = common >= 0.9, rare = pu.by[4] >= 0.85;
  res = { pass, by: pu.by, rare, nuis, noise: countKind('noise') + countKind('house'), rareIn: countKind('rare'), stars: !pass ? 0 : !rare ? 1 : nuis ? 2 : 3 };
  phase = 'result'; rsel = pass ? 1 : 0;
  G.book.goal('common', pass); G.book.goal('rare', rare); G.book.goal('nuis', nuis === 0);
  G.book.unlock('h-trend'); G.book.unlock('h-many'); G.book.unlock('h-scale');
  if (pass) { G.book.unlock('h-check'); G.book.unlock('h-skip'); }
  G.sfx(pass ? 'star' : 'bad');
}
function retry() { phase = 'set'; res = null; ['common', 'rare', 'nuis'].forEach(g => G.book.goal(g, null)); }
function keep() {
  const s = G.state;
  s.cloud = Object.assign({}, s.cloud, { method, n: NS[ni], block });
  s.rooms.hvg = { done: true, stars: Math.max(s.rooms.hvg.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'hvg', toast: G.fmtText("已保留 {0} 个基因", [NS[ni]]) });
}
function change(i, d) {
  if (i === 0) method = method === 'raw' ? 'trend' : 'raw';
  else if (i === 1) { const k = G.clamp(ni + d, 0, NS.length - 1); if (k === ni) return; ni = k; }
  else block = !block;
  layout(); repick(); G.sfx('tick');
}

G.scenes.hvg = {
  phase: () => phase,
  enter() {
    const cl = G.cloud; cl.build();
    st = cl.geneStats(); M = cl.normalise({ depth: true, log: true });
    const span = k => { const v = st.map(g => g[k]); return [Math.min.apply(null, v), Math.max.apply(null, v)]; };
    range = { lm: span('lm'), lv: span('lv'), ls: span('ls') };
    dots = st.map(() => ({}));
    method = 'raw'; ni = 5; block = false; sel = 0; res = null; rsel = 0; checks = 0; lastSync = null;
    layout(); repick();
    beats = new G.Beats(TOUR);
    phase = G.state.tries.hvg > 0 ? 'set' : 'intro';
    showBook(); sync();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'hvg' }); return; }
    dots.forEach(p => { p.x += (p.tx - p.x) * Math.min(1, dt * 7); p.y += (p.ty - p.y) * Math.min(1, dt * 7); });
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'set'; }
    else if (phase === 'set') {
      if (G.hit('up')) sel = (sel + 3) % 4;
      if (G.hit('down')) sel = (sel + 1) % 4;
      if (sel < 3) { const d = (G.hit('right') ? 1 : 0) - (G.hit('left') ? 1 : 0); if (d) change(sel, d); }
      if (G.hit('a')) { if (sel === 3) check(); else if (sel === 1) sel = 3; else change(sel, 1); }
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, res.pass); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') retry();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#0b1122');
    drawPlot(); drawSide();
    G.roomHeader("2-2 基因筛选器", C.lilac, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, verdict(), res.pass, rsel, "调整列表", "保留此列表");
      if (act === 'keep') keep(); else if (act === 'retry') retry();
      return;
    }
    G.strip(y0);
    const row = (i, y, label) => { T(label, 14, y + 2, sel === i ? C.white : C.mist); if (sel === i && Math.floor(G.t * 3) % 2 === 0) T('>', 6, y + 2, C.cyan); };
    const pair = (i, y, on, a, b) => [a, b].forEach((txt, k) => {
      const bx = 112 + k * 68, act = (k === 0) === on, over = G.over(bx, y, 64, 12);
      if (over && G.ptr.pressed && !act) { sel = i; change(i, 1); }
      G.panel(bx, y, 64, 12, { border: act ? C.amber : over ? C.cyan : C.slate, fill: act ? '#3a2f12' : C.ink });
      T(txt, bx + 32, y + 2, act ? C.amber : C.mist, { a: 'center' });
    });
    row(0, y0 + 4, "基因排序方式"); pair(0, y0 + 4, method === 'raw', "方差", "高于趋势");
    row(1, y0 + 18, "保留数量");
    const k = G.slider('hn', 116, y0 + 23, 76, ni, 0, NS.length - 1, 1, { c: C.amber, marks: [1, 2, 3, 4] });
    if (k !== ni) { sel = 1; change(1, k - ni); }
    T(NS[ni] === 207 ? "全部 207 个" : G.fmtText("{0} 个基因", [NS[ni]]), 244, y0 + 20, C.amber, { a: 'right' });
    row(2, y0 + 32, "线粒体/核糖体基因"); pair(2, y0 + 32, block, "剔除", "保留");
    if (G.button('chk', 250, y0 + 8, 62, 28, "检查", { primary: true, focus: sel === 3 })) check();
    if (phase === 'set' && ready()) G.cue(281, y0 + 7, true);
    if (phase === 'intro') beats.draw();
  },
};

const KCOL = { mark: C.cyan, rare: C.pink, ribo: C.coral, house: '#8a93ad', noise: '#8a93ad' };
function drawPlot() {
  const cl = G.cloud, shown = phase === 'result';
  R(PX - 1, PY - 1, PW + 2, PH + 2, C.slate); R(PX, PY, PW, PH, '#0e1630');
  T(method === 'raw' ? "方差" : "高于趋势的方差", PX + 3, PY + 3, C.steel);
  if (!shown) T("平均表达量", PX + PW - 3, PY + PH - 10, C.steel, { a: 'right' });
  G.hdash(PX + 2, PX + PW - 2, Math.round(cut) + 2, C.amber, 2, 3); T("上方保留", PX + PW - 3, Math.round(cut) - 7, C.amber, { a: 'right' });
  /* genes that are not kept first, so the kept ones sit on top */
  [false, true].forEach(top => st.forEach((g, i) => {
    const p = dots[i], kind = cl.genes[g.j].kind, on = !!picked[g.j];
    if (on !== top) return;
    if (shown) { if (on) R(p.x - 1, p.y - 1, 3, 3, KCOL[kind]); else R(p.x, p.y, 1, 1, kind === 'noise' || kind === 'house' ? '#3d4868' : KCOL[kind]); }
    else if (kind === 'ribo') R(p.x - 1, p.y - 1, on ? 3 : 2, on ? 3 : 2, on ? C.coral : '#8a3f4a');
    else R(p.x - 1, p.y - 1, 2, 2, on ? C.amber : '#4a5a85');
  }));
  const y = PY + PH - 10;
  if (shown) {
    R(PX + 3, y + 2, 3, 3, C.cyan); T("标记基因", PX + 8, y, C.cyan); R(PX + 46, y + 2, 3, 3, C.pink); T("稀有细胞标记", PX + 51, y, C.pink);
    R(PX + 140, y + 2, 3, 3, '#8a93ad'); T("噪声", PX + 145, y, '#8a93ad');
  } else { R(PX + 3, y + 2, 2, 2, C.amber); T("已保留", PX + 7, y, C.amber); R(PX + 32, y + 2, 2, 2, C.coral); T("线粒体/核糖体", PX + 36, y, C.coral); }
}

function drawSide() {
  const x = SX, w = SW, cl = G.cloud;
  G.panel(x, 14, w, 114, { border: C.slate, fill: '#0e1630' });
  if (phase === 'result') {
    T("同细胞类型", x + 6, 18, C.mist); T("近邻占比", x + 6, 27, C.mist);
    cl.TYPES.forEach((t, i) => {
      const y = 39 + i * 10, v = res.by[i];
      R(x + 6, y + 2, 4, 4, t.col); T(i === 4 ? "稀有细胞" : t.name, x + 13, y, C.fog);
      T(Math.floor(v * 100) + '%', x + w - 6, y, v >= (i === 4 ? 0.85 : 0.9) ? C.mint : C.coral, { a: 'right' });
    });
    R(x + 5, 91, w - 10, 1, C.slate);
    T("保留的噪声基因", x + 6, 95, C.fog); T(String(res.noise), x + w - 6, 95, res.noise > 12 ? C.coral : C.mint, { a: 'right' });
    T("保留线粒体/核糖体", x + 6, 105, C.fog); T(String(res.nuis), x + w - 6, 105, res.nuis ? C.coral : C.mint, { a: 'right' });
    if (res.pass) G.stars(x + 6, 117, res.stars); else T("目标：90% 及以上", x + 6, 117, C.steel);
    return;
  }
  T("已保留基因", x + 6, 18, C.mist); T(G.fmtText("{0} / 207", [NS[ni]]), x + w - 6, 18, C.amber, { a: 'right' });
  R(x + 5, 29, w - 10, 1, C.slate);
  T("标记基因核查", x + 6, 33, C.mist);
  /* a tick or a cross, the gene, and the cell type it marks; the columns fit whatever names the cell system has */
  const kn = known(), tx = x + 16 + Math.ceil(Math.max.apply(null, kn.map(k => G.tw(k[0], 'sm')))) + 5;
  kn.forEach((k, i) => {
    const y = 45 + i * 10, on = !!picked[cl.genes.findIndex(g => g.name === k[0])];
    if (on) { R(x + 6, y + 4, 2, 2, C.mint); R(x + 8, y + 6, 2, 2, C.mint); R(x + 10, y + 4, 2, 2, C.mint); R(x + 12, y + 2, 2, 2, C.mint); }
    else { for (let d = 0; d < 3; d++) { R(x + 7 + d * 2, y + 2 + d * 2, 2, 2, C.coral); R(x + 11 - d * 2, y + 2 + d * 2, 2, 2, C.coral); } }
    T(k[0], x + 16, y, on ? C.fog : C.coral); T(k[1], tx, y, C.steel);
  });
  R(x + 5, 97, w - 10, 1, C.slate);
  T("线粒体与核糖体", x + 6, 101, C.fog); T("基因已入选", x + 6, 110, C.fog);
  T(String(nuis), x + w - 6, 110, nuis ? C.coral : C.mint, { a: 'right', f: 'smb' });
}
})();
