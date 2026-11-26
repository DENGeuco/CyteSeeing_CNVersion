/* The Cloud: what the hall looks like and what its furniture says. The walking and the talking
   are in js/world/hall.js; this file holds the things that are only in here.
   There are no rooms in here. One glass pipeline runs along the ceiling, and the player's data
   rides it from station to station. Once, after the Rotator, the data sticks at a valve, and it
   stays there until somebody hits the pipe. */
(function () {
'use strict';
const { R, T, C, VW } = G;
const WALL = 132, W = 1226, PIPE = 24;
const NOOR = { skin: C.skin3, hair: '#15101f', style: 'long', coat: '#5a3f8c', shirt: '#2a2140', pants: '#1f2a3a', shoes: C.ink };

/* one hall, one pipeline, six stations */
const ITEMS = [
  { id: 'lift', kind: 'lift', x: 44, label: "出门" },
  { id: 'rack', kind: 'prop', x: 122, label: "凑近听" },
  { id: 'noor', kind: 'npc', x: 204, label: "对话" },
  { id: 'norm', kind: 'station', x: 300, code: '2-1', name: "均衡器", col: C.cyan },
  { id: 'duck', kind: 'prop', x: 372, label: "向它解释" },
  { id: 'hvg', kind: 'station', x: 444, code: '2-2', name: "基因筛选器", col: C.lilac, need: 'norm' },
  { id: 'seeds', kind: 'prop', x: 516, label: "摇一摇" },
  { id: 'pca', kind: 'station', x: 588, code: '2-3', name: "旋转仪", col: C.amber, need: 'hvg' },
  { id: 'elbow', kind: 'prop', x: 660, label: "查看", fig: 'elbow' },
  { id: 'clog', kind: 'prop', x: 726, label: "查看", ay: 62 },
  { id: 'knn', kind: 'station', x: 794, code: '2-4', name: "近邻站", col: C.mint, need: 'pca' },
  { id: 'stickies', kind: 'prop', x: 866, label: "阅读" },
  { id: 'umap', kind: 'station', x: 938, code: '2-5', name: "制图台", col: C.pink, need: 'knn' },
  { id: 'gpu', kind: 'prop', x: 1010, label: "烤烤手" },
  { id: 'club', kind: 'station', x: 1086, code: 'FRI', name: "期刊俱乐部", col: C.coral, need: 'umap', label: "入座" },
  { id: 'sky', kind: 'prop', x: 1162, label: "往外看" },
];

const LINES = {
  rack: [
    "服务器机架：集群——是计算集群，不是细胞簇。不管哪一种，都永远不会空闲。",
    "服务器机架：标签上写着“切勿关机”。下面有人用铅笔添了一句：“别再关了”。",
    "服务器机架：4,471 号任务从周二就开始排队了。它依然相信你。",
  ],
  duck: [
    "橡皮鸭：你把代码里的 bug 讲给它听，讲到一半自己就找到毛病了。鸭子从不居功。",
    "橡皮鸭：它审过的代码比这栋楼里任何人都多。",
  ],
  seeds: [
    "种子罐：装满随机种子。每一颗都是 42。",
    "种子罐：里面塞了张纸条：“如果你的结果非得靠某个特定种子才能跑出来，那它就不是结果。”",
  ],
  stickies: [
    "便利贴：“TODO：用正确的元数据把所有分析重跑一遍。”落款日期是去年春天。",
    "便利贴：“final_v2_REAL_final.h5ad”。下面有人补了一句：“并不”。",
    "便利贴：“我们到底用了哪种归一化方法？”下面有三个答案，用了三支不同的笔。",
  ],
  gpu: [
    "取暖器：凑近一看，原来是块 GPU。它正在训练什么模型，顺便给整栋楼供暖。",
    "取暖器：这个模型已经“快要收敛了”整整一周。",
  ],
  sky: [
    "窗户：窗外飘着云。大家都管这栋楼叫点云楼，但真正的计算服务器其实都在地下室。",
    "窗户：点云可没有什么天气。不过你还是看了一眼。",
  ],
  clog: {
    idle: "管道：一个阀门配一块压力表。标签上写着“正在求解环境”。目前还没卡住——至少暂时没有。",
    hit: [
      "管道：你的数据正好卡在这儿。标签上写着“正在求解环境”——从周二起就一直这么写着。",
      "管道：你敲了它一下。它吐出四千行依赖冲突报错，里面只有一行真正有用。",
      "管道：你删掉整个环境从零重建。数据居然通了。永远不会有人知道为什么。",
    ],
    clear: "管道：通了。别更新任何包，甚至别多看它一眼。",
  },
  noorIntro: [
    "努尔：我叫努尔，这片儿的分析归我管。这座大厅不分房间：一条分析管道，六个站点，你可以一路跟着自己的数据往下走。",
    "努尔：先去第一站。你的细胞测序深度参差不齐，眼下大家能看到的就只有深度差异。",
  ],
  /* what Noor says depends on how many stations are done */
  noor: [
    ["努尔：去第一站吧。在解决测序深度之前，你画出来的每一张图，本质上都只是测序深度图。"],
    ["努尔：深度问题解决了。顺着管道跟着你的数据往下走，挑出在细胞之间有差异的基因。"],
    ["努尔：基因挑得不错。下一站会把它们压缩到少数几条坐标轴上。带上你的方向感。"],
    ["努尔：坐标轴找好了。路上要是管道堵了，敲它两下就行。然后去给每个细胞找些近邻。"],
    ["努尔：现在每个细胞都认得自己的近邻了。制图台会把这张关系网摊成一幅图。千万别对它动真感情。"],
    ["努尔：图谱画好了。走廊尽头就是期刊俱乐部，有人正准备对着这张图大做文章呢。"],
    ["努尔：整条分析流程就到这里。接下来身份鉴定局会把这张网划分成细胞簇并命名，那边由艾达负责。",
      "努尔：顺着路往前走就是。记住：UMAP 只是图谱，不是结论。这话我会反复强调。"],
  ],
};

/* the stage's page in the notebook: its steps, and its field notes */
const GOALS = [['norm', "2-1 均衡器：消除测序深度影响"], ['hvg', "2-2 基因筛选器：保留细胞间差异基因"], ['pca', "2-3 旋转仪：找出主要坐标轴"],
  ['knn', "2-4 近邻站：将每个细胞与最近邻相连"], ['umap', "2-5 制图台：绘制两遍图谱"], ['club', "期刊俱乐部：认同或质疑"]];
const NOTES = [
  { id: 'c-one', open: true, html: "这里没有隔间。一条流程贯穿六个站点，自始至终都是同样的 174 个细胞和 207 个基因。你在这一站做出的选择，会直接传给下一站。" },
  { id: 'c-jump', open: true, html: "在任何地方按 <b>L</b> 或点击“地图”都能回到总览地图。如果某个站点缺少前置数据，托莫可以帮你代跑前面的步骤，但不是你亲手做的步骤不会给星。" },
];

/* ---------- the jam ---------- */
const STATIONS = ITEMS.filter(i => i.kind === 'station'), CLOG = ITEMS.find(i => i.id === 'clog');
/* the data sticks in the pipe once, after the Rotator, until somebody hits the pipe */
const stuck = () => G.state.rooms.pca.done && !G.state.unclog;
/* when the pipe was last hit */
let hit = -99;
/* what happens when the player uses something that only this hall has */
function use(it, api) {
  const s = G.state;
  if (it.id === 'knn' && stuck()) { G.sfx('bad'); api.say(["无数据：你的数据卡在管道里了，就在这一站前面。回去敲打管道吧。"]); return true; }
  if (it.id === 'clog') {
    hit = G.t;
    if (stuck()) {
      s.clogHits = (s.clogHits || 0) + 1; G.sfx('pop');
      if (s.clogHits >= 3) { s.unclog = true; G.save(); api.say([LINES.clog.hit[2]], () => { api.found('clog'); G.toast("管道疏通了，跟上你的数据。", 4); }); }
      else { G.save(); api.say([LINES.clog.hit[s.clogHits - 1]]); }
    } else { G.sfx('blip'); api.say([s.unclog ? LINES.clog.clear : LINES.clog.idle], () => api.found('clog')); }
    return true;
  }
  return false;
}

/* ---------- the pipeline and what rides in it ---------- */
const cap = { x: 0 };
/* where the data is waiting: over the first station that has not had it, or jammed at the valve */
function capTarget() {
  const next = STATIONS.find(i => !G.state.rooms[i.id].done);
  if (!next) return STATIONS[STATIONS.length - 1].x;
  if (next.id === 'knn' && stuck()) return CLOG.x - 13;
  return next.x;
}
function arrive(from) {
  /* the data leaves the station that has just finished with it, and rides on to the next */
  cap.x = from && from.kind === 'station' && G.state.rooms[from.id].done ? from.x : capTarget();
  /* first time in here: the bioinformatician has something to say */
  return G.state.met2 ? null : { say: LINES.noorIntro, then: () => { G.state.met2 = true; G.save(); } };
}
function tick(dt) { const d = capTarget() - cap.x; cap.x += Math.abs(d) > 1 ? Math.sign(d) * Math.min(Math.abs(d), 170 * dt) : d; }
/* over the furniture: the capsule the data rides in */
function over(cx) {
  const t = G.t, moving = Math.abs(cap.x - capTarget()) > 1, jam = stuck() && !moving;
  const x = Math.round(cap.x - cx) + (jam ? Math.round(Math.sin(t * 34)) : 0);
  if (x < -30 || x > VW + 30) return;
  R(x - 9, PIPE + 1, 18, 6, 'rgba(200,240,255,.30)'); R(x - 9, PIPE + 1, 18, 1, 'rgba(255,255,255,.45)'); R(x - 10, PIPE + 2, 1, 4, '#bfe8f4'); R(x + 9, PIPE + 2, 1, 4, '#bfe8f4');
  G.TYPES.forEach((c, i) => R(x - 7 + i * 3, PIPE + 3 + ((i + (moving ? Math.floor(t * 12) : 0)) % 2), 2, 2, c));
  const all = STATIONS.every(i => G.state.rooms[i.id].done);
  if (!moving && !all && Math.floor(t * 2) % 2 === 0) T(jam ? "卡住了" : "你的数据", x, PIPE + 10, jam ? C.coral : C.amber, { a: 'center' });
}
/* what a finished station shows on its monitor: its own step, run on the player's data */
let thumbs = {}, thumbKey = '';
function thumb(id) {
  const cl = G.cloud, key = JSON.stringify(G.state.cloud || {});
  if (key !== thumbKey) { thumbs = {}; thumbKey = key; }
  if (thumbs[id]) return thumbs[id];
  cl.build();
  const o = cl.settings(), out = [], TW = 36, TH = 20, kind = i => cl.TYPES[cl.cells[i].type].col;
  const scatter = (pts, col, flip) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    pts.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    return pts.map((q, i) => { const v = (q[1] - y0) / (y1 - y0 || 1); return [1 + Math.round((q[0] - x0) / (x1 - x0 || 1) * (TW - 2)), 1 + Math.round((flip ? 1 - v : v) * (TH - 2)), 1, 1, col(i)]; });
  };
  if (id === 'norm') {
    const pc = cl.pca(cl.normalise({ depth: true, log: true }), cl.genes.map((g, j) => j), 2, false);
    scatter(pc.S, kind, true).forEach(q => out.push(q));
  } else if (id === 'hvg') {
    const st = cl.geneStats(), on = {}; cl.pick(st, o.method, o.n, o.block).forEach(j => { on[j] = true; });
    scatter(st.map(g => [g.lm, g.ls]), i => (on[i] ? C.amber : '#3d4868'), true).forEach(q => out.push(q));
  } else if (id === 'pca') {
    const e = cl.scores();
    for (let i = 0; i < Math.min(11, e.ev.length); i++) { const h = Math.max(1, Math.round(e.ev[i] / e.ev[0] * (TH - 2))); out.push([2 + i * 3, TH - 1 - h, 2, h, i < o.dims ? C.amber : '#3d4868']); }
  } else if (id === 'knn') {
    const e = cl.scores(), pts = scatter(e.S.map(q => [q[0] + 0.6 * (q[2] || 0), q[1] + 0.6 * (q[3] || 0)]), () => '#9fb0d8', true);
    cl.web(o.k, o.dims).links.forEach((l, n) => { if (n % 6 === 0) out.push([pts[l[0]][0], pts[l[0]][1], pts[l[1]][0], pts[l[1]][1], '#2f4a80', 'line']); });
    pts.forEach(q => out.push(q));
  } else {
    const P = cl.map(o);
    scatter(cl.cells.map((c, i) => [P[2 * i], P[2 * i + 1]]), kind, false).forEach(q => out.push(q));
  }
  return (thumbs[id] = out);
}

const table = (x, w) => { R(x - w / 2, 116, w, 16, '#4a587f'); R(x - w / 2, 114, w, 3, '#6577a5'); };

/* draws one thing in the hall; returns false for the things hall.js draws itself (the way out) */
function draw(it, x, o) {
  const s = G.state, t = G.t, since = o.since;
  if (it.kind === 'station') {
    /* a monitor fed from the pipe, a name plate, and a console to stand at */
    const locked = o.locked(it), room = s.rooms[it.id], done = room.done, col = locked ? C.steel : it.col;
    R(x - 1, PIPE + 8, 3, 13, '#2c5a66');
    R(x - 21, 44, 42, 26, '#081418'); R(x - 19, 46, 38, 22, locked ? '#0c1417' : '#0e1630');
    if (done) thumb(it.id).forEach(q => { if (q[5]) G.line(x - 18 + q[0], 47 + q[1], x - 18 + q[2], 47 + q[3], q[4]); else R(x - 18 + q[0], 47 + q[1], q[2], q[3], q[4]); });
    else if (locked) T("无数据", x, 53, '#3f5560', { a: 'center' });
    else if (Math.floor(t * 2) % 2) T("就绪", x, 53, it.col, { a: 'center' });
    const label = it.code + '  ' + it.name, w = Math.ceil(G.tw(label, 'sm')) + 8;
    G.panel(x - w / 2, 73, w, 12, { border: col, fill: C.ink }); T(label, x, 74, locked ? C.steel : C.fog, { a: 'center' });
    if (it.id === 'club') {
      /* the far end: a table, two chairs, and biscuits */
      R(x - 30, 108, 10, 24, '#3a2f4a'); R(x - 30, 100, 3, 10, '#3a2f4a'); R(x + 20, 108, 10, 24, '#3a2f4a'); R(x + 27, 100, 3, 10, '#3a2f4a');
      R(x - 17, 116, 34, 16, '#4a3a2a'); R(x - 17, 114, 34, 3, '#6b5238');
      for (let i = 0; i < 4; i++) R(x - 9 + i * 5, 111, 4, 3, '#d9a35a');
    } else {
      R(x - 17, 92, 34, 40, '#081418'); R(x - 15, 94, 30, 38, locked ? '#182a30' : '#23424b'); R(x - 15, 94, 30, 2, col);
      R(x - 12, 100, 24, 8, '#081418');
      for (let i = 0; i < 5; i++) R(x - 11 + i * 5, 101, 3, 2, !locked && Math.floor(t * 3 + i + it.x) % 4 === 0 ? it.col : '#2f4f58');
      R(x - 11, 104, 22, 3, '#16262c');
      R(x + 8, 111, 3, 3, locked ? '#8a3a3a' : done ? C.mint : Math.floor(t * 2) % 2 ? it.col : C.steel);
    }
    if (done && room.by) T("托莫代跑", x, 120, C.fog, { a: 'center' });
    else if (done) G.stars(x - 13, 120, room.stars);
    return true;
  }
  switch (it.id) {
    case 'rack': {
      R(x - 14, 72, 28, 60, '#0b1a1f'); R(x - 12, 74, 24, 56, '#16262c');
      for (let r = 0; r < 8; r++) {
        R(x - 10, 77 + r * 6, 20, 4, '#0b1a1f');
        const k = Math.floor(t * (3 + r % 3) + r * 1.7) % 6;
        R(x - 9 + k * 3, 78 + r * 6, 2, 2, since('rack') < 1 ? C.coral : r % 3 ? C.mint : C.amber);
      }
      R(x - 12, 126, 24, 2, '#33707a');
      return true;
    }
    case 'noor':
      G.panel(x - 25, 52, 50, 12, { border: C.lilac, fill: C.ink });
      T("干实验室", x, 53, C.lilac, { a: 'center' });
      G.person(x, WALL - 11, NOOR, { dir: -1, t });
      R(x - 5, 100, 10, 1, C.ink); R(x - 6, 102, 2, 4, C.coral); R(x + 4, 102, 2, 4, C.coral);
      R(x - 26, 116, 52, 16, '#33444d'); R(x - 26, 114, 52, 3, '#4b626d');
      [[-23, C.mint], [9, C.cyan]].forEach((m, i) => {
        R(x + m[0], 100, 14, 11, C.ink); R(x + m[0] + 1, 101, 12, 9, '#0e1630'); R(x + m[0] + 5, 111, 4, 3, C.ink);
        for (let l = 0; l < 3; l++) R(x + m[0] + 2, 102 + l * 3, 3 + ((Math.floor(t * 2) + l * 5 + i * 3) % 7), 1, m[1]);
      });
      return true;
    case 'duck': {
      const bob = since('duck') < 1.2 ? Math.round(Math.abs(Math.sin(t * 12)) * 2) : 0;
      R(x - 14, 106, 28, 2, '#8a5a3c'); R(x - 12, 108, 2, 5, '#6b4630'); R(x + 10, 108, 2, 5, '#6b4630');
      R(x - 5, 99 - bob, 9, 7, C.amber); R(x + 1, 94 - bob, 6, 6, C.amber); R(x + 7, 97 - bob, 2, 2, C.orange); R(x + 4, 96 - bob, 1, 1, C.ink);
      R(x - 6, 101 - bob, 2, 3, '#d99a2e');
      return true;
    }
    case 'seeds': {
      const sh = since('seeds') < 1 ? Math.round(Math.sin(t * 50)) : 0, rnd = G.rng(12);
      table(x, 28);
      R(x - 7 + sh, 96, 14, 3, C.steel); R(x - 6 + sh, 99, 12, 15, 'rgba(200,230,255,.22)'); R(x - 6 + sh, 99, 1, 15, 'rgba(255,255,255,.3)');
      for (let i = 0; i < 9; i++) R(x - 4 + sh + Math.floor(rnd() * 8), 104 + Math.floor(rnd() * 9) - (since('seeds') < 1 ? Math.floor(rnd() * 3) : 0), 1, 1, C.amber);
      R(x - 5, 84, 11, 9, C.paper); T('42', x - 5, 84, C.ink);
      return true;
    }
    case 'elbow':
      R(x - 15, 66, 30, 34, C.ink); R(x - 13, 68, 26, 30, C.paper);
      [18, 11, 6, 5, 4, 3, 2, 2].forEach((h, i) => R(x - 11 + i * 3, 94 - h, 2, h, i < 4 ? C.teal : '#8a93ab'));
      R(x - 11, 94, 23, 1, C.steel);
      return true;
    case 'stickies': {
      const cols = [C.amber, C.pink, C.mint, C.cyan, C.amber, C.lilac, C.mint, C.pink, C.amber];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const k = j * 3 + i, lift = k === 4 && (since('stickies') < 1 || Math.floor(t * 0.5) % 6 === 0) ? 1 : 0;
        R(x - 14 + i * 10, 68 + j * 10 - lift, 8, 8, cols[k]); R(x - 13 + i * 10, 70 + j * 10 - lift, 5, 1, 'rgba(10,15,30,.5)'); R(x - 13 + i * 10, 72 + j * 10 - lift, 4, 1, 'rgba(10,15,30,.5)');
      }
      return true;
    }
    case 'gpu': {
      const k = Math.floor(t * 14) % 2;
      R(x - 14, 112, 28, 20, '#1b2540'); R(x - 14, 110, 28, 3, since('gpu') < 1.5 ? C.coral : '#8a3a3a');
      [-6, 6].forEach(d => { G.ring(x + d, 122, 4, C.steel); R(x + d - (k ? 3 : 0), 122 - (k ? 0 : 3), k ? 7 : 1, k ? 1 : 7, C.fog); });
      for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i * 0.33) % 1; R(x - 8 + i * 8 + Math.round(Math.sin(t * 3 + i) * 1.5), 106 - u * 14, 1, 3, 'rgba(240,101,95,' + (0.5 - u * 0.5).toFixed(2) + ')'); }
      return true;
    }
    case 'sky': {
      R(x - 28, 60, 56, 46, '#0b1a1f'); R(x - 26, 62, 52, 42, '#101c3a');
      G.disc(x + 16, 72, 4, C.paper);
      for (let i = 0; i < 3; i++) {
        const cxp = ((t * (3 + i) + i * 40) % 70) - 9, cy = 74 + i * 9;
        const x0 = x - 26 + cxp, w = 14 + i * 3;
        if (x0 > x - 27 && x0 + w < x + 26) { R(x0, cy, w, 4, 'rgba(197,208,230,.55)'); R(x0 + 3, cy - 2, w - 7, 2, 'rgba(197,208,230,.55)'); }
      }
      R(x - 1, 62, 2, 42, '#0b1a1f'); R(x - 26, 82, 52, 1, '#0b1a1f');
      return true;
    }
    case 'clog': {
      /* a drop from the pipe with a gauge and a valve. The needle shakes while the data is jammed. */
      const jam = stuck(), hitT = G.t - hit, spin = hitT < 0.5 ? Math.floor(t * 20) % 2 : 0;
      R(x - 2, PIPE + 8, 4, 62, '#143039'); R(x - 2, PIPE + 8, 1, 62, '#5aa0ae');
      G.disc(x, 78, 9, '#081418'); G.disc(x, 78, 7, C.paper);
      R(x + 2, 72, 4, 3, C.coral);
      const ang = jam ? -0.3 + Math.sin(t * 40) * 0.2 : -2.2 + Math.sin(t * 1.3) * 0.15;
      G.line(x, 78, x + Math.cos(ang) * 6, 78 + Math.sin(ang) * 6, C.ink);
      G.ring(x, 100, 6, jam ? C.coral : '#8a3a3a'); R(x - (spin ? 5 : 0), 100 - (spin ? 0 : 5), spin ? 11 : 1, spin ? 1 : 11, jam ? C.coral : '#8a3a3a'); R(x - 1, 99, 3, 3, C.ink);
      R(x - 12, 110, 24, 9, C.paper); T("环境", x, 110, C.ink, { a: 'center' });
      if (jam) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i * 0.33) % 1; R(x - 6 + i * 5, 68 - u * 12, 2, 2, 'rgba(230,240,255,' + (0.6 - u * 0.6).toFixed(2) + ')'); }
      return true;
    }
  }
  return false;
}

