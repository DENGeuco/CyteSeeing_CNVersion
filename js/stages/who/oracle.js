/* Station 3-4, the Oracle. An automatic annotator gives every cell the label of the reference
   cell type it resembles most. The player first chooses the reference, from three cartridges:
   one from the wrong tissue, one with labels too broad to be of use, and one that fits but has
   a gap. Then the machine's labels are set beside the names on file, and the player settles the
   two that differ. Once the machine is right, because it read more genes than the file did.
   Once it is wrong and sure of itself, because it has never seen that kind of cell (in blood, a
   dendritic cell).
   The machine really runs (see atlas.opinion). */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const at = () => G.atlas;
const pc = v => G.atlas.pc(v);

/* The references, the names on file and the two clusters to settle are in the pack of the cell
   system (js/systems/<id>.who.js: refs, name.filed, oracle), and are read each time the station
   is entered. What stays here is the shelf: the cartridges from left to right, by the key of
   their reference. One is from the wrong tissue, one fits but has a gap, and one has labels too
   broad to be of use. */
const SHELF = ['far', 'fit', 'broad'], FIT = 'fit';
/* why a cartridge is the wrong one */
const WHY = {
  far: r => G.fmtText("{0}不对。机器只能给出卡带里收录的标签。", [r.wrong]),
  broad: r => G.fmtText("分类太粗，帮不上忙。它根本分不清{0}。", [r.blind]),
};
/* CARTS: the cartridges. FILED: the names on file if the name desk was not played, which is what the
   evidence supports, with one left broad. ALIAS: what a gene is better known as.
   CASES: the two names that differ, by what the cluster really is: who is right, the genes to look at
   (their numbers are shown on the screen) and the reason, which is what Ida says. */
let CARTS, FILED, CASES, ALIAS, TAKEN;
function read() {
  const w = G.sys.who, o = w.oracle;
  CARTS = SHELF.map(id => Object.assign({ id }, w.refs[id]));
  FILED = w.name.filed; ALIAS = o.alias; TAKEN = o.take.role;
  CASES = {};
  CASES[o.take.role] = { take: true, genes: o.take.genes, note: 'o-ref',
    right: "已采纳。机器能一次性读取数千个基因，有时能比手工归档更精准。",
    wrong: "机器给出的名称比档案里的更精细，而且标记基因也支持这一判断。" };
  CASES[o.keep.role] = { take: false, genes: o.keep.genes, note: 'o-conf',
    right: G.fmtText("已保留。它的参考图谱里没有{0}，于是便套用了手头最接近的标签，而且听起来还笃定得很。", [o.keep.missing]),
    wrong: "再看看卡带说明。卡带里没有收录的类型，机器是说不出来的。" };
}

let phase, load, beats, say, after, f, rows, names, mine, op, ref, ci, shown, pt, diffs, di, settled, btn, mistakes, res, rsel, lastSync, slot, dusty;

const roleOf = c => f.of[c];
function printed() { op = at().opinion(ref); diffs = rows.filter(c => op[c].label !== mine[c]); }
/* the cartridge goes in. The first one of a visit needs the dust blown off it, as cartridges do. */
function insert() {
  ref = CARTS[ci].id; printed(); shown = 0; pt = 0; slot = 0; phase = 'slot'; G.sfx('door');
}
function afterPrint() {
  const cart = CARTS[ci], why = WHY[cart.id];
  if (why) { mistakes++; G.state.tries.oracle++; G.save(); G.sfx('bad'); tell(why(cart), 'cart'); return; }
  G.book.goal('ref', true); G.sfx('ok');
  tell("这张卡带匹配。现在来逐一裁定有分歧的名称吧。", 'settle');
}
function tell(text, next) { say = new G.Beats([{ say: text }]); after = next; phase = 'said'; }
function advance() {
  say = null;
  if (after === 'cart') { phase = 'cart'; ref = null; return; }
  if (after === 'settle') { phase = 'settle'; di = 0; btn = 0; settled = {}; return; }
  if (after === 'again') { phase = 'settle'; return; }
  if (after === 'next') {
    if (di < diffs.length - 1) { di++; btn = 0; phase = 'settle'; return; }
    const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
    res = { pass: true, stars }; phase = 'result'; rsel = 1; G.book.goal('check', true); G.book.unlock('o-llm'); G.sfx('star');
  }
}
function facts(c) { const out = {}; const k = CASES[roleOf(c)]; if (k) k.genes.forEach(g => { out[g] = at().stats(c)[g].in; }); return out; }
function settle(take) {
  const c = diffs[di], k = CASES[roleOf(c)];
  if (!k || take === k.take) {
    settled[c] = take ? 'machine' : 'mine'; if (take) names[c] = op[c].label;
    G.sfx('ok'); if (k) G.book.unlock(k.note);
    tell(k ? k.right : "已敲定。", 'next'); return;
  }
  mistakes++; G.state.tries.oracle++; G.save(); G.sfx('bad');
  tell(k.wrong, 'again');
}
function keep() {
  const s = G.state;
  s.bureau = Object.assign({}, s.bureau, { names: names.slice(), ref: FIT });
  s.rooms.oracle = { done: true, stars: Math.max(s.rooms.oracle.stars, res.stars) };
  G.save();
  G.go('corridor', { from: 'oracle' });
}
function restart() { phase = 'cart'; ref = null; ci = 0; mistakes = 0; res = null; names = mine.slice(); settled = {}; G.book.goal('ref', null); G.book.goal('check', null); }

