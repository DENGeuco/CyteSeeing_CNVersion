/* The core facility: what the hall looks like and what its furniture says. The walking and the
   talking are in js/world/hall.js; this file holds the things that are only in here.
   It is a corridor of doors, with one analysis step behind each and Reviewer 2 at the far end.
   The player comes in by the front door at the left end, and a cleaning robot goes up and down. */
(function () {
'use strict';
const { R, T, C, VW } = G;
const WALL = 132, W = 1960;
const MIKA = { skin: C.skin2, hair: '#1b1b2a', style: 'bun', coat: '#2f9e8f', shirt: C.paper, pants: '#2c3a5e', shoes: C.ink, glasses: true };

const ITEMS = [
  { id: 'window', kind: 'prop', x: 46, label: "往外看" },
  { id: 'board', kind: 'prop', x: 104, label: "阅读" },
  { id: 'mika', kind: 'npc', x: 176, label: "对话" },
  { id: 'plant', kind: 'prop', x: 232, label: "欣赏" },
  { id: 'droplets', kind: 'door', x: 292, code: '1-1', name: "液滴舱", col: C.cyan },
  { id: 'scope', kind: 'prop', x: 360, label: "查看", fig: 'scope' },
  { id: 'freezer', kind: 'prop', x: 428, label: "打开" },
  { id: 'cliff', kind: 'door', x: 496, code: '1-2', name: "悬崖", col: C.lilac, need: 'droplets' },
  { id: 'screen', kind: 'prop', x: 556, label: "查看", fig: 'matrix' },
  { id: 'seq', kind: 'prop', x: 616, label: "查看", fig: 'flowcell' },
  { id: 'coffee', kind: 'prop', x: 680, label: "倒一杯", stick: true },
  { id: 'student', kind: 'prop', x: 748, label: "叫醒？" },
  { id: 'qc', kind: 'door', x: 820, code: '1-3', name: "质控门", col: C.amber, need: 'cliff' },
  { id: 'poster', kind: 'prop', x: 890, label: "查看", fig: 'umap' },
  { id: 'centrifuge', kind: 'prop', x: 954, label: "离心" },
  { id: 'soup', kind: 'door', x: 1024, code: '1-4', name: "滤汤厨房", col: C.mint, need: 'qc' },
  { id: 'blender', kind: 'prop', x: 1094, label: "搅拌", fig: 'smoothie' },
  { id: 'vending', kind: 'prop', x: 1162, label: "购买" },
  { id: 'doublet', kind: 'door', x: 1236, code: '1-5', name: "双细胞缉捕", col: C.pink, need: 'soup' },
  { id: 'trace', kind: 'prop', x: 1304, label: "查看", fig: 'trace' },
  { id: 'shower', kind: 'prop', x: 1370, label: "拉动" },
  { id: 'gel', kind: 'prop', x: 1436, label: "查看", fig: 'gel' },
  { id: 'printer', kind: 'prop', x: 1504, label: "打印" },
  { id: 'dogma', kind: 'prop', x: 1572, label: "阅读", fig: 'dogma' },
  { id: 'volcano', kind: 'prop', x: 1642, label: "查看", fig: 'volcano' },
  { id: 'bench', kind: 'prop', x: 1708, label: "打招呼" },
  { id: 'rev2', kind: 'prop', x: 1776, label: "敲门" },
  { id: 'extinguisher', kind: 'prop', x: 1840, label: "阅读" },
  { id: 'lift', kind: 'lift', x: 1904, label: "出门" },
  { id: 'robot', kind: 'prop', x: 420, label: "摸摸", floor: true, sfx: 'scan' },
];

const LINES = {
  window: [
    "窗户：外面。听说外面有天气这种东西。不过你还有文库要上样。",
    "窗户：天黑了。你来的时候天也是黑的。这就是科研。",
  ],
  board: [
    "公告栏：周五期刊俱乐部。本周主题：《UMAP 只是地图，不是结论》。请自带饼干。",
    "公告栏：寻物启事：遗失统计功效一份，最后一次出现是在预实验之前。有偿重谢。",
    "公告栏：是谁把 48 支离心管只标了 1 到 48 却没留对照表的？我们需要好好谈谈。",
    "公告栏：低价转让：400 只 S 码左手手套，从未凑齐过一对。",
  ],
  plant: [
    "绿植：整栋楼里唯一生长条件稳定一致的生物。",
    "绿植：严格来说它算阴性对照——从来没人浇水，但活得好好的。",
  ],
  freezer: [
    "超低温冰箱：零下 80 度。最深处有个盒子写着“切勿解冻，2014”。你悄悄关上了门。",
    "超低温冰箱：一支管子上用谁也认不出的字迹写着“重要！！”。",
    "超低温冰箱：警报器从周二就开始滴滴作响。所有人都默认“肯定已经有人报修了”。",
  ],
  coffee: [
    "咖啡机：你倒了一杯。按每日一万口做归一化，再取个对数变换。",
    "咖啡机：第二杯。这台机器的在线稳定率比计算集群还高。",
    "咖啡机：第三杯。你的手开始发抖，移液精度现在已经变成一个概率分布了。",
    "咖啡机：空了。这下真有批次效应了。",
  ],
  student: [
    "托莫：呼……再试最后一个聚类分辨率……呼……",
    "托莫：呼……可它在教程数据里明明跑得通啊……呼……",
    "托莫：呼……p 等于 0.051……不要啊……",
    "托莫：（惊醒）计算集群空出来了吗？（瞄一眼）没空。（继续睡）",
  ],
  centrifuge: [
    "离心机：配平了吗？你检查了一遍，又检查了一遍，走到门口还会回头检查第三遍。",
    "离心机：300 g，五分钟——足够让你把一路走到今天的每个人生决定都怀疑一遍。",
  ],
  vending: [
    "自动售货机：B4 货道卡住了，自从上次基金续期起就一直卡着。",
    "自动售货机：你买了一包“显著性薯片”。袋子里 95% 都是空气——不过置信度倒是高达 95%。",
    "自动售货机：暂停服务，请移步洗衣房使用那台机器。",
  ],
  shower: [
    "紧急淋浴：你拉下了拉杆。现在你身上彻底没有环境游离 RNA 了——顺带也没有干衣服了。",
    "紧急淋浴：标签上写着“每周检测”，但最后一次签字还是上个十年的事。",
  ],
  printer: [
    "打印机：卡纸。里面明明连张纸都没有——它是原则性卡纸。",
    "打印机：它只肯打一样东西——一张 2016 年的 A0 尺寸会议海报，还每次只吐一条。",
    "打印机：“青色墨粉不足。”你明明只打黑白文档，它偏要青色不可。",
  ],
  bench: [
    "博士后：正在等审稿人 2 的意见。看这架势，已经等了有阵子了。",
    "博士后：这具白骨手里攥着一封信，上面写着“小修”。",
    "博士后：你在长椅上放了一杯咖啡。它看起来颇为领情。",
  ],
  rev2: [
    "审稿人 2：无人应门。玻璃上贴着一张纸条：“你们校正批次效应了吗？”",
    "审稿人 2：第二张纸条：“作者应当引用以下十一篇文献。”——全出自同一个课题组。",
    "审稿人 2：第三张纸条：“有意思。你们在别的物种里验证过吗？”",
  ],
  extinguisher: [
    "灭火器：仅限灭火使用，不适用于火烧眉毛的问题、辛辣暴论或火药味十足的组会。",
  ],
  robot: [
    "机器人：一台名叫 PCR 的扫地机器人。它来回清扫，每跑一个循环，覆盖面积就翻一倍。",
    "机器人：PCR 撞上了你的鞋尖，滴滴两声道了个歉，随即继续扩增。",
    "机器人：不知谁在它背上贴了张标签：“无模板对照”。",
  ],
  /* one box, and then the first station: what else Mika has to say waits until she is asked */
  intro: [
    () => G.fmtText("米卡：你就是 {0} 吧。我是米卡。你的样本已经解离好了，就等你呢。1-1 室现在空着，快去给芯片上样吧。", [G.you()]),
  ],
  /* what Mika says depends on how many rooms are done, the review included */
  mika: [
    ["米卡：这片核心设施归我管。咖啡难喝，冰箱也早塞满了。",
      "米卡：1-1 室就在你右手边第一扇门。细胞可不会自己上样——我已经问过它们了。",
      "米卡：先提醒一句。你在每个房间里干的事，都会一路跟着你走完整条走廊——就像口碑一样。"],
    ["米卡：干得不错。测序仪也把你的文库测完了，全程只闹了两次脾气。",
      "米卡：下一站是“悬崖”。条形码的数量远多于真实细胞，去分清哪些才是真的吧。"],
    ["米卡：细胞识别完成了。1-3 室是质控门——不是每个识别出来的细胞都是健康的。",
      "米卡：不知谁把阈值照搬成了某篇教程里的数值。别信那些数，也别信那个人。"],
    ["米卡：过滤完了。下一站是滤汤厨房。游离的 RNA 混进了你做出来的每一个液滴。",
      "米卡：带上你在悬崖那儿留下的空液滴，它们就是这锅汤的配方。"],
    ["米卡：只剩最后一个房间了。你第一天上样时混进去的双细胞还藏在里面，去把它们揪出来吧。"],
    ["米卡：一份干干净净的矩阵。整个核心设施的流程就到这儿了，我都快有点佩服你了。",
      "米卡：审稿人 2 现在要见你。办公室在走廊最尽头，带上你的充分理由去吧。",
      "米卡：过了这关，顺着路往前就是点云楼。干实验室归努尔管，帮我带声好。"],
    ["米卡：你居然扛过了审稿。顺着路往前就是点云楼，再往后有些区域还在施工呢。",
      "米卡：如果你会写代码，也可以亲手建一栋。整座研究所都是在 GitHub 上开源的。",
      "米卡：先喝杯咖啡歇歇吧。不过千万别接那台机器的。"],
  ],
};

/* the stage's page in the notebook: its steps, and its field notes */
const GOALS = [['droplets', "1-1 液滴舱：给芯片上样"], ['cliff', "1-2 悬崖：识别细胞"], ['qc', "1-3 质控门：过滤受损细胞"],
  ['soup', "1-4 滤汤厨房：去除环境游离 RNA"], ['doublet', "1-5 双细胞缉捕：找出双细胞"], ['review', "直面审稿人 2"]];
const NOTES = [
  { id: 'walk', open: true, html: "方向键用于移动，空格键用于对话、阅读、互动和开门。走廊里大多数物件都会有回应，有的还不止一句台词呢。" },
  { id: 'plan', open: true, html: "房间会按顺序解锁，因为数据分析本身就有先后顺序。全部完成后，项目的下一阶段就会开启。" },
  { id: 'jump', open: true, html: "赶时间？在任何地方按 <b>L</b> 或点击“地图”都能回到总览地图。如果某个阶段或房间还没有数据，托莫可以帮你代跑一份，但不是你亲手做的步骤不会给星。" },
];

/* ---------- Reviewer 2 ---------- */
/* Reviewer 2's door is a thing to knock on, like any other, until every room is done. After that
   it is the way in to the review. */
const reviewOpen = () => G.STAGES.make.rooms.every(k => G.state.rooms[k].done);
function use(it) {
  if (it.id === 'rev2' && reviewOpen()) { G.sfx('door'); G.go('review', {}); return true; }
  return false;
}

/* the third time the player says hello to the postdoc, a coffee is left on the bench, and it stays there */
function line(id, n) {
  if (id === 'bench' && (n - 1) % LINES.bench.length === 2) { G.state.eggs.cup = true; G.save(); }
  return null;
}
/* the first time in, the player walks in by the front door and Mika has something to say */
const arrive = () => (G.state.met ? null : { walk: 128, say: LINES.intro, then: () => { G.state.met = true; G.save(); } });

/* ---------- the cleaning robot ---------- */
/* it keeps cleaning whatever else is going on, and turns round when it meets the player */
const ROBOT = ITEMS.find(i => i.id === 'robot'), SHOWER = ITEMS.find(i => i.id === 'shower');
const robot = { x: 420, dir: 1, wait: 0 };
/* when it last bumped into the player */
let bump = -99;
function tick(dt, hero) {
  if (robot.wait > 0) robot.wait -= dt;
  else {
    robot.x += robot.dir * 24 * dt;
    if (robot.x > 1560 || robot.x < 250) { robot.dir *= -1; robot.wait = 1.2; }
    if (Math.abs(robot.x - hero.x) < 9 && G.t - bump > 4) { bump = G.t; robot.dir *= -1; robot.wait = 0.8; G.sfx('pop'); }
  }
  ROBOT.x = robot.x;
}

const table = (x, w) => { R(x - w / 2, 116, w, 16, '#4a587f'); R(x - w / 2, 114, w, 3, '#6577a5'); };

/* draws one thing in the hall; returns false for the things hall.js draws itself (the doors, the way out) */
function draw(it, x, o) {
  const s = G.state, t = G.t, since = o.since, pokes = o.pokes;
  switch (it.id) {
    case 'window':
      R(x - 17, 64, 34, 38, '#0c1329'); R(x - 15, 66, 30, 34, '#0a1430');
      G.disc(x + 7, 75, 4, C.paper); R(x + 5, 73, 2, 2, '#d8d2bf');
      [[-11, 70], [-4, 78], [-9, 86], [2, 69], [11, 88]].forEach((p, i) => { if (Math.floor(t * 1.5 + i * 3) % 7) R(x + p[0], p[1], 1, 1, C.fog); });
      R(x - 15, 90, 12, 10, '#131c3c'); R(x - 2, 86, 9, 14, '#131c3c'); R(x + 8, 92, 7, 8, '#131c3c');
      R(x - 12, 93, 2, 2, C.amber); R(x + 1, 89, 2, 2, Math.floor(t / 3) % 2 ? C.amber : '#131c3c');
      R(x - 1, 66, 1, 34, '#0c1329'); R(x - 15, 82, 30, 1, '#0c1329');
      return true;
    case 'board':
      R(x - 18, 70, 36, 28, '#6b4630'); R(x - 16, 72, 32, 24, '#b0835a');
      R(x - 13, 75, 9, 11, C.paper); R(x - 2, 74, 8, 8, C.amber); R(x + 8, 76, 6, 12, C.paper); R(x - 3, 85, 9, 8, C.cyan);
      R(x - 9, 75, 1, 1, C.coral); R(x + 2, 74, 1, 1, C.coral); R(x + 10, 76, 1, 1, C.coral);
      return true;
    case 'mika':
      G.panel(x - 37, 52, 74, 12, { border: C.mint, fill: C.ink });
      T("核心设施", x, 53, C.mint, { a: 'center' });
      G.person(x, WALL - 11, MIKA, { dir: -1, t });
      R(x - 24, 116, 48, 16, '#6b4630'); R(x - 24, 114, 48, 3, '#8f6245');
      R(x + 8, 102, 13, 10, C.ink); R(x + 9, 103, 11, 8, Math.floor(t * 1.3) % 2 ? '#1f6d7d' : '#22808f'); R(x + 13, 112, 3, 2, C.ink);
      R(x - 19, 109, 5, 5, C.paper); R(x - 18, 108, 3, 1, C.paper);
      return true;
    case 'plant': {
      const sw = since('plant') < 1 ? Math.round(Math.sin(t * 30)) : 0;
      R(x - 5, 120, 10, 12, '#8a5a3c'); R(x - 6, 119, 12, 2, '#a06c48');
      R(x - 1 + sw, 102, 3, 18, C.green); R(x - 6 + sw, 106, 5, 6, C.green); R(x + 3 + sw, 99, 5, 8, C.green); R(x - 3 + sw, 96, 3, 7, C.mint); R(x + 5 + sw, 108, 3, 5, C.mint);
      return true;
    }
    case 'scope':
      table(x, 34);
      R(x - 7, 110, 14, 4, C.ink); R(x + 3, 94, 3, 16, C.fog); R(x - 5, 92, 10, 5, C.fog); R(x - 8, 87, 4, 6, C.fog);
      R(x - 2, 97, 3, 7, C.steel); R(x - 8, 106, 13, 2, C.steel); R(x - 2, 105, 3, 1, C.amber);
      R(x + 9, 108, 5, 6, '#c9d3e8'); R(x + 10, 109, 3, 2, C.cyan);
      return true;
    case 'freezer': {
      const open = since('freezer') < 1.2;
      R(x - 13, 82, 26, 50, '#aab6cf'); R(x - 12, 83, 24, 48, '#dfe6f3');
      R(x - 12, 106, 24, 1, '#aab6cf'); R(x + 7, 90, 2, 10, C.steel); R(x + 7, 111, 2, 10, C.steel);
      R(x - 10, 86, 19, 9, C.ink); T('-80', x - 8, 86, Math.floor(t * 2) % 2 ? C.cyan : C.coral);
      if (open) { R(x - 12, 107, 24, 24, '#0c1329'); R(x - 10, 110, 8, 5, C.paper); R(x, 112, 9, 4, C.cyan); R(x - 9, 120, 12, 5, C.lilac); R(x - 14, 104, 28, 2, 'rgba(200,230,255,.35)'); }
      return true;
    }
    case 'screen': {
      R(x - 15, 74, 30, 22, C.ink); R(x - 13, 76, 26, 18, '#0e1630'); R(x - 2, 96, 4, 3, C.ink);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
        const v = Math.sin((i * 7 + j * 13) * 12.9898) * 43758.5; const f = v - Math.floor(v);
        R(x - 12 + i * 4, 77 + j * 4, 3, 3, j === 0 ? C.cyan : f > 0.86 ? C.teal : '#16224a');
      }
      R(x - 12 + (Math.floor(t * 3) % 6) * 4, 77, 3, 15, 'rgba(246,186,76,.25)');
      return true;
    }
    case 'seq':
      table(x, 38);
      R(x - 15, 90, 30, 24, '#c9d3e8'); R(x - 14, 91, 28, 22, '#e7ecf6');
      R(x - 11, 96, 22, 8, C.ink); R(x - 10 + (Math.floor(t * 8) % 10) * 2, 98, 2, 4, [C.mint, C.cyan, C.amber, C.coral][Math.floor(t * 8) % 4]);
      R(x - 11, 107, 8, 3, '#aab6cf'); R(x + 8, 107, 2, 2, C.mint);
      return true;
    case 'coffee': {
      const empty = (pokes.coffee || 0) >= 4;
      R(x - 16, 112, 32, 20, '#4a587f'); R(x - 16, 110, 32, 3, '#6577a5');
      R(x - 8, 92, 16, 18, '#1b2340'); R(x - 6, 94, 12, 5, '#2c3a66'); R(x + 3, 95, 2, 2, empty ? C.coral : C.mint);
      R(x - 3, 104, 6, 6, C.paper); R(x + 3, 105, 2, 3, C.paper);
      if (!empty) { const k = Math.floor(t * 3) % 3; R(x - 2 + k, 100 - k, 1, 2, 'rgba(255,255,255,.5)'); R(x + 1 - k, 98 - k, 1, 2, 'rgba(255,255,255,.35)'); }
      if (since('coffee') < 0.8) R(x - 1, 99, 2, 5, '#5a3a22');
      return true;
    }
    case 'student': {
      const awake = since('student') < 1.4 && (pokes.student || 0) % 4 === 0;
      R(x - 22, 116, 44, 16, '#6b4630'); R(x - 22, 114, 44, 3, '#8f6245');
      R(x + 2, 104, 14, 9, C.ink); R(x + 3, 105, 12, 7, '#22808f'); R(x, 113, 18, 1, C.steel);
      /* slumped over the desk */
      R(x - 17, 106, 12, 8, '#5b6ea8');
      if (awake) { R(x - 14, 98, 7, 7, C.skin3); R(x - 14, 97, 7, 2, '#20182a'); R(x - 9, 101, 1, 1, C.ink); T('!', x - 12, 86, C.amber, { f: 'smb' }); }
      else {
        R(x - 9, 108, 7, 6, C.skin3); R(x - 9, 107, 7, 2, '#20182a'); R(x - 10, 108, 1, 4, '#20182a');
        for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i * 0.33) % 1; T("Z", x - 6 + k * 12, 100 - k * 20, 'rgba(197,208,230,' + (1 - k).toFixed(2) + ')'); }
      }
      R(x - 21, 109, 4, 5, C.paper);
      return true;
    }
    case 'poster': {
      R(x - 15, 66, 30, 38, C.ink); R(x - 14, 67, 28, 36, C.paper);
      const rnd = G.rng(5);
      [[x - 7, 78, C.teal], [x + 5, 76, C.violet], [x - 2, 90, C.orange], [x + 7, 91, C.green]].forEach(p => {
        for (let i = 0; i < 14; i++) R(p[0] + (rnd() - .5) * 9, p[1] + (rnd() - .5) * 8, 1, 1, p[2]);
      });
      R(x - 11, 70, 16, 2, C.steel);
      return true;
    }
    case 'centrifuge': {
      const on = since('centrifuge') < 3, sh = on ? Math.round(Math.sin(t * 70)) : 0;
      table(x, 34);
      R(x - 13 + sh, 98, 26, 16, '#c9d3e8'); R(x - 13 + sh, 96, 26, 3, '#aab6cf');
      R(x - 10 + sh, 103, 9, 6, C.ink); R(x - 9 + sh, 104, on ? 7 : 2, 4, on ? C.mint : C.steel);
      R(x + 4 + sh, 103, 3, 3, on ? C.coral : C.steel); R(x + 8 + sh, 103, 3, 3, C.steel);
      return true;
    }
    case 'blender': {
      const on = since('blender') < 1.2, sh = on ? Math.round(Math.sin(t * 60)) : 0;
      R(x - 19, 112, 38, 20, '#4a587f'); R(x - 19, 110, 38, 3, '#6577a5');
      R(x - 6 + sh, 104, 10, 6, C.slate); R(x - 5 + sh, 89, 8, 15, 'rgba(200,230,255,.3)'); R(x - 4 + sh, 95, 6, 9, on && Math.floor(t * 20) % 2 ? '#96708a' : '#7a566c'); R(x - 6 + sh, 87, 10, 2, C.fog);
      R(x + 6, 106, 11, 4, C.fog); G.cell(x + 7, 101, C.cyan, 5); G.cell(x + 11, 100, C.amber, 5); G.cell(x + 9, 97, C.pink, 5);
      return true;
    }
    case 'vending': {
      const drop = since('vending');
      R(x - 15, 76, 30, 56, '#1c2a52'); R(x - 14, 77, 28, 54, '#283a6b');
      R(x - 11, 81, 17, 32, '#0c1329');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (!(i === 1 && j === 1)) R(x - 9 + i * 5, 84 + j * 7, 4, 4, G.TYPES[(i + j * 2) % 5]);
      R(x - 9 + 5, 84 + 7 + 2, 4, 4, C.coral);
      R(x + 8, 83, 5, 12, C.ink); R(x + 9, 84, 3, 2, Math.floor(t * 2) % 2 ? C.coral : '#5c2826');
      R(x - 10, 118, 20, 7, C.ink);
      if (drop < 0.7) R(x - 4, 112 + drop * 12, 5, 4, C.amber); else if (drop < 4) R(x - 4, 120, 5, 4, C.amber);
      return true;
    }
    case 'trace': {
      table(x, 36);
      R(x - 14, 102, 28, 12, '#dfe6f3'); R(x - 11, 106, 10, 3, '#aab6cf'); R(x + 6, 106, 3, 3, C.mint);
      R(x - 13, 82, 26, 17, C.ink); R(x - 12, 83, 24, 15, '#0e1630'); R(x - 2, 99, 4, 3, C.ink);
      for (let i = 0; i < 22; i++) { const u = i / 21, y = 95 - Math.round(8 * Math.exp(-Math.pow((u - 0.55) / 0.18, 2)) + (i === 1 ? 9 : 0) + (i === 20 ? 7 : 0)); R(x - 11 + i, y, 1, 1, C.mint); }
      return true;
    }
    case 'shower':
      R(x - 1, 14, 2, 32, C.steel); R(x - 8, 46, 16, 4, C.amber); R(x - 6, 50, 12, 1, '#b98a2c');
      R(x + 10, 48, 1, 20, C.steel); R(x + 7, 68, 7, 4, C.amber);
      R(x - 27, 60, 12, 14, C.green); R(x - 23, 63, 4, 2, C.white); R(x - 22, 66, 2, 6, C.white);
      R(x - 9, WALL + 12, 18, 2, '#0c1329');
      return true;
    case 'gel':
      R(x - 14, 66, 28, 34, C.ink); R(x - 12, 68, 24, 30, '#1a1430');
      [[-10, [72, 76, 80, 85, 91]], [-5, [79]], [0, [79, 88]], [5, [78]]].forEach(l => l[1].forEach(y => R(x + l[0], y, 4, 1, '#ffb37c')));
      for (let y = 73; y < 95; y++) R(x + 9, y, 3, 1, 'rgba(255,179,124,.28)');
      return true;
    case 'printer': {
      const out = Math.min(6, since('printer') * 6);
      table(x, 36);
      R(x - 14, 100, 28, 14, '#dfe6f3'); R(x - 14, 100, 28, 3, '#aab6cf'); R(x - 10, 106, 20, 2, C.ink);
      R(x - 8, 94, 16, 6, C.paper);
      if (since('printer') < 6) R(x - 8, 108, 16, out, C.paper);
      R(x + 9, 103, 2, 2, Math.floor(t * 4) % 2 ? C.coral : '#5c2826');
      return true;
    }
    case 'dogma':
      R(x - 21, 64, 42, 32, '#9aa6c2'); R(x - 19, 66, 38, 28, '#eef1f6'); R(x - 21, 96, 42, 2, C.steel);
      R(x - 16, 70, 8, 4, '#1b2340'); R(x - 4, 70, 8, 4, '#1b2340'); R(x + 8, 70, 9, 4, '#1b2340');
      R(x - 8, 72, 4, 1, '#d2453f'); R(x + 4, 72, 4, 1, '#d2453f'); R(x + 12, 75, 1, 8, '#d2453f');
      R(x + 6, 84, 10, 4, '#1b2340'); R(x - 8, 84, 10, 4, '#1b2340'); R(x + 2, 86, 4, 1, '#d2453f'); R(x - 13, 76, 1, 10, '#d2453f'); R(x - 13, 86, 5, 1, '#d2453f');
      R(x - 15, 97, 4, 2, '#d2453f'); R(x - 9, 97, 4, 2, '#1b2340');
      return true;
    case 'volcano': {
      R(x - 15, 66, 30, 34, C.ink); R(x - 13, 68, 26, 30, C.paper);
      const rnd = G.rng(8);
      for (let i = 0; i < 46; i++) { const u = (rnd() + rnd() - 1) * 11, h = Math.min(24, Math.abs(u) * (1 + rnd() * 1.6)); R(x + u, 95 - h, 1, 1, Math.abs(u) > 5 && h > 9 ? (u > 0 ? C.coral : C.teal) : '#8a93ab'); }
      return true;
    }
    case 'bench': {
      const bone = C.paper;
      R(x - 19, 121, 38, 3, '#8a5a3c'); R(x - 17, 124, 2, 8, '#6b4630'); R(x + 15, 124, 2, 8, '#6b4630');
      R(x - 3, 100, 7, 6, bone); R(x - 2, 106, 5, 2, bone); R(x - 2, 102, 2, 2, C.ink); R(x + 1, 102, 2, 2, C.ink); R(x, 105, 1, 1, C.ink);
      R(x, 108, 1, 11, bone); for (let r = 0; r < 4; r++) R(x - 3, 110 + r * 2, 7, 1, bone);
      R(x - 5, 110, 1, 8, bone); R(x + 5, 110, 1, 6, bone); R(x + 5, 116, 5, 1, bone);
      R(x - 3, 119, 7, 2, bone); R(x - 4, 121, 1, 11, bone); R(x + 3, 121, 1, 11, bone); R(x - 6, 131, 3, 1, bone); R(x + 3, 131, 3, 1, bone);
      R(x + 8, 108, 12, 9, bone); R(x + 10, 110, 8, 1, C.steel); R(x + 10, 113, 6, 1, C.steel);
      G.line(x - 3, 100, x - 13, 90, 'rgba(255,255,255,.18)'); G.line(x - 8, 100, x - 13, 90, 'rgba(255,255,255,.18)'); G.line(x - 9, 97, x - 5, 99, 'rgba(255,255,255,.18)');
      if (s.eggs.cup) { R(x - 14, 116, 5, 5, C.paper); R(x - 9, 117, 2, 3, C.paper); R(x - 13, 113 - (Math.floor(t * 3) % 2), 1, 2, 'rgba(255,255,255,.4)'); }
      return true;
    }
    case 'rev2': {
      const knock = since('rev2') < 0.5;
      R(x - 17, 78, 34, 54, '#0c1329'); R(x - 15, 80, 30, 52, '#1a1426');
      R(x - 10, 86, 20, 22, knock ? '#3a2f4d' : '#2a2238');
      const sway = Math.round(Math.sin(t * 0.7) * 2);
      R(x - 3 + sway, 91, 6, 6, '#110d1a'); R(x - 6 + sway, 97, 12, 11, '#110d1a');
      if (knock) { R(x - 2 + sway, 93, 1, 1, C.coral); R(x + 1 + sway, 93, 1, 1, C.coral); }
      R(x + 9, 112, 2, 5, C.steel);
      R(x - 13, 130, 26, 2, reviewOpen() ? C.coral : Math.floor(t * 5) % 7 ? '#5a1f2a' : '#a8323f');
      if (s.rooms.review.done) G.stars(x - 13, 49, s.rooms.review.stars);
      for (let i = 0; i < Math.min(3, pokes.rev2 || 0); i++) R(x - 12 + i * 5, 110 + i * 3, 5, 6, C.paper);
      G.panel(x - 34, 60, 68, 12, { border: C.coral, fill: C.ink });
      T("审稿人 2", x, 61, C.coral, { a: 'center' });
      return true;
    }
    case 'extinguisher':
      R(x - 5, 92, 11, 30, '#0c1329'); R(x - 3, 100, 7, 19, C.coral); R(x - 3, 100, 2, 19, '#ff8f89'); R(x - 1, 96, 3, 4, C.ink); R(x + 2, 97, 4, 1, C.ink); R(x + 5, 97, 1, 8, C.ink);
      R(x - 3, 107, 7, 4, C.paper);
      return true;
  }
  return false;
}

