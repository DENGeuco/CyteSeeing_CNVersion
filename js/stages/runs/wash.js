/* Station 4-2, the Wash. Harmony pulls the two runs together, and theta sets how hard. Too little
   and each cell type stays on two islands. Too much and the cells that only Thursday has (in
   blood, the platelets) are pushed into an island of other cells: over-correction. The strongest
   wash mixes the runs best, so mixing alone picks the wrong setting. The knob starts at its
   highest, where the wash looks finished, and the player has to switch the light to the marker
   gene of those cells to see what it cost.
   Every wash is Harmony run on the cells at that theta (see loads.harmony). */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PX = 6, PY = 16, PW = 180, PH = 110, SX = 190, SW = 126, SPIN = 1.1;
const L = () => G.loads, DIAL = () => G.loads.DIAL;

let phase, beats, di, places, from, spinT, light, looked, slips, res, rsel, load, lastSync, seen, tried;
/* the cells only Thursday holds, from the pack: the word for them in a sentence, their name on a meter, and their marker gene */
let word, NAME, GENE;

const run = () => L().run(DIAL()[di]);
const fmt = v => String(v);
function place(i) { return places[i] || (places[i] = L().place(DIAL()[i], PX + 10, PY + 14, PW - 22, PH - 24)); }
/* where every cell is drawn right now: on its way from the last wash to this one, going round once as it goes */
function now() {
  const to = place(di), u = G.clamp((G.t - spinT) / SPIN, 0, 1);
  if (u >= 1 || !from) return to;
  const e = u * u * (3 - 2 * u), an = (1 - e) * Math.PI * 2, cx = PX + PW / 2, cy = PY + PH / 2 + 4, co = Math.cos(an), si = Math.sin(an);
  return to.map((q, i) => { const x = G.lerp(from[i][0], q[0], e) - cx, y = G.lerp(from[i][1], q[1], e) - cy; return [Math.round(cx + x * co - y * si * 0.8), Math.round(cy + x * si * 0.8 + y * co)]; });
}
const spinning = () => G.t - spinT < SPIN;

function setDial(i) {
  i = G.clamp(i, 0, DIAL().length - 1); if (i === di) return;
  from = now(); di = i; spinT = G.t; tried[i] = true; looked = light === 1; G.sfx('door'); lights();
}
function setLight(v) { if (v === light) return; light = v; if (v === 1) looked = true; G.sfx('tick'); lights(); }
function lights() {
  const v = L().verdict(DIAL()[di]), done = phase === 'result';
  G.book.goal('mix', done || !v.under);
  /* the second light stays grey until the player has looked at the marker gene at this setting */
  G.book.goal('keep', done ? true : looked ? !v.over : null);
}
function sync() {
  const key = String(di);
  if (key === lastSync) return;
  lastSync = key; G.params.theta = fmt(DIAL()[di]); G.book.sync();
}