function sync() {
  const key = phase + '|' + (ref || CARTS[ci].id);
  if (key === lastSync) return;
  lastSync = key; G.params.oref = at().REFS[ref || CARTS[ci].id].name.toLowerCase(); G.book.sync();
}
function showBook() {
  const r = '<span class="p" data-b="oref"></span>', w = G.sys.who.oracle;
  G.book.show({
    floor: "身份鉴定局 · 站点 3-4", room: "神谕机", aim: "让自动注释工具给出第二意见，再用标记基因加以核验。",
    codeFirst: true, file: 'js/stages/who/oracle.js',
    goals: [
      { id: 'ref', text: "选择与样本匹配的参考图谱" },
      { id: 'check', text: "依据标记基因裁定每一处分歧" },
    ],
    notes: [
      { id: 'o-what', open: true, html: "自动注释会从一个<b>参考图谱</b>（即已被前人命名好的细胞数据）中迁移标签。有的工具会基于参考图谱训练分类器（CellTypist），有的将每个待测细胞与参考表达谱逐一比对（SingleR），还有的则把你的细胞映射到参考图谱上，借用其最近邻的标签（Azimuth、scArches）。" },
      { id: 'o-toy', open: true, html: "本游戏中的机器属于最简单的一类：每个细胞都会取相关性最高的参考表达谱标签，而整个细胞簇则采用簇内多数细胞所得的标签。“得票率”表示获得该标签的细胞在簇内所占的比例。" },
      { id: 'o-ref', html: "参考图谱应当与你的组织、物种和测序技术相匹配，其标签粒度也要契合研究问题所需。匹配得当的参考图谱，往往能把原本笼统的标签进一步细化。" },
      { id: 'o-conf', html: "如果参考图谱中缺少某种细胞类型，它就会被强行分配到最相近的标签上，而且得分往往还不低；双细胞和受损细胞也是如此。部分工具允许“拒答”：SingleR 会剔除低置信度判定，CellTypist 则会为每个细胞报告置信度得分。" },
      { id: 'o-llm', html: "一些较新的工具无需依赖参考图谱。CyteType 会将每个细胞簇的标记基因与你的研究背景描述发送给一组 AI 智能体，并返回细胞名称、细胞本体（Cell Ontology）术语、支持证据以及一份独立复核报告。" },
    ],
    term: {
      title: "用代码完成同一步",
      intro: "获取第二意见的四种方式。<b>高亮名称</b>对应插入机器的卡带——在真实代码中，它就是你传入的预训练模型或参考图谱。",
      tabs: [
        { id: 'ct', label: "Python · CellTypist", html:
          '<pre class="code"><span class="k">import</span> celltypist\n\n' +
          '<span class="c"># reference in the game: ' + r + '\n# expects log1p of counts scaled to 10,000 per cell</span>\n' +
          'pred = celltypist.<span class="k">annotate</span>(\n    adata,\n    model=<span class="s">"' + w.model + '"</span>,\n    majority_voting=True,\n)\nadata = pred.<span class="k">to_adata</span>()\n\n' +
          '<span class="c"># a label per cell, and how sure the model was</span>\n' +
          'adata.obs[[<span class="s">"majority_voting"</span>, <span class="s">"conf_score"</span>]]</pre>' },
        { id: 'sr', label: "R · SingleR", html:
          '<pre class="code"><span class="k">library</span>(SingleR)\n' + w.singler.load + '\n' +
          '<span class="c"># reference in the game: ' + r + '</span>\n' +
          'ref &lt;- ' + w.singler.ref + '\n' +
          '<span class="c"># SingleR reads log-normalised counts</span>\nsce &lt;- scuttle::<span class="k">logNormCounts</span>(sce)\n' +
          'pred &lt;- <span class="k">SingleR</span>(test = sce, ref = ref,\n    labels = ' + w.singler.labels + ')\n\n' +
          '<span class="c"># NA means no label was good enough</span>\n' +
          '<span class="k">table</span>(pred$pruned.labels, useNA = <span class="s">"ifany"</span>)</pre>' },
        { id: 'se', label: "R · Seurat", html:
          '<pre class="code"><span class="k">library</span>(Seurat)\n' +
          '<span class="c"># reference in the game: ' + r + '\n# map the query onto the reference, then copy labels</span>\n' +
          'anchors &lt;- <span class="k">FindTransferAnchors</span>(\n    reference = ref, query = obj, dims = 1:30)\n' +
          'pred &lt;- <span class="k">TransferData</span>(\n    anchorset = anchors,\n    refdata = ref$cell_type, dims = 1:30)\n\n' +
          '<span class="c"># adds predicted.id and prediction.score.max</span>\n' +
          'obj &lt;- <span class="k">AddMetaData</span>(obj, metadata = pred)</pre>' },
        { id: 'cy', label: "Python · CyteType", html:
          '<pre class="code"><span class="k">import</span> scanpy <span class="k">as</span> sc\n<span class="k">from</span> cytetype <span class="k">import</span> CyteType\n\n' +
          '<span class="c"># once, in a shell: cytetype setup\n# no reference atlas: the marker genes of each\n# cluster and your study context are the input</span>\n' +
          'sc.tl.<span class="k">rank_genes_groups</span>(\n    adata, groupby=<span class="s">"leiden"</span>,\n    method=<span class="s">"wilcoxon"</span>,\n    key_added=<span class="s">"rank_genes_leiden"</span>)\n\n' +
          'annotator = <span class="k">CyteType</span>(\n    adata, group_key=<span class="s">"leiden"</span>,\n    rank_key=<span class="s">"rank_genes_leiden"</span>)\n' +
          'adata = annotator.<span class="k">run</span>(\n    study_context=<span class="s">"' + w.context[0] + '"</span>\n    <span class="s">"' + w.context[1] + '"</span>)</pre>' },
      ],
    },
  });
}

