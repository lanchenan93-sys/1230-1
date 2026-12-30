// ============================================================
// 《後宮甄嬛傳》2D 像素風俯視角 RPG 遊戲（含三結局動態捲軸系統完整版）
// ============================================================

// 定義遊戲狀態常數
const STATE_EXPLORE = 0;            // 0: 紫禁城大地圖探索模式
const STATE_JINGREN_SCENE = 2;      // 2: 景仁宮專屬對峙劇情模式
const STATE_EVIDENCE_GAME = 3;      // 3: 景仁宮庫房搜證小遊戲「尋找轉心瓶」
const STATE_TRANSITION = 4;         // 4: 進入宮殿／通關時的黑幕過場動畫模式
const STATE_YUSHUFANG_SCENE = 5;    // 5: 御書房專屬對峙劇情模式（與皇上對話／辨書後結語）
const STATE_BOOK_GAME = 6;          // 6: 御書房「文章辨識遊戲」（隨機出題、三選一作者、答對三題過關）
const STATE_YIMEIYUAN_SCENE = 7;    // 7: 倚梅園專屬對峙劇情模式（與倚梅園宮女對話）
const STATE_POEM_CONTEST_GAME = 8;  // 8: 倚梅園「才女比試」雙人競技拖曳填詩小遊戲
const STATE_ENDING_SCENE = 9;       // 9: 三關全通關後的「捲軸結局＋GIF動畫」畫面

let gameState = STATE_EXPLORE;      // 初始遊戲狀態為大地圖探索模式

// 宣告圖片與像素字體緩衝區變數
let bgImg;           // 大地圖背景 (assets/palace_map.jpeg)
let playerImg;       // 玩家角色圖 (assets/player.png)
let bg1Img;          // 景仁宮室內背景圖 (assets/bg1.png)
let c1Img;           // 祺貴人角色圖 (assets/c1.png)
let bg2Img;          // 御書房室內背景圖 (assets/bg2.png 或 .jpeg)
let kingImg;         // 皇上角色圖 (assets/king.png 或 .jpeg)
let bg3Img;          // 倚梅園場景背景圖 (assets/bg3.png)
let yuImg;           // 倚梅園宮女角色圖 (assets/yu.png)
let storehouseImg;   // 庫房搜證場景圖 (assets/bg1-1.jpeg)
let greenVaseImg;    // 掐絲琺瑯圓口花瓶 (assets/green.png)
let whiteVaseImg;    // 琺瑯彩花卉瓶 (assets/white.png)
let blueVaseImg;     // 霽青描金游魚轉心瓶 (assets/blue.png)
let end1Gif;         // 結局1動態GIF (assets/end1.gif)
let end2Gif;         // 結局2動態GIF (assets/end2.gif)
let end3Gif;         // 結局3動態GIF (assets/end3.gif)
let pixelFontBuffer; // 用於生成純正像素顆粒感文字的離屏畫布

// 基準設計解析度（16:9 比例，對齊 assets/palace_map.jpeg 與 assets/bg1-1.jpeg）
const BASE_W = 960;
const BASE_H = 540;

// 玩家角色屬性與初始位置（位於中央漢白玉御道下方宮門前）
let player = {
  x: 480,           // 玩家初始 X 座標
  y: 410,           // 玩家初始 Y 座標（位於可行走御道內）
  speed: 2.8,       // 玩家移動速度
  dir: 'down',      // 玩家面向方向（left, right, up, down）
  animFrame: 0      // 走路上下律動計數器
};

// 已解鎖關卡重複進入提示計時
let lockedNotice = {
  text: "",
  timer: 0
};

// ============================================================
// 隱藏關卡表現積分系統（分數不顯示於介面中，僅用於結局畫面判定）
// ============================================================
let hiddenPerformance = {
  findStartMillis: 0,    // 尋物遊戲開始時間戳（毫秒）
  findScore: 0,          // 尋物遊戲得分（100秒內3分、100-200秒2分、200秒以上1分）
  bookWrongCount: 0,     // 辨文遊戲累計錯誤次數
  bookScore: 0,          // 辨文遊戲得分（0錯3分、1-2錯2分、3次及以上1分）
  contestScore: 0        // 才女比試得分（贏過宮女3分、輸給宮女1分）
};

// 結局畫面狀態物件（捲軸展開動畫、對應 GIF 與對話框）
let endingState = {
  scrollProgress: 0,     // 捲軸左右展開進度（0.0 ~ 1.0）
  dialogText: "",        // 結局對話框文字
  gifImg: null           // 對應的結局 GIF 物件 (end1Gif / end2Gif / end3Gif)
};

// 「再玩一次」按鈕座標設定
let replayBtn = {
  x: BASE_W / 2 - 110,
  y: 472,
  w: 220,
  h: 44
};

// 轉場／通關過場動畫狀態物件（支援兩段式銜接至結局轉場）
let transition = {
  timer: 0,
  duration: 130,
  title: "",
  subtitle: "",
  isClear: false,
  nextState: STATE_EXPLORE,
  onComplete: null
};

// 三大任務區域設定（倚梅園、御書房、景仁宮）
let zones = [
  {
    name: "倚梅園",
    plaqueX: 162, plaqueY: 168,
    doorX: 162, doorY: 362,
    transTitle: "進入倚梅園",
    transSub: "「雪夜寒梅暗香浮動，園中似乎已有旁人先一步在此……」",
    completed: false
  },
  {
    name: "御書房",
    plaqueX: 480, plaqueY: 145,
    doorX: 480, doorY: 358,
    transTitle: "進入御書房",
    transSub: "「給皇上請安——御書房內龍顏大怒，似乎發生了大事……」",
    completed: false
  },
  {
    name: "景仁宮",
    plaqueX: 805, plaqueY: 168,
    doorX: 805, doorY: 352,
    transTitle: "進入景仁宮",
    transSub: "「給皇后娘娘請安——殿內氣氛似乎有些不尋常……」",
    completed: false
  }
];

// ============================================================
// 1. 景仁宮對峙劇情劇本陣列
// ============================================================
let jingrenScript = [
  {
    speaker: "祺貴人",
    side: "right",
    text: "臣妾要告發熹貴妃私通，穢亂後宮！"
  },
  {
    speaker: "你",
    side: "left",
    text: "你血口噴人！"
  },
  {
    speaker: "祺貴人",
    side: "right",
    text: "我可是親眼見到你把「轉心瓶」當作定情信物送給姦夫了！"
  },
  {
    speaker: "你",
    side: "left",
    text: "休要胡言，「轉心瓶」分明好好的收在庫房裡"
  }
];

let scriptIndex = 0;
let showEvidenceBtn = false;

let evidenceBtn = {
  x: BASE_W / 2 - 140,
  y: 230,
  w: 280,
  h: 54
};

// ============================================================
// 2. 御書房對峙劇情劇本陣列（含辨書前的對峙與辨書通關後的結語）
// ============================================================
let yushufangScript = [
  {
    speaker: "皇上",
    side: "right",
    text: "這本謀逆的著作是在你父親書房裡找到的，你們好大的膽子！"
  },
  {
    speaker: "你",
    side: "left",
    text: "這不可能！臣妾和父親怎敢謀逆，求皇上明鑑..."
  },
  {
    speaker: "皇上",
    side: "right",
    text: "這麼說，是朕誤會了？你自己看吧！"
  }
];

let yushufangAfterScript = [
  {
    speaker: "皇上",
    side: "right",
    text: "原來只是收錄詩詞的普通詩集，是朕誤會了。"
  }
];

let isYushuAfterGame = false;
let yushuScriptIndex = 0;
let showConfirmBookBtn = false;

let confirmBookBtn = {
  x: BASE_W / 2 - 140,
  y: 230,
  w: 280,
  h: 54
};

// ============================================================
// 3. 倚梅園對峙劇情劇本陣列
// ============================================================
let yimeiyuanScript = [
  {
    speaker: "倚梅園宮女",
    side: "right",
    text: "誰啊！壞了賞花的興致"
  },
  {
    speaker: "你",
    side: "left",
    text: "好大的口氣，原來是冒領功勞的冒牌貨啊"
  },
  {
    speaker: "倚梅園宮女",
    side: "right",
    text: "你...你胡說什麼，我可是皇上都讚賞的才女呢！"
  },
  {
    speaker: "你",
    side: "left",
    text: "喔？我倒要看看是否如傳聞中那般才華洋溢"
  }
];

let yimeiScriptIndex = 0;
let showContestBtn = false;

let contestBtn = {
  x: BASE_W / 2 - 140,
  y: 230,
  w: 280,
  h: 54
};

// ============================================================
// 4. 倚梅園「才女比試」雙人競技拖曳填詩小遊戲設定
// ============================================================
const plumContestBank = [
  {
    upper: "朔風如解意，",
    lower: "容易莫摧殘",
    distractors: ["春", "風", "雪"]
  },
  {
    upper: "不經一番寒徹骨，",
    lower: "焉得梅花撲鼻香",
    distractors: ["暗", "枝", "冷"]
  },
  {
    upper: "牆角數枝梅，",
    lower: "凌寒獨自開",
    distractors: ["遙", "雪", "香"]
  }
];

const SCORE_ACCURACY_MAX = 100;
const SCORE_SPEED_BONUS = 25;

let contestGame = {
  roundIndex: 0,
  playerScore: 0,
  playerDisplayScore: 0,
  aiScore: 0,
  aiDisplayScore: 0,

  slots: [],
  tiles: [],
  draggingTile: null,
  dragOffsetX: 0,
  dragOffsetY: 0,

  playerFinished: false,
  aiFinished: false,
  aiProgress: 0,
  aiDurationFrames: 480,
  aiCorrectRatio: 0.72,
  firstFinisher: null,

  roundSettled: false,
  roundResultText: "",
  matchFinished: false
};

let contestActionBtn = {
  x: BASE_W / 2 - 135,
  y: 468,
  w: 270,
  h: 42
};

function initPoemContestGame() {
  contestGame.roundIndex = 0;
  contestGame.playerScore = 0;
  contestGame.playerDisplayScore = 0;
  contestGame.aiScore = 0;
  contestGame.aiDisplayScore = 0;
  contestGame.matchFinished = false;
  setupContestRound(0);
}

function setupContestRound(rIdx) {
  contestGame.roundIndex = rIdx;
  contestGame.draggingTile = null;
  contestGame.playerFinished = false;
  contestGame.aiFinished = false;
  contestGame.aiProgress = 0;
  contestGame.firstFinisher = null;
  contestGame.roundSettled = false;
  contestGame.roundResultText = "";

  let q = plumContestBank[rIdx];
  let chars = q.lower.split('');
  let slotCount = chars.length;

  contestGame.slots = [];
  let slotW = slotCount >= 7 ? 48 : 54;
  let slotH = slotCount >= 7 ? 48 : 54;
  let slotGap = slotCount >= 7 ? 10 : 14;
  let totalSlotW = slotCount * slotW + (slotCount - 1) * slotGap;
  let startSlotX = (BASE_W - totalSlotW) / 2;
  let slotY = 232;

  for (let i = 0; i < slotCount; i++) {
    contestGame.slots.push({
      index: i,
      x: startSlotX + i * (slotW + slotGap),
      y: slotY,
      w: slotW,
      h: slotH,
      expectedChar: chars[i],
      tileId: null
    });
  }

  let poolChars = shuffle([...chars, ...q.distractors]);
  contestGame.tiles = [];
  let tileW = 46;
  let tileH = 46;
  let tileGap = 12;
  let totalTileW = poolChars.length * tileW + (poolChars.length - 1) * tileGap;
  let startTileX = (BASE_W - totalTileW) / 2;
  let tileHomeY = 342;

  for (let i = 0; i < poolChars.length; i++) {
    let hx = startTileX + i * (tileW + tileGap);
    contestGame.tiles.push({
      id: i,
      char: poolChars[i],
      homeX: hx,
      homeY: tileHomeY,
      x: hx,
      y: tileHomeY,
      w: tileW,
      h: tileH,
      slotIndex: -1
    });
  }

  contestGame.aiDurationFrames = 430 + slotCount * 22;
  contestGame.aiCorrectRatio = [0.6, 0.71, 0.6][rIdx] || 0.65;
}

function lockPlayerContestAnswer() {
  if (contestGame.playerFinished || contestGame.roundSettled) return;
  contestGame.playerFinished = true;
  if (contestGame.firstFinisher === null) {
    contestGame.firstFinisher = 'player';
  }
  checkAndSettleContestRound();
}

