/* The immune cell system's pack for the Long Gallery (the end of the blood project): the questions from the floor, what
   the Weigh House's stations rule out, and what Vera says at the lectern. It is loaded with the gallery, after js/systems/immune.js.
   The gallery itself (js/stages/gallery/hall.js) hangs a frame for every station on the project's route, and knows what the
   stations of the four shared stages rule out. Everything here is about this project's own cells and its own fifth stage. */
(function () {
'use strict';
const C = G.C;
G.systems.immune.gallery = {
  /* somebody who asks a question, is in no other stage and belongs to this project: how they look */
  cast: {
    CLINICIAN: { skin: C.skin3, hair: '#1a1a22', style: 'short', coat: '#dfe8f2', shirt: '#2f9e8f', pants: '#2a3348', glasses: true },
  },
  /* ---- the five questions from the floor, one for each stage ---- */
  /* who: who asks. hand: they wait with a hand up. ask: the question. tag: its short form, shown while they walk with the player.
     room: the one station that answers it. right: what they say at its frame (own: if they ran that step for the player
     themselves). near: what is said at a frame that looks as if it
     might answer and does not, by the person whose stage that frame is (or by whoever the line names). At any other frame,
     that person says what the station there rules out instead. */
  questions: [
    { who: 'TOMO', hand: true, room: 'soup', tag: "新型 T 细胞？",
      ask: ["托莫：抱歉，有个问题。我看了你的原始计数，每个 T 细胞里都带着一点血红蛋白 RNA。",
        "托莫：T 细胞又不合成血红蛋白。难道这是种新型 T 细胞？还是说这面墙上的哪一步已经排除了这种可能？"],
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
        counter: "柜台是规划下一项研究设计的地方，好让测序批次与实验条件能够区分开。眼下这一批早就测完序了。",
        formula: "公式台是在检验时逐名患者地排除批次影响。图谱上的岛屿早在这之前就画好了。" } },
    { who: 'CLINICIAN', room: 'census', tag: "治疗清除了它们吗？",
      ask: ["临床医生：在应答者中，治疗后有四种细胞在血液中的占比都下降了。",
        "临床医生：治疗把这些细胞清除掉了吗？"],
      right: "临床医生：原来只有 CD8 T 细胞的数量真的变了。其他四种只是让出了占比，本身并无变化。",
      near: {
        scales: "天平是按供体而非单细胞来称量三条关于基因的论断，并没有统计各类细胞的数量。",
        readout: "结论汇报台展示的是发给诊所的那句话，它只陈述结论；真正得出这一结论的步骤挂在旁边。" } },
  ],
  /* ---- what each station of the Weigh House rules out, as Amara puts it when a question is brought to the wrong one ---- */
  rules: {
    scales: "天平以十二位供体而非单个细胞为单位称量每条论断，排除了仅由个别患者造成的假象。",
    formula: "公式台将每位患者与各自的基线相对照，排除了把患者间的固有差异错当成治疗变化的可能。",
    stairs: "阶梯设定了在两百个基因中允许出现多少假阳性警报，排除了纯靠运气过关的基因。",
    census: "细胞普查以数量稳定的细胞类型为参照，找出真正发生数量变化的细胞，排除了仅仅为了腾出占比空间而看似下降的假象。",
    readout: "结论汇报台放的是最终结论本身，它只交代发现了什么；得出结论的各个步骤都挂在它左侧。",
  },
  /* what Amara says in the gallery when spoken to */
  mentor: ["阿玛拉：整座称重房都在这面墙上了。装进画框的每一件成果，挂上去之前都经过了称量。",
    "阿玛拉：要是谁把问题带到了错误的画框前，我会告诉你那个画框能承受什么分量。"],

  /* ---- the close, at the lectern ---- */
  /* lead: how Vera comes to what was found (s is the save, you the player's name); null if the save does not hold it.
     head: the heading over it on the screen. found: the finding in the player's own words, as one text or as rows.
     gloss: what Vera says once it has been read. open: what the project did not show: a line on the screen and what Vera says. */
  close: {
    head: "已发往诊所",
    lead: (s, you) => (s.weigh && s.weigh.sentence ? G.fmtText("维拉：我请 {0} 查明六名应答者与六名未应答者之间究竟有何差异。这就是最终发给诊所的结论。", [you]) : null),
    found: s => ({ text: (s.weigh && s.weigh.sentence) || '' }),
    gloss: s => (s.weigh && s.weigh.sentence ? "维拉：差异就在这里。短短一句话，里面的每个字都经过了称量。" : null),
    open: [
      { tag: "新患者：尚未验证", say: "维拉：再来说说我们尚未证明的部分。这项发现尚未在这批患者之外的独立患者身上做过验证。" },
      { tag: "因果关系：尚未证明", say: "维拉：它伴随治疗应答出现，但它究竟是不是引起应答的原因，目前谁也没有证明。" },
      { tag: "谁向谁发信号：尚不明确", say: "维拉：至于哪些细胞在向哪些细胞发送信号，我们还无从得知。那个阶段现在还是一片工地呢。" },
    ],
  },
};
})();