G.scenes.oracle = {
  phase: () => phase,
  dbg: { state: () => ({ ci, ref, diffs: diffs ? diffs.slice() : [], di, mistakes, labels: op ? op.map(o => o.label + ' ' + Math.round(o.share * 100)) : [], mine: mine ? mine.slice() : [] }) },
  enter() {
    read();
    /* the notebook names the cartridge in the player's hand from the start */
    G.params.oref = CARTS[0].name.toLowerCase();
    phase = 'load'; load = 0; ci = 0; slot = 0; dusty = true; ref = null; op = null; diffs = null; di = 0; settled = {}; btn = 0; mistakes = 0; res = null; rsel = 1; say = null; lastSync = null; f = null; shown = 0;
    beats = new G.Beats([
      { say: "听听第二意见。这台机器会为每个细胞贴上与其最相似的参考细胞类型标签。" },
      { spot: [5, 15, VW - 10, 113], say: "它需要一份参考图谱。插入适合你样本的卡带吧。" },
    ]);
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { G.go('corridor', { from: 'oracle' }); return; }
    if (phase === 'load') {
      if (++load < 3) return;
      f = at().final();
      const filed = G.state.bureau && G.state.bureau.names;
      mine = f.of.map((r, c) => (filed && filed[c]) || FILED[r]);
      /* a name already taken from the machine on an earlier visit goes back to what was on file */
      mine[f.role[TAKEN]] = FILED[TAKEN]; names = mine.slice();
      /* the doublets left the board at the line-up, so they are not sent to the machine */
      rows = f.mem.map((m, c) => c).filter(c => c !== f.dbl);
      phase = G.state.tries.oracle > 0 || G.state.rooms.oracle.done ? 'cart' : 'intro'; sync();
      return;
    }
    if (phase === 'intro') { if (beats.update(dt) === 'done') phase = 'cart'; }
    else if (phase === 'cart') {
      if (G.hit('right')) { ci = (ci + 1) % 3; G.sfx('tick'); }
      if (G.hit('left')) { ci = (ci + 2) % 3; G.sfx('tick'); }
      if (G.ptr.pressed) for (let k = 0; k < 3; k++) if (G.over(8 + k * 102, 16, 98, 38) && ci !== k) { ci = k; G.sfx('tick'); }
      if (G.act()) insert();
    } else if (phase === 'slot') {
      const was = slot; slot += dt;
      if (dusty && was < 0.75 && slot >= 0.75) G.sfx('pop');
      if (slot >= (dusty ? 1.9 : 0.6)) { dusty = false; phase = 'print'; }
    } else if (phase === 'print') {
      pt += dt; const n = Math.min(rows.length, Math.floor(pt / (G.reduced ? 0.01 : 0.22)));
      if (n > shown) { shown = n; G.sfx('tick'); }
      if (shown >= rows.length && pt > rows.length * 0.22 + 0.5) afterPrint();
    } else if (phase === 'said') { if (say.update(dt) === 'done') advance(); }
    else if (phase === 'settle') {
      if (G.hit('left') || G.hit('right')) { btn = 1 - btn; G.sfx('tick'); }
      if (G.act()) settle(btn === 1);
    } else if (phase === 'result') {
      const r = G.resultKeys(rsel, true); rsel = r.rsel;
      if (r.act === 'keep') keep(); else if (r.act === 'retry') restart();
    }
    sync();
  },
  draw() {
    R(0, 0, VW, VH, '#150f0d');
    if (phase === 'load') { G.roomHeader("3-4 神谕机", C.mint, true); T("电子管预热中……", VW / 2, 84, C.fog, { a: 'center' }); return; }
    const carts = phase === 'intro' || phase === 'cart' || phase === 'slot';
    if (carts) drawCarts(); else drawTable();
    G.roomHeader("3-4 神谕机", C.mint, true);
    const y0 = 130;
    if (phase === 'result') {
      const act = G.resultDraw(y0, "自动标签只是注释的起点，标记基因才决定最终的归宿。", true, rsel, "重新开始", "保留这些名称");
      if (act === 'keep') keep(); else if (act === 'retry') restart();
      return;
    }
    G.strip(y0);
    if (carts) {
      T(G.kt("左右键：切换卡带", "点击卡带查看说明"), 12, y0 + 20, C.steel);
      if (G.button('insert', 218, y0 + 8, 94, 28, "插入", { primary: true, focus: phase === 'cart' }) && phase === 'cart') insert();
    } else if (phase === 'settle' || (phase === 'said' && (after === 'again' || after === 'next'))) {
      const c = diffs[di], g = facts(c), live = phase === 'settle';
      T(G.fmtText("簇 {0}{1}", [c + 1, '']), 12, y0 + 5, at().COLS[c], { f: 'smb' });
      Object.keys(g).forEach((n, i) => { T(ALIAS[n] || n, 12, y0 + 16 + i * 9, C.fog); T(pc(g[n]), 104, y0 + 16 + i * 9, C.white, { a: 'right' }); });
      if (G.button('mine', 116, y0 + 8, 84, 28, "保留我的归档", { primary: true, focus: btn === 0 && live }) && live) { btn = 0; settle(false); }
      if (G.button('theirs', 206, y0 + 8, 108, 28, "采纳机器结果", { primary: true, focus: btn === 1 && live }) && live) { btn = 1; settle(true); }
    } else {
      T("参考图谱", 12, y0 + 7, C.white); T(at().REFS[ref].name, 12, y0 + 18, C.mint, { f: 'smb' });
      if (phase === 'print' && Math.floor(G.t * 4) % 2) T("正在打印……", 12, y0 + 34, C.amber);
    }
    if (phase === 'intro') beats.draw();
    if (phase === 'said') say.draw();
  },
};