/* what the room itself adds to its walls: the way in, at the far left */
function room(cx) {
  const ex = 6 - cx;
  if (ex > -30) { R(ex - 6, 70, 22, 62, '#0c1329'); R(ex - 4, 72, 18, 60, '#1a3a52'); R(ex + 4, 72, 1, 60, '#0c1329'); T("进入", ex - 1, 61, C.mint); }
}
/* things in front of the player: the shower's water and the robot */
function fore(cx, o) {
  const t = G.t, since = o.since, sh = SHOWER.x - cx;
  if (since('shower') < 2.2 && sh > -30 && sh < VW + 30) {
    for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) R(sh - 6 + i * 2, 51 + ((t * 190 + i * 37 + k * 19) % 92), 1, 5, 'rgba(140,210,255,.75)');
    R(sh - 12, WALL + 13, 24, 2, 'rgba(140,210,255,.5)');
  }
  const x = Math.round(robot.x - cx), petted = since('robot') < 1;
  if (x > -20 && x < VW + 20) {
    const y = 166 + (petted ? -Math.abs(Math.round(Math.sin(t * 16) * 3)) : 0);
    R(x - 7, y + 4, 14, 1, 'rgba(0,0,0,.35)');
    R(x - 6, y, 12, 4, '#c9d3e8'); R(x - 4, y - 2, 8, 2, C.fog); R(x - 7, y + 2, 14, 2, '#51648f');
    R(x + (robot.dir > 0 ? 3 : -5), y - 1, 2, 1, Math.floor(t * 4) % 2 ? C.cyan : C.teal);
    if (petted) T('<3', x - 5, y - 13, C.pink);
    else if (robot.wait > 0 && G.t - bump < 1) T('!', x - 1, y - 12, C.amber, { f: 'smb' });
  }
}

G.kits = G.kits || {};
G.kits.make = { ITEMS, LINES, W, GOALS, NOTES, draw, room, fore, line, use, tick, arrive,
  /* the player comes in from the map by the front door, not by the way out at the far end */
  entry: 30,
  /* Reviewer 2's door says so when it is open, and it shows on the strip map */
  label: it => (it.id === 'rev2' && reviewOpen() ? "直面审稿" : null),
  mark: it => (it.id === 'rev2' ? (reviewOpen() ? C.coral : '#5a1f2a') : null),
  /* where the arrow points once the rooms are done: at Reviewer 2, and after the review at the way out */
  next: () => (!reviewOpen() ? null : G.state.rooms.review.done ? 'lift' : 'rev2'),
  /* one of the ceiling lamps has been flickering since 2022 */
  dark: n => n === 7 && (Math.floor(G.t * 11) % 9 === 0 || Math.floor(G.t * 3) % 13 === 0),
  /* blue, for the wet lab */
  paint: ['#0c1329', '#27385f', '#3a5187', '#1e2b4c', '#0c1329', '#161f3d', '#222e57', '#111833'] };
})();
