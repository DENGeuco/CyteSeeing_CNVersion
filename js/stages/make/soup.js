/* Room 1-4, the soup kitchen. Ambient RNA: every droplet holds a ladle of the soup, so every cell
   reports a little of genes it does not express. The player measures the soup share with a gene
   that a cell cannot make (haemoglobin in white blood cells), then subtracts that share.
   Too little leaves ghosts; too much erases real, quiet signal. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;

/* four cell types, a gene for each and one that none of them can make: the cell system says which (js/systems) */
let ROWS, SHORT, GENES;
const RCOL = [C.cyan, C.lilac, C.amber, C.mint];
/* what each cell type really expresses, per 1,000 counts. The second gene is real but quiet in the first type. */
const REAL = [[100, 3, 0, 0, 0, 0], [0, 0, 100, 0, 0, 0], [0, 0, 0, 100, 0, 0], [0, 0, 0, 0, 100, 0]];
/* the soup: what the empty droplets hold, per 1,000 counts. Burst red cells make it rich in HBB. */
const SOUP = [20, 14, 10, 34, 12, 48];
const MX = 62, MYT = 34, CW = 21, CH = 16;

const INTRO = [
  { say: "有些细胞在上样前就破裂了，流出来的 RNA 漂浮在液体里，混进了每一个液滴。这就是环境游离 RNA——俗称“汤”。" },
  { spot: [4, 14, 190, 114], say: "于是每个细胞里都会检出少量它根本不可能表达的基因。大方块代表真实表达，小方块则可能是“汤”混进来的。" },
  { spot: [198, 14, 118, 62], say: "空液滴能告诉我们“汤”里都有什么成分（就是这些柱状图），却没法直接告诉我们每个细胞里混进了多少比例的“汤”。" },
  { spot: [0, 130, VW, 50], say: () => G.fmtText("你的任务就是找出这个比例。挑一个某类细胞绝不可能表达的基因（例如 {0}），用它推算出占比，再按这个比例把“汤”扣除。", [G.sys.soup.probe]) },
];
function verdict() {
  const nums = G.fmtText("你扣除了 {0}%，而真实比例是 {1}%。", [rho, truth]);
  if (res.stars === 3) return G.fmtText("背景“汤”已经清除干净，真实表达也都完好保留，连低表达基因也没受影响。{0}", [nums]);
  if (res.under) return G.fmtText("扣得还不够，细胞里依然残留着它不可能表达的基因，比如 {0}。{1}", [G.sys.soup.cannot, nums]);
  return G.fmtText("扣过头了。“汤”虽然没了，但原本就低表达的真实信号也被一并抹掉了。{0}", [nums]);
}


let phase, beats, pt, rho, truth, obs, cur, focus, rsel, res, lastSync, laneR, probed;

function build() {
  const ld = G.state.load, rnd = G.rng(29);
  laneR = ld ? ld.R : 4500;
  truth = [9, 12, 15][ld ? (ld.lanes + Math.round(ld.R / 500)) % 3 : 1];
  obs = REAL.map(row => row.map((e, c) => (1 - truth / 100) * e + truth / 100 * SOUP[c] + (rnd() - 0.5) * 0.3));
}
const corrected = (r, c) => Math.max(0, obs[r][c] - rho / 100 * SOUP[c]);
const side = v => (v < 0.3 ? 0 : Math.min(12, Math.round(2 * (1 + 2.3 * Math.log10(1 + v)))));

/* what one square says about the soup share, and how far to trust it */
function probe(r, c) {
  const est = obs[r][c] / SOUP[c] * 100, real = REAL[r][c];
  if (real >= 50) return { est, use: false, tag: "非探针", why: ["此类细胞本身", "会表达该基因"] };
  if (real > 0) return { est, use: true, tag: "部分真实", why: ["估算值高于", "其他探针"] };
  if (c === 5) return { est, use: true, tag: "最佳探针", why: ["这里没有细胞", "会表达血红蛋白"] };
  if (SOUP[c] < 13) return { est, use: true, tag: "弱探针", why: ["计数太少，", "估算噪声大"] };
  return { est, use: true, tag: "良好探针", why: ["此类细胞", "不表达该基因"] };
}

function sync() {
  const key = phase + '|' + rho;
  if (key === lastSync) return;
  lastSync = key;
  G.params.rho = (rho / 100).toFixed(2); G.params.ecells = laneR;
  G.book.sync();
}

