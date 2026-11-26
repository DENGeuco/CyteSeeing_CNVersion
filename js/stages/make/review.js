/* The end of the core facility: Reviewer 2. Five questions, one from each room, about the reasoning and not
   the numbers. Three wrong answers and the paper is rejected. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;

const QS = [
  { q: "你们不是想要更多细胞吗？为什么不干脆把 20,000 个细胞全塞进同一条通道里？", a: 0,
    o: ["上样细胞越多，双细胞率就会随之攀升", "芯片根本装不下那么多细胞", "细胞挤在一起就会死掉"],
    why: "双细胞率会随单通道上样量升高：每增加 1,000 个细胞，双细胞率约增加 0.8%。应当将细胞分摊到多条通道中。" },
  { q: "某个条形码有 300 个 UMI。它是一个细胞，还是一个空液滴？", a: 2,
    o: ["空液滴。300 个 UMI 对细胞来说太少了。", "是细胞。它既有条形码，又有表达计数。", "视情况而定：它的 RNA 组成看起来像背景吗？"],
    why: "单靠 UMI 总数无法判定，小细胞和空液滴在这一区间高度重叠，必须检验它的 RNA 组成是否与背景一致。" },
  { q: "为什么不干脆一刀切，把线粒体读段超过 5% 的细胞全删掉？", a: 1,
    o: ["线粒体占比高说明细胞一定很健康", "阈值取决于具体组织和数据集本身", "反正线粒体读段之后本来也会被去掉"],
    why: "质控阈值不能在不同组织间照搬，必须依据自身数据分布来设定，并且保持适当宽松。" },
  { q: "你的 T 细胞居然表达血红蛋白。解释一下。", a: 1,
    o: ["这是一种新型 T 细胞", "这是破裂红细胞释放的环境游离 RNA", "处于应激状态的 T 细胞会少量合成血红蛋白"],
    why: "那是破裂红细胞释放的环境游离 RNA，每个液滴都会混入一些。应当估算其占比并予以扣除。" },
  { q: "一个小细胞簇同时表达 T 细胞和单核细胞的基因，这究竟是什么？", a: 0,
    o: ["大概率是双细胞，命名前必须先做双细胞核查。", "一种同时启动两套转录程序的新细胞类型", "批次效应"],
    why: "一个簇里同时出现两条谱系的基因，通常意味着同一个液滴里包进了两个细胞。务必先排查双细胞。" },
];
const YES = ["嗯，勉强过关。", "行吧。", "姑且算你答对了。", "真讨厌，竟然是对的。", "正确。但别习惯这种夸奖。"];
const HERO = { skin: C.skin1, hair: '#3a2a22', style: 'short', coat: C.paper, shirt: C.cyan, pants: '#2c3a5e', shoes: C.ink };

let phase, beats, qi, sel, pick, right, hearts, flash, rsel, verdict, askT;

function record() {
  const s = G.state, bits = [];
  if (s.load) bits.push(G.fmtText("双细胞率 {0}%", [(s.load.rate * 100).toFixed(1)]));
  if (s.qc) bits.push(G.fmtText("质控后保留 {0} 个细胞", [G.fmt(s.qc.kept)]));
  if (s.soup) bits.push(G.fmtText("背景“汤”占比 {0}%", [s.soup.rho]));
  return bits.length ? G.fmtText("我看到了：{0}。我有几个问题要问你。", [bits.join(', ')]) : "我有几个问题要问你。";
}
function showBook() {
  G.book.show({
    floor: "核心设施 · 最后一扇门", room: "审稿人 2", aim: "向审稿人 2 证明，你清楚自己每一步操作背后的道理。", methods: true, file: 'js/stages/make/review.js', fileText: "修改这些问题", fileTail: "，如果你觉得哪道题太刁钻的话。",
    goals: [{ id: 'three', text: "5 道题中至少答对 3 道" }, { id: 'five', text: "5 题全对即可获得直接接收" }],
    notes: [
      { id: 'r-hint', open: true, html: "审稿人 2 问的每一道题，都能在这栋楼的某个房间里找到答案。真正重要的是背后的逻辑，而不是死记某个数字。" },
      { id: 'r-hearts', open: true, html: "你有三颗学术声望心。每答错一题，就会扣掉一颗。" },
    ],
    term: null, termNote: "这里没有代码，只有后果。",
  });
}
function answer(i) {
  pick = i; phase = 'reply';
  if (i === QS[qi].a) { right++; G.sfx('ok'); } else { hearts--; flash = G.t; G.sfx('bad'); }
  const ok = i === QS[qi].a;
  beats = new G.Beats([{ say: G.fmtText("审稿人 2：{0}{1}", [ok ? YES[qi] : "错了。", QS[qi].why]) }]);
}
function next() {
  if (hearts <= 0 || qi === QS.length - 1) { finish(); return; }
  qi++; sel = 0; pick = -1; phase = 'ask'; askT = G.t;
}
function finish() {
  const stars = hearts <= 0 ? 0 : right === 5 ? 3 : right === 4 ? 2 : 1;
  verdict = { stars, title: stars === 3 ? "直接接收" : stars === 2 ? "小修" : stars === 1 ? "大修" : "拒稿并建议重投",
    line: stars === 3 ? "审稿人 2：接收。我这辈子还从没敲过这两个字，感觉有点头晕。"
      : stars === 2 ? "审稿人 2：小修。从我嘴里说出这两个字，简直相当于情书了。"
      : stars === 1 ? "审稿人 2：大修。详见我附上的十一页审稿意见，外加需要补引的那十一篇论文。"
      : "审稿人 2：拒稿。去走廊重新走一圈，想明白道理再来吧。" };
  phase = 'verdict'; rsel = stars ? 1 : 0;
  G.state.tries.review++;
  G.book.goal('three', right >= 3 && hearts > 0); G.book.goal('five', right === 5);
  beats = new G.Beats([{ say: verdict.line }]);
  G.sfx(stars ? 'star' : 'bad'); G.save();
}
function restart() { qi = 0; sel = 0; pick = -1; right = 0; hearts = 3; phase = 'ask'; askT = G.t; ['three', 'five'].forEach(g => G.book.goal(g, null)); }
function leave() {
  const s = G.state;
  if (verdict && verdict.stars) { s.rooms.review = { done: true, stars: Math.max(s.rooms.review.stars, verdict.stars) }; G.save(); }
  G.go('corridor', { from: 'rev2', toast: verdict && verdict.stars ? G.fmtText("核心设施通关：{0}", [verdict.title]) : null, party: !!(verdict && verdict.stars) });
}

G.scenes.review = {
  phase: () => phase,
  enter() {
    /* two of the questions are about this tissue's own cells: the cell system words them (js/systems) */
    const rv = G.sys.review; QS[3].q = rv.ambient.q; QS[3].o = rv.ambient.o; QS[4].q = rv.mixed.q;
    qi = 0; sel = 0; pick = -1; right = 0; hearts = 3; flash = -9; verdict = null; rsel = 0; askT = 0;
    beats = new G.Beats([
      { say: "审稿人 2：坐。你的方法学部分我全都看完了——一字不落，看了两遍。" },
      { say: G.fmtText("审稿人 2：{0}", [record()]) },
      { say: "审稿人 2：一共五个问题。答得好，我兴许会给个小修。" },
    ]);
    phase = 'intro';
    showBook();
  },
  update(dt) {
    if (G.hit('b')) { leave(); return; }
    if (phase === 'intro') { if (beats.update(dt) === 'done') { phase = 'ask'; askT = G.t; } }
    else if (phase === 'ask') {
      if (G.hit('up')) { sel = (sel + 2) % 3; G.sfx('tick'); }
      if (G.hit('down')) { sel = (sel + 1) % 3; G.sfx('tick'); }
      /* a short pause, so a key mashed to skip the last reply does not answer this one */
      if (G.hit('a') && G.t - askT > 0.4) answer(sel);
    } else if (phase === 'reply') { if (beats.update(dt) === 'done') next(); }
    else if (phase === 'verdict') {
      beats.update(dt);
      const r = G.resultKeys(rsel, verdict.stars > 0); rsel = r.rsel;
      if (r.act === 'keep') leave(); else if (r.act === 'retry') restart();
    }
  },
  draw() {
    drawOffice();
    G.roomHeader("审稿人 2", C.coral, true);
    for (let i = 0; i < 3; i++) heart(VW - 96 + i * 11, 2, i < hearts);
    if (phase === 'intro') { beats.draw({ top: true, border: C.coral, accent: '#8a2f3a' }); return; }
    if (phase === 'verdict') {
      G.panel(40, 16, 240, 30, { border: verdict.stars ? C.mint : C.coral, fill: C.ink });
      T("审稿决定", 50, 20, C.mist); T(verdict.title, 50, 31, verdict.stars ? C.mint : C.coral, { f: 'smb' });
      if (verdict.stars) G.stars(244, 33, verdict.stars);
      T(G.fmtText("{0} / 5", [right]), 270, 20, C.steel, { a: 'right' });
      beats.draw({ border: C.coral, accent: '#8a2f3a', noPrompt: true, free: true });
      const y = 112;
      if (G.button('rv-a', 12, y, 110, 15, "再次接受审稿", { focus: rsel === 0 || !verdict.stars })) restart();
      if (verdict.stars && G.button('rv-b', 168, y, 140, 15, "拿走稿件离开", { primary: true, focus: rsel === 1 })) leave();
      return;
    }
    const q = QS[qi];
    if (phase === 'reply') beats.draw({ top: true, border: C.coral, accent: '#8a2f3a' });
    else G.caption(G.fmtText("问题 {0}{1}：{2}", [qi + 1, '', q.q]), 99, { top: true, noPrompt: true, border: C.fog });
    q.o.forEach((o, i) => {
      const y = 118 + i * 19;
      if (phase === 'reply') {
        const good = i === q.a, bad = i === pick && !good;
        G.panel(12, y, 296, 15, { border: good ? C.mint : bad ? C.coral : C.slate, fill: good ? '#173a2a' : bad ? '#3d1b1b' : C.night });
        T(o, 22, y + 3, good ? C.mint : bad ? C.coral : C.steel);
      } else if (G.button('rv' + i, 12, y, 296, 15, o, { focus: sel === i }) && G.t - askT > 0.4) answer(i);
    });
  },
};

