/* Station 5-1, the Scales. A two-pan balance: responders on one pan, the other patients on the
   other, for one gene in one cell type after treatment. Every cell is a grain, so the pans hold
   more than a thousand grains and the needle swings to SURE. The player bags each donor's grains
   into one weight, the pseudobulk of that donor, and the needle then shows what twelve donors say.
   Three claims in turn: a gene only some people carry, a gene that is truly higher in responders,
   and a gene raised by the one donor who gave a very large sample.
   The needle is a Welch t-test on whatever is on the pans (see trial.weigh). */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const PIVOT = [160, 44], ARM = 80, PAN = [10, 170], PANW = 140, FLOOR = 116, BAG = 0.35, SWING = 60;
const BRASS = C.oil, DULL = '#8a6c40', LIT = C.amber, DIM = ['#6a3d3b', '#39477a'], SIDE = [C.coral, '#6f8ff0'];
const TR = () => G.trial;

let phase, load, beats, say, after, ci, heaps, bagged, cur, prog, armed, onStamp, si, slips, loose, wrong, res, rsel, phi, stampT, stamped, held;
/* the pack's words: the claims, and the cells they are about */
let W, CLAIMS;

const allBagged = () => bagged.every(b => b);
const test = () => TR().weigh(ci, bagged);
/* where the needle points: how sure the scales are, from -1 (the right pan) to 1 (the left). Four orders of magnitude of p fill the dial. */
const lean = t => (t.p >= 1 ? 0 : Math.sign(t.diff) * Math.min(1, -Math.log10(Math.max(t.p, 1e-300)) / 4));
const MARK = -Math.log10(0.05) / 4;

/* ---------- the heaps ---------- */
/* every donor's cells as a stack of grains on the donor's side of the balance, and the weight the stack becomes */
function build() {
  const src = TR().heaps(ci), cols = src.map(h => G.clamp(Math.round(Math.sqrt(h.n) * 0.8), 5, 16));
  heaps = [];
  [0, 1].forEach(side => {
    const mine = src.filter(h => (h.d < TR().HALF ? 0 : 1) === side), wide = mine.reduce((s, h) => s + cols[h.d] * 2, 0) + (mine.length - 1) * 4;
    let x = PAN[side] + Math.round((PANW - wide) / 2);
    mine.forEach(h => {
      const c = cols[h.d], gx = new Int16Array(h.n), gy = new Int16Array(h.n);
      for (let i = 0; i < h.n; i++) { gx[i] = (i % c) * 2; gy[i] = Math.floor(i / c) * 2 + 2; }
      heaps[h.d] = { d: h.d, side, x, w: c * 2, h: Math.ceil(h.n / c) * 2, n: h.n, gx, gy, v: h.x, lit: h.lit, tall: 2 + Math.round(h.level * 38) };
      x += c * 2 + 4;
    });
  });
  bagged = new Array(TR().N).fill(false); cur = 0; prog = 0; armed = false; onStamp = false; si = 0; stamped = null;
}
function bag(d) {
  bagged[d] = true; prog = 0; G.sfx('drop');
  /* the cursor goes on to the next heap that is still loose; when none is left, to the stamps */
  for (let k = 1; k <= TR().N; k++) { const n = (d + k) % TR().N; if (!bagged[n]) { cur = n; return; } }
  onStamp = true; armed = false; G.sfx('ok');
}

/* ---------- the stamp ---------- */
function stamp(holds) {
  G.state.tries.scales++; G.save();
  if (!allBagged()) {
    slips++; loose = true; onStamp = false; G.sfx('bad'); lights();
    tell("你这是对着散装谷粒盖的章。每一粒谷子是一个细胞，一千个细胞可不是一千位患者。先把每一堆谷子装进袋里。", false);
    return;
  }
  const truth = TR().claim(ci).holds;
  if (holds !== truth) {
    slips++; wrong = true; G.sfx('bad'); lights();
    tell(truth ? "每位患者只算一枚砝码后，指针依然越过了刻度线。真正的组间差异就该是这样。"
      : "每位患者只算一枚砝码后，指针回到了刻度线以内。散粒之所以显得高度一致，只是因为太多谷粒来自同一位患者。", false);
    return;
  }
  stamped = holds; stampT = G.t; G.sfx('ok');
  tell(CLAIMS[ci].won, true);
}
function tell(text, next) { say = new G.Beats([{ say: text }]); after = next; phase = 'said'; }
function advance() {
  say = null;
  if (!after) { phase = 'play'; return; }
  [['c-geno'], [], ['c-mixed', 'c-power', 'c-toy']][ci].forEach(id => G.book.unlock(id));
  held[ci] = stamped;
  if (ci < CLAIMS.length - 1) { ci++; build(); phase = 'play'; sync(); return; }
  res = { stars: slips === 0 ? 3 : slips === 1 ? 2 : 1 }; phase = 'result'; rsel = 1; lights(); G.sfx('star');
}
function lights() {
  const done = phase === 'result';
  G.book.goal('bag', loose ? false : done ? true : null);
  G.book.goal('stamp', wrong ? false : done ? true : null);
}
function keep() {
  const s = G.state;
  s.weigh = Object.assign({}, s.weigh, { stamps: held.slice() });
  s.rooms.scales = { done: true, stars: Math.max(s.rooms.scales.stars, res.stars) };
  G.save(); G.go('corridor', { from: 'scales' });
}
function restart() { ci = 0; slips = 0; loose = false; wrong = false; res = null; held = []; build(); phase = 'play'; lights(); sync(); }

