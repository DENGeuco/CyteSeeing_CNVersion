/* The end of the Cloud: journal club. The student, Tomo, presents the map the player made and makes
   seven claims about it. Some are fair. Some read more into a UMAP than it can show. The player
   judges each one. Every claim goes back to something a station on this floor showed.
   The student makes the claims and Noor, sitting next to the player, says why each answer was
   right or wrong. All of it is speech on the screen. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
const SX = 12, SY = 18, SWD = 150, SH = 88;

const CLAIMS = [
  { say: "每个点代表一个细胞。在图谱上聚在一起的细胞，基因表达也相似。", fair: true,
    why: "合理。图谱上同属一个岛屿的细胞，在近邻图中确实彼此靠近。" },
  { say: "这两个岛屿相距最远，所以它们是差异最大的两种细胞类型。", fair: false, mark: 'far',
    why: "不合理。岛屿之间的距离是由布局决定的。要比较细胞类型，应当直接比较它们的基因表达。" },
  { say: "只有在我们挑选了更合适的基因之后，这 8 个稀有细胞才单独聚成了一个岛屿。", fair: true, mark: 'rare',
    why: "合理。你在基因筛选器里见过：列表里不含它们的标记基因时，这些稀有细胞就聚不成岛屿。" },
  { say: "这个岛屿在幻灯片上占的面积最大，所以它是异质性最高的细胞群。", fair: false, mark: 'big',
    why: "不合理。岛屿所占的面积取决于布局和细胞数量，并不能衡量异质性。" },
  { say: "我换了一个随机种子重跑了一遍，结果岛屿的位置全变了。所以这套分析不可复现。", fair: false, mark: 'shake',
    why: "不合理。动的只是平面画法，底层的近邻图完全没变。固定随机种子并在文中报告即可。" },
  { say: "为了稳妥起见，我们保留的主成分数量比拐点提示的稍微多几个。", fair: true,
    why: "合理。主成分太少可能会丢失细胞类型，多保留几个代价很小。" },
  { say: "接下来，我们就直接看着这张图谱，用肉眼数出有几个细胞簇。", fair: false,
    why: "不合理。细胞簇是在基于全部所选主成分构建的近邻图上算出来的，不是在平面图谱上靠肉眼数出来的。" },
];
const HERO = { skin: C.skin1, hair: '#3a2a22', style: 'short', coat: C.paper, shirt: C.cyan, pants: '#2c3a5e', shoes: C.ink };
const NOOR = { skin: C.skin3, hair: '#15101f', style: 'long', coat: '#5a3f8c', shirt: '#2a2140', pants: '#1f2a3a', shoes: C.ink };
const STUDENT = { skin: C.skin3, hair: '#20182a', style: 'short', coat: '#5b6ea8', shirt: '#5b6ea8', pants: '#2c3a5e', shoes: C.ink };

let phase, beats, qi, sel, right, askT, handT, nodT, last, verdict, rsel, A, B, cen, far, big;

function fitMap(P) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const n = P.length / 2, out = [];
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, P[2 * i]); x1 = Math.max(x1, P[2 * i]); y0 = Math.min(y0, P[2 * i + 1]); y1 = Math.max(y1, P[2 * i + 1]); }
  const s = Math.min((SWD - 24) / (x1 - x0 || 1), (SH - 26) / (y1 - y0 || 1));
  for (let i = 0; i < n; i++) out.push([SX + SWD / 2 + (P[2 * i] - (x0 + x1) / 2) * s, SY + SH / 2 + 5 + (P[2 * i + 1] - (y0 + y1) / 2) * s]);
  return out;
}
function build() {
  const cl = G.cloud, o = cl.settings();
  A = fitMap(cl.map(o)); B = fitMap(cl.map(Object.assign({}, o, { seed: o.seed + 1 })));
  /* where each cell type landed on the map, and how much room it takes */
  cen = cl.TYPES.map((t, k) => {
    let x = 0, y = 0, m = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    A.forEach((p, i) => { if (cl.cells[i].type !== k) return; x += p[0]; y += p[1]; m++; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    return { x: x / m, y: y / m, r: Math.max(5, Math.round(Math.max(x1 - x0, y1 - y0) / 2) + 3), area: (x1 - x0) * (y1 - y0) };
  });
  far = [0, 1]; let fd = 0;
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) { const d = Math.hypot(cen[a].x - cen[b].x, cen[a].y - cen[b].y); if (d > fd) { fd = d; far = [a, b]; } }
  big = 0; cen.forEach((c, k) => { if (c.area > cen[big].area) big = k; });
}

