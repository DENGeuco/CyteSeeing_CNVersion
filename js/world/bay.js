/* The arrivals bay: where a project begins. Samples come in here as parcels, and each parcel is
   a project (js/scenarios.js). The player reads the labels and takes one. The other stays on the
   pallet, and can be taken up later: each project keeps its own progress.
   The bay is a hall like any other (js/world/hall.js), with a kit of its own. */
(function () {
'use strict';
const { R, T, C, VW } = G;
const WALL = 132, W = 560;
const VERA = { skin: C.skin2, hair: '#3a2f3a', style: 'long', coat: '#7a2f45', shirt: '#e8d9a8', pants: '#2b2430', shoes: C.ink };

const ITEMS = [
  { id: 'lift', kind: 'lift', x: 44, label: "出门" },
  /* nobody is asked for a name: the printer is there for whoever wants one on their badge */
  { id: 'badge', kind: 'badge', x: 86, label: "打印工牌" },
  { id: 'vera', kind: 'npc', x: 132, label: "对话" },
  { id: 'response', kind: 'parcel', x: 226, label: "查看标签" },
  { id: 'cortex', kind: 'parcel', x: 300, label: "查看标签" },
  { id: 'crates', kind: 'prop', x: 384, label: "查看" },
  { id: 'dryice', kind: 'prop', x: 448, label: "触碰" },
  { id: 'slip', kind: 'prop', x: 512, label: "阅读" },
];
const LINES = {
  /* one box, and then the parcels: the first thing to do comes before anything else is said */
  veraIntro: [
    () => G.fmtText("维拉：{0}？很好。我是维拉，这个课题组的负责人。今天刚到了两个包裹，看看标签，挑一个拿走吧。", [G.you()]),
  ],
  crates: [
    "货箱：更多冻存组织样本——肺、肠道，还有一份肿瘤。送货单上写着很快就会拆箱。",
    "货箱：其中一个箱子上贴着“加急”标签。它在这儿放的时间最长。",
    "货箱：一个完全没贴标签的箱子。每个人都坚信它一定是别人的。",
  ],
  dryice: [
    "干冰：正静静地冒着白烟。你像所有人一样把手凑了过去——仅此一次。",
    "干冰：零下七十八度。包裹状态完好，就是快递员心里有点发怵。",
  ],
};
/* what Vera says when asked: it depends on whether a project has been taken */
const vera = () => {
  const sc = G.scenario();
  return [sc ? G.fmtText("维拉：你选了{0}项目。另一个包裹还留在托盘上，随时想拿都行——两个项目的进度都会各自保留。", [sc.parcel.toLowerCase()])
    : "维拉：两个包裹，两个项目。看看标签，拿走你想做的那个吧。"];
};

function take(id, api) {
  const sc = G.SCENARIOS[id];
  G.load(['systems/' + sc.system + '.js']).then(() => {
    G.setScenario(id); G.state.floor = 'bay'; G.save(); G.sfx('star');
    api.refresh();
    api.say(sc.brief, () => G.go('campus', { from: 'bay' }));
  }, () => G.toast("加载失败。请检查网络连接后重试。", 5));
}
/* what happens when the player uses something that only this hall has */
function use(it, api) {
  if (it.kind === 'parcel') {
    const sc = G.SCENARIOS[it.id];
    G.sfx('blip');
    if (G.profile.scenario === it.id) { api.say([G.fmtText("标签：{0} 这个项目归你了。{1}", [sc.label, G.finished(it.id) ? "已完成评审。" : ''])], null); return true; }
    G.track('parcel_read', { parcel: it.id });
    api.ask(G.fmtText("标签：{0}", [sc.label]), ["放回原处", "接下这个项目"], k => { if (k === 1) take(it.id, api); }, 1);
    return true;
  }
  if (it.id === 'vera') { api.say(vera()); return true; }
  if (it.id === 'badge') { G.sfx('blip'); G.go('start', {}); return true; }
  if (it.id === 'slip') {
    G.sfx('blip');
    /* the sheet, where a request is counted; where nothing is counted, the way to GitHub */
    if (!api.sheet(close => G.requests.sheet('arrivals', close), () => api.found('slip'))) {
      api.ask("需求单：缺少某种组织或某类项目？在 GitHub 上提一下，它就会加入开发队列。", ["暂不", "打开 GitHub"], k => {
        if (k === 1) G.requests.github();
        api.found('slip');
      }, 1);
    }
    return true;
  }
  return false;
}

function parcel(it, x, mine, t) {
  const sc = G.SCENARIOS[it.id];
  /* a pallet, a foam box with a coloured band, and a breath of cold air */
  R(x - 22, 127, 44, 5, '#8a6c40'); for (let i = 0; i < 4; i++) R(x - 20 + i * 12, 129, 4, 3, '#5a4028');
  R(x - 18, 100, 36, 27, '#16101c'); R(x - 17, 101, 34, 26, '#e6dfcc'); R(x - 17, 110, 34, 5, sc.col);
  if (mine) { R(x - 19, 92, 38, 4, '#c9c2b0'); R(x - 15, 97, 30, 4, '#0c1016'); }
  else { R(x - 19, 97, 38, 5, '#f4efe0'); R(x - 19, 101, 38, 1, '#c9c2b0'); }
  R(x - 12, 117, 24, 8, C.paper); T(sc.parcel, x, 117, C.ink, { a: 'center' });
  /* a project that has been through its review wears a ribbon */
  if (G.finished(it.id)) { R(x + 9, 103, 3, 9, C.coral); R(x + 14, 103, 3, 9, C.coral); G.disc(x + 13, 102, 5, C.coral); G.disc(x + 13, 102, 3, C.amber); R(x + 12, 101, 3, 3, C.paper); }
  if (!G.reduced) for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; R(x - 12 + i * 11, 98 - Math.round(u * 12), 2, 1, 'rgba(220,240,255,' + (0.5 - u * 0.5).toFixed(2) + ')'); }
  const plate = mine ? "你的项目" : sc.parcel, w = Math.ceil(G.tw(plate, 'sm')) + 8;
  G.panel(x - w / 2, 72, w, 12, { border: mine ? C.mint : sc.col, fill: C.ink }); T(plate, x, 73, mine ? C.mint : C.fog, { a: 'center' });
}
function draw(it, x, o) {
  const t = G.t, since = o.since;
  switch (it.id) {
    case 'vera':
      G.panel(x - 16, 52, 32, 12, { border: C.oil, fill: C.ink }); T("维拉", x, 53, C.oil, { a: 'center' });
      G.person(x, WALL - 1, VERA, { dir: 1, t });
      /* a clipboard, and a pallet truck she is not going to move herself */
      R(x + 14, 122, 22, 3, '#c0504a'); R(x + 33, 106, 2, 18, '#c0504a'); R(x + 30, 104, 8, 3, C.ink); G.disc(x + 17, 128, 3, C.ink); G.disc(x + 31, 128, 3, C.ink);
      return true;
    case 'badge': {
      /* a printer on the wall, with the badge it last made hanging from its slot: the name on it is the player's */
      const name = G.you(), w = Math.max(30, Math.ceil(G.tw(name, 'sm')) + 8);
      R(x - 11, 84, 22, 20, '#16101c'); R(x - 10, 85, 20, 18, '#4a525e'); R(x - 10, 85, 20, 1, 'rgba(255,255,255,.3)'); R(x - 7, 88, 9, 5, '#0c1016'); R(x - 6, 89, 5, 1, C.mint);
      R(x + 5, 88, 2, 2, Math.floor(t * 2) % 2 ? C.amber : '#6b5a2a'); R(x - 7, 99, 14, 2, '#0c1016');
      R(x - 1, 101, 2, 4, '#8f8a7c');
      R(x - w / 2, 105, w, 16, '#16101c'); R(x - w / 2 + 1, 106, w - 2, 14, C.paper); R(x - w / 2 + 1, 106, w - 2, 4, C.teal);
      T(name, x, 111, C.ink, { a: 'center' });
      return true;
    }
    case 'response': case 'cortex': parcel(it, x, G.profile.scenario === it.id, t); return true;
    case 'crates': {
      const sh = since('crates') < 0.6 ? Math.round(Math.sin(t * 40)) : 0;
      [[-22, 104, 22, 28], [2, 110, 24, 22], [-10, 84, 22, 20]].forEach((q, i) => {
        R(x + q[0] + (i === 2 ? sh : 0), q[1], q[2], q[3], '#16101c'); R(x + q[0] + 1 + (i === 2 ? sh : 0), q[1] + 1, q[2] - 2, q[3] - 2, '#5f6f80');
        R(x + q[0] + 1 + (i === 2 ? sh : 0), q[1] + 1, q[2] - 2, 3, 'rgba(255,255,255,.35)'); R(x + q[0] + 5 + (i === 2 ? sh : 0), q[1] + 8, 9, 6, C.paper); T('?', x + q[0] + 7 + (i === 2 ? sh : 0), q[1] + 7, C.ink);
      });
      for (let i = 0; i < 9; i++) R(x - 24 + i * 6, 96, 3, 2, i % 2 ? C.ink : C.amber);
      return true;
    }
    case 'dryice': {
      const puff = since('dryice') < 1.5 ? 2 : 1;
      R(x - 14, 112, 28, 20, '#16101c'); R(x - 13, 113, 26, 19, '#3f8fb5'); R(x - 13, 113, 26, 3, '#7fc4e0'); R(x - 8, 120, 16, 7, C.paper); T("干冰", x, 120, C.ink, { a: 'center' });
      if (!G.reduced) for (let i = 0; i < 5 * puff; i++) { const u = (t * 0.35 + i / (5 * puff)) % 1; R(x - 12 + (i * 7) % 24, 112 - Math.round(u * 22), 3, 2, 'rgba(220,240,255,' + (0.55 - u * 0.55).toFixed(2) + ')'); }
      return true;
    }
    case 'slip': {
      const fl = since('slip') < 0.6 ? 1 : 0;
      R(x - 12, 62 - fl, 24, 32, '#3a2a1c'); R(x - 10, 66 - fl, 20, 26, C.paper); R(x - 4, 60 - fl, 8, 5, '#8f8a7c');
      for (let i = 0; i < 4; i++) R(x - 7, 70 + i * 5 - fl, 14 - (i * 3) % 5, 1, C.steel);
      R(x + 14, 70, 1, 14, C.ink); R(x + 13, 84, 3, 5, C.amber);
      T("需求", x, 96, C.steel, { a: 'center' });
      return true;
    }
  }
  return false;
}
/* the room: a rolled-up shutter with daylight under it, and hazard stripes on the floor */
function room(cx) {
  const sx = 44 - cx;
  if (sx > -60 && sx < VW + 60) for (let i = 0; i < 6; i++) R(sx - 30, 20 + i * 5, 60, 3, i % 2 ? '#59616e' : '#4a525e');
  for (let wx = 180; wx < 340; wx += 12) { const x = wx - cx; if (x > -12 && x < VW) R(x, 133, 6, 2, C.amber); }
}
function book(found, total) {
  const sc = G.scenario();
  G.book.show({
    floor: "到达大厅", room: "选择项目", file: 'js/scenarios.js', fileText: "添加一个项目", fileTail: "，亲自参与。",
    aim: sc ? G.fmtText("你的项目：{0}{1}", [sc.title.charAt(0), sc.title.slice(1).toLowerCase()]) : "查看两个包裹上的标签，选一个带走。",
    goals: [{ id: 'pick', text: "挑选一个包裹：它将决定后续需要哪些分析步骤" }, { id: 'e', text: G.fmtText("四处逛逛：已发现 {0} / {1} 处彩蛋", [found, total]) }],
    notes: [
      { id: 'y-why', open: true, html: "没人会把所有分析流程从头到尾全跑一遍。该做什么，取决于你的科学问题和手头拥有的样本。因此项目先行，由它来决定接下来要走哪些阶段。" },
      { id: 'y-same', open: true, html: "每个项目的起点都一样，因为数据的生成方式如出一辙：细胞进入液滴，液滴变成表达计数，计数绘成细胞图谱。再往后该走哪条路，就要看你的科学问题了。" },
      { id: 'y-two', open: true, html: G.fmtText("目前共有两个项目：一个研究血液中的免疫细胞，另一个研究发育中的大脑。如果想提议其他组织或其他类型的项目，欢迎<a href=\"{0}/issues/new\" target=\"_blank\" rel=\"noopener\">在 GitHub 上提交 Issue</a>。", [G.REPO]) },
    ],
    term: null,
  });
  G.book.goal('pick', sc ? true : null); G.book.goal('e', found === total ? true : null);
}

G.kits = G.kits || {};
G.kits.bay = { ITEMS, LINES, W, draw, room, use, book, line: () => null,
  /* the first time in, the player walks in from the left, past the badge printer, and Vera has something to say */
  arrive: () => (G.profile.metVera ? null : { walk: 110, say: LINES.veraIntro, then: () => { G.profile.metVera = true; G.save(); G.track('arrivals_briefed'); } }),
  /* where the arrow points: at a parcel until one is taken, then at the way out */
  next: () => (G.scenario() ? 'lift' : 'response'),
  paint: ['#0c1016', '#3a4250', '#59616e', '#2a303a', '#0c1016', '#1a1e26', '#2a303a', '#141820'] };
})();