let lastSync;
function sync() { const key = String(ci); if (key === lastSync) return; lastSync = key; G.params.wgene = CLAIMS[ci].gene; G.book.sync(); }
function showBook() {
  const g = '<span class="p" data-b="wgene"></span>', cell = W.label;
  G.book.show({
    floor: "称重房 · 5-1 站", room: "天平", aim: "关于应答者的三项论断。请以患者而非细胞为单位逐一称重，并盖上对应的印章。",
    file: 'js/stages/changes/scales.js',
    goals: [
      { id: 'bag', text: "每项论断都按“每位患者一枚砝码”来称重" },
      { id: 'stamp', text: "每项论断都盖上十二枚砝码所支持的印章" },
    ],
    notes: [
      { id: 'c-pseudo', open: true, html: "来自同一人的所有细胞共享该人的遗传背景、健康状况、治疗方案与样本处理流程，因此并非相互独立的观测值。如果把每个细胞都当成一个独立重复来检验，算出的 p 值会远小于实际受试人数所能支撑的水平。这就是<b>伪重复</b>。" },
      { id: 'c-bulk', open: true, html: "<b>伪 bulk</b> 是指将同一个样本中某一细胞类型的所有细胞在各基因上的原始计数分别求和。成千上万个细胞由此汇总为“每位供体、每种细胞类型”一份表达谱，随后即可使用专为 bulk RNA-seq 设计的统计方法（如 edgeR、DESeq2、limma）在供体层面做差异检验。" },
      { id: 'c-geno', html: W.geno },
      { id: 'c-mixed', html: "求和并不是尊重供体层级的唯一方式。混合效应模型会保留每个细胞，并为每位供体引入一个随机效应。基准测评表明，伪 bulk 方法与这类混合模型都明显优于忽略供体结构的检验（例如直接在单细胞层面做 Wilcoxon 检验）。" },
      { id: 'c-power', html: "从同一位供体多测一些细胞，只会让这位供体的均值估计更精确，但并不会增加供体数量。检出人群组间差异的统计功效，归根结底来自人数本身。" },
      { id: 'c-toy', html: "在本游戏中，天平指针对应的是对数归一化表达值上的 Welch t 检验：散粒状态下是对每个单细胞直接检验，装袋后则是对 12 份伪 bulk 样本进行检验。实际分析流程则会对伪 bulk 原始计数拟合计数模型。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: G.fmtText("按细胞类型分别将每位供体的细胞原始计数求和。秤盘上正在检验的论断涉及 {1} 中的 <b>{0}</b>。", [g, cell]),
      tabs: [
        { id: 'dc', label: "Python · decoupler", html:
          '<pre class="code"><span class="k">import</span> decoupler <span class="k">as</span> dc\n\n' +
          '<span class="c"># one profile per sample and cell type:\n# the raw counts of its cells, summed</span>\n' +
          'pb = dc.pp.<span class="k">pseudobulk</span>(\n    adata,\n    sample_col=<span class="s">"sample"</span>,\n    groups_col=<span class="s">"cell_type"</span>,\n    layer=<span class="s">"counts"</span>,\n    mode=<span class="s">"sum"</span>,\n)\n\n' +
          '<span class="c"># drop profiles made of too few cells</span>\n' +
          'dc.pp.<span class="k">filter_samples</span>(\n    pb, min_cells=10, min_counts=1000)\n\n' +
          '<span class="c"># the gene on the pans, donor by donor</span>\n' +
          'pb[pb.obs[<span class="s">"cell_type"</span>] == <span class="s">"' + cell + '"</span>,\n   <span class="s">"' + g + '"</span>].X</pre>' },
        { id: 'sc', label: "Python · Scanpy", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n\n' +
          '<span class="c"># the same sums: one row per sample\n# and cell type</span>\n' +
          'pb = sc.get.<span class="k">aggregate</span>(\n    adata,\n    by=[<span class="s">"sample"</span>, <span class="s">"cell_type"</span>],\n    func=<span class="s">"sum"</span>,\n    layer=<span class="s">"counts"</span>,\n)\n' +
          'pb.X = pb.layers[<span class="s">"sum"</span>]</pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          '<span class="c"># sums the counts of every group of cells</span>\n' +
          'pb &lt;- <span class="k">AggregateExpression</span>(obj,\n    assays = <span class="s">"RNA"</span>,\n    return.seurat = TRUE,\n    group.by = c(<span class="s">"sample"</span>, <span class="s">"cell_type"</span>))\n\n' +
          '<span class="c"># each "cell" of pb is now one sample\n# of one cell type</span>\n' +
          '<span class="k">tail</span>(<span class="k">Cells</span>(pb))</pre>' },
        { id: 'ca', label: "Python · CyteArc", html:
          '<pre class="code"><span class="c"># raw counts summed per donor, for a\n# frozen selection of one cell type</span>\n' +
          'pb = ds.compare.<span class="k">compute_bulk</span>(\n    <span class="s">"donor_id"</span>,\n    cell_selection=cells,\n    aggr_type=<span class="s">"sum"</span>,\n    feature_label=<span class="s">"name"</span>,\n)\n' +
          '<span class="c"># CyteArc 1.3 returns the table itself;\n# later versions hold it in pb.profiles</span></pre>' },
      ],
    },
  });
}

G.scenes.scales = {
  phase: () => phase,
  dbg: { claim: () => ci, cur: () => cur, bagged: () => bagged.slice(), onStamp: () => onStamp, si: () => si, slips: () => slips, holds: () => TR().claim(ci).holds, p: () => test().p,
    heaps: () => heaps.map(h => ({ d: h.d, x: h.x + h.w / 2, y: FLOOR - Math.min(h.h, 20) / 2, n: h.n })), go: d => { cur = d; onStamp = false; } },
  enter() {
    phase = 'load'; load = 0; ci = 0; slips = 0; loose = false; wrong = false; res = null; rsel = 0; say = null; phi = 0; stampT = -9; held = []; lastSync = null;
    W = G.sys.changes.scales; CLAIMS = W.claims; G.params.wgene = CLAIMS[0].gene;
    beats = new G.Beats([
      { spot: [PAN[0] - 4, 50, VW - 12, 78], say: G.fmtText("每一粒谷子都是治疗后的一个{0}：左边是应答者，右边是其他患者。发亮的谷粒表达了目标基因。", [W.cell]) },
      { spot: [118, 12, 84, 36], say: "指针显示天平对两边秤盘存在差异有多笃定。按谷粒一颗颗称时，天平显得把握十足。" },
      { say: () => G.fmtText("{0}即可装袋：每位患者折成一枚砝码。把十二堆全装好袋，再给论断盖章。", [G.kt("在谷堆上按住空格", "用手指按住谷堆")]) },
    ]);
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'scales' }); return; }
    if (phase === 'load') { if (++load < 3) return; TR().build(); build(); phase = G.state.tries.scales > 0 ? 'play' : 'intro'; lights(); sync(); return; }
    /* the needle follows what is on the pans */
    phi += (lean(test()) - phi) * Math.min(1, dt * 5);
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'play'; return; }
    if (phase === 'said') { if (say.update(dt) === 'done') advance(); return; }
    if (phase === 'result') { const r = G.resultKeys(rsel, true); rsel = r.rsel; if (r.act === 'keep') keep(); else if (r.act === 'retry') restart(); return; }
    if (G.hit('down') && !onStamp) { onStamp = true; armed = false; prog = 0; G.sfx('tick'); }
    if (G.hit('up') && onStamp) { onStamp = false; G.sfx('tick'); }
    const d = (G.rep('right') ? 1 : 0) - (G.rep('left') ? 1 : 0);
    if (d) { if (onStamp) si = G.clamp(si + d, 0, 1); else { cur = G.clamp(cur + d, 0, TR().N - 1); prog = 0; } G.sfx('tick'); }
    if (onStamp) { if (G.act()) stamp(si === 0); return; }
    /* a finger or the pointer on a heap picks it; held there, or with the action key held, the heap is bagged.
       Held on, it goes from heap to heap, and after the first claim the bagging takes half the time. */
    let press = false;
    if (G.ptr.down && G.ptr.y < 128 && G.ptr.y > 46) heaps.forEach(h => { if (G.over(h.x - 2, FLOOR - Math.max(h.h, 22) - 8, h.w + 4, Math.max(h.h, 22) + 20)) { if (cur !== h.d && !bagged[h.d]) { cur = h.d; prog = 0; } press = true; } });
    if (G.act()) armed = true;
    if (!G.down.a) armed = false;
    if ((press || armed) && !bagged[cur]) { prog += dt / (ci ? BAG / 2 : BAG); if (prog >= 1) bag(cur); } else prog = 0;
  },
  draw() {
    R(0, 0, VW, VH, '#14100c');
    if (phase === 'load') { G.roomHeader("5-1  天平", C.oil, true); T("正在倒出谷粒……", VW / 2, 84, C.fog, { a: 'center' }); return; }
    drawBalance(); drawReadings();
    G.roomHeader("5-1  天平", C.oil, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, "无论治疗起没起作用，来自同一位患者的细胞天然彼此相似。患者才是生物学重复，细胞不是。", true, rsel, "重新开始", "保留印章");
      if (act === 'keep') keep(); else if (act === 'retry') restart();
      G.stars(250, y0 + 7, res.stars); T(slips + (slips === 1 ? " 次失误" : " 次失误"), 310, y0 + 18, C.steel, { a: 'right' });
      return;
    }
    G.strip(y0);
    T(G.fmtText("第 {0}{1} / {2} 项论断", [ci + 1, '', CLAIMS.length]), 10, y0 + 4, C.amber, { f: 'smb' });
    for (let i = 0; i < CLAIMS.length; i++) R(84 + i * 9, y0 + 7, 7, 4, i < ci ? C.mint : i === ci ? C.amber : C.slate);
    T(CLAIMS[ci].gene, 10, y0 + 15, C.white, { f: 'smb' }); T("在应答者中更高", 14 + Math.ceil(G.tw(CLAIMS[ci].gene, 'smb')), y0 + 15, C.fog);
    T(G.kt("左右键：选谷堆", "用手指按住谷堆"), 10, y0 + 30, C.steel);
    T(G.kt("按住空格：装袋   下键：盖章", "装袋，完成后给论断盖章"), 10, y0 + 39, C.steel);
    const live = phase === 'play';
    if (G.button('holds', 186, y0 + 26, 54, 20, "成立", { primary: true, focus: live && onStamp && si === 0 }) && live) { onStamp = true; si = 0; stamp(true); }
    if (G.button('few', 244, y0 + 26, 70, 20, "仅少数供体", { focus: live && onStamp && si === 1, accent: C.coral }) && live) { onStamp = true; si = 1; stamp(false); }
    if (live && allBagged() && !onStamp) G.cue(250, y0 + 25, true);
    if (phase === 'intro') beats.draw();
    if (phase === 'said') say.draw();
  },
};

