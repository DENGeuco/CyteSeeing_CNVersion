/* The brain cell system's pack for the Marshalling Yard (stage 5 of the cortex project): the cells of the line, their genes, and what each station says about them.
   It is loaded with the stage, after js/systems/brain.js. js/data/line.js generates the cells from the numbers here.
   Developing cortex at three ages. Radial glia are the stem cells. They give rise to intermediate progenitors, which give rise
   to excitatory neurons, which then mature. Radial glia also give rise to oligodendrocyte precursors. Interneurons are born
   in the ganglionic eminences, outside the cortex, and migrate in. */
(function () {
'use strict';
G.systems.brain.order = {
  /* ---- the cells (js/data/line.js) ---- */
  /* The six states, each with a fixed job in the data module, by position: the first four are the line, in order, and
     `span` is the stretch of the hidden process each one covers. The fifth is a spur off the first. The sixth is apart.
     name: on a plate. short: a tag on the map. word: in a sentence. */
  states: [
    { id: 'RG', name: "放射状胶质细胞", short: "放射状胶质细胞", word: "放射状胶质细胞", span: [0, 0.3] },
    { id: 'IPC', name: "祖细胞", short: "祖细胞", word: "中间祖细胞", span: [0.3, 0.45] },
    { id: 'NEW', name: "新生神经元", short: "新生", word: "新生神经元", span: [0.45, 0.7] },
    { id: 'MAT', name: "成熟中神经元", short: "成熟中", word: "成熟中神经元", span: [0.7, 1] },
    { id: 'OPC', name: "OPC", short: "OPC", word: "少突胶质前体细胞" },
    { id: 'INH', name: "中间神经元", short: "中间神经元", word: "中间神经元" },
  ],
  /* the three samples, youngest first. age: on the label of a train. mix: the share of a sample's line cells in each of
     the four states. Older tissue has had longer to make neurons. spur, apart: how many cells of the last two states. */
  samples: [
    { age: "14 周", n: 110, mix: [0.5, 0.16, 0.21, 0.13], spur: 10, apart: 10 },
    { age: "17 周", n: 110, mix: [0.37, 0.14, 0.23, 0.26], spur: 12, apart: 12 },
    { age: "20 周", n: 110, mix: [0.26, 0.11, 0.22, 0.41], spur: 14, apart: 14 },
  ],
  /* where the radial glia crowd: most of them sit in one short stretch of the process, as a pool of dividing stem cells does */
  crowd: { span: [0.06, 0.2], share: 0.45 },
  /* how many of the cells of the first two states are caught dividing */
  dividing: [0.3, 0],
  /* where the spur leaves the line, and how far along the spur its cells are spread */
  spur: { from: 0.12, reach: [0.05, 1] },
  /* name, shape along the line, then for a shape that changes: where, how sharply, and the mean count per cell at its height.
     Then the mean count in an oligodendrocyte precursor and in an interneuron.
     fall: on from the start, off after `where`. rise: off, then on. bump: on for a while around `where`.
     cycle: on in dividing cells only. off: not made on the line. house: the same in every cell. */
  genes: [
    ['ACTB', 'house', 40], ['MALAT1', 'house', 60], ['EEF1A1', 'house', 30], ['TMSB4X', 'house', 30], ['RPL13', 'house', 30], ['RPS27', 'house', 30],
    /* radial glia */
    ['SOX2', 'fall', 0.27, 0.03, 4, 3, 0.3], ['PAX6', 'fall', 0.25, 0.03, 2.8, 0.15, 0.1], ['HES1', 'fall', 0.23, 0.03, 2.4, 1.2, 0.05],
    ['VIM', 'fall', 0.28, 0.03, 6, 3, 0.3], ['SOX9', 'fall', 0.26, 0.03, 1.8, 1.4, 0.15], ['SLC1A3', 'fall', 0.26, 0.03, 3.2, 1.6, 0.1],
    /* dividing cells */
    ['TOP2A', 'cycle', 1.6, 0.3, 0.05], ['MKI67', 'cycle', 1, 0.2, 0.03],
    /* intermediate progenitors: a short wave */
    ['NEUROG2', 'bump', 0.315, 0.04, 3, 0, 0], ['EOMES', 'bump', 0.375, 0.022, 3.2, 0, 0], ['PPP1R17', 'bump', 0.385, 0.035, 3, 0, 0],
    /* the switch from progenitor to neuron */
    ['NEUROD1', 'bump', 0.53, 0.1, 2.8, 0, 0], ['SLC17A6', 'bump', 0.53, 0.08, 2.2, 0, 0],
    /* neurons */
    ['STMN2', 'rise', 0.44, 0.04, 7, 0.5, 7], ['DCX', 'rise', 0.46, 0.04, 2.6, 0.5, 2.6], ['NEUROD2', 'rise', 0.5, 0.03, 2.2, 0, 0.1],
    ['NEUROD6', 'rise', 0.52, 0.03, 3, 0, 0.1], ['SLA', 'rise', 0.5, 0.035, 2.4, 0, 0.1], ['TBR1', 'rise', 0.57, 0.03, 2.8, 0, 0.05],
    ['SYT1', 'rise', 0.6, 0.05, 3.6, 0.4, 3.6], ['SATB2', 'rise', 0.66, 0.04, 2.4, 0.1, 0.1], ['MEF2C', 'rise', 0.7, 0.045, 3, 0.3, 2.4],
    /* neurons that have settled */
    ['MAPT', 'rise', 0.72, 0.05, 2, 0.4, 2], ['SNAP25', 'rise', 0.72, 0.04, 4, 0.4, 3.4], ['GRIN2B', 'rise', 0.77, 0.03, 2.8, 0.3, 1.2],
    /* oligodendrocyte precursors */
    ['OLIG1', 'off', 4, 0], ['OLIG2', 'off', 3, 0], ['PDGFRA', 'off', 5, 0], ['SOX10', 'off', 2, 0], ['EGFR', 'off', 2, 0.05], ['PCDH15', 'off', 4, 0.2],
    /* interneurons */
    ['GAD1', 'off', 0.1, 2.6], ['GAD2', 'off', 0, 2.2], ['DLX2', 'off', 0, 2.2], ['DLX5', 'off', 0, 2.4], ['DLX6-AS1', 'off', 0, 5],
  ],

  /* ---- 5-1, the turntable ---- */
  /* the two genes on the lamps, and what Jun says each one is. stem: the cells the line starts from, in a sentence and at the
     head of one. label: what that cluster is called in the code. sink: the cluster at the far end, for a tool that wants one. */
  turntable: { early: "SOX2", late: "SNAP25", earlyIs: "来自作为干细胞的放射状胶质细胞", lateIs: "来自成熟定型的神经元",
    stem: "放射状胶质细胞", Stem: "放射状胶质细胞", label: "放射状胶质细胞", sink: "成熟中神经元" },

  /* ---- 5-2, the track ---- */
  /* tag: where the name of each island goes on the map, by position in `states` (above, below, left or right of it).
     apart: what Jun says when a wagon stops short of the cells that came from elsewhere. born: the same, for the notebook. */
  track: { tag: ['S', 'E', 'W', 'S', 'E', 'S'],
    apart: "中间神经元在皮层外诞生，再迁移进来。它们确实在这份组织里，但并不在这条线路上。",
    born: "皮层<b>中间神经元</b>诞生于皮层下方的神经节隆起，随后迁移进入皮层。皮层样本中虽然包含它们，却没有它们自身的祖细胞，因此样本中没有任何细胞路径能够通向它们。少突胶质前体细胞则不同：其中一部分正是由皮层自身的放射状胶质细胞分化而来。",
    groups: 'cell_type' },

  /* ---- 5-3, the timetable ---- */
  /* the five genes in the order they come on along the line, as published. brief: the gene of the short wave, and whose it is.
     order: a field note on that order. */
  timetable: { genes: ['PAX6', 'EOMES', 'NEUROD1', 'TBR1', 'GRIN2B'], brief: "EOMES",
    order: "随着放射状胶质细胞先分化为中间祖细胞、再成为神经元，PAX6、EOMES（又称 TBR2）、NEUROD1 和 TBR1 会依次开启表达。随后，随着神经元逐步成熟定型，构成突触受体一部分的 GRIN2B 也会紧跟着表达。",
    path: ["放射状胶质细胞", "IPC", "新生神经元", "成熟中神经元"] },

  /* ---- 5-4, the clock ---- */
  /* older: why older tissue stands further along. ringed, bracketed: the two states Jun marks for his last question, by position
     in `states`. mark: how he points them out. kin: what he says once it is answered. layers: the same, for the notebook. */
  clock: { older: "发育较晚的组织有更长的时间来生成神经元",
    ringed: 2, bracketed: 3,
    mark: "发育最晚的那列火车上有一节车厢被画了圈：那是一个新生神经元。发育最早的那列火车里，成熟中神经元则被括号标了出来。",
    kin: ["并不是。括号标出的那些神经元早在画圈的这个细胞诞生前几周就已经存在，而且位于比它未来所处位置更深的皮层中。",
      "两者同处一条状态线上，但这并不意味着它们属于同一条衍生谱系。"],
    layers: "大脑皮层深层的神经元最先诞生，上层神经元则较晚诞生。因此，早期样本中的成熟中神经元与晚期样本中的新生神经元，尽管落在同一条状态线上，却是命运各异的不同细胞。真正的衍生关系必须依靠谱系追踪来证明——让细胞携带一种能够遗传给子代细胞的标记。" },

  /* ---- the departure board ---- */
  /* plates: the states that have a plate, by position in `states`. genes: what the flaps can show, in the order they turn.
     ask: what is said at the start. apart: when a plate that is not on the line stands on it. push, pushOpts: Vera wants
     times. held, gave: what she says to each answer. why: what Jun says to the wrong one. done: at the end. */
  board: { plates: [3, 5, 1, 0, 2], genes: ['GRIN2B', 'EOMES', 'GAD2', 'PAX6', 'TBR1', 'NEUROD1'],
    ask: ["维拉：周五开组会。我要那块发车牌上写出完整的发育事件顺序：每一种细胞，外加一个用来识别它的基因。",
      "维拉：还有时长。每一步要花多少天。如果你有小时数，也一并写上。",
      "俊：按线路顺序把标牌滑到每条轨道上，把每块翻牌转到对应细胞的标记基因，然后拉下信号杆。"],
    apart: "中间神经元不在这条线路上。没有一节测试车厢找到通往它们的路。",
    push: ["维拉：顺序已经挂上去了，现在该填时间了。从放射状胶质细胞到成熟定型的神经元，需要多少天？挂到发车牌上去。"],
    pushOpts: ["挂上“未知”", "填上天数"],
    why: "俊：发车牌担不起这个结论。这条线路上某一段显得长，是因为那里有许多基因在变化，而不是因为过去了很长时间。",
    held: "维拉：时刻表上居然挂着“未知”。行吧。那下一个实验的任务，就是把天数给它填上去。",
    gave: "维拉：那就挂“未知”吧。至于把天数填上去，就交给下一个实验了。",
    done: "俊：这块牌子只写了编组站能拍胸脯担保的内容，不多也不少。周五组会上它经得起检验。" },

  /* what the next stage of the project does, as Jun puts it when this one is finished */
  next: "要探究每个细胞会走向哪种命运",
};
})();