function showBook() {
  const num = w => '<input class="p" data-p="rho" id="s-rho-' + w + '" type="number" step="0.01" min="0" max="0.4" inputmode="decimal" aria-label="soup share">';
  G.book.show({
    floor: "核心设施 · 1-4 室", room: "滤汤厨房", aim: "估算出每个细胞中“汤”占了多少比例，再恰到好处地把那部分扣除。", codeFirst: true, file: 'js/stages/make/soup.js',
    goals: [
      { id: 'near', text: "估算值与真实“汤”占比相差不超过 2 个百分点" },
      { id: 'ghost', text: "清除各细胞类型中本不该表达的基因" },
      { id: 'real', text: "不要误删真实的基因表达" },
    ],
    notes: [
      { id: 's-what', open: true, html: "环境游离 RNA——也就是<b>“汤”</b>——来源于上样前或上样过程中裂解的细胞。每个液滴都会混入一些，因此每个细胞里都会检出低水平的、它自身并不表达的基因。" },
      { id: 's-probe', html: G.fmtText("要衡量环境游离 RNA 的占比，可以挑选某类细胞<b>不可能</b>表达的基因（例如 {0}）。这类基因的每一个计数，必然都来自环境游离 RNA。", [G.sys.soup.note]) },
      { id: 's-over', html: "校正步骤会从每个细胞中按比例减去环境背景谱。<b>如果扣除过头，原本就处于低表达水平的真实信号也会一并被抹掉。</b>校正前后务必检查几个已知的标记基因。" },
      { id: 's-tools', html: "常用工具：<b>SoupX</b> 借助标记基因和细胞簇估算污染比例；<b>CellBender</b> 和 <b>DecontX</b> 则会为每个细胞单独建模。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "<b>高亮数值</b>是小数形式的“汤”占比，与游戏实时联动。",
      tabs: [
        { id: 'sx', label: "R · SoupX", html:
          '<pre class="code"><span class="k">library</span>(SoupX)\n' +
          '<span class="c"># raw and filtered matrices, and clusters</span>\n' +
          'sc &lt;- <span class="k">load10X</span>(<span class="s">"lane1/outs"</span>)\n\n' +
          '<span class="c"># estimate the soup share from marker genes</span>\n' +
          'sc &lt;- <span class="k">autoEstCont</span>(sc)\n\n' +
          '<span class="c"># or set it yourself</span>\n' +
          'sc &lt;- <span class="k">setContaminationFraction</span>(sc, ' + num('sx') + ')\n\n' +
          'counts &lt;- <span class="k">adjustCounts</span>(sc)</pre>' },
        { id: 'cb', label: 'CellBender', html:
          '<pre class="code"><span class="c"># learns the soup and each cell\'s share itself</span>\n' +
          '<span class="k">cellbender remove-background</span> \\\n' +
          '  --input raw_feature_bc_matrix.h5 \\\n' +
          '  --output lane1_cellbender.h5 \\\n' +
          '  --expected-cells <span class="p" data-b="ecells"></span></pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># the recipe: droplets with only 2 to 10 counts</span>\n' +
          'profile = ds.qc.<span class="k">ambient_profile</span>(total_counts=(2, 10))\n\n' +
          '<span class="c"># the share, from genes some cells cannot make</span>\n' +
          'gene_sets = {<span class="s">"haemoglobin"</span>: [<span class="s">"HBA1"</span>, <span class="s">"HBA2"</span>, <span class="s">"HBB"</span>]}\n' +
          'estimate = ds.qc.<span class="k">ambient_contamination</span>(\n    cells, profile,\n    gene_sets=gene_sets, clusters=clusters)\n\n' +
          '<span class="c"># or supply a share you already know</span>\n' +
          'estimate = ds.qc.<span class="k">ambient_contamination</span>(\n    cells, profile, fraction=' + num('ca') + ')\n\n' +
          'ds.qc.<span class="k">correct_ambient</span>(\n    estimate, assay_label=<span class="s">"RNA_soupx"</span>)</pre>' },
        { id: 'ss', label: "Scanpy · Seurat", html:
          '<pre class="code"><span class="c"># Neither has an ambient RNA step. Correct first,\n# then build the object from the corrected counts.</span>\n' +
          '<span class="k">library</span>(Seurat)\n' +
          'obj &lt;- <span class="k">CreateSeuratObject</span>(counts = counts)</pre>' },
      ],
    },
  });
  G.book.onParam = (k, v) => { if (k === 'rho' && phase === 'set') { rho = G.clamp(Math.round(v * 100), 0, 40); lastSync = null; } };
}

function correct() {
  G.state.tries.soup++; G.save();
  let ghosts = 0, erased = 0;
  REAL.forEach((row, r) => row.forEach((e, c) => { const v = corrected(r, c); if (!e && v >= 0.3) ghosts++; if (e && e < 50 && v < e * 0.5) erased++; }));
  const err = Math.abs(rho - truth);
  res = { err, ghosts, erased, under: rho < truth, stars: err <= 2 ? 3 : err <= 4 ? 2 : err <= 7 ? 1 : 0 };
  phase = 'result'; rsel = res.stars ? 1 : 0;
  G.book.goal('near', err <= 2); G.book.goal('ghost', ghosts === 0); G.book.goal('real', erased === 0);
  G.book.unlock('s-probe'); G.book.unlock('s-over');
  if (res.stars) G.book.unlock('s-tools');
  G.sfx(res.stars ? 'star' : 'bad');
}
function retry() { phase = 'set'; res = null; ['near', 'ghost', 'real'].forEach(g => G.book.goal(g, null)); }
function keep() {
  const s = G.state;
  s.soup = { rho, truth };
  s.rooms.soup = { done: true, stars: Math.max(s.rooms.soup.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'soup', toast: G.fmtText("已去除“汤”：每个细胞扣除 {0}%", [rho]) });
}
function useEstimate() {
  const p = probe(cur.r, cur.c);
  if (!p.use) { G.sfx('bad'); return; }
  rho = G.clamp(Math.round(p.est), 0, 40); focus = 'slider'; G.sfx('ok');
}

G.scenes.soup = {
  phase: () => phase,
  enter() {
    ROWS = G.sys.soup.rows; SHORT = G.sys.soup.short; GENES = G.sys.soup.genes;
    build();
    rho = 0; cur = { r: 0, c: 3 }; focus = 'grid'; pt = 0; res = null; rsel = 0; lastSync = null; probed = false;
    beats = new G.Beats(INTRO);
    phase = G.state.tries.soup > 0 ? 'set' : 'intro';
    showBook(); sync();
  },
  leave() { G.book.onParam = null; },
  update(dt) {
    pt += dt;
    if (G.hit('b')) { G.go('corridor', { from: 'soup' }); return; }
    if (phase === 'intro') { if (beats.update(dt) === 'done') { phase = 'set'; pt = 0; } }
    else if (phase === 'set') {
      if (focus === 'grid') {
        if (G.hit('left')) cur.c = (cur.c + 5) % 6;
        if (G.hit('right')) cur.c = (cur.c + 1) % 6;
        if (G.hit('up')) cur.r = (cur.r + 3) % 4;
        if (G.hit('down')) { if (cur.r === 3) focus = 'slider'; else cur.r++; }
        if (G.hit('left') || G.hit('right') || G.hit('up') || G.hit('down')) { G.sfx('tick'); probed = true; }
        if (G.hit('a')) useEstimate();
      } else {
        const step = (G.rep('right') ? 1 : 0) - (G.rep('left') ? 1 : 0);
        if (step) { rho = G.clamp(rho + step, 0, 40); G.sfx('tick'); }
        if (G.hit('up')) focus = 'grid';
        if (G.hit('a')) correct();
      }
      /* click a square to probe it */
      if (G.ptr.pressed && G.over(MX, MYT, CW * 6, CH * 4)) {
        cur = { r: Math.floor((G.ptr.y - MYT) / CH), c: Math.floor((G.ptr.x - MX) / CW) }; focus = 'grid'; probed = true; G.sfx('tick');
      }
      if (probed) G.book.unlock('s-probe');
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, res.stars > 0); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') retry();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#0b1122');
    drawGrid(); drawSide();
    G.roomHeader("1-4 滤汤厨房", C.mint, true);
    if (phase === 'set' || phase === 'intro') {
      G.strip(130);
      T("待扣除的环境 RNA 比例", 14, 136, focus === 'slider' ? C.white : C.mist);
      rho = G.slider('rho', 14, 152, 190, rho, 0, 40, 1, { focus: focus === 'slider', c: C.mint });
      T(rho + '%', 246, 147, C.mint, { a: 'right', f: 'lg' });
      /* take the estimate from the square under the cursor */
      const p = probe(cur.r, cur.c);
      if (G.button('use', 14, 163, 150, 13, G.fmtText("采用此探针：{0}%", [Math.min(999, Math.round(p.est))]), { disabled: !p.use, focus: focus === 'grid' })) useEstimate();
      if (G.button('fix', 256, 134, 58, 28, "校正", { primary: true, focus: focus === 'slider' })) correct();
      if (phase === 'intro') beats.draw();
    } else {
      const msg = verdict();
      const act = G.resultDraw(130, msg, res.stars > 0, rsel, "调整扣除比例", "保留此矩阵");
      if (act === 'keep') keep(); else if (act === 'retry') retry();
    }
  },
};