function checkAndSettleContestRound() {
  if (!contestGame.playerFinished || !contestGame.aiFinished || contestGame.roundSettled) return;
  contestGame.roundSettled = true;

  let slots = contestGame.slots;
  let totalChars = slots.length;
  let correctChars = 0;

  for (let s of slots) {
    if (s.tileId !== null) {
      let tile = contestGame.tiles.find(t => t.id === s.tileId);
      if (tile && tile.char === s.expectedChar) {
        correctChars++;
      }
    }
  }

  let playerAccPoints = Math.round((correctChars / totalChars) * SCORE_ACCURACY_MAX);
  let playerSpeedPoints = (contestGame.firstFinisher === 'player') ? SCORE_SPEED_BONUS : 0;
  let playerRoundGain = playerAccPoints + playerSpeedPoints;
  contestGame.playerScore += playerRoundGain;

  let aiAccPoints = Math.round(contestGame.aiCorrectRatio * SCORE_ACCURACY_MAX);
  let aiSpeedPoints = (contestGame.firstFinisher === 'ai') ? SCORE_SPEED_BONUS : 0;
  let aiRoundGain = aiAccPoints + aiSpeedPoints;
  contestGame.aiScore += aiRoundGain;

  let speedNote = (contestGame.firstFinisher === 'player')
    ? `率先完卷 +${SCORE_SPEED_BONUS}速度分`
    : `宮女搶先完卷（宮女 +${SCORE_SPEED_BONUS}速度分）`;

  contestGame.roundResultText =
    `你答對 ${correctChars}/${totalChars} 字（+${playerAccPoints}正確分，${speedNote}，本題共 +${playerRoundGain} 分）`;

  if (contestGame.roundIndex >= plumContestBank.length - 1) {
    contestGame.matchFinished = true;
  }
}

// ============================================================
// 5. 御書房「文章辨識遊戲」題庫與狀態設定（答對三題過關）
// ============================================================
const poemQuestionBank = [
  {
    title: "《詠鵝》",
    poem: "鵝、鵝、鵝，\n曲項向天歌。\n白毛浮綠水，\n紅掌撥清波。",
    answer: "駱賓王"
  },
  {
    title: "《回鄉偶書》",
    poem: "少小離家老大回，鄉音無改鬢毛衰。\n兒童相見不相識，笑問客從何處來。",
    answer: "賀知章"
  },
  {
    title: "《楓橋夜泊》",
    poem: "月落烏啼霜滿天，江楓漁火對愁眠。\n姑蘇城外寒山寺，夜半鐘聲到客船。",
    answer: "張繼"
  },
  {
    title: "〈清平調〉",
    poem: "雲想衣裳花想容，春風拂檻露華濃。\n若非群玉山頭見，會向瑤臺月下逢。",
    answer: "李白"
  },
  {
    title: "《黃鶴樓送孟浩然之廣陵》",
    poem: "故人西辭黃鶴樓，煙花三月下揚州。\n孤帆遠影碧空盡，唯見長江天際流。",
    answer: "李白"
  },
  {
    title: "《天淨沙·秋思》",
    poem: "枯藤老樹昏鴉，小橋流水人家，古道西風瘦馬。\n夕陽西下，斷腸人在天涯。",
    answer: "馬致遠"
  }
];

const allAuthorsPool = ["駱賓王", "賀知章", "張繼", "李白", "馬致遠", "杜甫", "白居易", "王維", "蘇軾"];

let bookGame = {
  correctCount: 0,
  usedIndices: [],
  currentQuestion: null,
  options: [],
  optionBoxes: [],
  answered: false,
  selectedOptionIndex: -1,
  isCurrentCorrect: false,
  feedbackMsg: ""
};

let bookNextBtn = {
  x: BASE_W / 2 - 135,
  y: 446,
  w: 270,
  h: 42
};

function initBookGame() {
  bookGame.correctCount = 0;
  bookGame.usedIndices = [];
  hiddenPerformance.bookWrongCount = 0;
  nextBookQuestion();
}

function nextBookQuestion() {
  bookGame.answered = false;
  bookGame.selectedOptionIndex = -1;
  bookGame.isCurrentCorrect = false;
  bookGame.feedbackMsg = "";

  if (bookGame.usedIndices.length >= poemQuestionBank.length) {
    bookGame.usedIndices = [];
  }

  let availableIndices = [];
  for (let i = 0; i < poemQuestionBank.length; i++) {
    if (!bookGame.usedIndices.includes(i)) {
      availableIndices.push(i);
    }
  }
  let chosenIdx = random(availableIndices);
  bookGame.usedIndices.push(chosenIdx);
  bookGame.currentQuestion = poemQuestionBank[chosenIdx];

  let correctAns = bookGame.currentQuestion.answer;
  let distractors = allAuthorsPool.filter(author => author !== correctAns);
  distractors = shuffle(distractors).slice(0, 2);
  bookGame.options = shuffle([correctAns, ...distractors]);

  bookGame.optionBoxes = [];
  let btnW = 200;
  let btnH = 48;
  let gap = 24;
  let totalW = btnW * 3 + gap * 2;
  let startX = (BASE_W - totalW) / 2;
  let startY = 368;

  for (let i = 0; i < 3; i++) {
    bookGame.optionBoxes.push({
      x: startX + i * (btnW + gap),
      y: startY,
      w: btnW,
      h: btnH,
      label: bookGame.options[i]
    });
  }
}

// ============================================================
// 6. 搜證小遊戲「尋找轉心瓶」資料與狀態設定
// ============================================================
let vaseItems = [];
let wrongClicks = [];
let searchDialogText = "請在庫房中仔細搜尋，點擊找出「轉心瓶」以證清白！";
let selectedArtifact = null;
let isBottleFound = false;

let cardCloseBtn = {
  x: BASE_W / 2 - 115,
  y: 382,
  w: 230,
  h: 40
};

// ============================================================
// 7. 嚴格限制的可行走區域：僅限「倚梅園、御書房、景仁宮」門前與聯通宮道
//    （移除偏殿外圍非關卡區域，玩家無法移動至其他區域）
// ============================================================
let walkableRoads = [
  { x: 438, y: 342, w: 84, h: 96 },   // 御書房門前主御道（上下受限，無法往外走）
  { x: 132, y: 344, w: 372, h: 50 },  // 倚梅園 ↔ 御書房 ↔ 景仁宮 橫向聯通宮道
  { x: 504, y: 344, w: 336, h: 50 },  // 續接至景仁宮門前
  { x: 124, y: 318, w: 88, h: 76 },   // 倚梅園宮門前寬敞空間
  { x: 766, y: 318, w: 88, h: 76 }    // 景仁宮宮門前寬敞空間
];

let activeZone = null;

function loadFlexImage(basePath) {
  return loadImage(
    basePath + '.png',
    () => {},
    () => {
      loadImage(
        basePath + '.jpeg',
        (img) => {
          if (basePath === 'assets/bg2') bg2Img = img;
          if (basePath === 'assets/king') kingImg = img;
          if (basePath === 'assets/bg3') bg3Img = img;
          if (basePath === 'assets/yu') yuImg = img;
          if (basePath === 'assets/green') greenVaseImg = img;
          if (basePath === 'assets/white') whiteVaseImg = img;
          if (basePath === 'assets/blue') blueVaseImg = img;
        },
        () => {
          loadImage(basePath + '.jpg', (img) => {
            if (basePath === 'assets/bg2') bg2Img = img;
            if (basePath === 'assets/king') kingImg = img;
            if (basePath === 'assets/bg3') bg3Img = img;
            if (basePath === 'assets/yu') yuImg = img;
            if (basePath === 'assets/green') greenVaseImg = img;
            if (basePath === 'assets/white') whiteVaseImg = img;
            if (basePath === 'assets/blue') blueVaseImg = img;
          });
        }
      );
    }
  );
}

function preload() {
  bgImg = loadImage('assets/palace_map.jpeg');
  playerImg = loadImage('assets/player.png');
  bg1Img = loadImage('assets/bg1.png');
  c1Img = loadImage('assets/c1.png');
  storehouseImg = loadImage('assets/bg1-1.jpeg');

  bg2Img = loadFlexImage('assets/bg2');
  kingImg = loadFlexImage('assets/king');
  bg3Img = loadFlexImage('assets/bg3');
  yuImg = loadFlexImage('assets/yu');

  greenVaseImg = loadFlexImage('assets/green');
  whiteVaseImg = loadFlexImage('assets/white');
  blueVaseImg = loadFlexImage('assets/blue');

  // 預載入三種結局動態 GIF 檔案
  end1Gif = loadImage('assets/end1.gif');
  end2Gif = loadImage('assets/end2.gif');
  end3Gif = loadImage('assets/end3.gif');
}

function startTransition(title, subtitle, nextState, isClear = false, onComplete = null) {
  transition.timer = 0;
  transition.title = title;
  transition.subtitle = subtitle;
  transition.nextState = nextState;
  transition.isClear = isClear;
  transition.onComplete = onComplete;
  gameState = STATE_TRANSITION;
}

// ============================================================
// 三關皆達成後：結算隱藏積分並觸發結局轉場動畫
// ============================================================
function triggerEndingSequence() {
  let totalHiddenScore =
    hiddenPerformance.findScore +
    hiddenPerformance.bookScore +
    hiddenPerformance.contestScore;

  if (totalHiddenScore <= 3) {
    endingState.dialogText = "解鎖結局：倚梅園祈禱。只願能在宮中安穩度日";
    endingState.gifImg = end1Gif;
  } else if (totalHiddenScore <= 6) {
    endingState.dialogText = "解鎖結局：稱霸後宮。才能出眾，掌握權力";
    endingState.gifImg = end2Gif;
  } else {
    endingState.dialogText = "解鎖結局：新皇登基。以德服人，萬民景仰";
    endingState.gifImg = end3Gif;
  }

  endingState.scrollProgress = 0;

  startTransition(
    "【 後宮風雲・終局揭曉 】",
    "「三案皆破，塵埃落定——一紙畫卷緩緩展開，命運終章已然書就……」",
    STATE_ENDING_SCENE,
    true
  );
}

// 統一處理單一關卡達成後的流程（若三關皆達成則銜接結局轉場）
function handleStageCompleted(stageName, clearTitle, clearSubtitle) {
  let targetZone = zones.find(z => z.name === stageName);
  if (targetZone) targetZone.completed = true;
  activeZone = null;
  cursor(ARROW);

  let allCleared = zones.every(z => z.completed);
  if (allCleared) {
    startTransition(clearTitle, clearSubtitle, STATE_TRANSITION, true, () => {
      triggerEndingSequence();
    });
  } else {
    startTransition(clearTitle, clearSubtitle, STATE_EXPLORE, true);
  }
}

// 重置整局遊戲（點擊結局「再玩一次」按鈕時呼叫）
function resetEntireGame() {
  for (let z of zones) {
    z.completed = false;
  }
  player.x = 480;
  player.y = 410;
  player.dir = 'down';
  player.animFrame = 0;
  lockedNotice.text = "";
  lockedNotice.timer = 0;

  hiddenPerformance.findStartMillis = 0;
  hiddenPerformance.findScore = 0;
  hiddenPerformance.bookWrongCount = 0;
  hiddenPerformance.bookScore = 0;
  hiddenPerformance.contestScore = 0;

  isYushuAfterGame = false;
  activeZone = null;
  cursor(ARROW);

  startTransition(
    "【 夢回紫禁・重新啟程 】",
    "「時光流轉，重返宮門之前，這一次又將寫下怎樣的傳奇……」",
    STATE_EXPLORE,
    false
  );
}