/* what the room itself adds: the pipeline, from where the data comes in to where it is presented */
function room(cx) {
  const a = STATIONS[0].x - 34, b = STATIONS[STATIONS.length - 1].x + 2;
  R(a - cx, PIPE, b - a, 8, '#143039'); R(a - cx, PIPE, b - a, 1, '#5aa0ae'); R(a - cx, PIPE + 7, b - a, 1, '#2c5a66'); R(a - cx, PIPE + 2, b - a, 1, 'rgba(255,255,255,.12)');
  for (let wx = a; wx < b; wx += 44) { const x = wx - cx; if (x > -4 && x < VW + 4) R(x, PIPE - 1, 2, 10, '#5aa0ae'); }
  R(a - cx - 4, 11, 6, PIPE - 3, '#143039'); R(a - cx - 4, 11, 1, PIPE - 3, '#5aa0ae');
}

G.kits = G.kits || {};
G.kits.map = { ITEMS, LINES, W, GOALS, NOTES, draw, room, over, use, tick, arrive, line: () => null,
  /* while the data sticks, the station after the valve has nothing to work on */
  locked: it => it.id === 'knn' && stuck(),
  label: it => (it.id === 'clog' && stuck() ? "敲打管道" : null),
  /* the arrow points at the valve until the pipe is clear */
  next: () => (stuck() ? 'clog' : null),
  /* green-grey, for the dry lab */
  paint: ['#0b1a1f', '#234650', '#33707a', '#1b343c', '#0b1a1f', '#13272e', '#1c3a43', '#0e1f25'] };
/* a test hook: where the capsule is */
G.scenes.corridor.dbg.capX = () => Math.round(cap.x);
})();
