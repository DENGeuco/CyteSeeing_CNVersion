/* The brain cell system's pack for the Long Gallery (the end of the cortex project): the questions from the floor, what
   the Marshalling Yard's stations rule out, and what Vera says at the lectern. It is loaded with the gallery, after js/systems/brain.js.
   The gallery itself (js/stages/gallery/hall.js) hangs a frame for every station on the project's route, and knows what the
   stations of the four shared stages rule out. Everything here is about this project's own cells and its own fifth stage. */
(function () {
'use strict';
const C = G.C;
G.systems.brain.gallery = {
  /* somebody who asks a question, is in no other stage and belongs to this project: how they look */
  cast: {
    CURATOR: { skin: C.skin1, hair: '#b0b6c2', style: 'bun', coat: '#5a6b4a', shirt: '#e8d9a8', pants: '#33302a', glasses: true },
  },
  /* ---- the five questions from the floor, one for each stage ---- */
  /* who: who asks. hand: they wait with a hand up. ask: the question. tag: its short form, shown while they walk with the player.
     room: the one station that answers it. right: what they say at its frame (own: if they ran that step for the player
     themselves). near: what is said at a frame that looks as if it
     might answer and does not, by the person whose stage that frame is (or by whoever the line names). At any other frame,
     that person says what the station there rules out instead. */
  questions: [
    /* no brain cell makes haemoglobin: it comes from red blood cells that burst when the tissue was taken apart */
    { who: 'TOMO', hand: true, room: 'soup', tag: "一种新型神经元？",
      ask: ["托莫：不好意思，我有个问题。我看了你的原始计数，每个神经元里都带着一点血红蛋白 RNA。",
        "托莫：神经元又不产生血红蛋白。这难道是一种新型神经元？还是说，这面墙上哪一步已经排除了这种可能？"],
      right: "托莫：原来是破裂红细胞释放的游离 RNA，混进了每个液滴里。它的比例已经测出来并扣除了，所以并不是什么新细胞。",
      own: "托莫：哦……那一步还是我替你跑的呢。也就是说，游离 RNA 明明测过也扣掉了，结果我居然还是照问不误。",
      near: {
        doublet: "双细胞缉捕去除的是包进两个细胞的液滴。托莫是在每一个单细胞里都看到了这种信号，那是另一回事。",
        cliff: "悬崖只是把含细胞的液滴和空液滴区分开来，对保留下来的细胞本身分毫未动。" } },
    { who: 'VISITOR', room: 'umap', tag: "隔得越远，越不相似？",
      ask: ["访客：我一直在看你的图谱。有两座岛隔得很远，第三座正好夹在它们中间。",
        "访客：所以隔得最远的那两座最不相似，中间那座则跟两边都有点像。我理解得对吗？"],
      right: "访客：同一张近邻图画了两遍，岛屿的位置就变了。也就是说，哪些细胞同在一座岛上才算数，岛与岛之间的距离并不算数。",
      near: {
        knn: "近邻站决定每个细胞连出多少条近邻连线。至于把这些连线画成图谱，那是之后在另一个站点做的事。",
        club: "托莫在期刊俱乐部上也提出过一模一样的说法，当时你提出了反对。请指出是哪个站点向你说明了原因。" } },
    { who: 'CHIEF', room: 'cut', tag: "为什么是八个簇？",
      ask: ["局长：八个细胞簇。我听说同样一批细胞，既可以切分成五个，也可以切分成十四个。",
        "局长：那是谁拍板定成八个的，依据又是什么？"],
      right: "局长：分辨率是人为选定的，而且每一次切分都核查了背后是否有基因支撑。嗯，那就八个吧。",
      near: {
        lineup: "列队辨认是在切分完成之后，为每个簇找出标记基因的步骤，并没有决定一共分出多少个簇。",
        chief: "局长：那是我的办公室。你在里头给我看的是切分记录。带我去真正做分群切分的那个站点。" } },
    { who: 'REVIEWER 2', room: 'wash', tag: "细胞类型，还是批次？",
      ask: ["审稿人 2：你的细胞分了两天上机测序，我看到了试管上的日期。",
        "审稿人 2：我怎么知道你图谱上的这些岛屿代表的是细胞类型，而不是单纯的两个测序批次？"],
      right: "审稿人 2：两个批次整合到一起了，而且仅存在于单一批次里的细胞也保住了自己的岛屿。尚可接受。",
      near: {
        sort: "在分拣台上，两个测序批次依然各自独立。你只是找出了彼此配对的岛屿，还没有移动任何细胞。",
        lost: "失物招领处把第三个批次映射到已经整合好的图谱上，再核查它的标签。前两个批次早在那之前就已经合并好了。",
        counter: "柜台是规划下一项研究设计的地方，好让测序批次与实验条件能够区分开。眼下这一批早就测完序了。" } },
    /* the interneurons are born in the ganglionic eminences and migrate in: on the map of the Track they land beside the
       maturing neurons, and no link of the neighbour graph leads to them */
    { who: 'CURATOR', room: 'track', tag: "为什么不在线路上？",
      ask: ["管理员：在你的图谱上，中间神经元就紧挨着成熟中神经元。",
        "管理员：可你的线路却从它们旁边绕了过去，把它们排除在外。为什么它们不在线路上？"],
      right: "管理员：岛屿之间的连接已经统计过了，没有一条通向中间神经元。挨着不等于相连。谢谢。",
      near: {
        umap: "制图台已经说明，图谱上的距离本身意义不大，所以这个质疑合情合理。但它并没有说明哪些岛屿真正相连。",
        turntable: "转盘设定的是线路从哪里起步，并没有检验线路可以穿过哪些岛屿。",
        board: "发车牌上写着中间神经元不在线路上，但那只是结果。真正证明这一点的步骤挂在它附近。" } },
  ],
  /* ---- what each station of the Marshalling Yard rules out, as Jun puts it when a question is brought to the wrong one ---- */
  rules: {
    turntable: "转盘依据干细胞基因设定了线路的起点，从而排除了把发育顺序读反的可能。",
    track: "轨道统计了岛屿之间的连接数，从而排除了把图谱上仅仅挨得近的细胞硬连成一条线的可能。",
    timetable: "时刻表读出了基因依次开启的顺序，从而排除了把单个细胞随机闪烁当成真实顺序的可能。",
    clock: "时钟把线路与样本的发育阶段相互对照，从而排除了时间方向跑反的顺序。",
    board: "发车牌本身就是最终结果，写明了你发现了什么。得出这一结果的各个步骤就挂在它左侧。",
  },
  /* what Jun says in the gallery when spoken to */
  mentor: ["俊：整个编组站，浓缩在五个画框里。它们按顺序挂着——这总归是起码的要求。",
    "俊：要是把问题带到了错误的画框前，我会告诉你那趟车究竟该开往哪儿。"],

  /* ---- the close, at the lectern ---- */
  /* lead: how Vera comes to what was found (s is the save, you the player's name); null if the save does not hold it.
     head: the heading over it on the screen. found: the finding in the player's own words, as one text or as rows.
     gloss: what Vera says once it has been read. open: what the project did not show: a line on the screen and what Vera says. */
  close: {
    head: "发车牌",
    lead: (s, you) => (s.yard && s.yard.lines ? G.fmtText("维拉：我曾问过 {0}，这里有哪些细胞，以及谁源自谁。这就是挂在编组站里的发车牌。", [you]) : null),
    found: s => ({ rows: (s.yard && s.yard.lines) || [] }),
    gloss: s => (s.yard && s.yard.lines ? G.fmtText("维拉：这里有哪些细胞，已有答案。谁源自谁：是一条细胞状态的先后顺序{0}。", [s.yard.root ? G.fmtText("，从{0}开始", [s.yard.root]) : '']) : null),
    open: [
      { tag: "衍生关系：未证明", say: "维拉：现在说说我们没有证明的事。这里没有任何结果能证明某个细胞一定源自另一个细胞，那需要谱系追踪。" },
      { tag: "每步耗时：未知", say: "维拉：我们也没有证明任何一步需要多长时间。发车牌本身就已经写明了这一点。" },
      { tag: "细胞命运走向：未探究", say: "维拉：至于单个细胞最终会走向哪种命运，我们还没有探究。那一阶段目前还是个工地呢。" },
    ],
  },
};
})();
