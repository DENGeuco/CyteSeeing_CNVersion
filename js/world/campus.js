/* The institute, seen from above: the way from one stage of a project to the next. A road runs
   from the arrivals bay past every stage on the project's route (js/scenarios.js). Stages that
   are built stand as buildings; stages still to come are building sites. The ending of a project
   (a stage marked `end`) stands last on the road, beyond the building sites. The player walks
   the road, and goes in where they like. A stage works on what the stages before it make: skip
   one, and the student will do it, with default settings and no stars. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;
/* plots along the road, in the order a project reaches them: the request board, the arrivals
   bay, then up to seven stages */
const PLOTS = [[20, 150], [62, 146], [114, 134], [168, 146], [222, 132], [276, 106], [228, 70], [170, 58], [112, 68]];
const HERO = { skin: C.skin1, hair: '#3a2a22', style: 'short', coat: C.paper, shirt: C.cyan, pants: '#2c3a5e', shoes: C.ink };
const TREES = [[30, 112], [84, 104], [140, 100], [196, 100], [300, 150], [262, 160], [300, 60], [272, 34], [200, 26], [136, 26], [70, 34], [26, 26], [142, 164], [12, 80]];
const SUMMON = [
  "你：托莫，能帮我把这之前的几个阶段先跑一下吗？用默认参数就行。",
  "托莫：（敲键盘）……跑完了，全程默认参数。求你千万别点开图看。",
];

let nodes, at, hx, hy, way, facing, moving, talk, talkAfter, ask, lastBook;

const done = n => n.kind === 'stage' && n.open && G.STAGES[n.id].rooms.concat(G.STAGES[n.id].extra || []).every(k => G.state.rooms[k].done);
const stars = n => G.STAGES[n.id].rooms.concat(G.STAGES[n.id].extra || []).reduce((s, k) => s + G.state.rooms[k].stars, 0);
/* the first stage on the road that is open and not finished */
const nextUp = () => nodes.findIndex(n => n.kind === 'stage' && n.open && !done(n));

function build() {
  const sc = G.scenario(); nodes = [];
  nodes.push({ kind: 'board', name: 'REQUESTS' }, { kind: 'bay', name: 'ARRIVALS' });
  const stage = id => { const st = G.STAGES[id]; nodes.push({ kind: 'stage', id, open: G.playable(id), name: st.name, n: st.n, col: st.col, end: !!st.end }); };
  /* the stages, then what is still to come, then the ending: a project is reviewed last, whatever is built in between */
  sc.route.filter(id => !G.STAGES[id].end).forEach(stage);
  sc.coming.forEach(name => nodes.push({ kind: 'soon', name }));
  sc.route.filter(id => G.STAGES[id].end).forEach(stage);
  nodes = nodes.slice(0, PLOTS.length);
  nodes.forEach((n, i) => { n.x = PLOTS[i][0]; n.y = PLOTS[i][1]; });
}
function say(lines, after) { talk = new G.Beats(lines.map(l => ({ say: l }))); talkAfter = after || null; }
function showBook() {
  const sc = G.scenario();
  G.book.show({
    floor: "研究所", room: sc.title.charAt(0) + sc.title.slice(1).toLowerCase(), file: 'js/scenarios.js', fileText: "添加新阶段或新项目", fileTail: "，亲自参与。", methods: true,
    goals: nodes.filter(n => n.kind === 'stage' && n.open).map(n => ({ id: n.id, text: (n.n ? n.n + '. ' : '') + n.name.charAt(0) + n.name.slice(1).toLowerCase() + ': ' + G.STAGES[n.id].what.toLowerCase() + (done(n) ? ' (' + stars(n) + (stars(n) === 1 ? ' star)' : ' stars)') : '') })),
    notes: [
      { id: 'm-road', open: true, html: "这条路就是你的项目流程。每个项目的起点都相同，因为单细胞数据的生成方式本就一样；至于后面通向何方，则取决于你的科学问题。" },
      { id: 'm-skip', open: true, html: "每个阶段都以前面阶段产出的数据为基础。如果你跳过某个阶段，你的学生托莫会用默认参数替你代跑，但跳过的部分不会获得星级。" },
      { id: 'm-more', open: true, html: G.fmtText("更多组织和项目类型正在路上。想点单的话，可以使用大门口的需求板，或者<a href=\"{0}/issues/new\" target=\"_blank\" rel=\"noopener\">在 GitHub 上提交 Issue</a>。", [G.REPO]) },
    ],
    term: null,
  });
  nodes.forEach(n => { if (n.kind === 'stage' && n.open) G.book.goal(n.id, done(n) ? true : null); });
}