function initEvidenceGame() {
  wrongClicks = [];
  selectedArtifact = null;
  isBottleFound = false;
  hiddenPerformance.findStartMillis = millis();
  searchDialogText = "請在庫房中仔細搜尋，點擊找出「轉心瓶」以證清白！";

  vaseItems = [
    {
      id: "green",
      name: "掐絲琺瑯圓口花瓶",
      img: greenVaseImg,
      x: 845, y: 196, w: 35, h: 52,
      dialogMsg: "這不是轉心瓶",
      isTarget: false,
      desc: "掐絲琺瑯圓口花瓶 ，清朝 ，西元1644-1911年。"
    },
    {
      id: "white",
      name: "琺瑯彩花卉瓶",
      img: whiteVaseImg,
      x: 697, y: 248, w: 35, h: 52,
      dialogMsg: "這不是轉心瓶",
      isTarget: false,
      desc: "琺瑯彩花卉瓶，清朝，西元1736-1795年。"
    },
    {
      id: "blue",
      name: "霽青描金游魚轉心瓶",
      img: blueVaseImg,
      x: 452, y: 210, w: 38, h: 55,
      dialogMsg: "找到轉心瓶了！任務達成！",
      isTarget: true,
      desc: "霽青描金游魚轉心瓶，清朝，西元1743年，瓶制奇巧，鏤空旋轉。"
    }
  ];
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  noSmooth();

  pixelFontBuffer = createGraphics(240, 60);
  pixelFontBuffer.noSmooth();
  pixelFontBuffer.pixelDensity(1);

  initEvidenceGame();
  initBookGame();
  initPoemContestGame();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function getViewportTransform() {
  let scaleFactor = min(width / BASE_W, height / BASE_H);
  let offsetX = (width - BASE_W * scaleFactor) / 2;
  let offsetY = (height - BASE_H * scaleFactor) / 2;
  return { scaleFactor, offsetX, offsetY };
}

function screenToBaseCoords(sx, sy) {
  let vp = getViewportTransform();
  return {
    x: (sx - vp.offsetX) / vp.scaleFactor,
    y: (sy - vp.offsetY) / vp.scaleFactor
  };
}

// 嚴格檢查目標座標是否在允許的三關卡區域與聯通宮道內
function isWalkable(tx, ty) {
  if (tx < 120 || tx > 860 || ty < 315 || ty > 442) {
    return false;
  }
  for (let road of walkableRoads) {
    if (tx >= road.x && tx <= road.x + road.w &&
        ty >= road.y && ty <= road.y + road.h) {
      return true;
    }
  }
  return false;
}

function draw() {
  background('#211b19');

  let vp = getViewportTransform();

  push();
  translate(vp.offsetX, vp.offsetY);
  scale(vp.scaleFactor);

  if (gameState === STATE_TRANSITION) {
    drawTransitionScene();
  } else if (gameState === STATE_JINGREN_SCENE) {
    drawJingrenPalaceScene();
  } else if (gameState === STATE_EVIDENCE_GAME) {
    drawEvidenceSearchGame();
  } else if (gameState === STATE_YUSHUFANG_SCENE) {
    drawYushufangScene();
  } else if (gameState === STATE_BOOK_GAME) {
    drawBookIdentificationGame();
  } else if (gameState === STATE_YIMEIYUAN_SCENE) {
    drawYimeiyuanScene();
  } else if (gameState === STATE_POEM_CONTEST_GAME) {
    drawPoemContestGame();
  } else if (gameState === STATE_ENDING_SCENE) {
    drawEndingScrollScene();
  } else {
    imageMode(CORNER);
    image(bgImg, 0, 0, BASE_W, BASE_H);

    drawWalkableRoadHighlights();
    drawZoneMarkersAndPlaques();
    if (gameState === STATE_EXPLORE) {
      updatePlayer();
    }
    drawPlayerCharacter();
    drawTopBanner();
    drawLockedNotice();
  }

  pop();
}

// ============================================================
// 計算並繪製保留 GIF 原始尺寸（不壓縮／不拉伸）的結局畫面
// ============================================================
function getEndingGifDimensions(gifImg) {
  if (!gifImg || !gifImg.width || !gifImg.height) {
    return { w: 480, h: 270 };
  }
  // 優先使用 GIF 原始尺寸；僅在極端超出畫布安全範圍時等比縮小（絕不壓縮變形）
  let maxW = BASE_W - 140;
  let maxH = 310;
  let scaleFit = min(1, maxW / gifImg.width, maxH / gifImg.height);
  return {
    w: gifImg.width * scaleFit,
    h: gifImg.height * scaleFit
  };
}

function drawEndingScrollScene() {
  push();
  background('#140d0b');
  noStroke();
  for (let i = 0; i < 24; i++) {
    let sx = ((i * 197 + frameCount * 0.25) % BASE_W);
    let sy = ((i * 113 + sin(frameCount * 0.02 + i) * 18) % BASE_H);
    let sa = map(sin(frameCount * 0.05 + i), -1, 1, 50, 170);
    fill(245, 205, 110, sa);
    ellipse(sx, sy, 3, 3);
  }

  if (endingState.scrollProgress < 1) {
    endingState.scrollProgress = min(1, endingState.scrollProgress + 0.024);
  }
  let easeProgress = 1 - pow(1 - endingState.scrollProgress, 3);

  let gifDims = getEndingGifDimensions(endingState.gifImg);
  let maxScrollW = constrain(gifDims.w + 130, 560, BASE_W - 60);
  let scrollH = constrain(gifDims.h + 54, 240, 355);

  let curScrollW = lerp(70, maxScrollW, easeProgress);
  let scrollCenterX = BASE_W / 2;
  let scrollY = 24;
  let scrollLeft = scrollCenterX - curScrollW / 2;
  let scrollRight = scrollCenterX + curScrollW / 2;

  noStroke();
  fill(0, 0, 0, 150);
  rect(scrollLeft + 8, scrollY + 10, curScrollW, scrollH, 4);

  fill('#b58938');
  stroke('#6e4714');
  strokeWeight(3);
  rect(scrollLeft, scrollY, curScrollW, scrollH, 4);

  if (curScrollW > 46) {
    fill('#fcf4de');
    stroke('#d4a64a');
    strokeWeight(2);
    rect(scrollLeft + 18, scrollY + 14, curScrollW - 36, scrollH - 28, 3);

    stroke(172, 52, 46, 150);
    strokeWeight(1.5);
    noFill();
    rect(scrollLeft + 24, scrollY + 20, curScrollW - 48, scrollH - 40, 2);
  }

  // 以原始尺寸（或等比不壓縮）繪製結局 GIF
  if (easeProgress > 0.55 && endingState.gifImg) {
    let mediaAlpha = map(easeProgress, 0.55, 1, 0, 255);
    push();
    tint(255, mediaAlpha);
    imageMode(CENTER);
    let gifCenterY = scrollY + scrollH / 2;
    noStroke();
    fill(40, 24, 16, mediaAlpha * 0.25);
    rect(scrollCenterX - gifDims.w / 2 - 4, gifCenterY - gifDims.h / 2 - 4, gifDims.w + 8, gifDims.h + 8, 6);
    image(endingState.gifImg, scrollCenterX, gifCenterY, gifDims.w, gifDims.h);
    noTint();
    pop();
  }

  drawScrollRollerRod(scrollLeft, scrollY, scrollH);
  drawScrollRollerRod(scrollRight, scrollY, scrollH);

  if (easeProgress > 0.85) {
    let uiAlpha = map(easeProgress, 0.85, 1, 0, 255);
    push();
    let bw = 780;
    let bh = 112;
    let bx = (BASE_W - bw) / 2;
    let by = min(BASE_H - bh - 14, scrollY + scrollH + 22);

    noStroke();
    fill(10, 6, 5, uiAlpha * 0.6);
    rect(bx + 5, by + 6, bw, bh, 8);

    fill(254, 248, 234, uiAlpha);
    stroke(172, 52, 46, uiAlpha);
    strokeWeight(3.5);
    rect(bx, by, bw, bh, 8);

    stroke(230, 182, 65, uiAlpha);
    strokeWeight(1.5);
    rect(bx + 5, by + 5, bw - 10, bh - 10, 5);

    fill(168, 50, 45, uiAlpha);
    stroke(235, 192, 85, uiAlpha);
    strokeWeight(2);
    rect(bx + 24, by - 15, 128, 28, 5);
    tint(255, uiAlpha);
    drawPixelText("終章結局", bx + 88, by - 1, 14, '#fff6d6', null);
    noTint();

    noStroke();
    fill(58, 34, 24, uiAlpha);
    textAlign(LEFT, CENTER);
    textSize(20);
    textStyle(BOLD);
    text(endingState.dialogText, bx + 28, by + bh / 2 + 2, bw - 255, 70);

    replayBtn.x = bx + bw - 210;
    replayBtn.y = by + (bh - 46) / 2 + 2;
    replayBtn.w = 184;
    replayBtn.h = 46;

    let mouseBase = screenToBaseCoords(mouseX, mouseY);
    let isHover = (
      mouseBase.x >= replayBtn.x &&
      mouseBase.x <= replayBtn.x + replayBtn.w &&
      mouseBase.y >= replayBtn.y &&
      mouseBase.y <= replayBtn.y + replayBtn.h
    );
    cursor(isHover ? HAND : ARROW);

    fill(isHover ? '#c93b34' : '#9e2a24');
    stroke(isHover ? '#fff099' : '#e6b641');
    strokeWeight(3);
    rect(replayBtn.x, replayBtn.y, replayBtn.w, replayBtn.h, 7);

    stroke(255, 235, 165, 160);
    strokeWeight(1.5);
    rect(replayBtn.x + 4, replayBtn.y + 4, replayBtn.w - 8, replayBtn.h - 8, 5);

    drawPixelText("再玩一次", replayBtn.x + replayBtn.w / 2, replayBtn.y + replayBtn.h / 2, 16, '#ffee9b', '#4a1814');
    pop();
  }
  pop();
}

function drawScrollRollerRod(centerX, topY, heightVal) {
  push();
  let rodW = 22;
  let extraH = 16;

  fill('#4a2511');
  stroke('#261106');
  strokeWeight(2);
  rect(centerX - rodW / 2, topY - extraH, rodW, heightVal + extraH * 2, 5);

  noStroke();
  fill(145, 85, 45, 140);
  rect(centerX - rodW / 2 + 4, topY - extraH + 2, 4, heightVal + extraH * 2 - 4, 2);

  fill('#e6b641');
  stroke('#7a5214');
  strokeWeight(2);
  rect(centerX - rodW / 2 - 2, topY - extraH - 6, rodW + 4, 10, 3);
  rect(centerX - rodW / 2 - 2, topY + heightVal + extraH - 4, rodW + 4, 10, 3);
  pop();
}

function drawWalkableRoadHighlights() {
  push();
  noStroke();
  let pulseAlpha = map(sin(frameCount * 0.06), -1, 1, 24, 42);
  fill(255, 242, 175, pulseAlpha);
  for (let road of walkableRoads) {
    rect(road.x, road.y, road.w, road.h, 8);
  }
  pop();
}

function drawLockedNotice() {
  if (lockedNotice.timer <= 0) return;
  lockedNotice.timer--;
  let alpha = map(lockedNotice.timer, 0, 90, 0, 255);
  push();
  noStroke();
  fill(35, 25, 20, alpha * 0.9);
  rect(BASE_W / 2 - 190, 52, 380, 28, 6);
  tint(255, alpha);
  drawPixelText(lockedNotice.text, BASE_W / 2, 66, 13, '#a5d6a7', null);
  noTint();
  pop();
}

// ============================================================
// 倚梅園小遊戲：「才女比試」
// ============================================================
function drawPoemContestGame() {
  push();
  imageMode(CORNER);
  if (bg3Img) {
    image(bg3Img, 0, 0, BASE_W, BASE_H);
    tint(255, 95);
    image(bg3Img, -4, 0, BASE_W, BASE_H);
    image(bg3Img, 4, 0, BASE_W, BASE_H);
    image(bg3Img, 0, -4, BASE_W, BASE_H);
    image(bg3Img, 0, 4, BASE_W, BASE_H);
    noTint();
  }
  noStroke();
  fill(15, 10, 8, 175);
  rect(0, 0, BASE_W, BASE_H);

  if (!contestGame.aiFinished && !contestGame.roundSettled) {
    contestGame.aiProgress += 1 / contestGame.aiDurationFrames;
    if (contestGame.aiProgress >= 1) {
      contestGame.aiProgress = 1;
      contestGame.aiFinished = true;
      if (contestGame.firstFinisher === null) {
        contestGame.firstFinisher = 'ai';
      }
      checkAndSettleContestRound();
    }
  }

  contestGame.playerDisplayScore = lerp(contestGame.playerDisplayScore, contestGame.playerScore, 0.14);
  contestGame.aiDisplayScore = lerp(contestGame.aiDisplayScore, contestGame.aiScore, 0.14);
  if (abs(contestGame.playerDisplayScore - contestGame.playerScore) < 0.3) {
    contestGame.playerDisplayScore = contestGame.playerScore;
  }
  if (abs(contestGame.aiDisplayScore - contestGame.aiScore) < 0.3) {
    contestGame.aiDisplayScore = contestGame.aiScore;
  }

  fill(45, 22, 18, 235);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(BASE_W / 2 - 290, 12, 580, 34, 6);
  drawPixelText(
    `【 才女比試・第 ${contestGame.roundIndex + 1} / 3 題 】  正確率分(100) ＋ 搶先速度分(25)`,
    BASE_W / 2,
    29,
    14,
    '#ffee9b',
    null
  );

  drawVerticalScoreBar(
    42,
    92,
    "玩家",
    playerImg,
    contestGame.playerDisplayScore,
    '#2e7d32',
    '#81c784',
    contestGame.playerFinished ? "已完卷鎖定！" : "拖曳填字中…"
  );

  let aiStatusText = contestGame.aiFinished
    ? "宮女已完卷！"
    : `宮女填寫中 ${floor(contestGame.aiProgress * 100)}%`;
  drawVerticalScoreBar(
    BASE_W - 152,
    92,
    "倚梅園宮女",
    yuImg,
    contestGame.aiDisplayScore,
    '#b71c1c',
    '#ef9a9a',
    aiStatusText,
    contestGame.aiProgress
  );

  let mw = 610;
  let mh = 388;
  let mx = (BASE_W - mw) / 2;
  let my = 58;

  noStroke();
  fill(10, 6, 5, 130);
  rect(mx + 8, my + 8, mw, mh, 10);

  fill(254, 249, 238);
  stroke(172, 52, 46);
  strokeWeight(4);
  rect(mx, my, mw, mh, 10);

  stroke(230, 182, 65);
  strokeWeight(2);
  rect(mx + 6, my + 6, mw - 12, mh - 12, 6);

  noStroke();
  fill(135, 78, 52);
  textAlign(CENTER, TOP);
  textSize(13.5);
  textStyle(BOLD);
  text("請將下方字牌拖曳排入下半句空格（填滿即自動交卷搶速度分！）", BASE_W / 2, my + 16);

  let currentQ = plumContestBank[contestGame.roundIndex];
  drawPixelText(`第 ${contestGame.roundIndex + 1} 題・詠梅名句`, BASE_W / 2, my + 50, 16, '#9e2a24', null);

  noStroke();
  fill(245, 236, 216);
  rect(mx + 45, my + 72, mw - 90, 56, 8);
  fill(48, 28, 18);
  textAlign(CENTER, CENTER);
  textSize(23);
  textStyle(BOLD);
  text(`上半句：${currentQ.upper}`, BASE_W / 2, my + 100);

  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  let anyHover = false;

  for (let s of contestGame.slots) {
    let isSlotHover = (
      contestGame.draggingTile !== null &&
      mouseBase.x >= s.x && mouseBase.x <= s.x + s.w &&
      mouseBase.y >= s.y && mouseBase.y <= s.y + s.h
    );

    fill(isSlotHover ? '#ffe8a3' : '#f3e5c8');
    stroke(isSlotHover ? '#c93b34' : '#b8860b');
    strokeWeight(isSlotHover ? 3 : 2);
    rect(s.x, s.y, s.w, s.h, 7);

    if (contestGame.roundSettled) {
      let placedTile = contestGame.tiles.find(t => t.id === s.tileId);
      let isRight = (placedTile && placedTile.char === s.expectedChar);
      noStroke();
      fill(isRight ? '#2e7d32' : '#c62828');
      textAlign(CENTER, TOP);
      textSize(12);
      textStyle(BOLD);
      text(isRight ? "✓" : `正:${s.expectedChar}`, s.x + s.w / 2, s.y + s.h + 3);
    }
  }

  noStroke();
  fill(238, 226, 202, 180);
  rect(mx + 35, 326, mw - 70, 76, 8);

  for (let tile of contestGame.tiles) {
    if (contestGame.draggingTile && tile.id === contestGame.draggingTile.id) continue;

    let isTileHover = (
      !contestGame.playerFinished &&
      mouseBase.x >= tile.x && mouseBase.x <= tile.x + tile.w &&
      mouseBase.y >= tile.y && mouseBase.y <= tile.y + tile.h
    );
    if (isTileHover) anyHover = true;

    drawContestTile(tile, isTileHover, false);
  }

  if (contestGame.draggingTile !== null) {
    contestGame.draggingTile.x = mouseBase.x - contestGame.dragOffsetX;
    contestGame.draggingTile.y = mouseBase.y - contestGame.dragOffsetY;
    anyHover = true;
    drawContestTile(contestGame.draggingTile, true, true);
  }

  if (!contestGame.roundSettled) {
    if (!contestGame.playerFinished) {
      let isSubmitHover = (
        mouseBase.x >= contestActionBtn.x &&
        mouseBase.x <= contestActionBtn.x + contestActionBtn.w &&
        mouseBase.y >= contestActionBtn.y &&
        mouseBase.y <= contestActionBtn.y + contestActionBtn.h
      );
      if (isSubmitHover) anyHover = true;

      fill(isSubmitHover ? '#c93b34' : '#9e2a24');
      stroke('#e6b641');
      strokeWeight(2.5);
      rect(contestActionBtn.x, contestActionBtn.y, contestActionBtn.w, contestActionBtn.h, 7);
      drawPixelText("提前交卷鎖定答案", BASE_W / 2, contestActionBtn.y + contestActionBtn.h / 2, 14, '#ffee9b', null);
    } else {
      noStroke();
      fill('rgba(46, 125, 50, 0.92)');
      rect(BASE_W / 2 - 220, 468, 440, 40, 7);
      fill('#fff8dc');
      textAlign(CENTER, CENTER);
      textSize(15);
      textStyle(BOLD);
      text("妳已率先完成填答！正在等候倚梅園宮女落筆……", BASE_W / 2, 488);
    }
  } else {
    noStroke();
    fill('rgba(45, 22, 18, 0.94)');
    rect(BASE_W / 2 - 290, 456, 580, 28, 5);
    fill('#ffeb9b');
    textAlign(CENTER, CENTER);
    textSize(13.5);
    textStyle(BOLD);
    text(contestGame.roundResultText, BASE_W / 2, 470);

    let btnY = 490;
    let isNextHover = (
      mouseBase.x >= contestActionBtn.x &&
      mouseBase.x <= contestActionBtn.x + contestActionBtn.w &&
      mouseBase.y >= btnY &&
      mouseBase.y <= btnY + 38
    );
    if (isNextHover) anyHover = true;

    let isWin = (contestGame.playerScore >= contestGame.aiScore);
    let btnLabel = !contestGame.matchFinished
      ? "進入下一題比試"
      : (isWin ? "才華勝出・完成比試" : "略遜一籌・完成比試");

    fill(contestGame.matchFinished ? (isWin ? '#2e7d32' : '#7b3f1d') : '#9e2a24');
    stroke('#e6b641');
    strokeWeight(2.5);
    rect(contestActionBtn.x, btnY, contestActionBtn.w, 38, 7);
    drawPixelText(btnLabel, BASE_W / 2, btnY + 19, 14, '#ffee9b', null);
  }

  cursor(anyHover ? HAND : ARROW);
  pop();
}

function drawContestTile(tile, isHover, isDragging) {
  push();
  noStroke();
  fill(15, 10, 8, isDragging ? 130 : 70);
  rect(tile.x + (isDragging ? 5 : 2), tile.y + (isDragging ? 6 : 3), tile.w, tile.h, 6);

  let fillCol = isHover ? '#fff3cd' : '#fffdf7';
  let strokeCol = isHover ? '#c93b34' : '#8d5524';
  let txtCol = '#3e2214';

  if (contestGame.roundSettled && tile.slotIndex >= 0) {
    let slot = contestGame.slots[tile.slotIndex];
    if (slot && tile.char === slot.expectedChar) {
      fillCol = '#2e7d32';
      strokeCol = '#a5d6a7';
      txtCol = '#ffee9b';
    } else {
      fillCol = '#b71c1c';
      strokeCol = '#ef9a9a';
      txtCol = '#ffffff';
    }
  }

  fill(fillCol);
  stroke(strokeCol);
  strokeWeight(isDragging ? 3 : 2.5);
  rect(tile.x, tile.y, tile.w, tile.h, 6);

  drawPixelText(tile.char, tile.x + tile.w / 2, tile.y + tile.h / 2, 19, txtCol, null);
  pop();
}

function drawVerticalScoreBar(x, y, roleName, avatarImg, displayScore, barFillCol, barGlowCol, statusText, aiAnimProgress = -1) {
  push();
  let panelW = 110;
  let panelH = 385;

  fill(36, 20, 16, 230);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(x, y, panelW, panelH, 8);

  drawPixelText(roleName, x + panelW / 2, y + 18, 12.5, '#ffee9b', null);

  let bob = (aiAnimProgress >= 0 && aiAnimProgress < 1) ? sin(frameCount * 0.25) * 2.5 : 0;
  imageMode(CENTER);
  if (avatarImg) {
    image(avatarImg, x + panelW / 2, y + 72 + bob, 66, 86);
  }

  drawPixelText(`${round(displayScore)} 分`, x + panelW / 2, y + 128, 15, barGlowCol, null);

  let barW = 28;
  let barH = 195;
  let barX = x + (panelW - barW) / 2;
  let barY = y + 146;

  fill(18, 12, 10);
  stroke(180, 140, 75);
  strokeWeight(1.5);
  rect(barX, barY, barW, barH, 5);

  let maxTotalScore = 375;
  let fillRatio = constrain(displayScore / maxTotalScore, 0, 1);
  let filledH = barH * fillRatio;

  if (filledH > 0) {
    noStroke();
    fill(barFillCol);
    rect(barX + 2, barY + barH - filledH + 2, barW - 4, max(0, filledH - 4), 3);

    fill(barGlowCol);
    rect(barX + 2, barY + barH - filledH + 2, barW - 4, min(6, filledH), 2);
  }

  stroke(255, 235, 180, 70);
  strokeWeight(1);
  for (let k = 1; k <= 3; k++) {
    let tickY = barY + barH - (barH * (k / 3));
    line(barX + 3, tickY, barX + barW - 3, tickY);
  }

  noStroke();
  fill(245, 228, 195);
  textAlign(CENTER, TOP);
  textSize(11);
  textStyle(BOLD);
  text(statusText, x + panelW / 2, barY + barH + 8);

  if (aiAnimProgress >= 0 && aiAnimProgress < 1) {
    fill(20, 14, 12);
    rect(x + 14, barY + barH + 25, panelW - 28, 6, 3);
    fill('#ffca28');
    rect(x + 14, barY + barH + 25, (panelW - 28) * aiAnimProgress, 6, 3);
  }
  pop();
}

function drawTransitionScene() {
  push();
  transition.timer++;

  let alpha = 255;
  if (transition.timer < 30) {
    alpha = map(transition.timer, 0, 30, 0, 255);
  } else if (transition.timer > transition.duration - 25) {
    alpha = map(transition.timer, transition.duration - 25, transition.duration, 255, 0);
  }

  noStroke();
  fill(10, 7, 6);
  rect(0, 0, BASE_W, BASE_H);

  stroke(230, 182, 65, alpha * (transition.isClear ? 0.85 : 0.45));
  strokeWeight(transition.isClear ? 2.5 : 1.5);
  noFill();
  rect(45, 45, BASE_W - 90, BASE_H - 90, 8);

  if (transition.isClear) {
    stroke(230, 182, 65, alpha * 0.4);
    strokeWeight(1);
    rect(53, 53, BASE_W - 106, BASE_H - 106, 6);
  }

  push();
  tint(255, alpha);
  drawPixelText(
    transition.title,
    BASE_W / 2,
    BASE_H / 2 - 36,
    26,
    transition.isClear ? '#ffe066' : '#ffeb9b',
    null
  );
  pop();

  stroke(230, 182, 65, alpha * 0.85);
  strokeWeight(2);
  line(BASE_W / 2 - 160, BASE_H / 2, BASE_W / 2 + 160, BASE_H / 2);

  noStroke();
  fill(245, 232, 205, alpha);
  textAlign(CENTER, TOP);
  textSize(18);
  textStyle(BOLD);
  text(transition.subtitle, BASE_W / 2, BASE_H / 2 + 24);

  fill(190, 175, 150, alpha * 0.65);
  textAlign(RIGHT, BOTTOM);
  textSize(12.5);
  textStyle(NORMAL);
  text("（按 [空白鍵] 或點擊畫面繼續）", BASE_W - 65, BASE_H - 58);

  if (transition.timer >= transition.duration) {
    if (transition.onComplete) {
      let cb = transition.onComplete;
      transition.onComplete = null;
      cb();
    } else {
      gameState = transition.nextState;
    }
  }
  pop();
}

function drawYimeiyuanScene() {
  push();
  imageMode(CORNER);
  if (bg3Img) {
    image(bg3Img, 0, 0, BASE_W, BASE_H);
    tint(255, 95);
    image(bg3Img, -4, 0, BASE_W, BASE_H);
    image(bg3Img, 4, 0, BASE_W, BASE_H);
    image(bg3Img, 0, -4, BASE_W, BASE_H);
    image(bg3Img, 0, 4, BASE_W, BASE_H);
    noTint();
  }

  noStroke();
  fill(15, 10, 8, 155);
  rect(0, 0, BASE_W, BASE_H);

  fill(45, 22, 18, 225);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(BASE_W / 2 - 140, 16, 280, 36, 6);
  drawPixelText("【 倚 梅 園 】", BASE_W / 2, 34, 17, '#ffee9b', null);

  let currentLine = yimeiyuanScript[yimeiScriptIndex];
  let isPlayerSpeaking = (currentLine.side === 'left');
  let isYuSpeaking = (currentLine.side === 'right');

  let bw = 760;
  let bh = 135;
  let bx = (BASE_W - bw) / 2;
  let by = BASE_H - bh - 22;

  push();
  let leftX = bx + 115;
  let leftY = by - 55 + (isPlayerSpeaking ? -6 : 0);
  imageMode(CENTER);
  if (!isPlayerSpeaking && !showContestBtn) {
    tint(150, 140, 140);
  }
  noStroke();
  fill(0, 0, 0, 90);
  ellipse(leftX, by + 2, 95, 22);
  image(playerImg, leftX, leftY, 135, 180);
  noTint();
  pop();

  push();
  let rightX = bx + bw - 115;
  let rightY = by - 55 + (isYuSpeaking ? -6 : 0);
  imageMode(CENTER);
  if (!isYuSpeaking && !showContestBtn) {
    tint(150, 140, 140);
  }
  noStroke();
  fill(0, 0, 0, 90);
  ellipse(rightX, by + 2, 95, 22);
  if (yuImg) {
    image(yuImg, rightX, rightY, 135, 180);
  }
  noTint();
  pop();

  noStroke();
  fill(15, 10, 8, 110);
  rect(bx + 6, by + 6, bw, bh, 8);

  fill(254, 248, 234, 252);
  stroke(172, 52, 46);
  strokeWeight(3.5);
  rect(bx, by, bw, bh, 8);

  stroke(230, 182, 65);
  strokeWeight(1.5);
  rect(bx + 5, by + 5, bw - 10, bh - 10, 5);

  let tagW = isPlayerSpeaking ? 110 : 145;
  let tagH = 30;
  let tagX = isPlayerSpeaking ? (bx + 24) : (bx + bw - tagW - 24);
  let tagY = by - 16;
  fill(isPlayerSpeaking ? '#3d6e58' : '#a8322d');
  stroke(235, 192, 85);
  strokeWeight(2);
  rect(tagX, tagY, tagW, tagH, 5);
  drawPixelText(currentLine.speaker, tagX + tagW / 2, tagY + tagH / 2, 14, '#fff6d6', null);

  noStroke();
  fill(58, 34, 24);
  textAlign(LEFT, TOP);
  textSize(20);
  textStyle(BOLD);
  textLeading(30);
  text(currentLine.text, bx + 32, by + 28, bw - 64, 75);

  if (!showContestBtn) {
    let blinkAlpha = map(sin(frameCount * 0.12), -1, 1, 130, 255);
    fill(172, 52, 46, blinkAlpha);
    textAlign(RIGHT, BOTTOM);
    textSize(14);
    textStyle(BOLD);
    text("▼ 按 [空白鍵] 繼續對話", bx + bw - 22, by + bh - 14);
  } else {
    drawContestActionButton();
  }
  pop();
}

function drawContestActionButton() {
  push();
  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  let isHover = (
    mouseBase.x >= contestBtn.x &&
    mouseBase.x <= contestBtn.x + contestBtn.w &&
    mouseBase.y >= contestBtn.y &&
    mouseBase.y <= contestBtn.y + contestBtn.h
  );
  cursor(isHover ? HAND : ARROW);

  noStroke();
  fill(15, 10, 8, 130);
  rect(contestBtn.x + 5, contestBtn.y + 6, contestBtn.w, contestBtn.h, 8);

  fill(isHover ? '#c93b34' : '#9e2a24');
  stroke(isHover ? '#fff099' : '#e6b641');
  strokeWeight(3.5);
  rect(contestBtn.x, contestBtn.y, contestBtn.w, contestBtn.h, 8);

  stroke(255, 235, 165, 160);
  strokeWeight(1.5);
  rect(contestBtn.x + 5, contestBtn.y + 5, contestBtn.w - 10, contestBtn.h - 10, 5);

  drawPixelText("進入比試", BASE_W / 2, contestBtn.y + contestBtn.h / 2, 18, '#ffee9b', '#4a1814');

  noStroke();
  fill(255, 238, 185, 220);
  textAlign(CENTER, TOP);
  textSize(13);
  text("（點擊按鈕或按 Enter 進入才女比試）", BASE_W / 2, contestBtn.y + contestBtn.h + 10);
  pop();
}

function drawBookIdentificationGame() {
  push();
  imageMode(CORNER);
  if (bg2Img) {
    image(bg2Img, 0, 0, BASE_W, BASE_H);
    tint(255, 95);
    image(bg2Img, -4, 0, BASE_W, BASE_H);
    image(bg2Img, 4, 0, BASE_W, BASE_H);
    image(bg2Img, 0, -4, BASE_W, BASE_H);
    image(bg2Img, 0, 4, BASE_W, BASE_H);
    noTint();
  }
  noStroke();
  fill(15, 10, 8, 175);
  rect(0, 0, BASE_W, BASE_H);

  fill(45, 22, 18, 235);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(BASE_W / 2 - 260, 14, 520, 34, 6);
  drawPixelText(
    `【 文章辨識・明辨真偽 】  已答對：${bookGame.correctCount} / 3 題`,
    BASE_W / 2,
    31,
    15,
    '#ffee9b',
    null
  );

  let mw = 700;
  let mh = 365;
  let mx = (BASE_W - mw) / 2;
  let my = 62;

  noStroke();
  fill(10, 6, 5, 130);
  rect(mx + 8, my + 8, mw, mh, 10);

  fill(254, 249, 238);
  stroke(172, 52, 46);
  strokeWeight(4);
  rect(mx, my, mw, mh, 10);

  stroke(230, 182, 65);
  strokeWeight(2);
  rect(mx + 6, my + 6, mw - 12, mh - 12, 6);

  noStroke();
  fill(135, 78, 52);
  textAlign(CENTER, TOP);
  textSize(14);
  textStyle(BOLD);
  text("請細讀下列詩詞作品，選出正確的作者以證清白：", BASE_W / 2, my + 18);

  if (bookGame.currentQuestion) {
    drawPixelText(bookGame.currentQuestion.title, BASE_W / 2, my + 56, 21, '#9e2a24', null);

    stroke(215, 168, 70, 180);
    strokeWeight(1.5);
    line(BASE_W / 2 - 140, my + 78, BASE_W / 2 + 140, my + 78);

    noStroke();
    fill(245, 236, 216);
    rect(mx + 55, my + 90, mw - 110, 150, 8);

    fill(48, 28, 18);
    textAlign(CENTER, CENTER);
    textSize(20);
    textStyle(BOLD);
    textLeading(34);
    text(bookGame.currentQuestion.poem, BASE_W / 2, my + 165);
  }

  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  let anyHover = false;

  for (let i = 0; i < bookGame.optionBoxes.length; i++) {
    let box = bookGame.optionBoxes[i];
    let isHover = (
      !bookGame.answered &&
      mouseBase.x >= box.x &&
      mouseBase.x <= box.x + box.w &&
      mouseBase.y >= box.y &&
      mouseBase.y <= box.y + box.h
    );
    if (isHover) anyHover = true;

    let btnFill = isHover ? '#f5e2b8' : '#fffaf0';
    let btnStroke = isHover ? '#c93b34' : '#b8860b';
    let txtColor = '#4a281c';

    if (bookGame.answered) {
      let isThisCorrectAns = (box.label === bookGame.currentQuestion.answer);
      if (isThisCorrectAns) {
        btnFill = '#2e7d32';
        btnStroke = '#a5d6a7';
        txtColor = '#ffee9b';
      } else if (i === bookGame.selectedOptionIndex) {
        btnFill = '#b71c1c';
        btnStroke = '#ef9a9a';
        txtColor = '#ffffff';
      } else {
        btnFill = '#ede4d3';
        btnStroke = '#bcaaa4';
        txtColor = '#8d6e63';
      }
    }

    noStroke();
    fill(20, 12, 8, 70);
    rect(box.x + 3, box.y + 4, box.w, box.h, 7);

    fill(btnFill);
    stroke(btnStroke);
    strokeWeight(3);
    rect(box.x, box.y, box.w, box.h, 7);

    let prefix = ["甲、", "乙、", "丙、"][i];
    drawPixelText(prefix + box.label, box.x + box.w / 2, box.y + box.h / 2, 16, txtColor, null);
  }

  if (bookGame.answered) {
    noStroke();
    fill(bookGame.isCurrentCorrect ? 'rgba(27, 94, 32, 0.92)' : 'rgba(158, 42, 36, 0.92)');
    rect(BASE_W / 2 - 260, 496, 520, 32, 6);
    fill('#fff8dc');
    textAlign(CENTER, CENTER);
    textSize(15);
    textStyle(BOLD);
    text(bookGame.feedbackMsg, BASE_W / 2, 512);

    let isNextHover = (
      mouseBase.x >= bookNextBtn.x &&
      mouseBase.x <= bookNextBtn.x + bookNextBtn.w &&
      mouseBase.y >= bookNextBtn.y &&
      mouseBase.y <= bookNextBtn.y + bookNextBtn.h
    );
    if (isNextHover) anyHover = true;

    let isClearedAll = (bookGame.correctCount >= 3);
    fill(isClearedAll ? (isNextHover ? '#388e3c' : '#2e7d32') : (isNextHover ? '#c93b34' : '#9e2a24'));
    stroke('#e6b641');
    strokeWeight(2.5);
    rect(bookNextBtn.x, bookNextBtn.y, bookNextBtn.w, bookNextBtn.h, 7);

    drawPixelText(
      isClearedAll ? "完成鑑識並呈報皇上" : "繼續下一題",
      BASE_W / 2,
      bookNextBtn.y + bookNextBtn.h / 2,
      15,
      '#ffee9b',
      null
    );
  }

  cursor(anyHover ? HAND : ARROW);
  pop();
}

function drawYushufangScene() {
  push();
  imageMode(CORNER);
  if (bg2Img) {
    image(bg2Img, 0, 0, BASE_W, BASE_H);
    tint(255, 95);
    image(bg2Img, -4, 0, BASE_W, BASE_H);
    image(bg2Img, 4, 0, BASE_W, BASE_H);
    image(bg2Img, 0, -4, BASE_W, BASE_H);
    image(bg2Img, 0, 4, BASE_W, BASE_H);
    noTint();
  }

  noStroke();
  fill(15, 10, 8, 155);
  rect(0, 0, BASE_W, BASE_H);

  fill(45, 22, 18, 225);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(BASE_W / 2 - 140, 16, 280, 36, 6);
  drawPixelText("【 御 書 房 】", BASE_W / 2, 34, 17, '#ffee9b', null);

  let activeScript = isYushuAfterGame ? yushufangAfterScript : yushufangScript;
  let currentLine = activeScript[yushuScriptIndex];
  let isPlayerSpeaking = (currentLine.side === 'left');
  let isKingSpeaking = (currentLine.side === 'right');

  let bw = 760;
  let bh = 135;
  let bx = (BASE_W - bw) / 2;
  let by = BASE_H - bh - 22;

  push();
  let leftX = bx + 115;
  let leftY = by - 55 + (isPlayerSpeaking ? -6 : 0);
  imageMode(CENTER);
  if (!isPlayerSpeaking && !showConfirmBookBtn) {
    tint(150, 140, 140);
  }
  noStroke();
  fill(0, 0, 0, 90);
  ellipse(leftX, by + 2, 95, 22);
  image(playerImg, leftX, leftY, 135, 180);
  noTint();
  pop();

  push();
  let rightX = bx + bw - 115;
  let rightY = by - 55 + (isKingSpeaking ? -6 : 0);
  imageMode(CENTER);
  if (!isKingSpeaking && !showConfirmBookBtn) {
    tint(150, 140, 140);
  }
  noStroke();
  fill(0, 0, 0, 90);
  ellipse(rightX, by + 2, 95, 22);
  if (kingImg) {
    image(kingImg, rightX, rightY, 135, 180);
  }
  noTint();
  pop();

  noStroke();
  fill(15, 10, 8, 110);
  rect(bx + 6, by + 6, bw, bh, 8);

  fill(254, 248, 234, 252);
  stroke(172, 52, 46);
  strokeWeight(3.5);
  rect(bx, by, bw, bh, 8);

  stroke(230, 182, 65);
  strokeWeight(1.5);
  rect(bx + 5, by + 5, bw - 10, bh - 10, 5);

  let tagW = 110;
  let tagH = 30;
  let tagX = isPlayerSpeaking ? (bx + 24) : (bx + bw - tagW - 24);
  let tagY = by - 16;
  fill(isPlayerSpeaking ? '#3d6e58' : '#b8860b');
  stroke(235, 192, 85);
  strokeWeight(2);
  rect(tagX, tagY, tagW, tagH, 5);
  drawPixelText(currentLine.speaker, tagX + tagW / 2, tagY + tagH / 2, 14, '#fff6d6', null);

  noStroke();
  fill(58, 34, 24);
  textAlign(LEFT, TOP);
  textSize(20);
  textStyle(BOLD);
  textLeading(30);
  text(currentLine.text, bx + 32, by + 28, bw - 64, 75);

  if (!showConfirmBookBtn) {
    let blinkAlpha = map(sin(frameCount * 0.12), -1, 1, 130, 255);
    fill(172, 52, 46, blinkAlpha);
    textAlign(RIGHT, BOTTOM);
    textSize(14);
    textStyle(BOLD);
    text("▼ 按 [空白鍵] 繼續對話", bx + bw - 22, by + bh - 14);
  } else {
    drawConfirmBookActionButton();
  }
  pop();
}

function drawConfirmBookActionButton() {
  push();
  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  let isHover = (
    mouseBase.x >= confirmBookBtn.x &&
    mouseBase.x <= confirmBookBtn.x + confirmBookBtn.w &&
    mouseBase.y >= confirmBookBtn.y &&
    mouseBase.y <= confirmBookBtn.y + confirmBookBtn.h
  );
  cursor(isHover ? HAND : ARROW);

  noStroke();
  fill(15, 10, 8, 130);
  rect(confirmBookBtn.x + 5, confirmBookBtn.y + 6, confirmBookBtn.w, confirmBookBtn.h, 8);

  if (isYushuAfterGame) {
    fill(isHover ? '#388e3c' : '#2e7d32');
  } else {
    fill(isHover ? '#c93b34' : '#9e2a24');
  }
  stroke(isHover ? '#fff099' : '#e6b641');
  strokeWeight(3.5);
  rect(confirmBookBtn.x, confirmBookBtn.y, confirmBookBtn.w, confirmBookBtn.h, 8);

  stroke(255, 235, 165, 160);
  strokeWeight(1.5);
  rect(confirmBookBtn.x + 5, confirmBookBtn.y + 5, confirmBookBtn.w - 10, confirmBookBtn.h - 10, 5);

  drawPixelText(
    isYushuAfterGame ? "謝恩並返回地圖" : "確認書籍",
    BASE_W / 2,
    confirmBookBtn.y + confirmBookBtn.h / 2,
    18,
    '#ffee9b',
    '#4a1814'
  );

  noStroke();
  fill(255, 238, 185, 220);
  textAlign(CENTER, TOP);
  textSize(13);
  text(
    isYushuAfterGame ? "（點擊按鈕或按 Enter 完成御書房關卡）" : "（點擊按鈕或按 Enter 進入文章辨識遊戲）",
    BASE_W / 2,
    confirmBookBtn.y + confirmBookBtn.h + 10
  );
  pop();
}

function drawEvidenceSearchGame() {
  push();
  imageMode(CORNER);
  if (storehouseImg) {
    image(storehouseImg, 0, 0, BASE_W, BASE_H);
  }

  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  for (let item of vaseItems) {
    push();
    noStroke();
    fill(30, 20, 14, 130);
    ellipse(item.x, item.y + item.h / 2 - 2, item.w * 0.9, 9);

    let isHover = (
      selectedArtifact === null &&
      abs(mouseBase.x - item.x) <= item.w * 0.65 &&
      abs(mouseBase.y - item.y) <= item.h * 0.65
    );
    if (isHover) {
      cursor(HAND);
      tint(255, 250, 235);
    } else {
      tint(246, 238, 224);
    }

    imageMode(CENTER);
    if (item.img) {
      image(item.img, item.x, item.y, item.w, item.h);
    }
    noTint();
    pop();
  }

  let anyHover = vaseItems.some(item =>
    selectedArtifact === null &&
    abs(mouseBase.x - item.x) <= item.w * 0.65 &&
    abs(mouseBase.y - item.y) <= item.h * 0.65
  );
  if (!anyHover) {
    cursor(ARROW);
  }

  for (let i = wrongClicks.length - 1; i >= 0; i--) {
    let wc = wrongClicks[i];
    push();
    translate(wc.x, wc.y);
    stroke(20, 10, 10, wc.alpha * 0.6);
    strokeWeight(6);
    line(-11 + 2, -11 + 2, 11 + 2, 11 + 2);
    line(11 + 2, -11 + 2, -11 + 2, 11 + 2);

    stroke(230, 38, 38, wc.alpha);
    strokeWeight(4.5);
    line(-11, -11, 11, 11);
    line(11, -11, -11, 11);
    pop();

    wc.alpha -= 4;
    if (wc.alpha <= 0) {
      wrongClicks.splice(i, 1);
    }
  }

  fill(45, 22, 18, 225);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(BASE_W / 2 - 190, 12, 380, 32, 6);
  drawPixelText("【 庫房搜證・尋找轉心瓶 】", BASE_W / 2, 28, 15, '#ffee9b', null);

  drawSearchBottomDialog();

  if (selectedArtifact !== null) {
    drawArtifactInfoModal(selectedArtifact);
  }
  pop();
}

function drawSearchBottomDialog() {
  push();
  let bw = 720;
  let bh = 74;
  let bx = (BASE_W - bw) / 2;
  let by = BASE_H - bh - 14;

  noStroke();
  fill(15, 10, 8, 120);
  rect(bx + 5, by + 5, bw, bh, 8);

  fill(254, 248, 234, 248);
  stroke(isBottleFound ? '#2e7d32' : '#ac342e');
  strokeWeight(3.5);
  rect(bx, by, bw, bh, 8);

  stroke(230, 182, 65);
  strokeWeight(1.5);
  rect(bx + 5, by + 5, bw - 10, bh - 10, 5);

  noStroke();
  fill(isBottleFound ? '#1b5e20' : '#4a281c');
  textAlign(CENTER, CENTER);
  textSize(19);
  textStyle(BOLD);
  text(searchDialogText, bx + bw / 2, by + bh / 2);
  pop();
}

function drawArtifactInfoModal(artifact) {
  push();
  noStroke();
  fill(15, 10, 8, 165);
  rect(0, 0, BASE_W, BASE_H);

  let mw = 620;
  let mh = 320;
  let mx = (BASE_W - mw) / 2;
  let my = (BASE_H - mh) / 2 - 25;

  fill(10, 6, 5, 130);
  rect(mx + 8, my + 8, mw, mh, 10);

  fill(254, 249, 238);
  stroke(artifact.isTarget ? '#2e7d32' : '#a8322d');
  strokeWeight(4);
  rect(mx, my, mw, mh, 10);

  stroke(230, 182, 65);
  strokeWeight(2);
  rect(mx + 6, my + 6, mw - 12, mh - 12, 6);

  drawPixelText(
    artifact.isTarget ? "★ 尋獲關鍵證物 ★" : "【 宮廷文物鑑識 】",
    BASE_W / 2,
    my + 28,
    17,
    artifact.isTarget ? '#1b5e20' : '#a8322d',
    null
  );

  let picBoxX = mx + 26;
  let picBoxY = my + 52;
  let picBoxW = 175;
  let picBoxH = 200;

  fill(242, 233, 214);
  stroke(188, 132, 56);
  strokeWeight(2);
  rect(picBoxX, picBoxY, picBoxW, picBoxH, 8);

  noStroke();
  fill(45, 32, 20, 45);
  ellipse(picBoxX + picBoxW / 2, picBoxY + picBoxH - 20, 100, 20);

  imageMode(CENTER);
  if (artifact.img) {
    image(artifact.img, picBoxX + picBoxW / 2, picBoxY + picBoxH / 2 - 4, 120, 175);
  }

  let textX = picBoxX + picBoxW + 24;
  let textY = picBoxY + 20;
  let textW = mw - picBoxW - 76;

  noStroke();
  fill(52, 30, 20);
  textAlign(LEFT, TOP);
  textSize(17);
  textStyle(BOLD);
  textLeading(28);
  text(artifact.desc, textX, textY, textW, 180);

  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  cardCloseBtn.y = my + mh - 52;
  let isHover = (
    mouseBase.x >= cardCloseBtn.x &&
    mouseBase.x <= cardCloseBtn.x + cardCloseBtn.w &&
    mouseBase.y >= cardCloseBtn.y &&
    mouseBase.y <= cardCloseBtn.y + cardCloseBtn.h
  );
  cursor(isHover ? HAND : ARROW);

  fill(artifact.isTarget ? (isHover ? '#388e3c' : '#2e7d32') : (isHover ? '#c93b34' : '#9e2a24'));
  stroke(235, 192, 85);
  strokeWeight(2.5);
  rect(cardCloseBtn.x, cardCloseBtn.y, cardCloseBtn.w, cardCloseBtn.h, 6);

  drawPixelText(
    artifact.isTarget ? "完成搜證並過關" : "收起資訊卡繼續尋找",
    BASE_W / 2,
    cardCloseBtn.y + cardCloseBtn.h / 2,
    14,
    '#ffee9b',
    null
  );
  pop();
}

function drawJingrenPalaceScene() {
  push();
  imageMode(CORNER);
  if (bg1Img) {
    image(bg1Img, 0, 0, BASE_W, BASE_H);
    tint(255, 95);
    image(bg1Img, -4, 0, BASE_W, BASE_H);
    image(bg1Img, 4, 0, BASE_W, BASE_H);
    image(bg1Img, 0, -4, BASE_W, BASE_H);
    image(bg1Img, 0, 4, BASE_W, BASE_H);
    noTint();
  }

  noStroke();
  fill(15, 10, 8, 155);
  rect(0, 0, BASE_W, BASE_H);

  fill(45, 22, 18, 225);
  stroke(230, 182, 65);
  strokeWeight(2);
  rect(BASE_W / 2 - 140, 16, 280, 36, 6);
  drawPixelText("【 景 仁 宮 】", BASE_W / 2, 34, 17, '#ffee9b', null);

  let currentLine = jingrenScript[scriptIndex];
  let isPlayerSpeaking = (currentLine.side === 'left');
  let isQiSpeaking = (currentLine.side === 'right');

  let bw = 760;
  let bh = 135;
  let bx = (BASE_W - bw) / 2;
  let by = BASE_H - bh - 22;

  push();
  let leftX = bx + 115;
  let leftY = by - 55 + (isPlayerSpeaking ? -6 : 0);
  imageMode(CENTER);
  if (!isPlayerSpeaking && !showEvidenceBtn) {
    tint(150, 140, 140);
  }
  noStroke();
  fill(0, 0, 0, 90);
  ellipse(leftX, by + 2, 95, 22);
  image(playerImg, leftX, leftY, 135, 180);
  noTint();
  pop();

  push();
  let rightX = bx + bw - 115;
  let rightY = by - 55 + (isQiSpeaking ? -6 : 0);
  imageMode(CENTER);
  if (!isQiSpeaking && !showEvidenceBtn) {
    tint(150, 140, 140);
  }
  noStroke();
  fill(0, 0, 0, 90);
  ellipse(rightX, by + 2, 95, 22);
  if (c1Img) {
    image(c1Img, rightX, rightY, 135, 180);
  }
  noTint();
  pop();

  noStroke();
  fill(15, 10, 8, 110);
  rect(bx + 6, by + 6, bw, bh, 8);

  fill(254, 248, 234, 252);
  stroke(172, 52, 46);
  strokeWeight(3.5);
  rect(bx, by, bw, bh, 8);

  stroke(230, 182, 65);
  strokeWeight(1.5);
  rect(bx + 5, by + 5, bw - 10, bh - 10, 5);

  let tagW = 110;
  let tagH = 30;
  let tagX = isPlayerSpeaking ? (bx + 24) : (bx + bw - tagW - 24);
  let tagY = by - 16;
  fill(isPlayerSpeaking ? '#3d6e58' : '#a8322d');
  stroke(235, 192, 85);
  strokeWeight(2);
  rect(tagX, tagY, tagW, tagH, 5);
  drawPixelText(currentLine.speaker, tagX + tagW / 2, tagY + tagH / 2, 14, '#fff6d6', null);

  noStroke();
  fill(58, 34, 24);
  textAlign(LEFT, TOP);
  textSize(20);
  textStyle(BOLD);
  textLeading(30);
  text(currentLine.text, bx + 32, by + 28, bw - 64, 75);

  if (!showEvidenceBtn) {
    let blinkAlpha = map(sin(frameCount * 0.12), -1, 1, 130, 255);
    fill(172, 52, 46, blinkAlpha);
    textAlign(RIGHT, BOTTOM);
    textSize(14);
    textStyle(BOLD);
    text("▼ 按 [空白鍵] 繼續對話", bx + bw - 22, by + bh - 14);
  } else {
    drawEvidenceActionButton();
  }
  pop();
}

function drawEvidenceActionButton() {
  push();
  let mouseBase = screenToBaseCoords(mouseX, mouseY);
  let isHover = (
    mouseBase.x >= evidenceBtn.x &&
    mouseBase.x <= evidenceBtn.x + evidenceBtn.w &&
    mouseBase.y >= evidenceBtn.y &&
    mouseBase.y <= evidenceBtn.y + evidenceBtn.h
  );
  cursor(isHover ? HAND : ARROW);

  noStroke();
  fill(15, 10, 8, 130);
  rect(evidenceBtn.x + 5, evidenceBtn.y + 6, evidenceBtn.w, evidenceBtn.h, 8);

  fill(isHover ? '#c93b34' : '#9e2a24');
  stroke(isHover ? '#fff099' : '#e6b641');
  strokeWeight(3.5);
  rect(evidenceBtn.x, evidenceBtn.y, evidenceBtn.w, evidenceBtn.h, 8);

  stroke(255, 235, 165, 160);
  strokeWeight(1.5);
  rect(evidenceBtn.x + 5, evidenceBtn.y + 5, evidenceBtn.w - 10, evidenceBtn.h - 10, 5);

  drawPixelText("出發去找證據", BASE_W / 2, evidenceBtn.y + evidenceBtn.h / 2, 18, '#ffee9b', '#4a1814');

  noStroke();
  fill(255, 238, 185, 220);
  textAlign(CENTER, TOP);
  textSize(13);
  text("（點擊按鈕或按 Enter 進入小遊戲）", BASE_W / 2, evidenceBtn.y + evidenceBtn.h + 10);
  pop();
}

function drawPixelText(txt, x, y, pixelSize, fillCol, strokeCol) {
  pixelFontBuffer.clear();
  pixelFontBuffer.textFont('monospace, "Microsoft JhengHei", sans-serif');
  pixelFontBuffer.textStyle(BOLD);
  pixelFontBuffer.textAlign(CENTER, CENTER);
  pixelFontBuffer.textSize(13);

  if (strokeCol) {
    pixelFontBuffer.fill(strokeCol);
    pixelFontBuffer.text(txt, 120 - 1, 30);
    pixelFontBuffer.text(txt, 120 + 1, 30);
    pixelFontBuffer.text(txt, 120, 30 - 1);
    pixelFontBuffer.text(txt, 120, 30 + 1);
  }

  pixelFontBuffer.fill(fillCol);
  pixelFontBuffer.text(txt, 120, 30);

  push();
  imageMode(CENTER);
  let scaleRatio = pixelSize / 13;
  image(pixelFontBuffer, x, y, 240 * scaleRatio, 60 * scaleRatio);
  pop();
}

function drawZoneMarkersAndPlaques() {
  for (let z of zones) {
    push();
    let pulse = sin(frameCount * 0.08) * 4;
    noStroke();
    fill(z.completed ? 'rgba(129, 199, 132, 0.55)' : 'rgba(255, 215, 65, 0.58)');
    ellipse(z.doorX, z.doorY, 44 + pulse, 18 + pulse * 0.4);
    fill(255, 248, 190, 210);
    ellipse(z.doorX, z.doorY, 22, 9);

    let px = z.plaqueX;
    let py = z.plaqueY;
    let pw = z.completed ? 178 : 138;
    let ph = 38;

    fill(40, 30, 20, 75);
    rect(px - pw / 2 + 4, py - ph / 2 + 4, pw, ph, 4);

    fill(z.completed ? '#eef7ee' : 'rgba(255, 250, 238, 0.97)');
    stroke(z.completed ? '#3d6e58' : '#bc8438');
    strokeWeight(3);
    rect(px - pw / 2, py - ph / 2, pw, ph, 4);

    stroke(235, 192, 85);
    strokeWeight(1.5);
    rect(px - pw / 2 + 4, py - ph / 2 + 4, pw - 8, ph - 8, 2);

    noStroke();
    drawMiniPlumFlower(px - pw / 2 + 7, py);
    drawMiniPlumFlower(px + pw / 2 - 7, py);

    let titleText = z.completed ? z.name + "(已解鎖)" : z.name;
    let fontSize = z.completed ? 14.5 : 18;
    let textFill = z.completed ? '#24583f' : '#4e2d20';
    drawPixelText(titleText, px, py + 1, fontSize, textFill, '#f5e6c8');
    pop();
  }
}

function drawMiniPlumFlower(fx, fy) {
  fill(245, 135, 160);
  rect(fx - 2, fy - 5, 4, 4);
  rect(fx - 5, fy - 1, 4, 4);
  rect(fx + 1, fy - 1, 4, 4);
  rect(fx - 4, fy + 2, 4, 4);
  rect(fx, fy + 2, 4, 4);
  fill(255, 225, 110);
  rect(fx - 1, fy - 1, 2, 2);
}

// ============================================================
// 玩家鍵盤移動控制（嚴格限制於三關卡區域與聯通宮道；已解鎖關卡不可重複進入）
// ============================================================
function updatePlayer() {
  let dx = 0;
  let dy = 0;

  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
    dx -= player.speed;
    player.dir = 'left';
  }
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
    dx += player.speed;
    player.dir = 'right';
  }
  if (keyIsDown(UP_ARROW) || keyIsDown(87)) {
    dy -= player.speed;
    player.dir = 'up';
  }
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) {
    dy += player.speed;
    player.dir = 'down';
  }

  let moved = false;

  if (dx !== 0 && isWalkable(player.x + dx, player.y)) {
    player.x += dx;
    moved = true;
  }
  if (dy !== 0 && isWalkable(player.x, player.y + dy)) {
    player.y += dy;
    moved = true;
  }

  player.animFrame = moved ? player.animFrame + 0.24 : 0;

  for (let z of zones) {
    if (dist(player.x, player.y, z.doorX, z.doorY) < 30) {
      // 各關卡通關後不得重複遊玩
      if (z.completed) {
        if (isWalkable(player.x, z.doorY + 34)) {
          player.y = z.doorY + 34;
        }
        lockedNotice.text = `${z.name}已解鎖，無法重複遊玩`;
        lockedNotice.timer = 90;
        break;
      }

      activeZone = z;

      if (isWalkable(player.x, z.doorY + 34)) {
        player.y = z.doorY + 34;
      } else {
        player.x = z.doorX + (z.name === "倚梅園" ? 36 : -36);
      }

      if (z.name === "景仁宮") {
        scriptIndex = 0;
        showEvidenceBtn = false;
        startTransition(z.transTitle, z.transSub, STATE_JINGREN_SCENE, false);
      } else if (z.name === "御書房") {
        isYushuAfterGame = false;
        yushuScriptIndex = 0;
        showConfirmBookBtn = false;
        startTransition(z.transTitle, z.transSub, STATE_YUSHUFANG_SCENE, false);
      } else if (z.name === "倚梅園") {
        yimeiScriptIndex = 0;
        showContestBtn = false;
        startTransition(z.transTitle, z.transSub, STATE_YIMEIYUAN_SCENE, false);
      }
      break;
    }
  }
}

