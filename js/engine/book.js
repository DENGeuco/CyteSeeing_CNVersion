/* The side panel: the player's lab notebook (objective, field notes, what they carry) and a
   terminal that shows the same step in real tool syntax. Highlighted values in the code are
   bound to G.params, so the game and the code always agree. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const book = G.book = { cfg: null, onParam: null, lang: {}, states: {} };

const SRC = "基于<a href=\"https://www.sc-best-practices.org/\" target=\"_blank\" rel=\"noopener\">《单细胞最佳实践》（Single-cell best practices）</a>一书及各方法背后的原始论文构建。";

function fmtParam(k, v) {
  if (v === undefined || v === null) return '';
  if (k === 'fdr') return String(v);
  return typeof v === 'number' ? String(Math.round(v)) : String(v);
}

/* cfg: { floor, room, goals: [{id, text}], notes: [{id, html, open}], term: {title, intro, tabs: [{id, label, html}], tip} | null } */
book.show = function (cfg) {
  book.cfg = cfg; book.states = {};
  /* a page with an aim belongs to a game: the screen shows the same goals as a job card and as lights */
  G.job = cfg.aim ? { title: cfg.room, aim: cfg.aim, goals: cfg.goals } : null;
  document.querySelector('.book').classList.toggle('code-first', !!cfg.codeFirst);
  $('nb-floor').textContent = cfg.floor || "实验记录本";
  $('nb-room').textContent = cfg.room;
  $('nb-goals').innerHTML = cfg.goals.map(g => '<li data-g="' + g.id + '">' + g.text + '</li>').join('');
  renderNotes();
  book.log();
  $('nb-src').innerHTML = SRC;
  /* the game is open source: every notebook page points at the file behind the room it describes */
  const link = (href, text) => '<a href="' + href + '" target="_blank" rel="noopener">' + text + '</a>';
  $('nb-edit').innerHTML = G.fmtText("本项目开源。{0}{1}", [link(G.REPO, "在 GitHub 上 Fork"), cfg.file ? G.fmtText("，或{0}{1}", [link(G.REPO + '/edit/main/' + cfg.file, cfg.fileText || "编辑此房间"), cfg.fileTail || "（如果你发现了错误，或有更好的段子）。"])
      : "，即可修改、扩展，或搭建下一阶段。"]);
  const meth = cfg.methods ? book.methods() : '';
  $('nb-meth-box').hidden = !meth;
  $('nb-meth').textContent = meth;

  const t = cfg.term;
  $('term-title').textContent = t ? (t.title || "用代码完成同一步") : "此房间暂无代码";
  if (!t) {
    $('term-langs').innerHTML = '';
    $('term-body').innerHTML = '<p class="term-intro">' + (cfg.termNote || "进入各个房间后，终端就会亮起，用真实生信工具的语法展示你当前正在体验的分析步骤。") + '</p>';
    return;
  }
  const pick = book.lang[cfg.room] || t.tabs[0].id;
  $('term-langs').innerHTML = t.tabs.map(tab =>
    '<button class="lang" type="button" role="tab" id="lang-' + tab.id + '" data-lang="' + tab.id + '" aria-selected="' + (tab.id === pick) + '">' + tab.label + '</button>').join('');
  $('term-body').innerHTML = (t.intro ? '<p class="term-intro">' + t.intro + '</p>' : '') +
    t.tabs.map(tab => '<div data-pane="' + tab.id + '"' + (tab.id === pick ? '' : ' hidden') + '>' + tab.html + '</div>').join('') +
    (t.tip ? '<p class="term-tip">' + t.tip + '</p>' : '');
  book.sync();
};