function showBook() {
  const th = '<span class="p" data-b="theta"></span>';
  G.book.show({
    floor: "洗衣房 · 4-2 站", room: "洗涤区", aim: "只去除批次之间的差异，不伤及其他任何生物学信号。",
    codeFirst: true, file: 'js/stages/runs/wash.js',
    goals: [
      { id: 'mix', text: "两个批次在共有的细胞岛上充分融合" },
      { id: 'keep', text: G.fmtText("{0}依然保留属于自己的独立细胞岛", [word]) },
    ],
    notes: [
      { id: 'w-what', open: true, html: "<b>Harmony</b> 作用于主成分空间。它先将细胞软聚类为多个簇，在每个簇内部按各批次的偏移量进行平移，然后再重新聚类，如此反复迭代，直至细胞位置不再变化。" },
      { id: 'w-theta', open: true, html: "<b>theta</b> 是多样性惩罚参数，用来控制算法对“几乎只含单一批次的簇”施加多大惩罚。默认值为 2；设为 0 时不施加惩罚，Harmony 只会校正那些原本就同时包含两个批次的簇。" },
      { id: 'w-counts', html: "Harmony 只修改主成分坐标，从不改动原始表达计数。聚类、降维可视化与标签迁移使用的是校正后的主成分；而标记基因检验和差异表达分析仍应使用原始计数，并将批次作为协变量纳入模型。" },
      { id: 'w-score', html: "如果有可靠的细胞标签，就可以对整合效果进行量化打分：用 iLISI 和图连通性评估批次混合程度，用 cLISI 衡量不同细胞类型是否仍保持分离（即 scIB 指标体系）。若没有标签，就用标记基因来检验。" },
      { id: 'w-hvg', html: "高变基因是在各批次内部先分别排序再合并筛选的。只在批次之间存在差异的基因，在合并后的细胞里方差很大，恰恰是需要排除的干扰基因。但这么做也有代价：只存在于单个批次中的细胞类型，其标记基因只能在该批次里参与排序，因此可能落选。" },
      { id: 'w-other', html: "其他整合方法也面临同样的权衡。scVI 和 scANVI 借助神经网络学习校正后的潜空间，BBKNN 只校正近邻图，而 Seurat 的 CCA 和 RPCA 则通过锚点进行校正。各类基准评测都表明，不存在放之四海而皆准的最佳方法。" },
      { id: 'w-toy', html: "本游戏在 268 个细胞上运行 2019 年版 Harmony 算法，设置 9 个软簇，最多迭代 20 轮。“批次混合度”衡量的是：每个细胞的 10 个近邻中来自另一批次的比例，相对于无批次差异时预期比例的比值。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "<b>高亮显示的数值</b>即旋钮上的 theta 值。校正之后的后续步骤均使用校正后的主成分。",
      tabs: [
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          '<span class="c"># Harmony on the PCA</span>\n' +
          'sc.external.pp.<span class="k">harmony_integrate</span>(\n    adata,\n    key=<span class="s">"batch"</span>,\n    basis=<span class="s">"X_pca"</span>,\n    adjusted_basis=<span class="s">"X_pca_harmony"</span>,\n    theta=' + th + ',\n)\n\n' +
          '<span class="c"># neighbours and the map: corrected PCA</span>\n' +
          'sc.pp.<span class="k">neighbors</span>(\n    adata, use_rep=<span class="s">"X_pca_harmony"</span>)\nsc.tl.<span class="k">umap</span>(adata)</pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          '<span class="c"># layers were split by run before the PCA</span>\n' +
          'obj &lt;- <span class="k">IntegrateLayers</span>(\n    object = obj,\n    method = HarmonyIntegration,\n    orig.reduction = <span class="s">"pca"</span>,\n    new.reduction = <span class="s">"harmony"</span>,\n    theta = ' + th + ')\n\n' +
          'obj &lt;- <span class="k">FindNeighbors</span>(obj,\n    reduction = <span class="s">"harmony"</span>, dims = 1:30)\n' +
          'obj &lt;- <span class="k">RunUMAP</span>(obj,\n    reduction = <span class="s">"harmony"</span>, dims = 1:30)</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># the same recipe, Harmony after the PCA</span>\n' +
          '<span class="c"># CyteArc 1.3 and older: pipeline.run</span>\nharmony = ds.pipeline.<span class="k">rna</span>(\n    label=<span class="s">"harmony"</span>,\n    hvg={<span class="s">"batch"</span>: <span class="s">"batch"</span>},\n    harmony={\n        <span class="s">"batch_columns"</span>: [<span class="s">"batch"</span>],\n        <span class="s">"harmony_params"</span>: {<span class="s">"theta"</span>: ' + th + '},\n    },\n)\n\n' +
          '<span class="c"># how well the runs mix, and how well the\n# cell types stay apart</span>\n' +
          'ds.integration.<span class="k">compute_ilisi</span>(\n    <span class="s">"batch"</span>, harmony[<span class="s">"neighbors"</span>])\n' +
          'ds.integration.<span class="k">compute_clisi</span>(\n    <span class="s">"cell_type"</span>, harmony[<span class="s">"neighbors"</span>])</pre>' },
        { id: 'vi', label: "Python · scVI", html:
          '<pre class="code"><span class="k">import</span> scvi\n\n' +
          '<span class="c"># another method: a neural network that\n# models the raw counts, given the run</span>\n' +
          'scvi.model.SCVI.<span class="k">setup_anndata</span>(\n    adata,\n    layer=<span class="s">"counts"</span>,\n    batch_key=<span class="s">"batch"</span>,\n)\n' +
          'model = scvi.model.<span class="k">SCVI</span>(adata)\nmodel.<span class="k">train</span>()\n' +
          'adata.obsm[<span class="s">"X_scVI"</span>] = (\n    model.<span class="k">get_latent_representation</span>())</pre>' },
      ],
    },
  });
}