function drawGrid() {
  G.panel(4, 14, 190, 114, { border: C.slate, fill: '#0e1630' });
  GENES.forEach((g, c) => T(g, MX + c * CW + CW / 2, c % 2 ? 24 : 16, c === 5 ? C.coral : C.mist, { a: 'center' }));
  const blink = Math.floor(G.t * 4) % 2 === 0;
  ROWS.forEach((name, r) => {
    T(SHORT[r], MX - 6, MYT + r * CH + 4, RCOL[r], { a: 'right' });
    for (let c = 0; c < 6; c++) {
      const x = MX + c * CW, y = MYT + r * CH, v = phase === 'intro' ? obs[r][c] : corrected(r, c), s = side(v), real = REAL[r][c];
      R(x, y, CW - 1, CH - 1, '#111b3a');
      if (s) G.cell(x + Math.floor((CW - 1 - s) / 2), y + Math.floor((CH - 1 - s) / 2), c === 5 ? C.coral : RCOL[r], Math.max(3, s));
      if (phase === 'result' && blink) {
        if (!real && v >= 0.3) G.ring(x + 10, y + 7, 7, C.coral);
        if (real && real < 50 && v < real * 0.5) G.ring(x + 10, y + 7, 7, C.amber);
      }
    }
  });
  if (phase === 'set' && (focus === 'grid' || G.over(MX, MYT, CW * 6, CH * 4))) {
    const x = MX + cur.c * CW, y = MYT + cur.r * CH;
    R(x - 1, y - 1, CW + 1, 1, C.white); R(x - 1, y + CH - 1, CW + 1, 1, C.white); R(x - 1, y, 1, CH - 1, C.white); R(x + CW - 1, y, 1, CH - 1, C.white);
  }
  const cap = phase === 'result' ? ["红圈：仍有环境游离 RNA 残留", "琥珀圈：真实信号已丢失"]
    : phase === 'intro' ? ["大方块：真实表达", "小方块：可能是环境游离 RNA"] : ["每 1,000 计数中的检出数", "扣除越多，方块越小"];
  T(cap[0], 99, 104, C.steel, { a: 'center' }); T(cap[1], 99, 114, C.steel, { a: 'center' });
}