function renderNotes(fresh) {
  const cfg = book.cfg;
  const open = cfg.notes.filter(n => n.open || G.state.notes[n.id]);
  $('nb-notes-h').hidden = !open.length;
  $('nb-notes').innerHTML = open.map(n => '<li' + (n.id === fresh ? ' class="new"' : '') + '>' + n.html + '</li>').join('');
}
/* unlock a field note; it stays unlocked for the rest of the game */
book.unlock = function (id) {
  if (G.state.notes[id]) return;
  G.state.notes[id] = true; G.save();
  if (book.cfg && book.cfg.notes.some(n => n.id === id)) renderNotes(id);
};
/* state: true = met, false = missed, null = not judged yet */
book.goal = function (id, state) {
  const was = book.states[id];
  book.states[id] = state;
  if (was !== state && G.onGoal) G.onGoal();
  const li = document.querySelector('[data-g="' + id + '"]');
  if (!li) return;
  li.classList.toggle('done', state === true);
  li.classList.toggle('fail', state === false);
};
/* What the player did in each room, one line for each, in the order the log lists them. A line
   is '' until there is something to say. s is the save, and w the cell system's words: on the
   title screen the cell system has not arrived yet, and a line that needs its words waits for it. */
const LOG = {
  droplets: s => (s.load ? G.fmtText("已上样 <b>{0}{1} × {2}</b> 个细胞：<b>{3}</b> 个单细胞，<b>{4}</b> 个双细胞（{5}%）。", [s.load.lanes, s.load.lanes > 1 ? " 条通道" : " 条通道", G.fmt(s.load.R), G.fmt(s.load.singlets), G.fmt(s.load.doublets), (s.load.rate * 100).toFixed(1)]) : ''),
  cliff: s => (s.calls ? G.fmtText("在第 1 通道识别出 <b>{0}</b> 个细胞：保留了 {1}% 的真实细胞，混入 {2}% 的空液滴，以及 <b>{3}</b> 个隐藏的双细胞。", [G.fmt(s.calls.called), Math.round(s.calls.recall * 100), (s.calls.empties * 100).toFixed(1), G.fmt(s.calls.doublets)]) : ''),
  qc: s => (s.qc ? G.fmtText("过滤后保留 <b>{0}</b> 个细胞，其中 <b>{1}</b> 个受损细胞通过了筛选{2}", [G.fmt(s.qc.kept), G.fmt(s.qc.junkIn), s.qc.lost ? G.fmtText("，而且你丢失了大部分<b>{0}</b>。", [s.qc.lost]) : '.']) : ''),
  soup: s => (s.soup ? G.fmtText("按 <b>{0}%</b> 的比例去除了背景“汤”，真实比例为 {1}%。", [s.soup.rho, s.soup.truth]) : ''),
  doublet: s => (s.dbl ? G.fmtText("移除了 <b>{0}</b> 个被标记的细胞，数据中仍残留 <b>{1}</b> 个双细胞。", [G.fmt(s.dbl.removed), G.fmt(s.dbl.missed)]) : ''),
  /* the room that closes a stage makes nothing to carry: its line says how it went. Its stars count what was answered. */
  review: s => (s.rooms.review.done && s.rooms.review.stars ? G.fmtText("回答了审稿人 2 五个问题中的 <b>{0}{1}</b> 个。", [s.rooms.review.stars + 2, '']) : ''),
  norm: s => (s.rooms.norm.done && !s.rooms.norm.by ? "对表达计数做了归一化：先除以测序深度，再取 log(1 + x)。" : ''),
  hvg: s => { const cl = s.cloud || {}; return s.rooms.hvg.done && cl.n ? G.fmtText("按{1}从 207 个基因中选出了 <b>{0}</b> 个基因{2}", [cl.n, cl.method === 'raw' ? "原始方差" : "高于趋势的方差", cl.block ? "，并排除了 MT- 与 RP 基因。" : "。MT- 与 RP 基因仍在列表中。"]) : ''; },
  pca: s => (s.rooms.pca.done && (s.cloud || {}).dims ? G.fmtText("保留了 <b>{0}</b> 个主成分。", [s.cloud.dims]) : ''),
  knn: s => (s.rooms.knn.done && (s.cloud || {}).k ? G.fmtText("将每个细胞与其 <b>{0}</b> 个最近邻相连。", [s.cloud.k]) : ''),
  umap: s => (s.rooms.umap.done && (s.cloud || {}).seed ? G.fmtText("以随机种子 <b>{0}</b> 绘制了图谱。这只是地图，不是结果。", [s.cloud.seed]) : ''),
  club: s => (s.rooms.club.done && s.rooms.club.stars ? G.fmtText("正确判断了托莫关于这张图谱的七条论断中的 <b>{0}{1}</b> 条。", [s.rooms.club.stars + 4, '']) : ''),
  cut: s => { const bu = s.bureau || {}; return s.rooms.cut.done && bu.res ? G.fmtText("以 <b>{0}</b> 的分辨率完成聚类，随后{1}，最终得到 <b>8</b> 个细胞簇。", [bu.res, bu.fix === 'merge' ? "合并了两个没有任何基因能区分开的细胞簇" : "放大其中一个细胞簇并将其拆分"]) : ''; },
  lineup: s => (s.rooms.lineup.done && (s.bureau || {}).pins ? G.fmtText("为 <b>{0}</b> 个细胞簇钉上了标记基因，并把一个<b>双细胞</b>簇撤下了白板。", [s.bureau.pins.filter(g => g).length]) : ''),
  name: s => (s.rooms.name.done && (s.bureau || {}).names ? "根据标记基因为各个细胞簇完成了命名。" : ''),
  oracle: (s, w) => (s.rooms.oracle.done && (s.bureau || {}).ref && w.ref ? G.fmtText("向 {0} 征询了第二意见：采纳了它的一个命名，同时坚持了你的一个命名。", [w.ref]) : ''),
  chief: s => (s.rooms.chief.done && s.rooms.chief.stars ? G.fmtText("解决了局长五项质疑中的 <b>{0}{1}</b> 项。", [s.rooms.chief.stars + 2, '']) : ''),
  sort: (s, w) => (s.rooms.sort.done && !s.rooms.sort.by && w.loner ? G.fmtText("在两个测序批次间配对了 <b>5</b> 种细胞类型。{0}{1}仅出现在其中一个批次中。", [w.loner.charAt(0).toUpperCase(), w.loner.slice(1)]) : ''),
  wash: (s, w) => (s.rooms.wash.done && (s.laundry || {}).theta && w.loner ? G.fmtText("用 Harmony（theta = <b>{0}</b>）校正了测序批次，并确认{1}依然保有独立的细胞岛。", [s.laundry.theta, w.loner]) : ''),
  lost: (s, w) => (s.rooms.lost.done && !s.rooms.lost.by && w.unseen ? G.fmtText("将第三个测序批次映射到校正后的图谱上，并标记出此前被标为“{1}”的<b>{0}</b>。", [w.unseen, w.called]) : ''),
  counter: s => (s.rooms.counter.done && !s.rooms.counter.by ? "在任何样本测序前修正了三项实验设计。" : ''),
  scales: s => (s.rooms.scales.done && (s.weigh || {}).stamps ? G.fmtText("以供体而非细胞为单位，权衡检验了三条关于应答者的论断，最终有 <b>{0}</b> 条成立。", [s.weigh.stamps.filter(h => h).length]) : ''),
  formula: s => (s.rooms.formula.done && (s.weigh || {}).formula ? G.fmtText("将每位患者与其自身基线配对比较，找出仅在应答者中发生的变化：<b>~ {0}</b>。", [s.weigh.formula]) : ''),
  stairs: s => { const we = s.weigh || {}; return s.rooms.stairs.done && we.found ? G.fmtText("在{1} <b>{2}%</b> 的条件下，从 200 个基因中检出了 <b>{0}</b> 个显著基因。", [we.found, we.rule === 'bh' ? "错误发现率（FDR）为" : "阈值为", Math.round(we.rate * 100)]) : ''; },
  census: (s, w) => { const we = s.weigh || {}; return s.rooms.census.done && we.ref !== undefined && w.types ? G.fmtText("已在台账中记下：以{1}为参照，应答者中的<b>{0}</b>数量有所增加。", [w.grew, w.types[we.ref]]) : ''; },
  readout: s => (s.rooms.readout.done && (s.weigh || {}).sentence ? G.fmtText("向临床发送了一句话结论：<b>{0}</b>", [s.weigh.sentence]) : ''),
  turntable: s => { const ya = s.yard || {}; return s.rooms.turntable.done && ya.root && ya.sent ? G.fmtText("沿细胞带派出了 <b>{0}</b> {1}，并将线路起点设在<b>{2}</b>之中。", [ya.sent, ya.sent === 1 ? "辆机车" : "辆机车", ya.root]) : ''; },
  track: (s, w) => { const ya = s.yard || {}; return s.rooms.track.done && ya.pieces ? G.fmtText("在细胞相连之处铺设了 <b>{0}</b> 段轨道，并配有 <b>{1}</b> 辆测试车厢{2}", [ya.pieces, ya.wagons, w.apart ? G.fmtText("，同时将{0}留在了线路之外。", [w.apart]) : '.']) : ''; },
  timetable: s => { const ya = s.yard || {}; return s.rooms.timetable.done && ya.genes ? G.fmtText("以 <b>{0}</b> 的窗口宽度沿拟时序平滑了五个基因，读出它们依次开启的顺序：<b>{1}</b>。", [ya.span, ya.genes.join(', ')]) : ''; },
  clock: s => { const ya = s.yard || {}; return s.rooms.clock.done && ya.oldest ? G.fmtText("对照真实发育时间校验了轨迹方向：<b>{0}</b> 样本中有 <b>{1}%</b> 的细胞已越过中点，高于另外两个更早期的样本。", [ya.oldest.toLowerCase(), ya.far]) : ''; },
  board: s => (s.rooms.board.done && (s.yard || {}).lines ? G.fmtText("为维拉挂上了发车牌：共 <b>{0}</b> 行，上面列出了先后顺序，没有标时长。", [s.yard.lines.length]) : ''),
  /* the end of the project: its stars count the slips over the questions from the floor */
  close: s => (s.rooms.close.done && s.rooms.close.stars ? G.fmtText("带项目通过了最终评审，{0}。", [['', "出现了<b>不止一次失误</b>", "出现了<b>一次失误</b>", "全程<b>零失误</b>"][s.rooms.close.stars]]) : ''),
};
/* the line of one room: the log is made of these, and the long gallery hangs each under its frame */
book.line = function (room) { const f = LOG[room], s = G.state; return f && s.rooms[room] ? f(s, (G.sys && G.sys.book) || {}) : ''; };
book.log = function () {
  const s = G.state, rows = Object.keys(LOG).map(book.line).filter(r => r);
  const lent = Object.keys(s.rooms).filter(k => s.rooms[k].by).length;
  if (lent) rows.push(G.fmtText("托莫已用默认设置替你代跑了 <b>{0}</b> {1}。", [lent, lent === 1 ? 'step' : 'steps']));
  if (!rows.length) rows.push("目前还没有记录。你在每个房间里所做的选择，都会一路延续到下一个房间。");
  $('nb-log').innerHTML = rows.map(r => '<li>' + r + '</li>').join('');
};