function drawPlayerCharacter() {
  push();
  let bob = sin(player.animFrame * 2) * 2.5;
  let px = player.x;
  let py = player.y + bob;

  noStroke();
  fill(35, 25, 18, 80);
  ellipse(player.x, player.y + 4, 30, 11);

  imageMode(CENTER);
  if (player.dir === 'left') {
    push();
    translate(px, py - 28);
    scale(-1, 1);
    image(playerImg, 0, 0, 50, 66);
    pop();
  } else {
    image(playerImg, px, py - 28, 50, 66);
  }

  drawPixelText("玩家", px, py - 68, 13, '#ffee91', '#5f2a20');
  pop();
}

// 上方提示欄：刪除括號那句
function drawTopBanner() {
  push();
  noStroke();
  fill(55, 32, 24, 225);
  rect(230, 12, 500, 30, 6);
  stroke(232, 184, 68);
  strokeWeight(2);
  noFill();
  rect(230, 12, 500, 30, 6);

  drawPixelText("請完成三個關卡任務，即可通關", BASE_W / 2, 27, 14, '#ffeb9b', null);
  pop();
}

function completeYushufangQuest() {
  if (hiddenPerformance.bookWrongCount === 0) {
    hiddenPerformance.bookScore = 3;
  } else if (hiddenPerformance.bookWrongCount <= 2) {
    hiddenPerformance.bookScore = 2;
  } else {
    hiddenPerformance.bookScore = 1;
  }

  isYushuAfterGame = false;
  handleStageCompleted(
    "御書房",
    "【 御書房・辨書通關 】",
    "「字字句句皆為前朝名家佳作，皇上龍顏轉霽，冤屈終得昭雪！」"
  );
}