function drawSide() {
  const x = 198, w = 118;
  G.panel(x, 14, w, 114, { border: C.slate, fill: '#0e1630' });
  T("环境游离 RNA", x + 6, 18, C.mist);
  /* a small pot, simmering */
  R(x + 88, 20, 20, 9, '#51648f'); R(x + 86, 19, 24, 2, C.fog); R(x + 90, 21, 16, 2, '#96708a');
  for (let i = 0; i < 3; i++) { const k = (G.t * 0.9 + i * 0.33) % 1; R(x + 92 + i * 5, 17 - k * 6, 1, 2, 'rgba(255,255,255,' + (0.5 - k * 0.5).toFixed(2) + ')'); }
  SOUP.forEach((v, c) => {
    const h = Math.round(v * 0.5), bx = x + 8 + c * 13;
    R(bx, 58 - h, 10, h, phase !== 'intro' && c === cur.c ? C.white : c === 5 ? C.coral : C.steel);
  });
  R(x + 6, 58, w - 12, 1, C.slate);
  if (phase !== 'set') T("空液滴", x + 6, 61, C.steel);
  if (phase === 'intro') { T("点选任意方块", x + 6, 84, C.steel); T("探测比例", x + 6, 93, C.steel); return; }
  if (phase === 'result') {
    T("真实比例", x + 6, 76, C.mist); T(truth + '%', x + w - 6, 76, C.white, { a: 'right', f: 'smb' });
    T("你已扣除", x + 6, 88, C.mist); T(rho + '%', x + w - 6, 88, res.err <= 2 ? C.mint : C.coral, { a: 'right', f: 'smb' });
    T("残留环境游离 RNA", x + 6, 100, C.mist); T(String(res.ghosts), x + w - 6, 100, res.ghosts ? C.coral : C.mint, { a: 'right', f: 'smb' });
    G.stars(x + 6, 114, res.stars);
    if (res.erased) T("真实信号丢失", x + w - 6, 114, C.amber, { a: 'right' });
    return;
  }
  const p = probe(cur.r, cur.c);
  T(G.fmtText("{1}中的 {0}", [GENES[cur.c], ROWS[cur.r]]), x + 6, 63, C.white);
  T(G.fmtText("检出 {0}   汤中 {1}", [obs[cur.r][cur.c].toFixed(1), SOUP[cur.c]]), x + 6, 73, C.mist);
  T(G.fmtText("推算 {0}", [p.est > 99 ? Math.round(p.est) + '%?!' : Math.round(p.est) + '%']), x + 6, 85, p.use ? C.white : C.coral, { f: 'smb' });
  T(p.tag, x + 6, 97, p.use && p.tag !== 'PARTLY REAL' ? C.mint : C.amber, { f: 'smb' });
  T(p.why[0], x + 6, 108, C.steel); T(p.why[1], x + 6, 117, C.steel);
}
})();
