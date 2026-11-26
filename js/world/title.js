/* Title screen. The logo is built from cells, a few of which drop out at any moment,
   and cells rain down into a count matrix that is mostly zeros. */
(function () {
'use strict';
const { R, T, C, VW, VH } = G;

const GLYPH = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};
const WORD = G.NAME.toUpperCase().replace(/[^A-Z]/g, '');
/* long names get smaller cells so the logo always fits the screen */
const PITCH = [6, 5, 4].find(p => p * (6 * WORD.length - 1) <= 312) || 4, LX = Math.round((VW - (WORD.length * 5 * PITCH + (WORD.length - 1) * PITCH)) / 2), LY = 22;
const TAGS = [
  "完全开源，欢迎在 GitHub 上 Fork。", "两大项目：血液与大脑。更多正在路上。",
  "没有细胞受伤，只是很多被裂解了。", "重磅升级：额外赠送 90% 零值！", "批次效应需另行购买。",
  "尚未经过任何同行评审（暂时）。", "UMAP 只是一张地图，不是结果。", "随单附赠双细胞，绝不加价。",
];
const COLS = 35, ROWS = 4, MX = 3, MY = 138, CW = 9, CH = 10;

let rain = [], matrix = [], rnd = G.rng(11), t0 = 0;

function hash(i, k) { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }

G.scenes.title = {
  enter() {
    t0 = G.t; rain = []; matrix = [];
    for (let i = 0; i < COLS * ROWS; i++) matrix.push({ v: rnd() < 0.16 ? 1 + Math.floor(rnd() * 3) : 0, flash: 0 });
    for (let i = 0; i < 26; i++) rain.push(newDrop(true));
    G.book.show({
      floor: "实验记录本", room: "第一天",
      goals: [{ id: 'start', text: G.kt("按空格键或点击屏幕即可开始。", "点击屏幕即可开始。") }],
      notes: [{ id: 'how', open: true, html: "沿着走廊漫步，推门走进房间，亲手体验藏在里面的每一个分析步骤。你做出的每项选择，都会从一个房间一路延续到下一个房间。" },
              { id: 'who', open: true, html: "献给喜欢在动手中学习单细胞分析的你——无论你是学生、临床医生还是博士后。无需安装，也无需下载数据。" }],
      term: null,
    });
  },
  update(dt) {
    rain.forEach(d => {
      d.y += d.v * dt;
      if (d.y > MY - 6) {
        const col = G.clamp(Math.floor((d.x - MX) / CW), 0, COLS - 1);
        const m = matrix[Math.floor(rnd() * ROWS) * COLS + col];
        m.v = Math.min(9, m.v + 1); m.flash = 1;
        Object.assign(d, newDrop(false));
      }
    });
    matrix.forEach(m => { m.flash = Math.max(0, m.flash - dt * 1.6); });
    /* counts decay back to zero now and then, so the matrix stays sparse */
    if (rnd() < dt * 9) { const m = matrix[Math.floor(rnd() * matrix.length)]; if (m.v > 0) m.v--; }
    if (G.t - t0 > 0.4 && (G.hit('a') || G.ptr.pressed)) { G.sfx('ok'); G.go('corridor', G.scenario() ? {} : { floor: 'bay' }); }
  },
  draw() {
    const bands = ['#0b1226', '#0d1630', '#101b3a', '#132045', '#16254f'];
    bands.forEach((c, i) => R(0, i * 28, VW, 28, c));
    R(0, 140, VW, 40, C.ink);

    rain.forEach(d => G.cell(d.x, d.y, d.c, d.s));

    /* the logo: every block is a cell; dropped ones show as empty sockets */
    const tick = Math.floor(G.t / 0.55);
    let n = 0;
    for (let li = 0; li < WORD.length; li++) {
      /* a Cyte name reads as two words, so it gets two colours; anything else cycles the cell-type colours */
      const g = GLYPH[WORD[li]], col = WORD.indexOf('CYTE') === 0 ? (li < 4 ? C.cyan : C.amber) : G.TYPES[li % G.TYPES.length];
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
        if (g[j][i] !== '1') continue;
        n++;
        const x = LX + li * 6 * PITCH + i * PITCH, y = LY + j * PITCH;
        const out = !G.reduced && hash(n, tick) < 0.07;
        if (out) { R(x + 1, y + 1, PITCH - 3, PITCH - 3, C.slate); }
        else { R(x + 1, y + PITCH, PITCH - 2, 1, 'rgba(0,0,0,.35)'); G.cell(x, y, col, PITCH - 1); }
      }
    }
    T("一场单细胞分析冒险", VW / 2, LY + 7 * PITCH + 5, C.fog, { a: 'center', sh: C.ink });

    /* menu */
    G.panel(102, 80, 116, 28, { border: C.fog, fill: 'rgba(8,12,26,.92)' });
    const label = G.hasProgress() ? "继续" : "开始";
    if (Math.floor(G.t * 2.5) % 2 === 0) T('>', 118, 86, C.amber, { f: 'smb' });
    T(label, 128, 86, C.white, { f: 'smb' });
    T(G.kt("按空格或点击", "点击开始"), 128, 96, C.steel);
    T(TAGS[Math.floor((G.t - t0) / 3.5) % TAGS.length], VW / 2, 114, C.mist, { a: 'center', sh: C.ink });

    /* the count matrix */
    T("计数矩阵：几乎全是零", MX + 1, MY - 11, C.steel);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const m = matrix[r * COLS + c];
      T(String(m.v), MX + c * CW, MY + r * CH, m.flash > 0 ? C.amber : m.v > 0 ? C.cyan : C.slate);
    }
  },
};

function newDrop(anywhere) {
  return {
    x: MX + Math.floor(rnd() * COLS) * CW + 1, y: anywhere ? rnd() * 130 - 10 : -8 - rnd() * 40,
    v: 14 + rnd() * 22, s: rnd() < 0.3 ? 4 : 5, c: G.TYPES[Math.floor(rnd() * G.TYPES.length)],
  };
}
})();