/* walk along the road from the plot the player is on to another one */
function walkTo(i) {
  if (i === at || i < 0 || i >= nodes.length) return;
  const step = i > at ? 1 : -1; way = [];
  for (let k = at + step; k !== i + step; k += step) way.push(k);
  G.sfx('step');
}
function goIn(n) {
  if (n.kind === 'board') {
    /* the sheet, where a request is counted; where nothing is counted, the way to GitHub */
    ask = G.requests.sheet('board', () => { ask = null; }) ||
      { text: "需求板：缺少某种组织或某类项目？在 GitHub 上提一下，它就会加入开发队列。", opts: ["暂不", "打开 GitHub"], sel: 1, pick: k => { ask = null; if (k === 1) G.requests.github(); } };
    G.sfx('blip'); return;
  }
  if (n.kind === 'bay') { G.sfx('door'); G.go('corridor', { floor: 'bay', from: 'lift' }); return; }
  if (n.kind === 'soon') { G.sfx('bad'); say(["告示牌：施工中。这个阶段已列入规划，但还没有人建好。本项目完全开源——你也可以来动手搭建。"]); return; }
  if (!n.open) { G.sfx('bad'); say([G.fmtText("告示牌：这个阶段已经建好了，只是尚未适配{0}样本，下一个就轮到它了。", [G.sys.name.toLowerCase()])]); return; }
  /* what the stages before this one should have made */
  const r = G.route(), need = []; r.slice(0, r.indexOf(n.id)).forEach(id => G.STAGES[id].makes.forEach(k => need.push(k)));
  const missing = need.filter(k => !G.state.rooms[k].done);
  if (missing.length) {
    G.sfx('blip');
    ask = { text: G.fmtText("{0}：进入本阶段需要前面阶段产出的数据，而你还没有生成这些数据。要自己动手，还是叫托莫代跑？", [n.name]), opts: ["自己动手", "让托莫代跑"], sel: 0,
      pick: k => { ask = null; if (k === 1) say(SUMMON, () => { G.hall.summon(missing); G.go('corridor', { floor: n.id, from: 'lift', toast: "托莫已代跑前面的阶段，这部分不计星级。" }); }); } };
    return;
  }
  G.sfx('door'); G.go('corridor', { floor: n.id, from: 'lift' });
}