// ============================================================
// 滑鼠按下偵測
// ============================================================
function mousePressed() {
  if (gameState === STATE_TRANSITION) {
    if (transition.onComplete) {
      let cb = transition.onComplete;
      transition.onComplete = null;
      cb();
    } else {
      gameState = transition.nextState;
    }
    return;
  }

  let mouseBase = screenToBaseCoords(mouseX, mouseY);

  if (gameState === STATE_ENDING_SCENE && endingState.scrollProgress >= 0.85) {
    if (
      mouseBase.x >= replayBtn.x &&
      mouseBase.x <= replayBtn.x + replayBtn.w &&
      mouseBase.y >= replayBtn.y &&
      mouseBase.y <= replayBtn.y + replayBtn.h
    ) {
      resetEntireGame();
    }
    return;
  }

  if (gameState === STATE_JINGREN_SCENE && showEvidenceBtn) {
    if (
      mouseBase.x >= evidenceBtn.x &&
      mouseBase.x <= evidenceBtn.x + evidenceBtn.w &&
      mouseBase.y >= evidenceBtn.y &&
      mouseBase.y <= evidenceBtn.y + evidenceBtn.h
    ) {
      initEvidenceGame();
      startTransition("前往內務府庫房", "「趕在祺貴人得逞前，找出封存的轉心瓶以證清白！」", STATE_EVIDENCE_GAME, false, () => {
        hiddenPerformance.findStartMillis = millis();
        gameState = STATE_EVIDENCE_GAME;
      });
    }
    return;
  }

  if (gameState === STATE_YUSHUFANG_SCENE && showConfirmBookBtn) {
    if (
      mouseBase.x >= confirmBookBtn.x &&
      mouseBase.x <= confirmBookBtn.x + confirmBookBtn.w &&
      mouseBase.y >= confirmBookBtn.y &&
      mouseBase.y <= confirmBookBtn.y + confirmBookBtn.h
    ) {
      if (isYushuAfterGame) {
        completeYushufangQuest();
      } else {
        initBookGame();
        startTransition("檢視案卷書冊", "「仔細辨明詩詞出處與作者，莫讓奸人栽贓得逞！」", STATE_BOOK_GAME, false);
      }
    }
    return;
  }

  if (gameState === STATE_YIMEIYUAN_SCENE && showContestBtn) {
    if (
      mouseBase.x >= contestBtn.x &&
      mouseBase.x <= contestBtn.x + contestBtn.w &&
      mouseBase.y >= contestBtn.y &&
      mouseBase.y <= contestBtn.y + contestBtn.h
    ) {
      initPoemContestGame();
      startTransition("倚梅園・才女比試", "「雪中論詩分高下，誰才是真正的梅園才女！」", STATE_POEM_CONTEST_GAME, false);
    }
    return;
  }

  if (gameState === STATE_POEM_CONTEST_GAME) {
    if (!contestGame.roundSettled) {
      if (!contestGame.playerFinished) {
        for (let i = contestGame.tiles.length - 1; i >= 0; i--) {
          let tile = contestGame.tiles[i];
          if (
            mouseBase.x >= tile.x && mouseBase.x <= tile.x + tile.w &&
            mouseBase.y >= tile.y && mouseBase.y <= tile.y + tile.h
          ) {
            contestGame.draggingTile = tile;
            contestGame.dragOffsetX = mouseBase.x - tile.x;
            contestGame.dragOffsetY = mouseBase.y - tile.y;
            return;
          }
        }

        if (
          mouseBase.x >= contestActionBtn.x &&
          mouseBase.x <= contestActionBtn.x + contestActionBtn.w &&
          mouseBase.y >= contestActionBtn.y &&
          mouseBase.y <= contestActionBtn.y + contestActionBtn.h
        ) {
          lockPlayerContestAnswer();
          return;
        }
      }
    } else {
      let btnY = 490;
      if (
        mouseBase.x >= contestActionBtn.x &&
        mouseBase.x <= contestActionBtn.x + contestActionBtn.w &&
        mouseBase.y >= btnY &&
        mouseBase.y <= btnY + 38
      ) {
        if (!contestGame.matchFinished) {
          setupContestRound(contestGame.roundIndex + 1);
        } else {
          let isWin = (contestGame.playerScore >= contestGame.aiScore);
          hiddenPerformance.contestScore = isWin ? 3 : 1;

          handleStageCompleted(
            "倚梅園",
            isWin ? "【 倚梅園・才女比試通關 】" : "【 倚梅園・比試落幕 】",
            isWin
              ? "「詩才清麗壓倒群芳，冒牌才女自慚形穢，成功正名！」"
              : "「雖於比試中略遜一籌，然進退有度，已然看清宮中局勢。」"
          );
        }
      }
    }
    return;
  }

  if (gameState === STATE_BOOK_GAME) {
    if (!bookGame.answered) {
      for (let i = 0; i < bookGame.optionBoxes.length; i++) {
        let box = bookGame.optionBoxes[i];
        if (
          mouseBase.x >= box.x &&
          mouseBase.x <= box.x + box.w &&
          mouseBase.y >= box.y &&
          mouseBase.y <= box.y + box.h
        ) {
          bookGame.answered = true;
          bookGame.selectedOptionIndex = i;
          if (box.label === bookGame.currentQuestion.answer) {
            bookGame.isCurrentCorrect = true;
            bookGame.correctCount++;
            bookGame.feedbackMsg = `答對了！此作確為【${bookGame.currentQuestion.answer}】所著。（目前答對 ${bookGame.correctCount} / 3 題）`;
          } else {
            bookGame.isCurrentCorrect = false;
            hiddenPerformance.bookWrongCount++;
            bookGame.feedbackMsg = `答錯了！此作實為【${bookGame.currentQuestion.answer}】所著，請繼續辨識！`;
          }
          break;
        }
      }
    } else {
      if (
        mouseBase.x >= bookNextBtn.x &&
        mouseBase.x <= bookNextBtn.x + bookNextBtn.w &&
        mouseBase.y >= bookNextBtn.y &&
        mouseBase.y <= bookNextBtn.y + bookNextBtn.h
      ) {
        if (bookGame.correctCount >= 3) {
          isYushuAfterGame = true;
          yushuScriptIndex = 0;
          showConfirmBookBtn = false;
          cursor(ARROW);
          gameState = STATE_YUSHUFANG_SCENE;
        } else {
          nextBookQuestion();
        }
      }
    }
    return;
  }

  if (gameState === STATE_EVIDENCE_GAME) {
    if (selectedArtifact !== null) {
      if (
        mouseBase.x >= cardCloseBtn.x &&
        mouseBase.x <= cardCloseBtn.x + cardCloseBtn.w &&
        mouseBase.y >= cardCloseBtn.y &&
        mouseBase.y <= cardCloseBtn.y + cardCloseBtn.h
      ) {
        if (selectedArtifact.isTarget) {
          let elapsedSec = (millis() - hiddenPerformance.findStartMillis) / 1000;
          if (elapsedSec <= 100) {
            hiddenPerformance.findScore = 3;
          } else if (elapsedSec <= 200) {
            hiddenPerformance.findScore = 2;
          } else {
            hiddenPerformance.findScore = 1;
          }

          selectedArtifact = null;
          handleStageCompleted(
            "景仁宮",
            "【 景仁宮・搜證通關 】",
            "「轉心瓶安然在庫，祺貴人誣告不攻自破，成功洗清冤屈！」"
          );
        } else {
          selectedArtifact = null;
        }
      }
      return;
    }

    let clickedVase = null;
    for (let item of vaseItems) {
      if (
        abs(mouseBase.x - item.x) <= item.w * 0.65 &&
        abs(mouseBase.y - item.y) <= item.h * 0.65
      ) {
        clickedVase = item;
        break;
      }
    }

    if (clickedVase !== null) {
      searchDialogText = clickedVase.dialogMsg;
      selectedArtifact = clickedVase;
      if (clickedVase.isTarget) {
        isBottleFound = true;
      }
    } else {
      if (mouseBase.y < BASE_H - 95) {
        wrongClicks.push({ x: mouseBase.x, y: mouseBase.y, alpha: 255 });
        searchDialogText = "這不是轉心瓶";
      }
    }
  }
}