function showBook() {
  G.book.show({
    floor: "点云楼 · 尽头", room: "期刊俱乐部", aim: "托莫展示你绘制的图谱，并围绕它提出 7 项论断。判断哪些论断真正有图谱支持。",
    methods: true, file: 'js/stages/map/club.js', fileText: "修改这些论断", fileTail: "，如果你在真实的期刊俱乐部听过更好的例子。",
    goals: [{ id: 'most', text: "正确判断 7 项论断中的至少 5 项" }, { id: 'all', text: "全部 7 项论断判断正确" }],
    notes: [
      { id: 'j-hint', open: true, html: "每一项论断都对应着这座大厅里某个站点向你展示过的结论。" },
      { id: 'j-map', open: true, html: "UMAP 是近邻图的二维绘制。<b>哪些细胞聚在同一个岛屿上是可信的。</b>不要解读岛屿的位置、岛屿之间的距离或岛屿的面积大小。" },
    ],
    term: null, termNote: "这里没有代码，只有幻灯片。",
  });
}
function call(fair) {
  const c = CLAIMS[qi];
  last = fair === c.fair;
  if (last) { right++; G.sfx('ok'); } else G.sfx('bad');
  if (fair) nodT = G.t; else handT = G.t;
  phase = 'reply';
  beats = new G.Beats([{ say: G.fmtText("努尔：{0}", [c.why]) }]);
}
function next() {
  if (qi === CLAIMS.length - 1) { finish(); return; }
  qi++; sel = 0; phase = 'ask'; askT = G.t;
}
function finish() {
  const stars = right === 7 ? 3 : right === 6 ? 2 : right === 5 ? 1 : 0;
  verdict = { stars, line: stars === 3 ? "努尔：七题全中。最后一块饼干归你了。"
    : stars === 2 ? "努尔：漏掉了一个。不过已经比大多数期刊俱乐部强多了。"
    : stars === 1 ? "努尔：漏掉了两个。制图台的笔记值得再翻一遍。"
    : "努尔：漏掉的有点多。再坐下来听一遍吧，饼干管够。" };
  phase = 'verdict'; rsel = stars ? 1 : 0;
  G.state.tries.club++;
  G.book.goal('most', right >= 5); G.book.goal('all', right === 7);
  beats = new G.Beats([{ say: verdict.line }]);
  G.sfx(stars ? 'star' : 'bad'); G.save();
}
function restart() { qi = 0; sel = 0; right = 0; phase = 'ask'; askT = G.t; ['most', 'all'].forEach(g => G.book.goal(g, null)); }
function leave() {
  const s = G.state, ok = verdict && verdict.stars;
  if (ok) { s.rooms.club = { done: true, stars: Math.max(s.rooms.club.stars, verdict.stars) }; G.save(); }
  G.go('corridor', { from: 'club', toast: ok ? "点云楼完成" : null, party: !!ok });
}

G.scenes.club = {
  phase: () => phase,
  enter() {
    build();
    qi = 0; sel = 0; right = 0; askT = 0; handT = -9; nodT = -9; last = true; verdict = null; rsel = 0;
    beats = new G.Beats([
      { say: "努尔：期刊俱乐部开场了。托莫正在汇报你画的图谱。" },
      { say: "努尔：共七项论断。如果图谱确实支持该论断，就选“合理”；如果这是过度解读，就选“不合理”。" },
    ]);
    phase = 'intro';
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { leave(); return; }
    if (phase === 'intro') { if (beats.update(dt) === 'done') { phase = 'ask'; askT = G.t; } }
    else if (phase === 'ask') {
      if (G.hit('left') || G.hit('right') || G.hit('up') || G.hit('down')) { sel = 1 - sel; G.sfx('tick'); }
      /* a short pause, so a key pressed to move on from the last answer does not judge this claim */
      if (G.hit('a') && G.t - askT > 0.5) call(sel === 0);
    } else if (phase === 'reply') { if (beats.update(dt) === 'done') next(); } else if (phase === 'verdict') {
      beats.update(dt);
      const r = G.resultKeys(rsel, verdict.stars > 0); rsel = r.rsel;
      if (r.act === 'keep') leave(); else if (r.act === 'retry') restart();
    }
  },
  draw() {
    drawRoom();
    G.roomHeader("期刊俱乐部", C.coral, true);
    if (phase === 'intro') { beats.draw(); return; }
    if (phase === 'verdict') {
      G.panel(170, 20, 140, 30, { border: verdict.stars ? C.mint : C.coral, fill: C.ink });
      T("正确", 178, 24, C.mist); T(G.fmtText("{0} / 7", [right]), 302, 24, C.white, { a: 'right', f: 'smb' });
      if (verdict.stars) G.stars(178, 37, verdict.stars); else T("答对 5 项通过", 178, 36, C.coral);
      beats.draw({ noPrompt: true, free: true });
      if (G.button('jc-a', 12, 109, 124, 14, "再听一遍", { focus: rsel === 0 || !verdict.stars })) restart();
      if (verdict.stars && G.button('jc-b', 176, 109, 132, 14, "带上你的图谱离开", { primary: true, focus: rsel === 1 })) leave();
      return;
    }
    if (phase === 'reply') {
      G.panel(12, 109, 296, 14, { border: last ? C.mint : C.coral, fill: last ? '#173a2a' : '#3d1b1b' });
      T(last ? "判断正确" : "判断失误", 160, 111, last ? C.mint : C.coral, { a: 'center' });
      beats.draw();
      return;
    }
    G.caption(G.fmtText("托莫：{0}", [CLAIMS[qi].say]), G.t - askT, { noPrompt: true });
    const live = G.t - askT > 0.5;
    if (G.button('jc-f', 12, 109, 140, 14, "合理", { focus: sel === 0 }) && live) call(true);
    if (G.button('jc-o', 168, 109, 140, 14, "不合理", { focus: sel === 1, accent: C.coral }) && live) call(false);
  },
};

