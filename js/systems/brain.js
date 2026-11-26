/* A cell system: the developing human cortex. Radial glia are the stem cells; they give rise to
   intermediate progenitors, which give rise to excitatory neurons. Inhibitory neurons are born
   elsewhere and migrate in. Outer radial glia are a rarer kind of radial glia with a few genes
   of their own.
   The numbers follow the same plan as the blood system (two related kinds, one kind apart, one
   large kind and a rare relative of it), so the shared stations behave the same way. The genes
   and the kinship between the cell types are the cortex's own. */
(function () {
'use strict';
G.systems = G.systems || {};
G.systems.brain = {
  id: 'brain',
  /* words the notebook uses when it writes up stages 3, 4 and 5, wherever the player is standing */
  book: { ref: "胎儿皮层参考图谱", refMethods: "胎儿皮层参考图谱", doublet: "神经元和放射状胶质细胞基因",
    loner: "小胶质细胞", unseen: "纹状体神经元", called: "中间神经元", root: "放射状胶质细胞", apart: "中间神经元" }, name: "脑细胞", tissue: "发育中的皮层",

  /* ---- making the data ---- */
  /* SEMA3E is real but quiet: only some excitatory neurons make it. No brain cell makes haemoglobin: it
     comes from red blood cells that burst when the tissue was taken apart. */
  soup: {
    rows: ["兴奋性神经元", "祖细胞", "放射状胶质细胞", "抑制性神经元"], short: ["兴奋性", "IPC", "RG", "抑制性"],
    genes: ['SATB2', 'SEMA3E', 'EOMES', 'HES1', 'GAD1', 'HBB'],
    probe: "血红蛋白（HBB）", cannot: "神经元中的血红蛋白",
    note: "神经元中的血红蛋白，或胶质细胞中的神经元基因",
  },
  /* intermediate progenitors turning into excitatory neurons are a real transition, not doublets */
  doublets: { names: ["兴奋性", "抑制性", "RG", "IPC"] },
  review: {
    ambient: { q: "你的神经元竟然表达血红蛋白。解释一下吧。",
      o: ["这是一种新型神经元", "这是破裂红细胞释放的环境游离 RNA", "应激神经元会产生少量血红蛋白"] },
    mixed: { q: "一个小细胞簇同时表达神经元基因和放射状胶质细胞基因。它是什么？" },
  },

  /* ---- drawing the map ---- */
  /* excitatory and inhibitory neurons share the genes every neuron has. Intermediate progenitors
     still divide, as radial glia do, and already carry NEUROD1, as young neurons do. SOX6 marks
     both cortical progenitors and inhibitory neurons. */
  cloud: {
    types: [
      { id: 'EXC', name: "兴奋性神经元", n: 60, size: 0.95 }, { id: 'INH', name: "抑制性神经元", n: 26, size: 1 },
      { id: 'IPC', name: "祖细胞", n: 34, size: 0.95 }, { id: 'RG', name: "放射状胶质细胞", n: 46, size: 1.1 },
      { id: 'ORG', name: "外侧放射状胶质细胞", n: 8, size: 1.05 },
    ],
    genes: [
      ['ACTB', 'house', 600], ['MALAT1', 'house', 800], ['B2M', 'house', 500], ['EEF1A1', 'house', 400],
      ['TMSB4X', 'house', 450], ['FTL', 'house', 300], ['TPT1', 'house', 350], ['GAPDH', 'house', 250],
      ['RPL13', 'ribo', 400], ['RPS27', 'ribo', 450], ['RPLP1', 'ribo', 350], ['RPS12', 'ribo', 300], ['MT-CO1', 'ribo', 250], ['MT-ND1', 'ribo', 200],
      ['MEF2C', 'mark', 60, 55, 0, 0, 0], ['INA', 'mark', 50, 55, 0, 0, 0], ['SNAP25', 'mark', 50, 45, 0, 0, 0], ['GAP43', 'mark', 40, 55, 0, 0, 0], ['CELF4', 'mark', 30, 45, 0, 0, 0],
      ['SATB2', 'mark', 25, 0, 0, 0, 0], ['ARPP21', 'mark', 20, 0, 0, 0, 0], ['NELL2', 'mark', 20, 0, 0, 0, 0], ['LDB2', 'mark', 25, 0, 0, 0, 0], ['NEUROD1', 'mark', 15, 0, 30, 0, 0],
      ['GAD1', 'mark', 5, 35, 0, 0, 0], ['GAD2', 'mark', 3, 40, 0, 0, 0], ['DLX5', 'mark', 2, 15, 0, 0, 0], ['DLX2', 'mark', 3, 15, 0, 0, 0],
      ['EOMES', 'mark', 0, 0, 60, 0, 0], ['PPP1R17', 'mark', 0, 0, 70, 0, 0], ['NEUROG2', 'mark', 0, 0, 50, 0, 0], ['HMGB2', 'mark', 5, 5, 120, 80, 85],
      ['TOP2A', 'mark', 3, 3, 100, 80, 85], ['NHLH1', 'mark', 0, 0, 60, 0, 0], ['PENK', 'mark', 0, 0, 30, 0, 0],
      ['VIM', 'mark', 2, 2, 2, 140, 115], ['SOX9', 'mark', 1, 1, 1, 120, 95], ['SLC1A3', 'mark', 1, 1, 1, 140, 110], ['PAX6', 'mark', 0, 0, 0, 50, 38],
      ['HES1', 'mark', 0, 0, 0, 60, 46], ['TTYH1', 'mark', 2, 2, 5, 100, 100], ['SOX6', 'mark', 5, 50, 2, 80, 70], ['BCAN', 'mark', 2, 2, 2, 60, 55],
      ['HOPX', 'rare', 0, 0, 0, 0, 16], ['TNC', 'rare', 0, 0, 0, 0, 12], ['FAM107A', 'rare', 0, 0, 0, 0, 10], ['MOXD1', 'rare', 0, 0, 0, 0, 8],
    ],
  },
  norm: { cell: "放射状胶质细胞", title: "两个放射状胶质细胞", genes: ['VIM', 'SLC1A3', 'TTYH1', 'ACTB', 'RPL13'] },
  hvg: { known: [["SATB2", "兴奋性神经元", "兴奋性神经元"], ["EOMES", "祖细胞", "中间祖细胞"], ["GAD1", "抑制性神经元", "抑制性神经元"], ["VIM", "放射状胶质细胞", "放射状胶质细胞"], ["HOPX", "稀有细胞", "稀有细胞"]] },
  pca: { gx: 'HMGB2', gy: 'VIM', cell: "放射状胶质细胞", names: ["兴奋性神经元", "抑制性神经元", "祖细胞", "放射状胶质细胞", "稀有细胞"] },
  umap: { colours: [["VIM", "放射状胶质细胞基因"], ["SATB2", "兴奋性神经元基因"], ["GAD1", "抑制性神经元基因"], ["EOMES", "祖细胞基因"], ["HOPX", "稀有细胞基因"]] },
};
})();