function verdict() {
  const v = L().verdict(DIAL()[di]);
  if (v.under) return "力度太轻了。同一种细胞类型仍被拆在两座细胞岛上，两个批次各占一座。";
  if (v.over) return G.fmtText("力度太猛了。两个批次倒是混匀了，但{0}也被挤进了其他细胞群里。打开 {1} 标记灯就能看出它们被挤到了哪儿。", [word, GENE]);
  return G.fmtText("两个批次已在共有细胞岛上汇合，{0}也保住了自己的独立孤岛。再加大洗涤力度虽能多混一点，但就会把它们洗丢。", [word]);
}
function lock() {
  const v = L().verdict(DIAL()[di]), pass = !v.under && !v.over;
  G.state.tries.wash++; G.save();
  if (!pass) slips++;
  /* a wash that went too far is shown for what it is */
  if (v.over) { light = 1; looked = true; }
  res = { pass, stars: slips === 0 ? 3 : slips === 1 ? 2 : 1 }; phase = pass ? 'result' : 'locked'; rsel = pass ? 1 : 0;
  ['w-counts', 'w-score'].forEach(n => G.book.unlock(n)); if (pass) ['w-hvg', 'w-other', 'w-toy'].forEach(n => G.book.unlock(n));
  lights(); G.sfx(pass ? 'star' : 'bad');
}
function keep() {
  const s = G.state;
  s.laundry = Object.assign({}, s.laundry, { theta: DIAL()[di] });
  s.rooms.wash = { done: true, stars: Math.max(s.rooms.wash.stars, res.stars) };
  G.save(); G.go('corridor', { from: 'wash' });
}
function restart() { if (phase === 'result') slips = 0; phase = 'play'; res = null; lights(); }