function mouseReleased() {
  if (gameState === STATE_POEM_CONTEST_GAME && contestGame.draggingTile !== null) {
    let tile = contestGame.draggingTile;
    contestGame.draggingTile = null;

    let tileCenterX = tile.x + tile.w / 2;
    let tileCenterY = tile.y + tile.h / 2;

    let targetSlot = null;
    for (let s of contestGame.slots) {
      if (
        tileCenterX >= s.x - 6 && tileCenterX <= s.x + s.w + 6 &&
        tileCenterY >= s.y - 6 && tileCenterY <= s.y + s.h + 6
      ) {
        targetSlot = s;
        break;
      }
    }

    let prevSlotIndex = tile.slotIndex;

    if (targetSlot !== null) {
      if (targetSlot.tileId !== null && targetSlot.tileId !== tile.id) {
        let displacedTile = contestGame.tiles.find(t => t.id === targetSlot.tileId);
        if (displacedTile) {
          if (prevSlotIndex >= 0) {
            let prevSlot = contestGame.slots[prevSlotIndex];
            prevSlot.tileId = displacedTile.id;
            displacedTile.slotIndex = prevSlotIndex;
            displacedTile.x = prevSlot.x + (prevSlot.w - displacedTile.w) / 2;
            displacedTile.y = prevSlot.y + (prevSlot.h - displacedTile.h) / 2;
          } else {
            displacedTile.slotIndex = -1;
            displacedTile.x = displacedTile.homeX;
            displacedTile.y = displacedTile.homeY;
          }
        }
      } else if (prevSlotIndex >= 0 && prevSlotIndex !== targetSlot.index) {
        contestGame.slots[prevSlotIndex].tileId = null;
      }

      targetSlot.tileId = tile.id;
      tile.slotIndex = targetSlot.index;
      tile.x = targetSlot.x + (targetSlot.w - tile.w) / 2;
      tile.y = targetSlot.y + (targetSlot.h - tile.h) / 2;
    } else {
      if (prevSlotIndex >= 0) {
        contestGame.slots[prevSlotIndex].tileId = null;
      }
      tile.slotIndex = -1;
      tile.x = tile.homeX;
      tile.y = tile.homeY;
    }

    let allFilled = contestGame.slots.every(s => s.tileId !== null);
    if (allFilled) {
      lockPlayerContestAnswer();
    }
  }
}