function heart(x, y, on) {
  const c = on ? C.coral : C.slate;
  R(x + 1, y, 2, 1, c); R(x + 5, y, 2, 1, c); R(x, y + 1, 8, 3, c); R(x + 1, y + 4, 6, 1, c); R(x + 2, y + 5, 4, 1, c); R(x + 3, y + 6, 2, 1, c);
}

function drawOffice() {
  const t = G.t, angry = t - flash < 0.6;
  R(0, 0, VW, VH, '#150f20'); R(0, 0, VW, 112, '#1c1430'); R(0, 108, VW, 4, '#0d0915');
  /* shelves of other people's manuscripts */
  for (let s = 0; s < 3; s++) {
    R(8, 62 + s * 14, 96, 2, '#3a2c52');
    for (let i = 0; i < 15; i++) { const h = 6 + (i * 7 + s * 5) % 6; R(10 + i * 6, 62 + s * 14 - h, 5, h, ['#5a4a7a', '#7a3f4a', '#3f5f7a', '#6d6a3f'][(i + s) % 4]); }
  }
  /* framed decisions */
  [['REJECT', 114], ['REJECT', 160]].forEach(f => { R(f[1], 64, 42, 14, '#3a2c52'); R(f[1] + 1, 65, 40, 12, C.paper); T(f[0], f[1] + 21, 67, '#b33a3a', { a: 'center' }); });
  /* the desk and whoever is behind it */
  const x = 252, sway = Math.round(Math.sin(t * 0.8) * 1.5);
  R(x - 22 + sway, 70, 44, 30, '#0a0712'); R(x - 9 + sway, 54, 18, 18, '#0a0712'); R(x - 6 + sway, 51, 12, 4, '#0a0712');
  const blink = Math.floor(t * 0.7) % 9 === 0 && !angry;
  if (!blink) { R(x - 5 + sway, 61, 3, angry ? 3 : 2, C.coral); R(x + 3 + sway, 61, 3, angry ? 3 : 2, C.coral); }
  if (angry) { R(x - 6 + sway, 59, 5, 1, C.coral); R(x + 2 + sway, 59, 5, 1, C.coral); }
  R(196, 96, 116, 14, '#3a2416'); R(196, 94, 116, 3, '#5a3a24');
  R(204, 86, 16, 8, C.paper); R(206, 84, 16, 8, '#ddd6c2'); R(208, 82, 16, 8, C.paper);
  R(290, 80, 3, 14, '#8a7a4a'); R(284, 76, 14, 5, '#c9a94a'); R(280, 81, 22, 14, 'rgba(246,186,76,.07)');
  R(232, 88, 9, 6, '#7a1f2a'); T('R', 234, 87, C.paper);
  /* you, standing where authors stand */
  G.person(150, 108, HERO, { dir: 1, t });
}
})();