G.scenes.wash = {
  phase: () => phase,
  dbg: { di: () => di, light: () => light, slips: () => slips, verdict: () => L().verdict(DIAL()[di]), spinning, dial: () => DIAL().slice() },
  enter() {
    /* the last customer left the knob as high as it goes: the runs are well mixed, and something is missing */
    phase = 'load'; load = 0; di = DIAL().length - 1; places = []; from = null; spinT = -9; light = 0; looked = false; slips = 0; res = null; rsel = 0; lastSync = null; tried = []; tried[di] = true;
    G.params.theta = fmt(DIAL()[di]);
    const pack = G.sys.runs, lone = pack.types[pack.lone.slot];
    word = pack.lone.word; NAME = lone.name; GENE = lone.mark;
    beats = new G.Beats([
      { spot: [PX - 1, PY - 1, PW + 2, PH + 2], say: "Harmony 会把两个批次拉到一起。旋钮控制的是 theta，即推动批次混合的力度——现在它被拧在了 16 档。" },
      { spot: [SX, 14, SW, 114], say: G.fmtText("推得太用力，它连原本就不同的细胞也会硬揉到一起。周四的样本里有{0}，周一则没有。", [word]) },
      { say: G.fmtText("找一个恰到好处的档位，既能混匀两个批次，又不会动到{0}。取出前记得用 {1} 标记灯检查一下。", [word, GENE]) },
    ]);
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'wash' }); return; }
    if (phase === 'load') {
      /* one wash a frame: seven runs of Harmony, and a map of each */
      if (++load < 3) return;
      const i = load - 3;
      if (i < DIAL().length) { L().run(DIAL()[i]); place(i); return; }
      const p = L().prep(), j = L().gi[GENE]; seen = []; for (let c = 0; c < p.nr; c++) seen.push(L().X[c][j] > 0);
      phase = G.state.tries.wash > 0 ? 'play' : 'intro'; lights(); sync();
      return;
    }
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'play'; }
    else if (phase === 'play') {
      const d = (G.rep('right') ? 1 : 0) - (G.rep('left') ? 1 : 0);
      if (d) setDial(di + d);
      if (G.hit('up') || G.hit('down')) setLight(1 - light);
      if (G.act()) lock();
    } else {
      const r = G.resultKeys(rsel, res.pass); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') restart();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#16101c');
    if (phase === 'load') {
      G.roomHeader("4-2  洗涤区", C.amber, true);
      const n = DIAL().length, k = G.clamp(load - 3, 0, n);
      T("正在往洗衣机注水……", VW / 2, 78, C.fog, { a: 'center' }); R(VW / 2 - 50, 92, 100, 5, C.slate); R(VW / 2 - 50, 92, Math.round(100 * k / n), 5, C.amber);
      return;
    }
    drawDrum(); drawSide();
    G.roomHeader("4-2  洗涤区", C.amber, true);
    const y0 = 130;
    if (phase === 'locked' || phase === 'result') {
      const act = G.resultDraw(y0, verdict(), res.pass, rsel, res.pass ? "重新洗涤" : "调整档位", "保留此次洗涤");
      if (act === 'keep') keep(); else if (act === 'retry') restart();
      return;
    }
    G.strip(y0);
    drawKnob(y0);
    const live = phase === 'play';
    if (G.button('light', 176, y0 + 8, 62, 28, light ? G.fmtText("标记灯：{0}", [GENE]) : "标记灯：批次", {}) && live) setLight(1 - light);
    if (G.button('out', 246, y0 + 8, 66, 28, "取出", { primary: true }) && live) lock();
    const v = L().verdict(DIAL()[di]);
    if (live && !spinning() && !v.under) { if (!looked) G.cue(207, y0 + 7, true); else if (!v.over) G.cue(279, y0 + 7, true); }
    if (phase === 'intro') beats.draw();
  },
};

function drawKnob(y0) {
  const n = DIAL().length, cx = 30, cy = y0 + 27, ang = i => (-210 + i * 240 / (n - 1)) * Math.PI / 180;
  T("THETA", 56, y0 + 6, C.white);
  T(fmt(DIAL()[di]), 56, y0 + 15, C.amber, { f: 'lg' });
  G.disc(cx, cy, 15, '#8f8a7c'); G.disc(cx, cy, 12, '#d8d2bf'); G.disc(cx, cy, 9, '#f2eee2');
  for (let i = 0; i < n; i++) { const a = ang(i); R(Math.round(cx + Math.cos(a) * 18) - 1, Math.round(cy + Math.sin(a) * 18) - 1, 2, 2, i === di ? C.amber : tried[i] ? C.fog : C.steel); }
  const a = ang(di); G.line(cx, cy, Math.round(cx + Math.cos(a) * 11), Math.round(cy + Math.sin(a) * 11), '#b0303a'); R(cx - 1, cy - 1, 3, 3, C.ink);
  if (G.button('th-dn', 104, y0 + 10, 24, 24, '-', {}) && phase === 'play') setDial(di - 1);
  if (G.button('th-up', 134, y0 + 10, 24, 24, '+', {}) && phase === 'play') setDial(di + 1);
  T(G.kt("左右键：调旋钮   上键：切换标记灯", "点击 - 或 + 调节旋钮"), 56, y0 + 38, C.steel);
}