function drawRoom() {
  const cl = G.cloud, t = G.t, c = phase === 'ask' || phase === 'reply' ? CLAIMS[qi] : null, mark = c ? c.mark : null;
  R(0, 0, VW, VH, '#12101c'); R(0, 12, VW, 96, '#1d1a2e'); R(0, 108, VW, 3, '#0b0914'); R(0, 111, VW, VH - 111, '#161322');
  /* the slide */
  R(SX - 2, SY - 2, SWD + 4, SH + 4, '#3a3552'); R(SX, SY, SWD, SH, '#0e1630');
  T("你的图谱", SX + 4, SY + 3, C.steel); T(G.fmtText("第 {0} / 7 项论断", [phase === 'intro' ? 1 : qi + 1]), SX + SWD - 4, SY + 3, C.steel, { a: 'right' });
  /* for the claim about seeds, the map slides between two seeds */
  const mix = mark === 'shake' ? (Math.sin(t * 1.6) + 1) / 2 : 0;
  A.forEach((p, i) => R(p[0] + (B[i][0] - p[0]) * mix - 1, p[1] + (B[i][1] - p[1]) * mix - 1, 2, 2, cl.TYPES[cl.cells[i].type].col));
  const blink = Math.floor(t * 3) % 2 === 0;
  if (mark === 'far') {
    const a = cen[far[0]], b = cen[far[1]];
    G.ring(a.x, a.y, a.r, C.white); G.ring(b.x, b.y, b.r, C.white);
    if (blink) G.line(a.x, a.y, b.x, b.y, C.white);
  } else if (mark === 'big' && blink) G.ring(cen[big].x, cen[big].y, cen[big].r, C.white);
  else if (mark === 'rare' && blink) G.ring(cen[4].x, cen[4].y, cen[4].r, C.white);
  /* what is on today, and a clock */
  if (phase !== 'verdict') {
    G.panel(172, 18, 136, 34, { border: '#3a3552', fill: '#191628' });
    T("期刊俱乐部", 180, 22, C.coral, { f: 'smb' }); T("今日主题：我们的细胞图谱", 180, 32, C.mist); T("自带饼干", 180, 41, C.steel);
  }
  G.disc(186, 66, 6, '#0b0914'); G.disc(186, 66, 5, C.paper); G.line(186, 66, 186, 62, C.ink); G.line(186, 66, 189 + Math.round(Math.sin(t * 0.5)), 67, C.coral);
  /* the student with a pointer */
  G.person(184, 108, STUDENT, { dir: -1, t });
  G.line(178, 96, SX + SWD - 6, SY + SH - 22 + Math.round(Math.sin(t * 2) * 3), '#c9a94a');
  /* the audience: Noor, you, and two people who came for the biscuits */
  const nod = t - nodT < 0.8 ? Math.round(Math.abs(Math.sin((t - nodT) * 12)) * 2) : 0;
  [296, 312].forEach((x, i) => { R(x - 6, 92, 12, 16, '#0b0914'); R(x - 4, 84 + (i ? Math.round(Math.sin(t * 0.7) * 1) : 0), 8, 8, '#0b0914'); });
  G.person(226, 108, NOOR, { dir: -1, t });
  G.person(256, 108 + nod, HERO, { dir: -1, t });
  if (t - handT < 1.2) { R(259, 108 - 31, 2, 9, C.paper); R(259, 108 - 33, 2, 2, C.skin1); }
  /* one biscuit for every claim judged correctly */
  R(264, 100, 26, 8, '#3a2416'); R(264, 98, 26, 3, '#5a3a24');
  T("当前正确", 308, 62, C.steel, { a: 'right' });
  for (let i = 0; i < 7; i++) { const on = i < right; R(308 - 7 * 7 + i * 7, 72, 5, 5, on ? '#d9a35a' : '#2c2740'); if (on) R(308 - 7 * 7 + i * 7 + 1, 73, 1, 1, '#7a4a22'); }
}
})();