/* a methods section, written from what the player actually did in each room */
book.methods = function () {
  const s = G.state, m = [];
  if (s.load) m.push(G.fmtText("在液滴芯片的 {1}{2}中，每条通道上样 {0} 个细胞，预期双细胞率为 {3}%。", [G.fmt(s.load.R), s.load.lanes, s.load.lanes > 1 ? ' lanes' : ' lane', (s.load.rate * 100).toFixed(1)]));
  if (s.calls) m.push(G.fmtText("用 EmptyDrops 识别出含细胞的液滴{0}，在第 1 通道共获得 {1} 个细胞。", [s.calls.lower ? G.fmtText("（lower = {0}, FDR {1}）", [s.calls.lower, s.calls.fdr]) : '', G.fmt(s.calls.called)]));
  if (s.qc && s.qc.minG) m.push(G.fmtText("移除了检出基因数少于 {0} 个或线粒体基因占比超过 {1}% 的细胞{2}，最终保留 {3} 个细胞。", [G.fmt(s.qc.minG), s.qc.maxM, s.qc.nmad ? G.fmtText("，阈值取偏离中位数 {0} 倍中位数绝对偏差（MAD）", [s.qc.nmad]) : '', G.fmt(s.qc.kept)]));
  if (s.soup) m.push(G.fmtText("按 {0} 的污染比例去除了环境游离 RNA。", [(s.soup.rho / 100).toFixed(2)]));
  if (s.dbl && s.dbl.thr) m.push(G.fmtText("基于人工模拟双细胞，以 {0} 为评分阈值识别双细胞，共移除了 {1} 个细胞。", [s.dbl.thr, G.fmt(s.dbl.removed)]));
  const cl = s.cloud || {};
  if (s.rooms.norm.done) m.push("表达计数经文库大小中位数归一化后，进行对数变换（log1p）。");
  if (s.rooms.hvg.done && cl.n) m.push(G.fmtText("从 207 个基因中{1}筛选出变异最大的 {0} 个高变基因{2}", [cl.n, cl.method === 'raw' ? "按原始方差" : "按高于均值-方差趋势的方差", cl.block ? "，并排除了线粒体基因和核糖体基因。" : '.']));
  if (s.rooms.pca.done && cl.dims) m.push(G.fmtText("各基因表达量缩放至单位方差后，保留前 {0} 个主成分。", [cl.dims]));
  if (s.rooms.knn.done && cl.k) m.push(G.fmtText("基于上述主成分构建近邻图（k = {0}）。", [cl.k]));
  if (s.rooms.umap.done && cl.seed) m.push(G.fmtText("将近邻图投影至二维平面（随机种子 {0}），仅用于可视化展示。", [cl.seed]));
  const bu = s.bureau || {}, w = (G.sys && G.sys.book) || {};
  if (s.rooms.cut.done && bu.res) m.push(G.fmtText("采用模块度优化算法（Louvain；分辨率 {0}）在近邻图上对细胞聚类，随后{1}，最终得到 8 个细胞簇。", [bu.res, bu.fix === 'merge' ? "合并了两个缺乏特异性差异基因的细胞簇" : "对其中一个细胞簇进行了子聚类"]));
  if (s.rooms.lineup.done) m.push(G.fmtText("标记基因需满足在目标细胞簇中至少 60% 的细胞内检出，且在其余所有细胞中的检出比例不超过 20%。其中一个细胞簇不存在此类基因，同时共表达 {0}，且单细胞 RNA 总量偏高，因此作为双细胞予以移除。", [w.doublet]));
  if (s.rooms.name.done) m.push("其余细胞簇依据标记基因进行人工注释，精细程度以标记基因所能支持的最具体层级为准。");
  if (s.rooms.oracle.done) m.push(G.fmtText("将人工注释结果与从 {0} 迁移而来的标签进行比对，存在分歧之处均依据标记基因裁定。", [w.refMethods]));
  const la = s.laundry || {};
  if (s.rooms.wash.done && la.theta) m.push(G.fmtText("将两个测序批次合并分析。在各批次内部分别筛选高变基因后，使用 Harmony（theta = {0}）对主成分进行批次校正；原始表达计数保持不变。校正效果通过检验最近邻中的批次混合程度，以及仅在单一批次中出现的细胞群的标记基因加以评估。", [la.theta]));
  if (s.rooms.lost.done) m.push(G.fmtText("将第三个测序批次映射至校正后的参考图谱，并从最近的 5 个参考细胞中迁移标签。随后结合标记基因核查迁移标签；其中一群细胞缺乏其对应标签的标记基因，故单独注释为{0}。", [w.unseen]));
  const we = s.weigh || {};
  if (s.rooms.scales.done) m.push("为比较不同实验条件，按供体、访视时间点与细胞类型分别汇总表达计数（伪 bulk），并以供体而非单个细胞作为生物学重复。");
  if (s.rooms.formula.done) m.push("在患者个体内检验治疗效应（~ donor + visit），并通过访视与应答状态的交互项检验应答者特异性效应。");
  if (s.rooms.stairs.done && we.rule) m.push(we.rule === 'bh' ? G.fmtText("采用 Benjamini-Hochberg 方法按检验基因数对 P 值进行多重检验校正，并以 {0}% 的错误发现率（FDR）筛选显著基因。", [Math.round(we.rate * 100)])
    : we.rule === 'bonf' ? G.fmtText("采用 Bonferroni 方法按检验基因数对 P 值进行多重检验校正（显著性阈值 {0}）。", [we.rate]) : G.fmtText("以未校正的 p 值阈值 {0} 筛选显著基因。", [we.rate]));
  if (s.rooms.census.done && we.ref !== undefined && w.types) m.push(G.fmtText("综合考量所有细胞类型以评估细胞组成变化，结果均以{0}作为参照进行报告。", [w.types[we.ref]]));
  if (s.rooms.readout.done) m.push("上述发现仅为这 12 名患者中的相关性结果，能否预测治疗应答尚未在新患者中进行检验。");
  const ya = s.yard || {};
  if (s.rooms.turntable.done) m.push(G.fmtText("同一谱系的细胞按拟时序（即在近邻图上距根节点的路径距离）进行排序{0}", [ya.root ? G.fmtText("，该根节点依据标记基因设于{0}之中。", [ya.root]) : '.']));
  if (s.rooms.track.done) m.push(G.fmtText("该谱系所连接的细胞类型，依据它们在近邻图上的实际连接数与随机连接预期数之比进行评估（原理同 PAGA）{0}", [w.apart ? G.fmtText("；{0}未与之相连，因而未纳入该谱系。", [w.apart]) : '.']));
  if (s.rooms.timetable.done && ya.span) m.push(G.fmtText("采用高斯核（带宽为拟时序全长的 {0}）沿拟时序对基因表达进行平滑处理，以确定各标记基因依次开启的顺序。", [ya.span]));
  if (s.rooms.clock.done) m.push("对照样本的发育阶段校验了排序方向，并未将拟时序解读为实际流逝的时间。");
  if (s.rooms.board.done) m.push("该排序仅描述细胞状态的过渡顺序，既不代表持续时长，也不证明某个细胞直接由另一个细胞分化而来。");
  return m.join(' ');
};

