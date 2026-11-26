/* The Weigh House: what the hall looks like and what its furniture says. The walking and the
   talking are in js/world/hall.js; this file holds the things that are only in here.
   An old public weigh house: brass scales, weights, and a wall of ledgers. Over every station
   hangs a small balance, which sits crooked until the station is done. */
(function () {
'use strict';
const { R, T, C, VW } = G;
const WALL = 132, W = 1100;
const AMARA = { skin: '#7a4a30', hair: '#16121c', style: 'curly', coat: '#2f5d4a', shirt: '#d8b45a', pants: '#2a2620', shoes: C.ink };
const VERA = { skin: C.skin2, hair: '#3a2f3a', style: 'long', coat: '#7a2f45', shirt: '#e8d9a8', pants: '#2b2430', shoes: C.ink };
const BRASS = C.oil, DULL = '#8a6c40', WOOD = '#6b5134', DARK = '#3a2c1e', STONE = '#8a8474', INK = '#14100c';
const RESP = C.coral, REST = '#6f8ff0';

const ITEMS = [
  { id: 'lift', kind: 'lift', x: 44, label: "出门" },
  { id: 'rules', kind: 'prop', x: 108, label: "阅读" },
  { id: 'amara', kind: 'npc', x: 176, label: "对话" },
  { id: 'scales', kind: 'station', x: 292, code: '5-1', name: "天平", col: C.oil, ay: 40 },
  { id: 'weights', kind: 'prop', x: 386, label: "提起" },
  { id: 'formula', kind: 'station', x: 480, code: '5-2', name: "公式台", col: C.cyan, need: 'scales', ay: 40 },
  { id: 'sacks', kind: 'prop', x: 572, label: "查看" },
  { id: 'dome', kind: 'prop', x: 638, label: "查看" },
  { id: 'stairs', kind: 'station', x: 728, code: '5-3', name: "阶梯", col: C.lilac, need: 'formula', ay: 40 },
  { id: 'stamps', kind: 'prop', x: 818, label: "试试" },
  { id: 'census', kind: 'station', x: 908, code: '5-4', name: "细胞普查", col: C.mint, need: 'stairs', ay: 40 },
  { id: 'readout', kind: 'station', x: 1024, code: 'VERA', name: "结论汇报台", col: C.coral, need: 'census', ay: 40, label: "提交结论" },
];

const LINES = {
  rules: [
    "本房守则：“严禁往秤盘上按大拇指——哪怕是你自己都没意识到的那根大拇指。”",
    "本房守则：“未经书面说明理由，不得擅自将离群值请出本房。”",
    "本房守则：“司秤官不接受 p 值讨价还价，请勿再来央求。”",
  ],
  weights: [
    "砝码架：一排黄铜砝码，由大到小排列。最小的那枚刻着 0.05，早已被人摸得油光锃亮。",
    "砝码架：有一个槽位空着，下面的标签写着“n”。永远有人需要一枚更大的。",
    "砝码架：你提起最重的那枚，上面刻着“先验（PRIOR）”。你趁没人看见，赶紧放了回去。",
  ],
  sacks: [
    "谷袋：装满谷物的麻袋，每位患者一袋。其中一袋比别的足足大出五倍，一副洋洋得意的样子。",
    "谷袋：一只小老鼠从大麻袋里探出头来。它一直在里面做无放回抽样。",
    "谷袋：最小的麻袋上挂着一张标签：“统计功效不足，轻拿轻放。”",
  ],
  dome: [
    "玻璃罩：罩子里供着本房基准砝码。这屋里的一切都以它为参照来称重，却从未有人称过它自己。",
    "玻璃罩：旁边摆着一张卡片：“据信恒定不变，切勿对着哈气。”",
    "玻璃罩：你还是对着它哈了口气。冥冥之中，某个实验结果又难复现了一分。",
  ],
  stamps: [
    "印章架：一排橡胶印章：“显著”“不显著”。还有一枚写着“呈显著趋势”——印面已经被锉平了。",
    "印章架：“全新发现”的印泥早已见底；“不出所料”那盒则压根没拆过封。",
    "印章架：最里面藏着一枚印章，写着“尚需扩大患者样本量”。手柄已经磨得露出了木头。",
  ],
  amaraIntro: [
    "阿玛拉：我叫阿玛拉，管着这里所有的秤。进了称重房，什么结论都得先上秤称过，才准相信。",
    "阿玛拉：你的十二位患者已经登记在册：六位应答，六位未应答。先从天平开始吧。",
  ],
  /* Amara only points the way. What each station teaches is said at the station, once. */
  amara: [
    ["阿玛拉：先去天平。只把谷物带过去就行。"],
    ["阿玛拉：旁边就是公式台。摆弄牌块时小心别夹到手。"],
    ["阿玛拉：两百个基因正排在阶梯上等着呢。标尺就在最底下的台阶旁。"],
    ["阿玛拉：靠墙那一排就是细胞普查罐。先数清楚，再下结论。"],
    ["阿玛拉：维拉正在结论汇报台等着要一句话总结。给她一句经得起推敲的话。"],
    /* what comes next depends on the project: the pack of its cell system says */
    [() => G.fmtText("阿玛拉：现在全都记入账簿了。下一阶段{0}。施工队还在为图纸吵个不停呢。", [G.sys.changes.next])],
  ],
};

/* the stage's page in the notebook: its steps, and its field notes */
const GOALS = [['scales', "5-1 天平：以供体为单位称重，而非细胞"], ['formula', "5-2 公式台：明确检验要回答的问题"], ['stairs', "5-3 阶梯：检验大量基因，并压低假阳性比例"],
  ['census', "5-4 细胞普查：找出哪些细胞类型的数量发生了变化"], ['readout', "给维拉一句能交给临床的总结"]];
const NOTES = [
  { id: 'h-one', open: true, html: "共有 12 位患者，每人都在治疗前和治疗后各采一次样：共 24 份样本，每份包含 5 种细胞类型，其中 6 位患者对治疗有应答。称重房里的所有分析都基于这批样本展开。" },
  { id: 'h-jump', open: true, html: "在任何地方按 <b>L</b> 或点击“地图”都能回到总览地图。如果某个站点缺少前置数据，托莫可以帮你代跑前面的步骤，但不是你亲手做的步骤不会给星。" },
];
/* the first time in, Amara has something to say */
const arrive = () => (G.state.met5 ? null : { say: LINES.amaraIntro, then: () => { G.state.met5 = true; G.save(); } });

const done = k => G.state.rooms[k].done;

function plate(it, x, y, locked) {
  const label = it.code + '  ' + it.name, w = Math.ceil(G.tw(label, 'sm')) + 8;
  G.panel(x - w / 2, y, w, 12, { border: locked ? C.steel : it.col, fill: C.ink }); T(label, x, y + 1, locked ? C.steel : C.fog, { a: 'center' });
}
/* how a station was left: stars, or a note that the student did it */
function marks(it, x) {
  const room = G.state.rooms[it.id];
  if (room.done && room.by) T("托莫代跑", x, 66, C.fog, { a: 'center' });
  else if (room.done) G.stars(x - 13, 66, room.stars);
}
/* a small balance hanging over a station: crooked until the station is done, then level */
function balance(x, ok, locked) {
  const c = locked ? '#5a5346' : BRASS, sway = ok || locked || G.reduced ? 0 : Math.round(Math.sin(G.t * 1.7 + x) * 1), dy = ok ? 0 : 3 + sway;
  R(x, 14, 1, 10, '#5a5346'); R(x - 1, 23, 3, 3, c);
  G.line(x - 13, 25 + dy, x + 13, 25 - dy, c);
  [[-13, dy], [13, -dy]].forEach(q => { const px = x + q[0], py = 25 + q[1]; R(px, py, 1, 9, '#5a5346'); R(px - 5, py + 9, 11, 2, c); R(px - 4, py + 11, 9, 1, DULL); });
  if (ok) { R(x - 2, 28, 5, 5, '#b0303a'); R(x - 1, 29, 3, 3, '#e2504a'); }
}
/* a brass weight: a body and a knob */
const weight = (x, y, w, h, c) => { R(x, y, w, h, c || BRASS); R(x, y, w, 1, 'rgba(255,255,255,.45)'); R(x + Math.floor(w / 2) - 1, y - 2, 2, 2, c || BRASS); R(x, y + h - 1, w, 1, DULL); };

/* draws one thing in the hall; returns false for the things hall.js draws itself (the way out) */
function draw(it, x, o) {
  const t = G.t, locked = o.locked(it), since = o.since;
  switch (it.id) {
    case 'scales': {
      /* the great balance: loose grain in the pans, and weights once the donors have been bagged */
      const ok = done('scales'), dy = locked || ok ? 0 : 4;
      plate(it, x, 52, locked); balance(x, ok, locked);
      const c = locked ? '#6f6b62' : BRASS;
      R(x - 12, 128, 24, 4, DARK); R(x - 2, 82, 4, 46, c); R(x - 1, 82, 1, 46, 'rgba(255,255,255,.3)'); G.disc(x, 81, 3, c);
      G.line(x - 30, 84 + dy, x + 30, 84 - dy, c); G.line(x - 30, 85 + dy, x + 30, 85 - dy, DULL);
      [[-30, dy, RESP], [30, -dy, REST]].forEach(q => {
        const px = x + q[0], py = 85 + q[1];
        G.line(px, py, px - 8, py + 22, '#5a5346'); G.line(px, py, px + 8, py + 22, '#5a5346');
        R(px - 11, py + 22, 23, 3, c); R(px - 9, py + 25, 19, 1, DULL);
        if (locked) return;
        if (ok) [[-8, 6], [-2, 8], [4, 5]].forEach(v => weight(px + v[0], py + 22 - v[1], 5, v[1], BRASS));
        else for (let i = 0; i < 16; i++) R(px - 8 + (i * 5) % 17, py + 20 - (i % 3) - (q[0] < 0 && i % 2 ? 2 : 0), 2, 2, i % 4 ? q[2] : C.paper);
      });
      marks(it, x);
      return true;
    }
    case 'formula': {
      /* a workbench, a slate with a formula half written, and tiles */
      const ok = done('formula');
      plate(it, x, 52, locked); balance(x, ok, locked);
      R(x - 30, 76, 60, 30, INK); R(x - 28, 78, 56, 26, locked ? '#2a2620' : '#23302b'); R(x - 28, 78, 56, 1, 'rgba(255,255,255,.15)');
      if (!locked) { T('~', x - 24, 84, C.paper, { f: 'smb' }); [[-14, 12, C.cyan], [2, 10, C.amber]].forEach((q, i) => { if (i === 0 || ok) R(x + q[0], 87, q[1], 5, q[2]); }); if (ok) T('+', x - 1, 84, C.paper); else if (Math.floor(t * 2) % 2) R(x + 2, 87, 2, 5, C.paper); }
      R(x - 34, 110, 68, 4, WOOD); R(x - 34, 114, 68, 2, DARK); R(x - 30, 116, 3, 16, DARK); R(x + 27, 116, 3, 16, DARK); R(x - 27, 122, 54, 2, DARK);
      if (!locked) [[-26, C.cyan], [-14, C.amber], [-2, C.pink], [10, C.mint], [20, C.lilac]].forEach(q => { R(x + q[0], 105, 9, 5, q[1]); R(x + q[0], 105, 9, 1, 'rgba(255,255,255,.5)'); });
      marks(it, x);
      return true;
    }
    case 'stairs': {
      /* stone steps that climb to the right, and a ruler hinged at the foot */
      const ok = done('stairs');
      plate(it, x, 52, locked); balance(x, ok, locked);
      for (let i = 0; i < 9; i++) {
        const h = 2 + Math.round(i * i * 0.62), sx = x - 32 + i * 7, lit = ok && i < 5;
        R(sx, 132 - h, 7, h, locked ? '#4a463e' : lit ? C.amber : STONE); R(sx, 132 - h, 7, 1, 'rgba(255,255,255,.35)'); R(sx + 6, 132 - h, 1, h, 'rgba(0,0,0,.25)');
      }
      if (!locked) { const lift = ok ? 14 : 5 + Math.round(Math.sin(t * 0.9) * 3); G.line(x - 33, 131, x + 30, 131 - lift, C.paper); G.line(x - 33, 130, x + 30, 130 - lift, '#b0303a'); R(x - 35, 129, 4, 4, BRASS); }
      marks(it, x);
      return true;
    }
    case 'census': {
      /* jars on a shelf, each filled in layers */
      const ok = done('census'), cols = G.TYPES;
      plate(it, x, 52, locked); balance(x, ok, locked);
      R(x - 34, 118, 68, 3, WOOD); R(x - 34, 121, 68, 2, DARK); R(x - 30, 123, 3, 9, DARK); R(x + 27, 123, 3, 9, DARK);
      [[-27, 0], [-10, 1], [7, 0], [24, 2]].forEach((q, n) => {
        const jx = x + q[0] - 6, sh = q[1] === 2 ? [10, 10, 4, 4, 8] : q[1] === 1 ? [13, 5, 5, 4, 9] : [13, 5, 5, 5, 8];
        R(jx - 1, 80, 14, 38, INK); R(jx, 81, 12, 36, '#1c2420'); R(jx + 2, 77, 8, 4, locked ? '#4a463e' : '#b9b3a2');
        if (locked) return;
        let y = 117; sh.forEach((h, k) => { y -= h; R(jx, y, 12, h, cols[k]); R(jx, y, 12, 1, 'rgba(255,255,255,.3)'); });
        R(jx + 1, 82, 2, 34, 'rgba(255,255,255,.18)');
        if (n === 3 && !ok && Math.floor(t * 2) % 2) R(jx + 3, 72, 6, 3, C.paper);
      });
      marks(it, x);
      return true;
    }
    case 'readout': {
      /* a high desk with a speaking tube to the clinic. Until the sentence is handed in, Vera is waiting. */
      const here = !locked && !done('readout');
      plate(it, x, 52, locked); balance(x, done('readout'), locked);
      R(x - 24, 100, 48, 32, INK); R(x - 23, 101, 46, 31, WOOD); R(x - 27, 97, 54, 4, '#8a6c40'); for (let i = 0; i < 4; i++) R(x - 18 + i * 12, 104, 1, 28, 'rgba(0,0,0,.25)');
      R(x + 19, 80, 3, 17, locked ? '#5a5346' : BRASS); R(x + 15, 76, 11, 6, locked ? '#5a5346' : BRASS); R(x + 17, 78, 7, 2, INK);
      if (!locked) { R(x - 16, 91, 20, 6, C.paper); for (let i = 0; i < 2; i++) R(x - 14, 93 + i * 2, done('readout') ? 16 : 9, 1, C.steel); }
      if (done('readout')) { R(x - 2, 90, 5, 5, '#b0303a'); R(x - 1, 91, 3, 3, '#e2504a'); }
      if (here) { const tap = Math.floor(t * 4) % 4 === 0 ? 1 : 0; G.person(x - 40, WALL - tap, VERA, { dir: 1, t }); }
      marks(it, x);
      return true;
    }
    case 'amara':
      G.panel(x - 18, 52, 36, 12, { border: BRASS, fill: C.ink }); T("阿玛拉", x, 53, BRASS, { a: 'center' });
      G.person(x, WALL - 11, AMARA, { dir: 1, t });
      /* a clerk's desk: a ledger lying open, and a hand balance */
      R(x - 24, 113, 48, 4, WOOD); R(x - 24, 117, 48, 2, DARK); R(x - 20, 119, 3, 13, DARK); R(x + 17, 119, 3, 13, DARK);
      R(x - 20, 109, 18, 4, C.paper); R(x - 11, 109, 1, 4, C.steel); for (let i = 0; i < 2; i++) { R(x - 18, 110 + i * 2, 6, 1, C.steel); R(x - 9, 110 + i * 2, 6, 1, C.steel); }
      R(x + 13, 100, 1, 13, BRASS); G.line(x + 7, 101, x + 19, 103, BRASS); R(x + 5, 104, 5, 1, BRASS); R(x + 17, 106, 5, 1, BRASS);
      return true;
    case 'rules': {
      const fl = since('rules') < 0.6 ? 1 : 0;
      R(x - 19, 56 - fl, 38, 34, INK); R(x - 18, 57 - fl, 36, 32, '#e6dcc0'); R(x - 18, 57 - fl, 36, 6, DULL);
      for (let i = 0; i < 6; i++) R(x - 14, 67 + i * 4 - fl, 28 - (i * 7) % 11, 1, '#6b5f4a');
      R(x - 1, 54 - fl, 2, 3, BRASS);
      return true;
    }
    case 'weights': {
      /* a stepped rack of weights; the heaviest lifts when it is poked */
      const up = since('weights') < 0.9 ? Math.round(Math.sin(Math.min(1, since('weights') / 0.9) * Math.PI) * 6) : 0;
      R(x - 26, 122, 52, 4, WOOD); R(x - 26, 126, 52, 2, DARK); R(x - 22, 128, 3, 4, DARK); R(x + 19, 128, 3, 4, DARK);
      [[-24, 12, 18], [-10, 10, 14], [2, 8, 10], [12, 6, 7], [20, 4, 4]].forEach((q, i) => { if (i === 2) { R(x + q[0], 121, q[1], 1, INK); return; } weight(x + q[0], 122 - q[2] - (i === 0 ? up : 0), q[1], q[2]); });
      return true;
    }
    case 'sacks': {
      /* a sack for each patient, and one much bigger than the rest. On the second poke a mouse looks out. */
      const n = o.pokes.sacks || 0, peek = n >= 2 && since('sacks') < 2.5;
      const sack = (sx, w, h) => { R(sx, 132 - h, w, h, '#b9a27a'); R(sx + 1, 132 - h - 2, w - 2, 2, '#b9a27a'); R(sx + Math.floor(w / 2) - 2, 132 - h - 4, 4, 3, '#8a7a5c'); R(sx, 132 - h, 2, h, 'rgba(255,255,255,.2)'); R(sx + w - 2, 132 - h, 2, h, 'rgba(0,0,0,.18)'); };
      sack(x - 28, 9, 12); sack(x - 18, 9, 13); sack(x + 12, 9, 12); sack(x + 22, 9, 11); sack(x - 7, 18, 30);
      if (peek) { R(x + 1, 96, 5, 4, '#8f8a7c'); R(x + 1, 95, 2, 2, '#8f8a7c'); R(x + 4, 95, 2, 2, '#8f8a7c'); R(x + 2, 98, 1, 1, INK); R(x + 6, 99, 3, 1, '#c9a0a0'); }
      return true;
    }
    case 'dome': {
      /* the standard: one polished weight on a plinth, under glass that fogs when it is breathed on */
      const fog = (o.pokes.dome || 0) >= 3 && since('dome') < 3;
      R(x - 12, 112, 24, 20, INK); R(x - 11, 113, 22, 19, STONE); R(x - 13, 110, 26, 3, '#a8a290');
      weight(x - 4, 100, 8, 10, BRASS);
      for (let i = 0; i < 9; i++) { const w = i < 3 ? 6 + i * 4 : 18; R(x - Math.floor(w / 2), 90 + i * 2 + (i < 3 ? 0 : 0), w, 2, fog ? 'rgba(220,230,240,.4)' : 'rgba(200,220,240,.13)'); }
      R(x - 9, 94, 1, 16, 'rgba(255,255,255,.4)'); R(x - 6, 90, 12, 1, 'rgba(255,255,255,.35)');
      return true;
    }
    case 'stamps': {
      /* a rack of stamps; the one that is tried comes down on the pad */
      const dn = since('stamps') < 0.5 ? Math.round(Math.sin(since('stamps') / 0.5 * Math.PI) * 5) : 0;
      R(x - 24, 118, 48, 3, WOOD); R(x - 24, 121, 48, 2, DARK); R(x - 20, 123, 3, 9, DARK); R(x + 17, 123, 3, 9, DARK);
      R(x - 22, 98, 44, 2, DARK); R(x - 22, 98, 2, 20, DARK); R(x + 20, 98, 2, 20, DARK);
      [[-17, C.coral], [-8, C.mint], [1, C.steel], [10, C.amber]].forEach((q, i) => { const y = 102 + (i === 3 ? dn : 0); R(x + q[0] + 1, y, 4, 7, DARK); R(x + q[0], y + 7, 6, 4, q[1]); });
      R(x + 8, 115, 10, 3, '#231a2c'); if (dn > 3) R(x + 9, 114, 8, 1, C.amber);
      return true;
    }
  }
  return false;
}

/* what the room itself adds: timber posts, and a shelf of ledgers the length of the wall */
function room(cx) {
  for (let wx = 0; wx < W; wx += 96) { const x = wx - cx; if (x > -8 && x < VW + 8) { R(x - 3, 14, 6, 92, DARK); R(x - 3, 14, 1, 92, 'rgba(255,255,255,.08)'); } }
  /* the wainscot */
  for (let x = -(cx % 16); x < VW; x += 16) R(x, 108, 1, 20, 'rgba(0,0,0,.22)');
  R(0, 118, VW, 1, 'rgba(255,255,255,.05)');
  /* ledgers: spines of five dull colours, with a gap wherever a balance hangs */
  const SP = ['#7a2f45', '#2f5d4a', '#5b4a7a', '#8a6c40', '#3d5a80'];
  R(0, 46, VW, 2, DARK);
  for (let wx = 8; wx < W - 8; wx += 4) {
    const x = wx - cx; if (x < -4 || x > VW) continue;
    if (ITEMS.some(i => (i.kind === 'station' || i.kind === 'lift') && Math.abs(i.x - wx) < 22)) continue;
    const k = Math.floor(wx / 4), h = 11 + (k * 7) % 6, lean = (k * 13) % 23 === 0;
    if ((k * 5) % 17 === 0) continue;
    R(x, 46 - h, 3, h, SP[(k * 3) % 5]); R(x, 46 - h + 2, 3, 1, lean ? C.paper : 'rgba(255,255,255,.25)');
  }
}

G.kits = G.kits || {};
G.kits.changes = G.weighhouse = { ITEMS, LINES, W, GOALS, NOTES, draw, room, arrive, line: () => null, AMARA, weight, RESP, REST,
  paint: ['#14100c', '#4a3d2c', '#8a6c40', '#33402f', '#14100c', '#1e1a14', '#3a3226', '#17130e'] };
})();