G.scenes.campus = {
  dbg: { nodes: () => nodes.map(n => ({ kind: n.kind, id: n.id, open: n.open, name: n.name, x: n.x, y: n.y })), at: () => at, busy: () => !!(talk || ask || way.length), asking: () => !!ask, sheet: () => (ask && ask.dbg) || null, to: i => { at = i; hx = nodes[i].x; hy = nodes[i].y; way = []; },
    enter: i => { at = i; hx = nodes[i].x; hy = nodes[i].y; way = []; goIn(nodes[i]); }, clear: () => { talk = null; ask = null; } },
  enter(a) {
    if (!G.scenario()) { G.go('corridor', { floor: 'bay' }); nodes = []; way = []; at = 0; return; }
    build(); talk = null; ask = null; way = []; facing = 1; moving = false; lastBook = '';
    /* stand outside the place the player has just left */
    const from = nodes.findIndex(n => (n.kind === 'stage' && n.id === a.from) || (n.kind === 'bay' && a.from === 'bay'));
    at = from >= 0 ? from : Math.max(1, nodes.findIndex(n => n.kind === 'stage' && n.id === G.state.floor));
    hx = nodes[at].x; hy = nodes[at].y;
    showBook();
    if (a.say) say(a.say);
  },
  update(dt) {
    if (!nodes.length) return;
    if (ask) {
      if (ask.update) ask.update();
      else {
        if (G.hit('left') || G.hit('right') || G.hit('up') || G.hit('down')) { ask.sel = 1 - ask.sel; G.sfx('tick'); }
        if (G.hit('a')) ask.pick(ask.sel); else if (G.hit('b')) ask.pick(0);
      }
      return;
    }
    if (talk) { if (talk.update(dt) === 'done') { talk = null; const f = talkAfter; talkAfter = null; if (f) f(); } return; }
    moving = false;
    if (way.length) {
      /* one plot at a time, along the road */
      const n = nodes[way[0]], dx = n.x - hx, dy = n.y - hy, d = Math.hypot(dx, dy), v = 96 * dt;
      if (d <= v) { hx = n.x; hy = n.y; at = way.shift(); if (!way.length && nodes[at].tap) { nodes[at].tap = false; goIn(nodes[at]); } }
      else { hx += dx / d * v; hy += dy / d * v; if (Math.abs(dx) > 1) facing = dx > 0 ? 1 : -1; moving = true; if (Math.floor(G.t * 9) % 4 === 0 && Math.floor((G.t - dt) * 9) % 4 !== 0) G.sfx('step'); }
      return;
    }
    if (G.hit('right') || G.hit('up')) walkTo(at + 1);
    else if (G.hit('left') || G.hit('down')) walkTo(at - 1);
    else if (G.act() || G.hit('lift')) goIn(nodes[at]);
    else if (G.ptr.pressed && G.ptr.y > 12) {
      /* a tap on a place walks there; a tap on the place the player is at goes in */
      let best = -1, bd = 30; nodes.forEach((n, i) => { const d = Math.hypot(n.x - G.ptr.x, n.y - 10 - G.ptr.y); if (d < bd) { bd = d; best = i; } });
      if (best === at) goIn(nodes[at]); else if (best >= 0) { nodes[best].tap = true; walkTo(best); }
    }
  },
  draw() {
    if (!nodes.length) { R(0, 0, VW, VH, C.ink); return; }
    ground();
    road();
    /* things further up the screen are further away, and drawn first */
    const order = nodes.map((n, i) => i).sort((a, b) => nodes[a].y - nodes[b].y); let drawn = false;
    order.forEach(i => { if (!drawn && nodes[i].y > hy) { hero(); drawn = true; } place(nodes[i], i); });
    if (!drawn) hero();
    const up = nextUp();
    if (up >= 0 && up !== at && !talk && !ask) G.cue(nodes[up].x, nodes[up].y - 34, true);
    /* header: the project, and the stars it has earned */
    R(0, 0, VW, 11, 'rgba(8,12,26,.9)');
    const sc = G.scenario(); R(5, 3, 3, 5, sc.col); T(sc.title, 12, 1, C.fog);
    G.star(VW - 44, 2, true); T(G.totalStars() + '/' + G.maxStars(), VW - 5, 1, C.amber, { a: 'right' });
    if (!talk && !ask && !way.length) prompt(nodes[at]);
    if (ask && ask.draw) ask.draw();
    else if (ask) {
      /* an answer puts the question away: q is still there for the button after it */
      const q = ask;
      G.caption(q.text, 99, { top: true, noPrompt: true, border: C.amber });
      q.opts.forEach((o, i) => { if (G.button('ask' + i, 12 + i * 152, 70, 144, 15, o, { focus: q.sel === i, primary: i === 1 }) && ask === q) q.pick(i); });
    }
    if (talk) talk.draw();
  },
};