/* push G.params into every bound control and span */
book.sync = function () {
  document.querySelectorAll('#term-body [data-p]').forEach(el => {
    if (el === document.activeElement) return;
    const v = fmtParam(el.getAttribute('data-p'), G.params[el.getAttribute('data-p')]);
    if (el.value !== v) el.value = v;
  });
  document.querySelectorAll('#term-body [data-b]').forEach(el => {
    const k = el.getAttribute('data-b'), v = G.params[k];
    const s = typeof v === 'number' ? G.fmt(v).replace(/,/g, '') : (v === undefined ? '' : String(v));
    if (el.textContent !== s) el.textContent = s;
  });
  document.querySelectorAll('#term-body [data-on]').forEach(el => {
    const kv = el.getAttribute('data-on').split('=');
    el.classList.toggle('off', String(G.params[kv[0]]) !== kv[1]);
  });
};

$('term-langs').addEventListener('click', e => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  const id = b.getAttribute('data-lang');
  book.lang[book.cfg.room] = id;
  document.querySelectorAll('#term-langs [data-lang]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  document.querySelectorAll('#term-body [data-pane]').forEach(p => { p.hidden = p.getAttribute('data-pane') !== id; });
});
function onEdit(e) {
  const el = e.target.closest('[data-p]');
  if (!el) return;
  const k = el.getAttribute('data-p'), v = Number(el.value);
  if (!isFinite(v)) return;
  G.params[k] = v;
  if (book.onParam) book.onParam(k, v);
  book.sync();
}
$('term-body').addEventListener('input', onEdit);
$('term-body').addEventListener('change', onEdit);
})();