/* the drum, seen through the door: every cell of both runs, where this wash leaves it */
function drawDrum() {
  R(PX - 1, PY - 1, PW + 2, PH + 2, '#8f8a7c'); R(PX, PY, PW, PH, '#0e1630');
  /* the corners of the glass are rounded off, as a door's are */
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(k => { for (let i = 0; i < 6; i++) R(PX + (k[0] ? PW - 6 + i : 0), PY + (k[1] ? PH - 1 - i : i), 6 - i, 1, '#8f8a7c'); });
  const pos = now(), p = L().prep(), cols = L().COLS;
  if (light === 0) pos.forEach((q, i) => R(q[0], q[1], 2, 2, cols[p.lab[i]]));
  else {
    pos.forEach((q, i) => { if (!seen[i]) R(q[0], q[1], 2, 2, '#3a4468'); });
    pos.forEach((q, i) => { if (seen[i]) R(q[0] - 1, q[1] - 1, 3, 3, C.coral); });
  }
  if (light === 0) { R(PX + 8, PY + 4, 4, 4, cols[0]); T("周一", PX + 15, PY + 2, C.fog); R(PX + 60, PY + 4, 4, 4, cols[1]); T("周四", PX + 67, PY + 2, C.fog); }
  else { R(PX + 8, PY + 4, 4, 4, C.coral); T(G.fmtText("检出 {0}", [GENE]), PX + 15, PY + 2, C.fog); }
  if (spinning()) { const u = (G.t - spinT) / SPIN; for (let i = 0; i < 6; i++) { const a = u * 9 + i * 1.05; R(Math.round(PX + PW / 2 + Math.cos(a) * 84), Math.round(PY + PH / 2 + Math.sin(a) * 50), 2, 2, 'rgba(255,255,255,.25)'); } }
}
function meter(x, y, w, label, v, min, c) {
  T(label, x, y, C.fog); T(L().pc(v), x + w, y - 2, v >= min ? C.mint : c, { a: 'right', f: 'smb' });
  R(x, y + 11, w, 5, C.slate); R(x, y + 11, Math.round(w * G.clamp(v, 0, 1)), 5, v >= min ? C.mint : c);
  /* the mark it has to reach */
  R(x + Math.round(w * min), y + 9, 1, 9, C.white);
}
function drawSide() {
  const x = SX, wd = SW, r = run(), v = L().verdict(DIAL()[di]), spin = spinning();
  G.panel(x, 14, wd, 114, { border: C.slate, fill: '#0e1630' });
  /* Harmony's rounds count up while the drum turns */
  const shown = spin ? Math.max(1, Math.round(r.rounds * (G.t - spinT) / SPIN)) : r.rounds;
  T("迭代轮数", x + 6, 18, C.mist); T(String(shown), x + wd - 6, 15, C.white, { a: 'right', f: 'lg' });
  if (!spin && !r.converged) T("未收敛", x + 6, 27, C.coral);
  R(x + 5, 37, wd - 10, 1, C.slate);
  if (phase === 'result') {
    meter(x + 6, 43, wd - 12, "批次混合度", v.mix, L().MIX_MIN, C.amber);
    meter(x + 6, 67, wd - 12, G.fmtText("{0} 保持独立", [NAME]), v.lone, L().KEEP_MIN, C.coral);
    R(x + 5, 96, wd - 10, 1, C.slate);
    G.stars(x + 6, 106, res.stars); T(slips + (slips === 1 ? " 次失误" : " 次失误"), x + wd - 6, 106, C.steel, { a: 'right' });
    return;
  }
  /* one reading for each light: the player sees the second only by switching to it */
  if (light === 0) { if (spin) T("批次混合度", x + 6, 43, C.fog); else meter(x + 6, 43, wd - 12, "批次混合度", v.mix, L().MIX_MIN, C.amber); }
  else if (spin) T(G.fmtText("{0} 保持独立", [NAME]), x + 6, 43, C.fog); else meter(x + 6, 43, wd - 12, G.fmtText("{0} 保持独立", [NAME]), v.lone, L().KEEP_MIN, C.coral);
  R(x + 5, 70, wd - 10, 1, C.slate);
  T("标记灯", x + 6, 75, C.mist);
  [['RUN', C.amber], [GENE, C.coral]].forEach((q, i) => {
    const bx = x + 6 + i * 58, on = light === i;
    G.panel(bx, 86, 54, 16, { border: on ? q[1] : C.slate, fill: on ? '#1c2748' : C.night }); G.disc(bx + 8, 94, 3, on ? q[1] : C.steel); T(q[0], bx + 15, 89, on ? C.white : C.steel);
    if (G.ptr.pressed && G.over(bx, 86, 54, 16) && phase === 'play') setLight(i);
  });
  T(light ? G.fmtText("{0} 表达 {1}", [NAME, GENE]) : "按批次着色", x + 6, 110, C.steel);
}
})();