function keyPressed() {
  if (gameState === STATE_TRANSITION) {
    if (keyCode === 32 || keyCode === ENTER) {
      if (transition.onComplete) {
        let cb = transition.onComplete;
        transition.onComplete = null;
        cb();
      } else {
        gameState = transition.nextState;
      }
      return false;
    }
  }

  if (gameState === STATE_ENDING_SCENE && endingState.scrollProgress >= 0.85) {
    if (keyCode === ENTER) {
      resetEntireGame();
      return false;
    }
  }

  if (gameState === STATE_JINGREN_SCENE) {
    if (keyCode === 32 && !showEvidenceBtn) {
      if (scriptIndex < jingrenScript.length - 1) {
        scriptIndex++;
      } else {
        showEvidenceBtn = true;
      }
      return false;
    }
    if (keyCode === ENTER && showEvidenceBtn) {
      initEvidenceGame();
      startTransition("前往內務府庫房", "「趕在祺貴人得逞前，找出封存的轉心瓶以證清白！」", STATE_EVIDENCE_GAME, false, () => {
        hiddenPerformance.findStartMillis = millis();
        gameState = STATE_EVIDENCE_GAME;
      });
      return false;
    }
  }

  if (gameState === STATE_YUSHUFANG_SCENE) {
    let activeScript = isYushuAfterGame ? yushufangAfterScript : yushufangScript;
    if (keyCode === 32 && !showConfirmBookBtn) {
      if (yushuScriptIndex < activeScript.length - 1) {
        yushuScriptIndex++;
      } else {
        showConfirmBookBtn = true;
      }
      return false;
    }
    if (keyCode === ENTER && showConfirmBookBtn) {
      if (isYushuAfterGame) {
        completeYushufangQuest();
      } else {
        initBookGame();
        startTransition("檢視案卷書冊", "「仔細辨明詩詞出處與作者，莫讓奸人栽贓得逞！」", STATE_BOOK_GAME, false);
      }
      return false;
    }
  }

  if (gameState === STATE_YIMEIYUAN_SCENE) {
    if (keyCode === 32 && !showContestBtn) {
      if (yimeiScriptIndex < yimeiyuanScript.length - 1) {
        yimeiScriptIndex++;
      } else {
        showContestBtn = true;
      }
      return false;
    }
    if (keyCode === ENTER && showContestBtn) {
      initPoemContestGame();
      startTransition("倚梅園・才女比試", "「雪中論詩分高下，誰才是真正的梅園才女！」", STATE_POEM_CONTEST_GAME, false);
      return false;
    }
  }

  if (gameState === STATE_POEM_CONTEST_GAME && contestGame.roundSettled) {
    if (keyCode === 32 || keyCode === ENTER) {
      if (!contestGame.matchFinished) {
        setupContestRound(contestGame.roundIndex + 1);
      } else {
        let isWin = (contestGame.playerScore >= contestGame.aiScore);
        hiddenPerformance.contestScore = isWin ? 3 : 1;
        handleStageCompleted(
          "倚梅園",
          isWin ? "【 倚梅園・才女比試通關 】" : "【 倚梅園・比試落幕 】",
          isWin
            ? "「詩才清麗壓倒群芳，冒牌才女自慚形穢，成功正名！」"
            : "「雖於比試中略遜一籌，然進退有度，已然看清宮中局勢。」"
        );
      }
      return false;
    }
  }

  if (gameState === STATE_BOOK_GAME && bookGame.answered) {
    if (keyCode === 32 || keyCode === ENTER) {
      if (bookGame.correctCount >= 3) {
        isYushuAfterGame = true;
        yushuScriptIndex = 0;
        showConfirmBookBtn = false;
        cursor(ARROW);
        gameState = STATE_YUSHUFANG_SCENE;
      } else {
        nextBookQuestion();
      }
      return false;
    }
  }

  if (gameState === STATE_EVIDENCE_GAME && selectedArtifact !== null) {
    if (keyCode === 32 || keyCode === ENTER) {
      if (selectedArtifact.isTarget) {
        let elapsedSec = (millis() - hiddenPerformance.findStartMillis) / 1000;
        if (elapsedSec <= 100) {
          hiddenPerformance.findScore = 3;
        } else if (elapsedSec <= 200) {
          hiddenPerformance.findScore = 2;
        } else {
          hiddenPerformance.findScore = 1;
        }

        selectedArtifact = null;
        handleStageCompleted(
          "景仁宮",
          "【 景仁宮・搜證通關 】",
          "「轉心瓶安然在庫，祺貴人誣告不攻自破，成功洗清冤屈！」"
        );
      } else {
        selectedArtifact = null;
      }
      return false;
    }
  }
}