/* three cartridges, and the sticker of the one in your hand, large enough to read */
function drawCarts() {
  const going = phase === 'slot', up = going && dusty && slot > 0.45 && slot < 1.3;
  CARTS.forEach((k, i) => {
    const x = 8 + i * 102, on = i === ci;
    /* the chosen cartridge bobs, then drops into the slot. A dusty one comes back up once. */
    const y = 17 + (on && phase === 'cart' ? Math.round(Math.sin(G.t * 5)) : on && going ? (up ? -5 : Math.min(8, Math.round(slot * 40))) : 0);
    /* the plastic, with its grip lines and the contacts at the bottom */
    R(x, y, 98, 36, on ? C.amber : '#3a332c'); R(x + 1, y + 1, 96, 34, '#55504a'); R(x + 1, y + 1, 96, 3, '#6f6a62');
    for (let g = 0; g < 2; g++) R(x + 6, y + 6 + g * 3, 86, 1, '#3f3b36');
    R(x + 5, y + 12, 88, 15, C.paper); R(x + 5, y + 12, 88, 3, on ? C.mint : '#9fb0a0');
    T(k.short, x + 49, y + 16, C.ink, { a: 'center', f: 'smb' });
    R(x + 30, y + 31, 38, 5, '#150f0d'); for (let q = 0; q < 8; q++) R(x + 33 + q * 4, y + 32, 2, 4, C.oil);
    if (on && !going) R(x + 48, y + 36, 2, 58 - y - 36, C.amber);
    /* dust, blown off the contacts */
    if (on && up && slot > 0.75) for (let d = 0; d < 9; d++) { const u = (slot - 0.75) * 2 + d * 0.07; R(x + 30 + d * 4 + Math.round(Math.sin(d * 3 + u * 9) * 3), y + 38 + Math.round(u * 9), 2, 2, 'rgba(239,233,214,' + Math.max(0, 0.8 - u * 0.9).toFixed(2) + ')'); }
  });
  const k = CARTS[ci], refd = at().REFS[k.id];
  if (going) {
    /* the machine's screen */
    G.panel(8, 58, 304, 69, { border: C.mint, fill: '#0a1418' });
    const bad = dusty && slot > 0.25 && slot < 1.3, dots = '.'.repeat(1 + Math.floor(slot * 6) % 3);
    T(bad ? "无信号" : G.fmtText("正在读取 {0}{1}", [refd.name, dots]), 160, 84, bad ? (Math.floor(slot * 8) % 2 ? C.coral : '#5a1f2a') : C.mint, { a: 'center', f: 'smb' });
    if (bad && slot > 0.75) T("（你对着卡带吹了吹气）", 160, 98, C.steel, { a: 'center' });
    return;
  }
  G.panel(8, 58, 304, 69, { border: C.amber, fill: C.paper });
  T(refd.name, 15, 61, C.ink, { f: 'smb' });
  k.made.forEach((l, n) => T(l, 15, 72 + n * 8, '#4a4038'));
  R(14, 90, 292, 1, '#b8b09a');
  T(G.fmtText("收录 {0} 种细胞类型", [refd.labels.length]), 15, 92, '#7a5c36');
  refd.labels.forEach((l, n) => T(l, 15 + (n % 2) * 148, 101 + Math.floor(n / 2) * 8, C.ink));
}

