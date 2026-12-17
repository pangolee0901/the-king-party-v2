import type { GameCategory, GameId } from '../types/game';

export interface GameCatalogItem {
  id: GameId;
  title: string;
  shortTitle: string;
  category: GameCategory;
  emoji: string;
  tagline: string;
  minPlayers: number;
  durationLabel: string;
  drinkingLevel: 1 | 2 | 3;
  needsProps: string;
  introSteps: [string, string, string];
}

export const CATEGORY_LABELS: Record<GameCategory | 'all', { label: string; emoji: string }> = {
  all: { label: '全部 14 款', emoji: '✨' },
  drinking: { label: '熱鬧酒 Game', emoji: '🍻' },
  interactive: { label: '全場互動搶答', emoji: '🤝' },
  devils_plan: { label: '魔鬼的計謀', emoji: '😈' },
  duel_wheel: { label: '單挑 & 輪盤', emoji: '⚡' },
};

export const GAMES_CATALOG: GameCatalogItem[] = [
  {
    id: 'taboo',
    title: '傾計禁語地雷',
    shortTitle: '禁語地雷',
    category: 'drinking',
    emoji: '🗣️',
    tagline: '系統派專屬禁語去每人手機，誘敵講中即飲！',
    minPlayers: 2,
    durationLabel: '隨時開著 / 5-15 分鐘',
    drinkingLevel: 3,
    needsProps: '純手機＋把口',
    introSteps: [
      '系統已經偷偷將每人嘅「禁語地雷」派去手機，設局引戰模式下你會睇到其他人嘅地雷，但唔知自己嗰個！',
      '傾計期間邊個忍唔住講出自己禁語（或者做中隱藏動作），全場即時喺手機舉報佢中招！',
      '每次中招自動扣 1 籌碼兼記飲 1 杯，仲可以隨時轉做自覺避雷或秘密偷渡模式！',
    ],
  },
  {
    id: 'kingscup',
    title: "國王杯 King's Cup",
    shortTitle: '國王杯',
    category: 'drinking',
    emoji: '🥂',
    tagline: '系統點名輪流抽牌，自動讀出港式罰飲規矩！',
    minPlayers: 2,
    durationLabel: '10-20 分鐘',
    drinkingLevel: 3,
    needsProps: '紙杯 / 桌上酒水（系統代抽 52 隻牌）',
    introSteps: [
      '系統會依次序點名輪流抽牌，輪到你嘅時候喺手機撳一下「抽牌」就得（限時 20 秒）。',
      '大電視會翻開啤牌同即場廣東話讀出罰飲規矩，例如公仔陪飲、指定廁所牌或全員搶指天！',
      '前 3 隻 K 要加酒入中央國王杯，邊個唔好彩抽到第 4 隻 K 就要一飲而盡！',
    ],
  },
  {
    id: 'bomb',
    title: '隨機定時炸彈・3 秒快答',
    shortTitle: '定時炸彈',
    category: 'drinking',
    emoji: '💣',
    tagline: '大電視出題兼倒數心跳，講出答案即傳炸彈！',
    minPlayers: 2,
    durationLabel: '5-10 分鐘',
    drinkingLevel: 3,
    needsProps: '純手機＋大電視',
    introSteps: [
      '系統會抽出一個港式爆笑題目，同時啟動一個隱藏嘅隨機計時炸彈，心跳聲會越嚟越快！',
      '揸住炸彈嗰位要即刻講出一個合乎題目嘅答案，講完即刻喺手機撳「傳俾下一個」！',
      '炸彈喺邊個手上爆開就當場炸中，自動罰飲 1 杯兼扣隊分，之後即刻開下一回合！',
    ],
  },
  {
    id: 'nhie',
    title: 'Never Have I Ever 真心話酒局',
    shortTitle: '真心話酒局',
    category: 'drinking',
    emoji: '🙊',
    tagline: '系統讀題、手機 10 秒秘密作答，同步揭曉自爆！',
    minPlayers: 2,
    durationLabel: '8-15 分鐘',
    drinkingLevel: 2,
    needsProps: '純手機（支援匿名投稿）',
    introSteps: [
      '系統司儀會讀出一條「我從來冇做過……」真心話，大家亦可以喺手機匿名投稿下一題！',
      '10 秒內所有人喺手機秘密揀「🍻 我做過」定「😇 我冇做過」，睇唔到人哋揀乜。',
      '倒數結束大電視一次過揭曉有邊幾個自爆做過，做過嘅自動罰飲 1 杯！',
    ],
  },
  {
    id: 'card_ridethebus',
    title: '搭巴士 Ride the Bus 地獄四關',
    shortTitle: '搭巴士',
    category: 'drinking',
    emoji: '🚌',
    tagline: '紅黑→高低→區間→花色連闖四關，失敗倍率罰飲！',
    minPlayers: 2,
    durationLabel: '8-15 分鐘',
    drinkingLevel: 3,
    needsProps: '純手機＋大電視（系統派牌）',
    introSteps: [
      '系統每輪抽一位乘客上車挑戰四關：第一關估紅黑、第二關估大定細、第三關估中間定外面、第四關估花色！',
      '每過一關倍率升一級；中途一估錯就要即刻落車，按當前關數飲 1 至 4 啖！',
      '成功一氣呵成過晒 4 關即落車成功，幫自己隊直接贏走 +5 籌碼！',
    ],
  },
  {
    id: 'headsup',
    title: '港版 Heads Up! 放頭頂估人物',
    shortTitle: '放頭頂估',
    category: 'interactive',
    emoji: '🤪',
    tagline: '手機變額頭大字卡，全組俾貼士限時 60 秒狂估！',
    minPlayers: 2,
    durationLabel: '10-15 分鐘',
    drinkingLevel: 1,
    needsProps: '純手機＋大電視計時',
    introSteps: [
      '系統每回合抽一位隊友做「猜題手」，手機揀好題庫後放上額頭面向全組隊友！',
      '隊友用廣東話、動作或提示形容個詞語（唔講得入面任何一個字），估啱撳綠色、跳過撳橙色！',
      '大電視 60 秒倒數完即刻結算，每答啱 1 題幫隊伍賺 +1 籌碼，輪流轉下一隊挑機！',
    ],
  },
  {
    id: 'songquiz',
    title: '極速估歌／搶答大戰',
    shortTitle: '極速搶答',
    category: 'interactive',
    emoji: '🎤',
    tagline: '系統出歌詞 Emoji 或冷知識，手機鬥快搶答眾人公審！',
    minPlayers: 2,
    durationLabel: '10-15 分鐘',
    drinkingLevel: 2,
    needsProps: '純手機（亦可配外播音樂）',
    introSteps: [
      '系統會喺大電視出廣東歌提示、歌詞填空或者港式電影題，並定時放出進階貼士！',
      '諗到答案即刻狂撳手機嘅紅色搶答掣，系統以毫秒級鎖定全場最快頭三位！',
      '最快搶到嘅人即場大聲作答，全場其餘玩家手機即刻撳「答啱 / 答錯」，贏家攞 +3 籌碼，搶錯要飲 1 杯！',
    ],
  },
  {
    id: 'blind10',
    title: '盲數 10.00 秒心戰大賽',
    shortTitle: '盲數 10 秒',
    category: 'interactive',
    emoji: '⏱️',
    tagline: '2 秒後數字隱形，全場同步鬥準誤差最少贏籌碼！',
    minPlayers: 2,
    durationLabel: '5-8 分鐘',
    drinkingLevel: 2,
    needsProps: '純手機（全場同步）',
    introSteps: [
      '全場一齊望住手機盲數錶，撳開始後頭 2 秒仲睇到數字，之後會變成全黑問號！',
      '心入面靠自己節奏默數到目標秒數（預設 10.00 秒）再撳停止，全場可以同時玩兼一齊騷擾人！',
      '所有人停錶後大電視揭曉誤差排行榜：最準嗰位幫全隊攞 +4 籌碼，離譜最遠嗰位飲 1 杯！',
    ],
  },
  {
    id: 'dp_virus',
    title: '病毒恐怖分子（暗黑臥底）',
    shortTitle: '病毒臥底',
    category: 'devils_plan',
    emoji: '🦠',
    tagline: '系統秘密派角去手機，夜晚感染、科學家驗人、投票處決！',
    minPlayers: 3,
    durationLabel: '12-20 分鐘',
    drinkingLevel: 2,
    needsProps: '純手機（私密派角）',
    introSteps: [
      '系統已經私下派好秘密身分去每人手機（恐怖分子／科學家／普通市民），記住㩒住卡片先睇，唔好俾隔離偷望！',
      '每回合先進入「黑夜秘密行動」：恐怖分子揀人感染、科學家秘密查驗、市民都要撳偽裝掣免露餡！',
      '天光後限時討論 45 秒再全員匿名投票處決嫌疑人，搵出所有恐怖分子市民勝，否則恐怖分子贏大獎！',
    ],
  },
  {
    id: 'dp_indian',
    title: '額頭秘密數字（印度啤牌）',
    shortTitle: '印度啤牌',
    category: 'devils_plan',
    emoji: '🃏',
    tagline: '你睇到晒所有人數字唯獨唔知自己！心戰加注定棄牌！',
    minPlayers: 2,
    durationLabel: '10-15 分鐘',
    drinkingLevel: 3,
    needsProps: '純手機（系統派 1-10 數字）',
    introSteps: [
      '系統幫每人派咗 1 至 10 號嘅秘密數字，你手機會睇到晒全場其他人幾多點，唯獨睇唔到自己嗰張！',
      '觀察其他人嘅表情同眼神，輪流喺手機揀「跟注」、「加注」或者即刻「棄牌止蝕」！',
      '最後開牌大電視公佈所有數字，未棄牌當中數字最大嗰位掃走全場彩池籌碼，最細嗰位罰飲！',
    ],
  },
  {
    id: 'dp_auction',
    title: '魔鬼暗標拍賣行',
    shortTitle: '暗標拍賣',
    category: 'devils_plan',
    emoji: '🔨',
    tagline: '每人 100 拍賣幣暗標搶神級道具，撞價即同歸於盡抵銷！',
    minPlayers: 2,
    durationLabel: '10-15 分鐘',
    drinkingLevel: 2,
    needsProps: '純手機（私密出價）',
    introSteps: [
      '每位玩家拎住 100 拍賣代幣，爭奪 4 件神秘拍賣品，包括團隊籌碼包、免飲金牌同「轉嫁飲 2 杯卡」！',
      '20 秒內喺手機暗標出價；記住撞價抵銷規則：如果兩個人出同一個正數價錢，兩個一齊作廢！',
      '由最高而又冇撞價嘅「獨特出價者」得標，即時幫隊伍搶分或者將罰酒轉嫁俾對手！',
    ],
  },
  {
    id: 'dp_race',
    title: '秘密規則賽馬',
    shortTitle: '秘密賽馬',
    category: 'devils_plan',
    emoji: '🐎',
    tagline: '每人手握一條獨有隱藏賽道規則，結盟定陰人靠情報！',
    minPlayers: 2,
    durationLabel: '12-18 分鐘',
    drinkingLevel: 2,
    needsProps: '純手機（私密規則）',
    introSteps: [
      '系統已經偷偷派咗一條「全場唯一秘密規則」去你手機，只有你知道點樣先會令某隻馬衝刺或者倒退！',
      '共跑 3 個回合，每回合大家口頭交換真假情報後，秘密押注馬匹並可用一次加速卡或絆腳卡！',
      '系統會按所有隱藏規則自動運算跑馬動畫，最後贏出冠軍馬嘅支持者爆贏 +5 籌碼！',
    ],
  },
  {
    id: 'duel',
    title: '單挑擂台 × 全場押注',
    shortTitle: '單挑押注',
    category: 'duel_wheel',
    emoji: '⚡',
    tagline: '7 種 1v1 實體或快打項目，全場押注＋雙方手機互認贏家！',
    minPlayers: 2,
    durationLabel: '5-8 分鐘 / 局',
    drinkingLevel: 3,
    needsProps: '按項目用飛鏢 / 桌球 / 紙杯 / 骰仔 / Switch',
    introSteps: [
      '系統隨機抽出兩隊單挑選手同項目（飛鏢、桌球、翻杯、街機、大話骰、十五二十、比大細都可以即轉）！',
      '開戰前全場觀眾有 20 秒喺手機押注睇好邊一邊，勝方支持者自動雙倍贏籌碼！',
      '打完由兩位單挑選手或隊長各自喺手機確認贏家：雙方揀一致即秒結算，揀唔同就開 15 秒全場公審投票！',
    ],
  },
  {
    id: 'wheel',
    title: '酒局懲罰大輪盤',
    shortTitle: '懲罰輪盤',
    category: 'duel_wheel',
    emoji: '🎡',
    tagline: '系統抽受罰幸運兒＋全場一撳即轉，支援自訂爆笑懲罰！',
    minPlayers: 2,
    durationLabel: '隨時玩 2-5 分鐘',
    drinkingLevel: 3,
    needsProps: '純手機＋大電視',
    introSteps: [
      '任何時候想搵個人受罰或者加碼炒熱氣氛，直接打開酒局大輪盤！',
      '系統會隨機鎖定受罰目標（亦可以喺手機隨時換人），仲可以切換「微醺搞笑」同「劈酒刺激」格仔或者自己加料！',
      '手機一撳「開轉」，大電視輪盤極速旋轉停定後由系統讀出懲罰並自動記錄飲酒杯數！',
    ],
  },
];

export function getGameById(id: string | null | undefined): GameCatalogItem | undefined {
  return GAMES_CATALOG.find((g) => g.id === id);
}
