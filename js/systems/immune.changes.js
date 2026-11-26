/* The immune cell system's pack for the Weigh House (stage 5): the cell types and genes of the trial, and what each station says about them.
   It is loaded with the stage, after js/systems/immune.js. js/data/trial.js generates the patients from the numbers here.
   Blood from twelve patients, before and after a treatment. Six responded. */
(function () {
'use strict';
G.systems.immune.changes = {
  /* ---- the samples (js/data/trial.js) ---- */
  /* the five cell types of every sample, and the share each has of a sample before treatment.
     short: the tag on a jar. word: the name in a sentence. */
  types: [
    { id: 'CD4T', name: "CD4 T 细胞", short: "CD4 T", word: "CD4 T 细胞", share: 0.36 },
    { id: 'CD8T', name: "CD8 T 细胞", short: "CD8 T", word: "CD8 T 细胞", share: 0.14 },
    { id: 'NK', name: "NK 细胞", short: "NK", word: "NK 细胞", share: 0.12 },
    { id: 'B', name: "B 细胞", short: "B", word: "B 细胞", share: 0.12 },
    { id: 'MONO', name: "单核细胞", short: "单核", word: "单核细胞", share: 0.26 },
  ],
  /* planted: in responders, after treatment, the cells of one slot double in number */
  grows: { type: 1, fold: 2 },
  /* planted: in the same cells, in responders after treatment, these genes rise. name, log2 level before, log2 rise.
     MKI67 marks dividing cells; HLA-DR and CD38 mark activated T cells. */
  rise: { type: 1, genes: [['MKI67', 2.4, 1.5], ['HLA-DRB1', 5.2, 0.9]] },
  /* planted: one gene of the same cells is higher in responders at both visits. That is a difference between patients, not a change. */
  stand: { gene: 'GZMK', level: 6, gap: 1.3 },
  /* planted: a gene some donors carry and others have no copy of (donors by their place in the trial: the first six responded) */
  carried: { gene: 'HLA-DRB5', donors: [2, 4, 9] },
  /* planted: in everyone, after treatment, interferon-stimulated genes rise in one slot. name, log2 rise,
     and for the first one how far donors differ in it. still: named genes of those cells that do not move. */
  wave: { type: 4,
    genes: [['ISG15', 1.05, 1.35], ['IFI6', 1.0], ['IFI44L', 0.95], ['MX1', 0.9],
      ['IFI44', 0.5], ['IFIT1', 0.47], ['IFIT2', 0.4], ['IFIT3', 0.5], ['IFITM3', 0.42], ['OAS1', 0.5], ['OAS2', 0.44], ['OAS3', 0.46],
      ['OASL', 0.4], ['MX2', 0.48], ['RSAD2', 0.5], ['ISG20', 0.4], ['STAT1', 0.45], ['IRF7', 0.48], ['XAF1', 0.5], ['EPSTI1', 0.42],
      ['LY6E', 0.5], ['SIGLEC1', 0.46], ['HERC5', 0.44], ['CMPK2', 0.48]],
    still: ["LYZ", 'S100A8', 'S100A9', "CD14", "FCN1", "VCAN", "MNDA", "AIF1", "LST1", "TYROBP", "FCER1G", "CST3", "CD74", "HLA-DRA", "HLA-DRB5", "FTL"] },

  /* ---- 5-1, the Scales: three claims about one slot after treatment ---- */
  /* cell: one such cell, in a sentence. label: the cell type as the code names it.
     kind: carried (by genotype), rise (truly higher in responders), own (one donor's). rate: the mean count
     per cell in the donors that have it, and in the others. won: what Amara says once the claim has its stamp. */
  scales: { type: 1, cell: "CD8 T 细胞", label: "CD8 T 细胞",
    claims: [
      { gene: 'HLA-DRB5', kind: 'carried', rate: [0.45, 0.004],
        won: "三名患者携带 HLA-DRB5，九名患者根本没有这个基因拷贝。其中一名携带者贡献了五倍的细胞，全压在了同一个秤盘上。" },
      { gene: 'CD38', kind: 'rise', rate: [0.3, 0.07],
        won: "这条结论成立。每一位应答者的 CD38 水平都更高，所以十二枚砝码得出的结论和散落的谷粒一致。" },
      { gene: 'FKBP5', kind: 'own', rate: [0.9, 0.12],
        won: "绝大部分 FKBP5 信号都来自同一名患者，而且这位患者贡献了五倍的细胞。样本再大，也依然只是一名患者。" },
    ],
    /* a field note on the first claim */
    geno: "只要比较的供体数量较少，受基因型决定的基因就常常会冒出来。HLA-DRB5 只存在于部分 HLA 单倍型上，因此很多人根本没有这个基因拷贝，而携带者的每个细胞都可能检出它的表达。这说明的是供体本身是谁，而不是治疗产生了什么效果。" },

  /* ---- 5-2, the Formula bench: three rounds ---- */
  /* set: which pseudobulks (mono or cd8). cells: their name on the chart. genes: what is on the bench, the first one first.
     term: the tile the question is about. want: the formula that answers. start: the tiles in the formula when the round begins.
     card: the question, in two lines of at most 20 letters. ask: what is said when the round begins. won: when it is solved.
     trapWhy: when the formula is right and the gene on the bench is not the one that answers. */
  bench: {
    note: "如果某个基因像这里的 GZMK 一样，只是在两次访视时应答者都更高，那它根本没有任何交互作用。",
    rounds: [
      { set: 'mono', cells: "单核细胞", genes: ['ISG15'], term: 'visit', want: ['donor', 'visit'], start: [],
        card: ["治疗让所有患者", "发生了什么变化？"],
        ask: ["每位患者一条连线：展示他们单核细胞在治疗前后的 ISG15 表达水平。红色代表应答者。"],
        won: "现在每位患者都与自己的基线相比，治疗带来的变化与患者原本的个体差异就此彻底分明。" },
      { set: 'cd8', cells: "CD8 T 细胞", genes: ['GZMK', 'MKI67'], term: 'vr', want: ['donor', 'visit', 'vr'], start: [],
        card: ["哪些变化只出现在", "应答者身上？"],
        ask: ["新卡片来了，这次看的是 CD8 T 细胞。公式台上有两个基因，你可以在它们之间切换。",
          "针对这个问题搭好设计公式，然后把真正回答该问题的那个基因留在台上。"],
        trapWhy: "GZMK 在治疗前就已经在应答者中更高了。这是患者之间的固有差异，而不是治疗带来的变化。",
        won: "访视（visit）表示所有患者共同的变化，这里并无变化；访视:应答（visit:response）才表示应答者在此之外多出来的变化。" },
      { set: 'cd8', cells: "CD8 T 细胞", genes: ['MKI67'], term: 'vr', want: ['donor', 'visit', 'vr'], start: ['donor', 'visit', 'response', 'vr', 'run'], unjam: true,
        card: ["让公式不再卡死，", "且不丢失有效信息。"],
        ask: ["托莫：为了保险起见，我把每一块牌块都放进去了。结果现在公式台什么都拟合不了。",
          "把没有提供新信息的牌块拿掉，把真正有用的每一块都留下来。"],
        won: "供体本身已经决定了应答状态和测序批次，所以没有丢失任何信息。留下的每一列都包含其他列无法替代的信息。" },
    ] },

  /* ---- 5-3, the Stairs: every gene of one slot, tested after against before ---- */
  stairs: { cells: 'monocytes' },

  /* ---- 5-4, the Census ---- */
  /* first: the slot the pump is on when the player arrives. steady: a slot nothing happens to, for the code tab before a reference is marked.
     seen: what Amara points out in the jars. pumped: when one pump has matched them. entered: when the ledger is right. */
  census: { first: 0, steady: 0,
    seen: "在应答者中，治疗后 CD8 T 细胞这一层变厚了，其余每一层都变薄了。",
    pumped: "只泵了一下，五层比例就全部吻合了。其余四层跟着动，只不过是因为罐子总是满的。",
    entered: "已录入。相对于数量稳定的参照细胞类型，CD8 T 细胞大约翻了一番。这就是全部情况，也是一只罐子所能告诉我们的极限。" },

  /* ---- the read-out: one sentence for the clinic ---- */
  /* slots: the five parts of the sentence, each with its tiles. t: on the tile. s: in the sentence as it is kept.
     A tile of the "do" slot says what it stands on: number (the Census; dir 1 for more cells, -1 for fewer), gene (the
     Formula bench: which pseudobulks and which gene) or stamp (a claim of the Scales). type: the slot of `types` it was measured in.
     books: what the stations found, for the board beside the sheet. */
  readout: {
    slots: [
      { id: 'who', lead: "在", opts: [{ id: 'all', t: "所有患者", s: "所有患者" }, { id: 'resp', t: "应答者", s: "应答者" }] },
      { id: 'when', opts: [{ id: 'both', t: "治疗前后", s: "治疗前后" }, { id: 'after', t: "治疗后", s: "治疗后" }] },
      { id: 'cells', opts: [{ id: 'mono', t: "单核细胞", s: "单核细胞", type: 4 }, { id: 'cd8', t: "CD8 T 细胞", s: "CD8 T 细胞", type: 1 }] },
      { id: 'do', opts: [
        { id: 'isg', t: "上调 ISG15、MX1", s: "上调了 ISG15 和 MX1", kind: 'gene', set: 'mono', gene: 'ISG15', type: 4 },
        { id: 'geno', t: "上调 HLA-DRB5", s: "上调了 HLA-DRB5", kind: 'stamp', claim: 0, type: 1 },
        { id: 'less', t: "数量减少", s: "数量减少", kind: 'number', dir: -1 },
        { id: 'more', t: "数量增加", s: "数量增加", kind: 'number', dir: 1 },
        { id: 'act', t: "上调 MKI67、CD38", s: "上调了 MKI67 和 CD38", kind: 'gene', set: 'cd8', gene: 'MKI67', type: 1 }] },
      { id: 'tie', lead: "这一变化", tail: "治疗应答。", opts: [{ id: 'cause', t: "导致", s: "导致" }, { id: 'pred', t: "预测", s: "预测" }, { id: 'with', t: "伴随", s: "伴随" }] },
    ],
    books: [
      { name: "CD38", kind: 'stamp', claim: 1 }, { name: "HLA-DRB5", kind: 'stamp', claim: 0 }, { name: "FKBP5", kind: 'stamp', claim: 2 },
      { name: "MKI67", kind: 'gene', set: 'cd8', gene: 'MKI67' }, { name: "GZMK", kind: 'gene', set: 'cd8', gene: 'GZMK' }, { name: "ISG15", kind: 'gene', set: 'mono', gene: 'ISG15' },
      { name: "CD8 T", kind: 'number', dir: 1, type: 1 }, { name: "单核", kind: 'number', dir: -1, type: 4 },
    ],
    /* what is said: at the start, when every word holds, the question Vera then puts, the two answers to it, and at the end */
    ask: ["维拉：诊所四点会打来电话。他们只要一句话：为什么这六名患者产生了治疗应答？",
      "维拉：写得有力一点。",
      "阿玛拉：要写账簿上站得住脚的话。里面的每一个字都必须经过称量，否则就删掉。"],
    push: ["维拉：“伴随”？诊所得决定给哪些患者用药，他们想知道谁会产生应答。"],
    pushAsk: "维拉：写成“预测”吧，不过换个词而已。", pushOpts: ["保留“伴随”", "写成“预测”"],
    held: "维拉：好吧，就写“伴随”。那再给我找十二位新患者来，咱们再看能不能用那个词。",
    gave: "维拉：好吧，就写“伴随”。在谁再提那个词之前，先找十二位新患者来验证再说。",
    done: "维拉：简短有力，而且谁也挑不出毛病。就按这样发给诊所吧。",
  },

  /* what the next stage of the project does, as Amara puts it when this one is finished */
  next: "探究哪些细胞在向哪些细胞传递信号",
};
})();