/* the printout: the names on file beside the machine's, cluster by cluster */
function drawTable() {
  const x = 5, w = VW - 10;
  G.panel(x, 14, w, 114, { border: C.slate, fill: '#0e1630' });
  T("已归档", x + 34, 17, C.mist); T("机器判定", x + 164, 17, C.mist); T("得票率", x + w - 5, 17, C.mist, { a: 'right' });
  R(x + 4, 27, w - 8, 1, C.slate);
  rows.forEach((c, r) => {
    const y = 31 + r * 12, o = op[c], same = o.label === mine[c], cur = (phase === 'settle' || (phase === 'said' && (after === 'again' || after === 'next'))) && diffs[di] === c;
    if (cur && phase !== 'result') R(x + 2, y - 1, w - 4, 11, C.deep);
    R(x + 6, y + 1, 6, 6, at().COLS[c]); T(String(c + 1), x + 26, y, at().COLS[c], { a: 'right', f: 'smb' });
    const st = settled[c];
    T(mine[c], x + 34, y, st === 'machine' ? C.steel : C.white);
    if (st === 'machine') R(x + 34, y + 4, Math.ceil(G.tw(mine[c], 'sm')), 1, C.steel);
    if (r >= shown && phase === 'print') return;
    T(o.label, x + 164, y, st === 'mine' ? C.steel : same ? C.fog : C.amber);
    if (st === 'mine') R(x + 164, y + 4, Math.ceil(G.tw(o.label, 'sm')), 1, C.steel);
    T(pc(o.share), x + w - 5, y, st === 'mine' ? C.steel : C.fog, { a: 'right' });
    /* a tick where the two agree, a question mark where they do not */
    if (same || st) { R(x + 152, y + 4, 2, 2, C.mint); R(x + 154, y + 5, 1, 2, C.mint); R(x + 155, y + 2, 2, 4, C.mint); }
    else if (Math.floor(G.t * 3) % 2 || !cur) T('?', x + 152, y, C.amber, { f: 'smb' });
  });
  if (phase === 'result') { G.stars(x + 6, 118, res.stars); T(mistakes + (mistakes === 1 ? " 次走岔" : " 次走岔"), x + w - 5, 118, C.steel, { a: 'right' }); }
}
})();
