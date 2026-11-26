/* A cell system: everything about one kind of tissue that the shared stations need. The stations
   hold the game and the maths; this file holds the cells, the genes and the words.
   This one is human blood: the immune cells every single-cell tutorial starts with.
   To add a tissue, copy this file, change the names and the biology, and list it in js/scenarios.js. */
(function () {
'use strict';
G.systems = G.systems || {};
G.systems.immune = {
  id: 'immune',
  /* words the notebook uses when it writes up stages 3 and 4, wherever the player is standing */
  book: { ref: "血液参考图谱", refMethods: "分选血液参考图谱", doublet: "T 细胞与单核细胞基因",
    loner: "血小板", unseen: "浆细胞", called: "B 细胞",
    /* stage 5: the cell type that grows, and the five cell types of a sample in the order of the changes pack */
    grew: "CD8 T 细胞", types: ["CD4 T 细胞", "CD8 T 细胞", "NK 细胞", "B 细胞", "单核细胞"] }, name: "免疫细胞", tissue: "血液",

  /* ---- making the data ---- */
  /* the soup kitchen: four cell types, one gene each (the second is real but quiet in the first
     type), and a last gene that none of them can make. per: what each type really expresses per
     1,000 counts. ambient: what the empty droplets hold. */
  soup: {
    rows: ["T 细胞", "B 细胞", "单核细胞", "NK 细胞"], short: ["T", "B", "单核", "NK"],
    genes: ['CD3D', 'CD40LG', 'MS4A1', 'LYZ', 'KLRF1', 'HBB'],
    probe: "血红蛋白（HBB）", cannot: "T 细胞中的血红蛋白",
    note: "白细胞中的血红蛋白，或 T 细胞中的免疫球蛋白",
  },
  /* the doublet hunt: the four groups on its map, clockwise from top left; the first and the last
     are joined by cells in a real transition */
  doublets: { names: ["T", "B", "单核", "NK"] },
  /* two of the last questions at the end of the stage */
  review: {
    ambient: { q: "你的 T 细胞居然表达血红蛋白。解释一下。",
      o: ["这是一种新型 T 细胞", "这是破裂红细胞释放的环境游离 RNA", "处于应激状态的 T 细胞会少量合成血红蛋白"] },
    mixed: { q: "一个小细胞簇同时表达 T 细胞和单核细胞的基因，这究竟是什么？" },
  },

  /* ---- drawing the map ---- */
  /* five cell types, the fifth rare. Then every named gene: name, kind, and its mean count in
     each of the five at average depth. A gene with one number is the same everywhere. */
  cloud: {
    types: [
      { id: 'T', name: "T 细胞", n: 60, size: 0.95 }, { id: 'NK', name: "NK 细胞", n: 26, size: 1 },
      { id: 'B', name: "B 细胞", n: 34, size: 0.95 }, { id: 'MONO', name: "单核细胞", n: 46, size: 1.1 },
      { id: 'DC', name: "树突状细胞", n: 8, size: 1.05 },
    ],
    genes: [
      ['ACTB', 'house', 600], ['MALAT1', 'house', 800], ['B2M', 'house', 500], ['EEF1A1', 'house', 400],
      ['TMSB4X', 'house', 450], ['FTL', 'house', 300], ['TPT1', 'house', 350], ['GAPDH', 'house', 250],
      ['RPL13', 'ribo', 400], ['RPS27', 'ribo', 450], ['RPLP1', 'ribo', 350], ['RPS12', 'ribo', 300], ['MT-CO1', 'ribo', 250], ['MT-ND1', 'ribo', 200],
      ['IL32', 'mark', 60, 55, 0, 0, 0], ['CD7', 'mark', 50, 55, 0, 0, 0], ['CD2', 'mark', 50, 45, 0, 0, 0], ['CCL5', 'mark', 40, 55, 0, 0, 0], ['CTSW', 'mark', 30, 45, 0, 0, 0],
      ['CD3D', 'mark', 25, 0, 0, 0, 0], ['CD3G', 'mark', 20, 0, 0, 0, 0], ['IL7R', 'mark', 20, 0, 0, 0, 0], ['TRAC', 'mark', 25, 0, 0, 0, 0], ['LTB', 'mark', 15, 0, 30, 0, 0],
      ['NKG7', 'mark', 5, 35, 0, 0, 0], ['GNLY', 'mark', 3, 40, 0, 0, 0], ['KLRD1', 'mark', 2, 15, 0, 0, 0], ['PRF1', 'mark', 3, 15, 0, 0, 0],
      ['MS4A1', 'mark', 0, 0, 60, 0, 0], ['CD79A', 'mark', 0, 0, 70, 0, 0], ['CD79B', 'mark', 0, 0, 50, 0, 0], ['CD74', 'mark', 5, 5, 120, 80, 85],
      ['HLA-DRA', 'mark', 3, 3, 100, 80, 85], ['IGHM', 'mark', 0, 0, 60, 0, 0], ['BANK1', 'mark', 0, 0, 30, 0, 0],
      ['LYZ', 'mark', 2, 2, 2, 140, 115], ['S100A8', 'mark', 1, 1, 1, 120, 95], ['S100A9', 'mark', 1, 1, 1, 140, 110], ['MNDA', 'mark', 0, 0, 0, 50, 38],
      ['FCN1', 'mark', 0, 0, 0, 60, 46], ['CST3', 'mark', 2, 2, 5, 100, 100], ['TYROBP', 'mark', 5, 50, 2, 80, 70], ['AIF1', 'mark', 2, 2, 2, 60, 55],
      ['FCER1A', 'rare', 0, 0, 0, 0, 16], ['CLEC10A', 'rare', 0, 0, 0, 0, 12], ['CD1C', 'rare', 0, 0, 0, 0, 10], ['ENHO', 'rare', 0, 0, 0, 0, 8],
    ],
  },
  /* the Leveller compares a deep and a shallow cell of one type, gene by gene */
  norm: { cell: "单核细胞", title: "两个单核细胞", genes: ['LYZ', 'S100A9', 'CST3', 'ACTB', 'RPL13'] },
  /* the Gene picker watches one known marker per cell type, in the order of cloud.types */
  hvg: { known: [["CD3D", "T 细胞", "T 细胞"], ["MS4A1", "B 细胞", "B 细胞"], ["NKG7", "NK 细胞", "NK 细胞"], ["LYZ", "单核细胞", "单核细胞"], ["FCER1A", "稀有细胞", "稀有细胞"]] },
  /* the Rotator starts from two genes that rise and fall together */
  pca: { gx: 'CD74', gy: 'LYZ', cell: "单核细胞", names: ["T 细胞", "NK 细胞", "B 细胞", "单核细胞", "稀有细胞"] },
  /* the Map table can colour the map by one gene per cell type */
  umap: { colours: [["LYZ", "单核细胞基因"], ["CD3D", "T 细胞基因"], ["NKG7", "NK 细胞基因"], ["MS4A1", "B 细胞基因"], ["FCER1A", "稀有细胞基因"]] },
};
})();