/* ---------- drawing ---------- */
function ground() {
  R(0, 0, VW, VH, '#10261f');
  /* mown stripes, a pond, and the fence along the bottom */
  for (let y = 14; y < VH; y += 16) R(0, y, VW, 8, 'rgba(255,255,255,.018)');
  G.disc(44, 76, 15, '#16384a'); G.disc(56, 80, 10, '#16384a'); R(38, 72 + Math.round(Math.sin(G.t * 1.3) * 1), 9, 1, 'rgba(255,255,255,.18)'); R(50, 81, 6, 1, 'rgba(255,255,255,.12)');
  TREES.forEach((q, i) => { const sw = G.reduced ? 0 : Math.round(Math.sin(G.t * 0.8 + i) * 0.6); R(q[0] - 1, q[1] + 2, 2, 5, '#3a2a1c'); G.disc(q[0] + sw, q[1] - 2, 6, '#1d4a36'); G.disc(q[0] - 2 + sw, q[1] - 4, 3, '#2a6a4a'); });
}
function road() {
  const up = nextUp();
  for (let i = 0; i < nodes.length - 1; i++) {
    /* lit as far as the player has come, and on past a building site where an open stage lies beyond it */
    const a = nodes[i], b = nodes[i + 1], lit = i >= 1 && (up < 0 || i < up) && nodes.slice(i + 1).some(n => n.kind === 'stage' && n.open);
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 4));
    for (let k = 0; k <= n; k++) { const x = Math.round(G.lerp(a.x, b.x, k / n)), y = Math.round(G.lerp(a.y, b.y, k / n)); R(x - 2, y - 1, 5, 3, '#2b2a3a'); }
    for (let k = 0; k <= n; k += 2) { const x = Math.round(G.lerp(a.x, b.x, k / n)), y = Math.round(G.lerp(a.y, b.y, k / n)); R(x, y, 1, 1, lit ? C.amber : '#57566a'); }
  }
}
function hero() { G.person(Math.round(hx), Math.round(hy) + 2, HERO, { dir: facing, walk: moving, t: G.t }); }
function place(n, i) {
  const x = n.x, y = n.y, t = G.t;
  if (n.kind === 'board') {
    R(x - 9, y - 16, 18, 12, '#3a2a1c'); R(x - 8, y - 15, 16, 10, '#a57a50'); R(x - 6, y - 13, 5, 4, C.paper); R(x + 1, y - 12, 5, 5, '#e8dc9a'); R(x - 4, y - 8, 4, 2, C.pink);
    R(x - 7, y - 4, 2, 6, '#3a2a1c'); R(x + 5, y - 4, 2, 6, '#3a2a1c');
    return;
  }
  if (n.kind === 'bay') {
    /* a loading dock with its shutter half up */
    R(x - 17, y - 20, 34, 20, '#16101c'); R(x - 16, y - 19, 32, 19, '#4a587f'); R(x - 16, y - 19, 32, 3, '#6577a5');
    R(x - 10, y - 13, 20, 13, '#0c1329'); for (let k = 0; k < 3; k++) R(x - 10, y - 13 + k * 2, 20, 1, '#8794b3');
    R(x - 6, y - 5, 6, 5, '#e6dfcc'); R(x + 1, y - 4, 5, 4, '#e6dfcc'); R(x - 6, y - 5, 6, 1, G.scenario().col);
    return;
  }
  if (n.kind === 'soon' || !n.open) {
    /* a building site: scaffolding, tape, and a lamp that blinks */
    R(x - 15, y - 3, 30, 3, '#3a3340');
    for (let k = 0; k < 4; k++) R(x - 14 + k * 9, y - 22, 1, 20, '#8a6c40');
    for (let k = 0; k < 3; k++) R(x - 14, y - 21 + k * 7, 28, 1, '#8a6c40');
    for (let k = 0; k < 7; k++) R(x - 14 + k * 4, y - 8, 2, 2, k % 2 ? C.ink : C.amber);
    R(x + 12, y - 25, 3, 3, Math.floor(t * 2) % 2 ? C.amber : '#5a4a20');
    return;
  }
  const fin = done(n);
  if (n.end) {
    /* the ending: a gallery with a pediment and four columns, and a ribbon where the others carry a number */
    R(x - 18, y - 21, 36, 21, '#16101c'); R(x - 17, y - 20, 34, 20, '#4a2733'); R(x - 19, y - 23, 38, 4, n.col); R(x - 19, y - 23, 38, 1, 'rgba(255,255,255,.5)');
    for (let k = 0; k < 6; k++) R(x - 15 + k * 3, y - 24 - k, 30 - k * 6, 1, n.col);
    for (let k = 0; k < 4; k++) { R(x - 15 + k * 9, y - 19, 3, 17, '#cfc8b4'); R(x - 15 + k * 9, y - 19, 1, 17, 'rgba(255,255,255,.4)'); }
    R(x - 18, y - 2, 36, 2, '#8f8a7c'); R(x - 3, y - 10, 6, 8, i === at ? '#f6dc8c' : '#16101c');
    R(x - 17, y - 36, 11, 12, C.ink); R(x - 14, y - 30, 2, 5, C.coral); R(x - 11, y - 30, 2, 5, C.coral); G.disc(x - 12, y - 31, 3, C.coral); R(x - 13, y - 32, 3, 3, C.amber);
  } else {
    /* a built stage: walls, a roof in the stage's colour, lit windows, a door, and a number plate */
    R(x - 17, y - 24, 34, 24, '#16101c'); R(x - 16, y - 20, 32, 20, '#3d4a70'); R(x - 18, y - 25, 36, 6, n.col); R(x - 18, y - 25, 36, 1, 'rgba(255,255,255,.4)');
    for (let k = 0; k < 3; k++) { const on = (Math.floor(t * 0.5 + k * 1.7 + n.n) % 5) !== 0; R(x - 13 + k * 10, y - 15, 5, 5, on ? '#f6dc8c' : '#232d4b'); }
    R(x - 3, y - 8, 7, 8, '#0c1329'); R(x - 2, y - 7, 5, 7, i === at ? '#f6dc8c' : '#30406d');
    R(x - 16, y - 34, 11, 10, C.ink); T(String(n.n), x - 13, y - 34, n.col, { f: 'smb' });
  }
  if (fin) { R(x + 10, y - 36, 1, 12, C.paper); R(x + 11, y - 36, 6, 4, C.mint); }
  /* its stars, beside it; over the roof where the next building stands close on that side */
  const s = stars(n), tight = nodes.some(m => m !== n && m.x > x && m.x - x < 58 && m.y > y - 13 && m.y < y + 31), sy = tight ? y - 31 : y - 12;
  if (s) { G.star(x + 21, sy, true); T(String(s), x + 30, sy - 1, C.amber); }
}
/* what the place the player stands at is, and what can be done there */
function prompt(n) {
  const name = n.kind === 'board' ? "需求板" : n.kind === 'bay' ? "到达大厅：选择或切换项目"
    : n.kind === 'soon' ? G.fmtText("施工中：{0}", [n.name]) : !n.open ? G.fmtText("施工中：{0}（暂未适配此样本）", [n.name]) : (n.n ? n.n + '  ' : '') + n.name + ': ' + G.STAGES[n.id].what;
  const what = n.kind === 'board' ? "阅读" : n.kind === 'soon' || n.open === false ? "查看告示牌" : "进入";
  const hint = G.kt(G.fmtText("方向键：移动   空格：{0}", [what]), "点击地点即可前往");
  R(0, VH - 22, VW, 22, 'rgba(8,12,26,.9)'); R(0, VH - 22, VW, 1, C.slate);
  T(name, 6, VH - 20, n.kind === 'stage' && n.open ? n.col : C.fog, { f: 'smb' }); T(hint, 6, VH - 10, C.steel);
}
})();