/* ---------- drawing ---------- */
function drawBalance() {
  const tilt = phi * 6, by = [PIVOT[1] + Math.round(tilt), PIVOT[1] - Math.round(tilt)], fy = [FLOOR + Math.round(tilt), FLOOR - Math.round(tilt)];
  /* the dial: an arc over the pivot, with a mark either side where a claim begins to hold */
  for (let a = -SWING; a <= SWING; a += 4) {
    const r = a * Math.PI / 180, far = Math.abs(a) / SWING, x = PIVOT[0] + Math.sin(r) * 30, y = PIVOT[1] - Math.cos(r) * 30;
    R(x, y, 2, 2, far > 0.74 ? C.amber : far > MARK ? '#8a6c40' : C.slate);
  }
  [-1, 1].forEach(s => { const r = s * MARK * SWING * Math.PI / 180; G.line(PIVOT[0] + Math.sin(r) * 26, PIVOT[1] - Math.cos(r) * 26, PIVOT[0] + Math.sin(r) * 34, PIVOT[1] - Math.cos(r) * 34, C.white); });
  T("笃定", PIVOT[0] - 32, 31, C.amber, { a: 'right' }); T("笃定", PIVOT[0] + 34, 31, C.amber);
  /* the post, the beam, and the needle */
  R(PIVOT[0] - 2, PIVOT[1], 5, 80, BRASS); R(PIVOT[0] - 2, PIVOT[1], 1, 80, 'rgba(255,255,255,.35)'); R(PIVOT[0] - 16, 124, 33, 4, DULL); R(PIVOT[0] - 16, 124, 33, 1, BRASS);
  G.line(PIVOT[0] - ARM, by[0], PIVOT[0] + ARM, by[1], BRASS); G.line(PIVOT[0] - ARM, by[0] + 1, PIVOT[0] + ARM, by[1] + 1, DULL);
  const nr = -phi * SWING * Math.PI / 180;
  G.line(PIVOT[0], PIVOT[1], PIVOT[0] + Math.sin(nr) * 27, PIVOT[1] - Math.cos(nr) * 27, C.white); G.disc(PIVOT[0], PIVOT[1], 2, BRASS);
  /* the pans, each on two chains, and whatever stands on them */
  [0, 1].forEach(s => {
    const ex = PIVOT[0] + (s ? ARM : -ARM), x = PAN[s], y = fy[s];
    G.line(ex, by[s], x + 3, y, '#5a5346'); G.line(ex, by[s], x + PANW - 4, y, '#5a5346');
    R(x, y, PANW, 3, BRASS); R(x, y, PANW, 1, 'rgba(255,255,255,.4)'); R(x + 4, y + 3, PANW - 8, 1, DULL);
    T(s ? "其他患者" : "应答者", s ? x + PANW : x, 52, SIDE[s], { a: s ? 'right' : 'left' });
  });
  heaps.forEach(h => {
    const y = fy[h.side], focus = phase === 'play' && !onStamp && cur === h.d;
    if (bagged[h.d]) { G.weighhouse.weight(h.x + Math.floor(h.w / 2) - 5, y - h.tall, 10, h.tall, BRASS); }
    else {
      /* while a heap is being bagged, its grains go from the top down */
      const keepN = focus && prog > 0 ? Math.round(h.n * (1 - prog)) : h.n, dim = DIM[h.side];
      for (let i = 0; i < keepN; i++) R(h.x + h.gx[i], y - h.gy[i], 2, 2, h.v[i] > 0 ? LIT : dim);
      if (keepN < h.n) G.weighhouse.weight(h.x + Math.floor(h.w / 2) - 5, y - Math.round(h.tall * prog), 10, Math.round(h.tall * prog), BRASS);
    }
    if (focus) G.corners([h.x - 2, y - Math.max(h.h, 8) - 3, h.w + 3, Math.max(h.h, 8) + 2], Math.floor(G.t * 4) % 2 ? C.white : C.fog);
  });
  /* the stamp, for a moment after it comes down */
  if (stamped !== null && G.t - stampT < 3 && phase === 'said') {
    const lab = stamped ? "成立" : "仅少数供体", c = stamped ? C.mint : C.coral, w = Math.ceil(G.tw(lab, 'lg')) + 12, x = Math.round(PIVOT[0] - w / 2), y = 84;
    R(x, y, w, 20, c); R(x + 2, y + 2, w - 4, 16, '#14100c'); T(lab, PIVOT[0], y + 2, c, { a: 'center', f: 'lg' });
  }
}
function drawReadings() {
  /* left: the heap under the cursor. right: what is on the pans, and what the scales make of it. */
  const h = heaps[cur], d = TR().donors()[cur], t = test(), nb = bagged.filter(b => b).length, grains = heaps.reduce((s, x) => s + (bagged[x.d] ? 0 : x.n), 0);
  if (phase === 'play' && !onStamp) {
    T(d.name, 8, 15, SIDE[h.side], { f: 'smb' });
    T(bagged[cur] ? "1 枚砝码" : G.fmtText("{0} 个细胞", [G.fmt(h.n)]), 8, 25, C.fog);
    T(G.fmtText("{0}% 发亮", [Math.round(100 * h.lit / h.n)]), 8, 34, C.steel);
  }
  T("秤盘上", VW - 8, 15, C.mist, { a: 'right' });
  T(nb === 0 ? G.fmtText("{0} 粒谷子", [G.fmt(grains)]) : grains === 0 ? G.fmtText("{0} 枚砝码", [nb]) : nb + ' + ' + G.fmt(grains), VW - 8, 25, C.white, { a: 'right' });
  T(t.p < 0.001 ? "P < 0.001" : G.fmtText("P = {0}", [t.p.toFixed(t.p < 0.1 ? 3 : 2)]), VW - 8, 34, t.p < TR().ALPHA ? C.amber : C.steel, { a: 'right' });
}
})();
