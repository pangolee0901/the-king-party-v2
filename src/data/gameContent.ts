import type { CardPartyGameId, PlayingCardData, PropTeamGameId, RaceHorse } from '../types/game';

export const TEAM_TEMPLATES = [
  { id: 'blue', name: '藍鯨隊', emoji: '🐋', color: '#38bdf8' },
  { id: 'orange', name: '烈日隊', emoji: '🔥', color: '#f97316' },
  { id: 'emerald', name: '翡翠隊', emoji: '🐉', color: '#34d399' },
  { id: 'gold', name: '黃金隊', emoji: '⚡', color: '#facc15' },
] as const;

export const AVATAR_OPTIONS = [
  '🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐯', '🐶',
  '🍻', '🥃', '👑', '🔥', '😎', '🤪', '👾', '🍀',
];

export const DANMAKU_PRESETS = [
  '飲啦喂！乾杯！🍻',
  '呢鋪好刺激🔥',
  '佢講大話啊！🚨',
  '加碼加碼！💰',
  '系統好偏心😂',
  '全場一齊 Cheers！🥂',
];

export const TABOO_WORDS = [
  '其實', '不過', '跟住', '問題', '真係', '好似', '應該', '或者',
  '突然', '覺得', '係咪', '點解', '邊個', '老細', '人工', '加班',
  '放假', '酒', '醉', '杯', '廁所', '手機', '靚仔', '靚女',
  '錢', '食嘢', '肚餓', '返工', '收工', '老闆', '結婚', '拍拖',
  'Ex', '老實講', '講真', '冇錯', '一定', '可能', '梗係', '算啦',
  '大鑊', '頂唔順', '好正', '勁呀', '傻㗎', '吹水', '痴線', '咁樣',
  '即係', '喂', '等等', '冇嘢', '笑死', '尷尬', '開心', '好彩',
  '唔係掛', '仲有', '幾點', '返屋企',
];

export const TABOO_ACTIONS = [
  '雙手交叉翹腳',
  '摸自己塊面或耳仔',
  '主動同人乾杯超過 2 次',
  '連續講「哈哈」笑聲',
  '拎住杯酒超過 10 秒唔放低',
  '望住大電視講嘢',
  '用手指指住任何一個人',
  '撥頭髮或整眼鏡',
  '講嘢夾雜英文單字',
  '起身行開又坐低',
  '拍手掌',
  '唉聲嘆氣',
  '講完嘢問「係咪先？」',
  '主動幫人斟酒',
  '拎起電話睇時間',
  '挨落梳化／椅背',
];

export const KINGSCUP_RULES: Record<
  PlayingCardData['rank'],
  { title: string; desc: string; drinkCups: number }
> = {
  A: { title: '瀑布 Waterfall', desc: '抽牌者帶頭飲，全場逐個跟住飲，前一位唔停下一個唔停得！', drinkCups: 1 },
  '2': { title: '點人飲 You', desc: '指定全場任何 1 位幸運兒即時飲 1 杯！', drinkCups: 0 },
  '3': { title: '自罰 Me', desc: '唔好意思，抽牌者自己飲 1 杯！', drinkCups: 1 },
  '4': { title: '女士乾杯 / 指地下', desc: '全場最後一個指地下嗰位飲 1 杯！（純玩飲酒可改全場女士飲半杯）', drinkCups: 0 },
  '5': { title: '男士乾杯 / 拇指王', desc: '抽牌者成為拇指王，隨時擺拇指喺枱面，最後跟住擺嗰個飲！', drinkCups: 0 },
  '6': { title: '接龍 Rhyme / Word', desc: '講一個詞語，順時針逐個接同韻詞，卡住超過 3 秒即飲！', drinkCups: 0 },
  '7': { title: '搶指天 Heaven', desc: '所有人即刻舉手指向天花板！全場最慢嗰個飲 1 杯！', drinkCups: 0 },
  '8': { title: '搵酒伴 Mate', desc: '揀全場 1 個人做你今鋪酒伴，之後你飲幾多佢陪飲幾多（直至下一張 8）！', drinkCups: 0 },
  '9': { title: '故事接龍 / 講真話', desc: '上家問一條是非或真心話問題，唔答就飲 1 杯！', drinkCups: 0 },
  '10': { title: '定全場規矩 Rule', desc: '立一條全場新規矩（例如講唔可以用「我」字），犯規就飲 1 杯！', drinkCups: 0 },
  J: { title: '講類別 Categories', desc: '定一個類別（如港鐵站、啤酒牌子），輪流講一個，重複或停頓即飲！', drinkCups: 0 },
  Q: { title: '問問題 Question Master', desc: '你變身「問題王」，直到下一張 Q 之前邊個答咗你嘅問題就飲 1 杯！', drinkCups: 0 },
  K: { title: "國王杯 King's Cup", desc: '前 3 張 K 加自己杯酒落中央國王杯；抽中第 4 張 K 即刻一飲而盡！', drinkCups: 1 },
};

export const BOMB_TOPICS = [
  '港鐵觀塘線／港島線車站名',
  '茶餐廳常叫嘅食物或飲品',
  '香港歌手或樂隊名',
  '經典港產片名',
  '啤酒／烈酒／雞尾酒牌子',
  '日本旅遊熱門城市／景點',
  '廣東話三個字粗口諧音／俗語',
  '便利店買到嘅零食或雪糕',
  '明星情侶或者經典螢幕情侶',
  '世界上任何一個國家首都',
  '香港十八區區名',
  '打邊爐必落配料',
  '點心紙上面嘅點心',
  '令人即刻想辭職嘅理由',
  '男女朋友吵架常用藉口',
  '返工摸魚／扮做嘢必備技能',
  '四大天王唱過嘅歌名',
  '超級英雄或者動漫角色名',
  '世界著名汽車品牌',
  '夜晚飲醉酒之後會做嘅尷尬事',
  '香港商場名',
  'K 房必點合唱歌',
  '三個字嘅動物名',
  '白色嘅嘢（講得出就計）',
  '喺公司廁所入面會做嘅事',
  '聖誕／新年送過最伏嘅禮物',
  '名牌手袋／潮牌名',
  '英文 A 字開頭嘅生果或食物',
  '周星馳電影經典對白／角色',
  '令人心跳加速嘅瞬間',
];

export const NHIE_PROMPTS: { category: string; text: string }[] = [
  { category: '職場生存', text: '我從來冇試過喺返工時間偷走出去買嘢／面試' },
  { category: '職場生存', text: '我從來冇試過喺公司開緊視像會議時下面只著睡褲' },
  { category: '酒局黑歷史', text: '我從來冇試過飲醉酒之後 send 錯 message 俾唔應該 send 嘅人' },
  { category: '酒局黑歷史', text: '我從來冇試過斷片之後第二朝要靠人哋手機先知自己做過乜' },
  { category: '酒局黑歷史', text: '我從來冇試過喺唱 K 或者 Party 飲到喺廁所瞓著' },
  { category: '感情秘密', text: '我從來冇試過偷偷地翻查另一半或者曖昧對象嘅手機／社交平台' },
  { category: '感情秘密', text: '我從來冇試過喺分咗手之後仲用分身帳號偷睇 Ex 近況' },
  { category: '感情秘密', text: '我從來冇試過同時同兩個人以上一齊曖昧' },
  { category: '日常羞恥', text: '我從來冇試過喺街認錯人仲大聲同人打招呼' },
  { category: '日常羞恥', text: '我從來冇試過行街食飽放屁／打嗝聲大到隔離聽到' },
  { category: '日常羞恥', text: '我從來冇試過講人哋壞話嗰陣發現當事人就企喺後面／喺同一個群組' },
  { category: '派對刺激', text: '我從來冇試過對住現場某個人心動或者覺得佢好正' },
  { category: '派對刺激', text: '我從來冇試過講大話話「今日好早走唔飲咁多」最後留到最尾' },
  { category: '生活習慣', text: '我從來冇試過連續超過兩日冇沖涼就出門口' },
  { category: '生活習慣', text: '我從來冇試過買咗件貴嘢返嚟唔敢講真價錢俾屋企人或伴侶知' },
  { category: '旅行奇遇', text: '我從來冇試過趕唔切上機／上錯車去咗第二度' },
  { category: '酒局黑歷史', text: '我從來冇試過飲醉酒後狂喊或者對住隻狗／棵樹講心事' },
  { category: '感情秘密', text: '我從來冇試過第一次約會就覺得想即刻藉詞「屋企有急事」走人' },
  { category: '職場生存', text: '我從來冇試過喺公司 group 覆錯「收到老細」其實心裡面鬧緊佢' },
  { category: '日常羞恥', text: '我從來冇試過屙完屎先發現廁所冇廁紙' },
  { category: '派對刺激', text: '我從來冇試過玩真心話大冒險嗰陣故意講假話過關' },
  { category: '生活習慣', text: '我從來冇試過深夜網購衝動買埋晒完全唔會用嘅垃圾' },
  { category: '感情秘密', text: '我從來冇試過俾人派好人卡或者喺未表白前已經被拒絕' },
  { category: '酒局黑歷史', text: '我從來冇試過用「我仲好清醒」證明自己其實已經醉咗八成' },
];

export interface HeadsUpDeck {
  id: string;
  name: string;
  emoji: string;
  words: string[];
}

export const HEADSUP_DECKS: HeadsUpDeck[] = [
  {
    id: 'hk_stars',
    name: '香港明星 & 網絡紅人',
    emoji: '🌟',
    words: [
      '周星馳', '劉德華', '張敬軒', '姜濤', '陳奕迅', '古天樂', '鄭秀文', '容祖兒',
      '林家謙', 'MC 張天賦', '謝霆鋒', '周潤發', '林峯', '梁朝偉', 'Tyson Yoshi',
      '衛蘭', '楊千嬅', '佘詩曼', '張家輝', '郭富城', '黎明', 'Anson Lo',
      '吳君如', '許冠傑', '黃子華', '鄭伊健',
    ],
  },
  {
    id: 'hk_food',
    name: '香港美食 & 茶餐廳',
    emoji: '🍜',
    words: [
      '絲襪奶茶', '菠蘿油', '西多士', '乾炒牛河', '蛋撻', '咖喱魚蛋', '燒賣',
      '車仔麵', '叉燒飯', '楊枝甘露', '凍檸茶少甜', '煲仔飯', '打邊爐', '沙嗲牛肉麵',
      '碗仔翅', '雞蛋仔', '腸粉混醬', '糯米雞', '豆腐花', '鮮蝦雲吞麵', '避風塘炒蟹',
      '瑞士雞翼', '鹹檸七', '生滾粥',
    ],
  },
  {
    id: 'hk_life',
    name: '香港打工仔日常',
    emoji: '💼',
    words: [
      'OT 無補水', '老細畫大餅', '星期一症候群', '射波請病假', '返工食早餐',
      '搭港鐵迫沙甸魚', '落大雨黑雨', '搶演唱會飛', '裝修嘈到癲', '收工即刻鬆人',
      'Teams 開會扮斷線', '月底月光族', '睇牙醫嚇死', '換電話排長龍', '雙十一爆買',
      '行 IKEA 搵唔到出口', '做 Gym 影相多過操', '減肥永遠聽日先',
    ],
  },
  {
    id: 'actions',
    name: '動作演技大爆發',
    emoji: '🎭',
    words: [
      '飲醉酒行直線', '跳勁舞扭腰', '被蜜蜂追住跑', '潛水搵唔到氧氣',
      '開香檳噴到成身濕', '擠沙甸魚地鐵', '打邊爐淥親條脷', '行貓步行天橋',
      '踢波射十二碼', '捉曱甴嚇到飛起', '扮機械人斷電', '打麻雀食十三么',
      '踩中 LEGO 痛到抽筋', '揸跑車甩尾過彎', '喺 K 房搶咪飆高音', '抱住馬桶嘔吐',
    ],
  },
  {
    id: 'room_players',
    name: '今場玩家大起底',
    emoji: '👥',
    words: ['全場最能飲嗰個', '最容易面紅嗰位', '今場最靜嘅人'],
  },
];

export interface SongQuizQuestion {
  id: string;
  title: string;
  prompt: string;
  hint1: string;
  hint2: string;
  answer: string;
}

export const SONGQUIZ_QUESTIONS: SongQuizQuestion[] = [
  {
    id: 'sq1',
    title: 'Emoji 估歌名',
    prompt: '🗻 ❄️ ⬇️ 💔',
    hint1: '陳奕迅經典廣東歌（4 字歌名）',
    hint2: '講日本最出名嗰座山下面',
    answer: '《富士山下》',
  },
  {
    id: 'sq2',
    title: 'Emoji 估歌名',
    prompt: '🌸 🌳 ⬇️ 💌',
    hint1: '張敬軒經典廣東歌（4 字歌名）',
    hint2: '第一隻字係「櫻」',
    answer: '《櫻花樹下》',
  },
  {
    id: 'sq3',
    title: 'Emoji 估歌名',
    prompt: '🌊 🌌 🕊️ 🎸',
    hint1: 'Beyond 殿堂級廣東歌（4 字歌名）',
    hint2: '形容大海好闊、天空好大',
    answer: '《海闊天空》',
  },
  {
    id: 'sq4',
    title: 'Emoji 估歌名',
    prompt: '🎡 😊 🌅 💑',
    hint1: '陳奕迅經典廣東歌（5 字歌名）',
    hint2: '講一種令人感覺幸福嘅機動遊戲',
    answer: '《幸福摩天輪》',
  },
  {
    id: 'sq5',
    title: 'Emoji 估歌名',
    prompt: '🧠 💭 ☁️ 🛏️',
    hint1: 'MC 張天賦爆紅廣東歌（3 字歌名）',
    hint2: '一種枕頭／床褥物料',
    answer: '《記憶棉》',
  },
  {
    id: 'sq6',
    title: 'Emoji 估歌名',
    prompt: '🌌 🔧 👨‍🔧 💫',
    hint1: 'Dear Jane 大熱廣東歌（5 字歌名）',
    hint2: '喺太空幫人整嘢嘅職業',
    answer: '《銀河修理員》',
  },
  {
    id: 'sq7',
    title: 'Emoji 估歌名',
    prompt: '🚲 👨‍👦 🌇',
    hint1: '陳奕迅父子情經典（2 字歌名）',
    hint2: '兩個轆要踩嘅交通工具',
    answer: '《單車》',
  },
  {
    id: 'sq8',
    title: 'Emoji 估歌名',
    prompt: '💌 🎈 🗼 💑',
    hint1: '周杰倫甜蜜國語歌（4 字歌名）',
    hint2: '表白＋會飛上天嘅波波',
    answer: '《告白氣球》',
  },
  {
    id: 'sq9',
    title: 'Emoji 估歌名',
    prompt: '🌾 👃 🏡 🎵',
    hint1: '周杰倫經典國語歌（2 字歌名）',
    hint2: '田入面種出嚟嘅香味',
    answer: '《稻香》',
  },
  {
    id: 'sq10',
    title: 'Emoji 估歌名',
    prompt: '🫧 🌈 💔 🎤',
    hint1: 'G.E.M. 鄧紫棋代表作（2 字歌名）',
    hint2: '陽光下面彩色、一篤就穿',
    answer: '《泡沫》',
  },
  {
    id: 'sq11',
    title: 'Emoji 估歌名',
    prompt: '👧 🙏 🚦 ❤️',
    hint1: '楊千嬅經典廣東歌（5 字歌名）',
    hint2: '女仔喺紅綠燈前面許願祈求',
    answer: '《少女的祈禱》',
  },
  {
    id: 'sq12',
    title: 'Emoji 估歌名',
    prompt: '😢 🏺 ♒ 🍸',
    hint1: '楊千嬅經典廣東歌（7 字歌名）',
    hint2: '講十二星座入面嘅水瓶座',
    answer: '《可惜我是水瓶座》',
  },
  {
    id: 'sq13',
    title: 'Emoji 估歌名',
    prompt: '💒 💌 🛣️ 🏚️',
    hint1: '謝安琪代表作（3 字歌名）',
    hint2: '灣仔一條出名印結婚請帖嘅街',
    answer: '《喜帖街》',
  },
  {
    id: 'sq14',
    title: 'Emoji 估歌名',
    prompt: '❤️ ⏰ 🐢 😥',
    hint1: '古巨基經典廣東歌（4 字歌名）',
    hint2: '最心痛係愛得太＿＿',
    answer: '《愛得太遲》',
  },
  {
    id: 'sq15',
    title: 'Emoji 估歌名',
    prompt: '☀️ ☁️ 🌼 🎸',
    hint1: '周杰倫青春神曲（2 字歌名）',
    hint2: '冇落雨、出太陽嘅好天氣',
    answer: '《晴天》',
  },
  {
    id: 'sq16',
    title: 'Emoji 估歌名',
    prompt: '🌪️ 💨 💔 🏃‍♂️',
    hint1: '周杰倫經典快歌（3 字歌名）',
    hint2: '一種好勁、會轉圈吹起晒啲嘢嘅風',
    answer: '《龍捲風》',
  },
  {
    id: 'sq17',
    title: 'Emoji 估歌名',
    prompt: '🌙 👉 👤 ❤️',
    hint1: '鄧麗君經典華語金曲（7 字歌名）',
    hint2: '用天空個月亮去表達心意',
    answer: '《月亮代表我的心》',
  },
  {
    id: 'sq18',
    title: 'Emoji 估歌名',
    prompt: '😷 👄 💬 ❤️',
    hint1: '姜濤大熱廣東歌（6 字歌名）',
    hint2: '戴住口罩講我愛你',
    answer: '《蒙著嘴說愛你》',
  },
  {
    id: 'sq19',
    title: 'Emoji 估歌名',
    prompt: '⌚ ⚙️ 💸 👴',
    hint1: '陳奕迅名曲（3 字歌名）',
    hint2: '名貴機械錶入面一種裝置',
    answer: '《陀飛輪》',
  },
  {
    id: 'sq20',
    title: 'Emoji 估歌名',
    prompt: '1️⃣ 👤 🏞️ 🎧',
    hint1: '林家謙代表作（4 字歌名）',
    hint2: '形容自己一個獨處嘅境界',
    answer: '《一人之境》',
  },
  {
    id: 'sq21',
    title: 'Emoji 估歌名',
    prompt: '🎤 👑 🎶 🍻',
    hint1: '陳奕迅 K 房必點代表作（4 字歌名）',
    hint2: '唱 K 唱到做咗國王',
    answer: '《K歌之王》',
  },
  {
    id: 'sq22',
    title: 'Emoji 估歌名',
    prompt: '🔟 📅 ⏳ 🕶️',
    hint1: '陳奕迅經典國語歌（2 字歌名）',
    hint2: '一個代表 10 個 365 日嘅時間',
    answer: '《十年》',
  },
  {
    id: 'sq23',
    title: 'Emoji 估歌名',
    prompt: '7️⃣ 📏 💐 ✍️',
    hint1: '周杰倫經典情歌（3 字歌名）',
    hint2: '數字 7 ＋ 一種花香味',
    answer: '《七里香》',
  },
  {
    id: 'sq24',
    title: 'Emoji 估歌名',
    prompt: '💋 👋 😭 🌧️',
    hint1: '張學友殿堂級金曲（2 字歌名）',
    hint2: '錫一啖然後講拜拜',
    answer: '《吻別》',
  },
  {
    id: 'sq25',
    title: 'Emoji 估歌名',
    prompt: '🦋 🔥 🦖 🎵',
    hint1: '數碼暴龍第一代神級主題曲（英文歌名）',
    hint2: '一種會飛嘅昆蟲（英文 9 個字母）',
    answer: '《Butter-Fly》',
  },
];

export interface AuctionLot {
  title: string;
  desc: string;
  effect: 'chips_6' | 'chips_4' | 'drink_transfer_2' | 'shield' | 'team_sabotage';
}

export const DP_AUCTION_LOTS: AuctionLot[] = [
  {
    title: '💎 鑽石籌碼大禮包 (+6 籌碼)',
    desc: '得標者即時幫自己所屬隊伍進帳 +6 籌碼！',
    effect: 'chips_6',
  },
  {
    title: '🍻 惡魔轉嫁酒杯券（指定人飲 2 杯）',
    desc: '得標者可以即場喺手機揀全場任何 1 個人代你罰飲 2 杯！',
    effect: 'drink_transfer_2',
  },
  {
    title: '🛡️ 黃金免飲神盾 (+2 籌碼兼免罰)',
    desc: '拎到即時幫全隊 +2 籌碼，兼宣佈成為今場「免飲護盾」代表！',
    effect: 'shield',
  },
  {
    title: '🪙 穩健籌碼箱 (+4 籌碼)',
    desc: '穩陣派最愛，幫自己隊直接加 +4 籌碼！',
    effect: 'chips_4',
  },
  {
    title: '💣 對手抽水炸彈 (-3 對手籌碼 & +2 己方)',
    desc: '得標者直接令領先對手隊扣 3 籌碼，自己隊加 2 籌碼！',
    effect: 'team_sabotage',
  },
];

export interface SecretRaceRule {
  ruleId: string;
  title: string;
  desc: string;
}

export const DP_RACE_SECRET_RULES: SecretRaceRule[] = [
  {
    ruleId: 'CROWD_PENALTY_BLUE',
    title: '藍飛箭怕熱鬧',
    desc: '【秘密規則】只要今回合有 2 人或以上押注「藍飛箭」，藍飛箭該回合唔止唔進，仲倒退 1 步！',
  },
  {
    ruleId: 'UNDERDOG_SURGE_GOLD',
    title: '金霸王絕地反擊',
    desc: '【秘密規則】每當「金霸王」位於第 3 名或包尾，下回合必定額外自動衝刺 +2 步！',
  },
  {
    ruleId: 'ODD_ROUND_RED_BOOST',
    title: '紅閃電單數回合爆走',
    desc: '【秘密規則】喺第 1 及第 3 回合，「紅閃電」速度額外 +1 步！',
  },
  {
    ruleId: 'GREEN_LOVES_ALONE',
    title: '綠旋風獨行俠',
    desc: '【秘密規則】如果「綠旋風」係全場最少人押注嘅馬（包含 0 人），佢自動額外向前衝 +2 步！',
  },
  {
    ruleId: 'EVEN_ROUND_LEADER_DRAG',
    title: '雙數回合榜首阻力',
    desc: '【秘密規則】喺第 2 回合開始時排第 1 名嘅馬，該回合前進步數減 1 步（最少 0 步）！',
  },
  {
    ruleId: 'BOOST_DOUBLE_BACKFIRE',
    title: '雙倍加速變內爆',
    desc: '【秘密規則】如果同一隻馬今回合同時收到 2 張或以上「🚀 加速卡」，反而會減速變成只進 1 步！',
  },
];

export const INITIAL_RACE_HORSES: RaceHorse[] = [
  { id: 'red', name: '紅閃電', emoji: '🐎', color: '#ef4444', pos: 0 },
  { id: 'blue', name: '藍飛箭', emoji: '🐎', color: '#38bdf8', pos: 0 },
  { id: 'gold', name: '金霸王', emoji: '🐎', color: '#facc15', pos: 0 },
  { id: 'green', name: '綠旋風', emoji: '🐎', color: '#34d399', pos: 0 },
];

export interface DuelDiscipline {
  id: string;
  name: string;
  shortName: string;
  emoji: string;
  rule: string;
}

export const DUEL_DISCIPLINES: DuelDiscipline[] = [
  {
    id: 'flipcup',
    name: '翻紙杯 Flip Cup 1v1',
    shortName: '翻紙杯',
    emoji: '🥤',
    rule: '每人面前擺 1 隻紙杯（可倒少少酒／水），飲完擺枱邊一指彈翻立正先算贏！',
  },
  {
    id: 'darts',
    name: '飛鏢一鏢生死戰',
    shortName: '飛鏢',
    emoji: '🎯',
    rule: '雙方各射 1 支或 3 支鏢（現場話事），高分者即贏！射唔中靶心罰多半杯！',
  },
  {
    id: 'pool',
    name: '美式桌球一桿驟死賽',
    shortName: '美式桌球',
    emoji: '🎱',
    rule: '指定球或黑 8 一桿決勝，入球一方即贏！打空或者白球落袋直接判輸！',
  },
  {
    id: 'arcade',
    name: 'Switch / 街機一局快打',
    shortName: '街機 Switch',
    emoji: '🕹️',
    rule: 'Mario Kart / 街機格鬥打 1 局，贏家直接掃走彩池！',
  },
  {
    id: 'fastdice',
    name: '大話骰 1v1・3 秒極速叫數',
    shortName: '大話骰 1v1',
    emoji: '🎲',
    rule: '每人 5 粒骰，叫數限時 3 秒，猶豫或者俾人劈中講大話即敗！',
  },
  {
    id: '1520',
    name: '十五二十／黑白配 3 盤 2 勝',
    shortName: '十五二十',
    emoji: '✌️',
    rule: '最經典港式酒局猜拳，先贏兩盤者勝出，輸嗰個飲 1 杯！',
  },
  {
    id: 'highlow',
    name: '啤牌極速比大細（1 次換牌權）',
    shortName: '啤牌比大細',
    emoji: '🃏',
    rule: '每人抽 1 張暗牌睇完後有 1 次換牌機會，一齊開牌點數大者勝（A 最大）！',
  },
];

export const WHEEL_PRESETS: Record<'mild' | 'wild', string[]> = {
  mild: [
    '🍻 飲 1 大啖',
    '🎭 扮現場一個人 10 秒',
    '📸 擺個最醜表情影大合照',
    '💃 起身跳 5 秒舞',
    '💬 公開手機最近一張相',
    '🥂 揀一位幸運兒陪你乾半杯',
    '🎤 清唱 1 句廣東歌高音',
    '😇 天使豁免！全場一齊飲',
  ],
  wild: [
    '🥃 一飲而盡全杯！',
    '🍻 搵個異性／隊友飲交杯',
    '💣 飲 2 杯兼下局唔准用手機',
    '📱 俾左右兩邊睇你 IG 最近搜尋',
    '🚨 自爆一個從來冇講過嘅秘密',
    '⚡ 隊友代飲 1 杯（唔飲就扣 2 籌碼）',
    '🔥 轉下一個繼續抽，中咗雙倍飲！',
    '👑 豁免兼即刻點全場任何一個人飲 1 杯',
  ],
};

export const PARTY_TIMELINE_ITEMS = [
  { id: 't1', window: '0–1h', title: '入場破冰・QR 上線＋系統分組', desc: '掃描入房，先玩禁語地雷＋盲數 10 秒暖場' },
  { id: 't2', window: '1–2.5h', title: '團隊升溫・放頭頂估＋極速搶答', desc: '全場笑爆大合唱估歌，拉開籌碼差距' },
  { id: 't3', window: '2.5–4h', title: '酒意嚟料・國王杯＋定時炸彈', desc: '輪流抽牌開局，節奏越推越快' },
  { id: 't4', window: '4–6h', title: '心戰高潮・魔鬼的計謀系列', desc: '病毒恐怖分子／秘密賽馬／暗標拍賣爾虞我詐' },
  { id: 't5', window: '6–7.5h', title: '單挑擂台・飛鏢／桌球／翻杯押注', desc: '全場落注 1v1 互認勝負，彩池翻倍' },
  { id: 't6', window: '7.5h+', title: '終極頒獎・真心話酒局＋懲罰輪盤', desc: '結算全場籌碼冠軍同全晚酒神 MVP！' },
];

/* ==================== 3-SECOND INTRO SONG TRACKS ==================== */

export interface IntroSongTrack {
  id: string;
  title: string;
  artist: string;
  year: string;
  category: 'cantopop' | 'new_hk' | 'mandarin_anime';
  searchQuery: string;
  hint: string;
  lyricHint: string;
}

export const INTRO_SONG_TRACKS: IntroSongTrack[] = [
  // 經典廣東歌
  { id: 'is1', title: '富士山下', artist: '陳奕迅', year: '2006', category: 'cantopop', searchQuery: '富士山下 陳奕迅', hint: '男歌手・4 字歌名・講日本名山', lyricHint: '誰能憑愛意要富士山私有' },
  { id: 'is2', title: 'K歌之王', artist: '陳奕迅', year: '2000', category: 'cantopop', searchQuery: 'K歌之王 陳奕迅', hint: '男歌手・唱 K 必點神曲', lyricHint: '我唱得不夠動人你別皺眉' },
  { id: 'is3', title: '浮誇', artist: '陳奕迅', year: '2005', category: 'cantopop', searchQuery: '浮誇 陳奕迅', hint: '男歌手・2 字歌名・高音爆肺神曲', lyricHint: '你當我是浮誇吧 誇張只因我很怕' },
  { id: 'is4', title: '明年今日', artist: '陳奕迅', year: '2002', category: 'cantopop', searchQuery: '明年今日 陳奕迅', hint: '男歌手・4 字歌名・《十年》廣東版', lyricHint: '在有生的瞬間能遇到你 竟花光所有運氣' },
  { id: 'is5', title: '單車', artist: '陳奕迅', year: '2001', category: 'cantopop', searchQuery: '單車 陳奕迅', hint: '男歌手・2 字歌名・父子情經典', lyricHint: '難離難捨想抱緊些 茫茫人生好像荒野' },
  { id: 'is6', title: '櫻花樹下', artist: '張敬軒', year: '2008', category: 'cantopop', searchQuery: '櫻花樹下 張敬軒', hint: '軒公代表作・4 字歌名', lyricHint: '還記得櫻花正開 還未懂跟你示愛' },
  { id: 'is7', title: '酷愛', artist: '張敬軒', year: '2007', category: 'cantopop', searchQuery: '酷愛 張敬軒', hint: '軒公 2 字慘情 K 歌', lyricHint: '無論怎樣痛 仍然要愛得更瘋' },
  { id: 'is8', title: '春秋', artist: '張敬軒', year: '2010', category: 'cantopop', searchQuery: '春秋 張敬軒', hint: '軒公 2 字歌名・兩個季節', lyricHint: '我有沒有確確實實愛過你' },
  { id: 'is9', title: '海闊天空', artist: 'Beyond', year: '1993', category: 'cantopop', searchQuery: '海闊天空 Beyond', hint: '香港傳奇樂隊・4 字國民金曲', lyricHint: '原諒我這一生不羈放縱愛自由' },
  { id: 'is10', title: '光輝歲月', artist: 'Beyond', year: '1990', category: 'cantopop', searchQuery: '光輝歲月 Beyond', hint: '香港傳奇樂隊・4 字搖滾經典', lyricHint: '年月把擁有變做失去' },
  { id: 'is11', title: '喜歡妳', artist: 'Beyond', year: '1988', category: 'cantopop', searchQuery: '喜歡妳 Beyond', hint: '香港傳奇樂隊・3 字表白神曲', lyricHint: '喜歡妳 那雙眼動人 笑聲更迷人' },
  { id: 'is12', title: '野孩子', artist: '楊千嬅', year: '2001', category: 'cantopop', searchQuery: '野孩子 楊千嬅', hint: '女歌手・3 字歌名・K 房大合唱', lyricHint: '明知愛這種男孩子 也許只能如此' },
  { id: 'is13', title: '少女的祈禱', artist: '楊千嬅', year: '2000', category: 'cantopop', searchQuery: '少女的祈禱 楊千嬅', hint: '女歌手・5 字歌名・紅綠燈故事', lyricHint: '祈求天地放過一雙戀人' },
  { id: 'is14', title: '可惜我是水瓶座', artist: '楊千嬅', year: '2003', category: 'cantopop', searchQuery: '可惜我是水瓶座 楊千嬅', hint: '女歌手・7 字星座情歌', lyricHint: '拿來長島冰茶換我半晚安睡' },
  { id: 'is15', title: '痛愛', artist: '容祖兒', year: '2001', category: 'cantopop', searchQuery: '痛愛 容祖兒', hint: '天后・2 字痛心情歌', lyricHint: '喜歡你讓我下沉 喜歡你讓我哭' },
  { id: 'is16', title: '愛得太遲', artist: '古巨基', year: '2006', category: 'cantopop', searchQuery: '愛得太遲 古巨基', hint: '男歌手・4 字歌名・叫人珍惜眼前人', lyricHint: '最心痛是 愛得太遲' },
  { id: 'is17', title: '你瞞我瞞', artist: '陳柏宇', year: '2009', category: 'cantopop', searchQuery: '你瞞我瞞 陳柏宇', hint: '男歌手・4 字成名作', lyricHint: '無言的親親親 侵襲我心' },
  { id: 'is18', title: '終身美麗', artist: '鄭秀文', year: '2001', category: 'cantopop', searchQuery: '終身美麗 鄭秀文', hint: '電影《瘦身男女》主題曲', lyricHint: '任他們多漂亮 未及你矜貴' },
  { id: 'is19', title: '活著VIVA', artist: '謝霆鋒', year: '2000', category: 'cantopop', searchQuery: '活著VIVA 謝霆鋒', hint: '男歌手・超爆電結他搖滾', lyricHint: '年輕得碰著誰亦像威化般乾脆' },
  { id: 'is20', title: '每天愛你多一些', artist: '張學友', year: '1991', category: 'cantopop', searchQuery: '每天愛你多一些 張學友', hint: '歌神・7 字甜蜜神曲', lyricHint: '每過一天 每一天 這醉者' },
  // 新世代廣東歌
  { id: 'is21', title: '記憶棉', artist: 'MC 張天賦', year: '2021', category: 'new_hk', searchQuery: '記憶棉 張天賦', hint: '新世代男歌手・3 字枕頭比喻', lyricHint: '記憶無論再輕 輕不過脈搏' },
  { id: 'is22', title: '老派約會之必要', artist: 'MC 張天賦', year: '2022', category: 'new_hk', searchQuery: '老派約會之必要 張天賦', hint: '新世代男歌手・7 字復古情歌', lyricHint: '帶你散步 跟你談談情' },
  { id: 'is23', title: '一人之境', artist: '林家謙', year: '2020', category: 'new_hk', searchQuery: '一人之境 林家謙', hint: '唱作男歌手・4 字獨處哲學', lyricHint: '一個人原來都可以盡興' },
  { id: 'is24', title: '時光倒流一句話', artist: '林家謙', year: '2020', category: 'new_hk', searchQuery: '時光倒流一句話 林家謙', hint: '唱作男歌手・7 字穿越遺憾', lyricHint: '其實我再去愛惜你又有何用' },
  { id: 'is25', title: '銀河修理員', artist: 'Dear Jane', year: '2020', category: 'new_hk', searchQuery: '銀河修理員 Dear Jane', hint: '香港樂隊・5 字宇宙系情歌', lyricHint: '祝你在亂流下平安' },
  { id: 'is26', title: '蒙著嘴說愛你', artist: '姜濤', year: '2020', category: 'new_hk', searchQuery: '蒙著嘴說愛你 姜濤', hint: 'MIRROR 成員・6 字疫情暖心歌', lyricHint: 'So I say I love you' },
  { id: 'is27', title: 'Megahit', artist: 'Anson Lo 盧瀚霆', year: '2021', category: 'new_hk', searchQuery: 'Megahit Anson Lo', hint: 'MIRROR 跳唱歌・英文歌名', lyricHint: 'Uh-oh Uh-oh Uh-oh' },
  // 國語 & 動漫神曲
  { id: 'is28', title: '晴天', artist: '周杰倫', year: '2003', category: 'mandarin_anime', searchQuery: '晴天 周杰倫', hint: '台灣天王・木結他神級前奏', lyricHint: '故事的小黃花 從出生那年就飄著' },
  { id: 'is29', title: '告白氣球', artist: '周杰倫', year: '2016', category: 'mandarin_anime', searchQuery: '告白氣球 周杰倫', hint: '台灣天王・4 字塞納河畔甜蜜歌', lyricHint: '親愛的 愛上你 從那天起' },
  { id: 'is30', title: '泡沫', artist: 'G.E.M. 鄧紫棋', year: '2012', category: 'mandarin_anime', searchQuery: '泡沫 鄧紫棋', hint: '鐵肺女歌手・2 字歌名', lyricHint: '陽光下的泡沫 是彩色的' },
  { id: 'is31', title: 'Butter-Fly（數碼暴龍）', artist: '和田光司', year: '1999', category: 'mandarin_anime', searchQuery: 'Butter-Fly 和田光司', hint: '童年回憶動漫神曲・一響就起雞皮', lyricHint: '數碼暴龍第一代主題曲！' },
  { id: 'is32', title: '紅蓮華（鬼滅之刃）', artist: 'LiSA', year: '2019', category: 'mandarin_anime', searchQuery: '紅蓮華 LiSA', hint: '現象級日本動漫主題曲・3 字', lyricHint: '強くなれる理由を知った' },
];

/* ==================== DRAW PROMPTS (PLACES / OBJECTS / MEMES) ==================== */

export interface DrawPromptEntry {
  text: string;
  category: 'places' | 'objects' | 'memes';
  categoryLabel: string;
  hint: string;
  aliases?: string[];
}

export const DRAW_PROMPTS: DrawPromptEntry[] = [
  // 地點＆旅遊 (places)
  { text: '蘭桂坊', category: 'places', categoryLabel: '🗺️ 地點', hint: '香港夜蒲聖地（3 字）', aliases: ['lkf'] },
  { text: '香港迪士尼', category: 'places', categoryLabel: '🗺️ 地點', hint: '主題樂園（5 字）', aliases: ['迪士尼', 'disney'] },
  { text: '富士山', category: 'places', categoryLabel: '🗺️ 地點', hint: '日本著名火山（3 字）', aliases: ['fuji'] },
  { text: '旺角女人街', category: 'places', categoryLabel: '🗺️ 地點', hint: '九龍出名夜市（5 字）', aliases: ['女人街'] },
  { text: '長洲搶包山', category: 'places', categoryLabel: '🗺️ 地點', hint: '離島傳統盛事（5 字）', aliases: ['搶包山', '長洲'] },
  { text: '山頂纜車', category: 'places', categoryLabel: '🗺️ 地點', hint: '香港經典斜坡交通（4 字）', aliases: ['山頂'] },
  { text: '茶餐廳', category: 'places', categoryLabel: '🗺️ 地點', hint: '香港人飯堂（3 字）', aliases: ['冰室'] },
  { text: '公司廁所', category: 'places', categoryLabel: '🗺️ 地點', hint: '打工仔帶薪摸魚聖地（4 字）', aliases: ['廁所'] },
  { text: 'IKEA 迷宮', category: 'places', categoryLabel: '🗺️ 地點', hint: '行極都搵唔到出口嘅傢俬店', aliases: ['ikea', '宜家'] },
  { text: '機場登機口', category: 'places', categoryLabel: '🗺️ 地點', hint: '去旅行前必打卡地點（5 字）', aliases: ['機場', '登機口'] },
  { text: '日本溫泉', category: 'places', categoryLabel: '🗺️ 地點', hint: '冬天去旅行浸熱水（4 字）', aliases: ['溫泉'] },
  { text: '埃及金字塔', category: 'places', categoryLabel: '🗺️ 地點', hint: '世界奇觀三角形建築（5 字）', aliases: ['金字塔'] },
  { text: 'K 房', category: 'places', categoryLabel: '🗺️ 地點', hint: '拎住支咪唱歌飲酒嘅地方', aliases: ['卡拉ok', '唱k', 'k房'] },
  { text: '太空站', category: 'places', categoryLabel: '🗺️ 地點', hint: '地球外面嘅宇宙基地（3 字）', aliases: ['外太空', '太空'] },
  { text: '天星小輪', category: 'places', categoryLabel: '🗺️ 地點', hint: '過海維港經典船（4 字）', aliases: ['渡輪'] },
  { text: '海洋公園', category: 'places', categoryLabel: '🗺️ 地點', hint: '有熊貓同過山車嘅香港樂園（4 字）', aliases: ['海園'] },
  { text: '便利店', category: 'places', categoryLabel: '🗺️ 地點', hint: '24 小時買魚蛋飲品嘅舖頭（3 字）', aliases: ['7仔', 'ok便利店'] },
  { text: '台灣夜市', category: 'places', categoryLabel: '🗺️ 地點', hint: '掃街食豪大大雞排嘅地方（4 字）', aliases: ['夜市'] },

  // 日常物件＆美食 (objects)
  { text: '菠蘿油', category: 'objects', categoryLabel: '📦 物件美食', hint: '麵包夾厚牛油（3 字）' },
  { text: '絲襪奶茶', category: 'objects', categoryLabel: '📦 物件美食', hint: '港式經典飲品（4 字）', aliases: ['奶茶'] },
  { text: '打邊爐', category: 'objects', categoryLabel: '📦 物件美食', hint: '一大班人圍埋滾熟食物（3 字）', aliases: ['火鍋'] },
  { text: '八達通', category: 'objects', categoryLabel: '📦 物件美食', hint: '香港人日日嘟嘅卡（3 字）', aliases: ['octopus'] },
  { text: '紅白藍膠袋', category: 'objects', categoryLabel: '📦 物件美食', hint: '香港代表性搬屋大袋（5 字）', aliases: ['紅白藍'] },
  { text: '燒賣魚蛋', category: 'objects', categoryLabel: '📦 物件美食', hint: '街頭篤篤小食孖寶（4 字）', aliases: ['魚蛋燒賣', '燒賣', '魚蛋'] },
  { text: '蛋撻', category: 'objects', categoryLabel: '📦 物件美食', hint: '酥皮或曲奇皮港式餅（2 字）' },
  { text: '臭豆腐', category: 'objects', categoryLabel: '📦 物件美食', hint: '隔住條街已經聞到（3 字）' },
  { text: '電蚊拍', category: 'objects', categoryLabel: '📦 物件美食', hint: '夏天打蚊必備武器（3 字）', aliases: ['滅蚊拍', '蚊拍'] },
  { text: '馬桶揼', category: 'objects', categoryLabel: '📦 物件美食', hint: '塞廁所必用工具（3 字）', aliases: ['通渠揼', '廁所揼'] },
  { text: '大話骰', category: 'objects', categoryLabel: '📦 物件美食', hint: '酒局搖骰必備道具（3 字）', aliases: ['骰盅'] },
  { text: 'AirPods', category: 'objects', categoryLabel: '📦 物件美食', hint: '好易唔見單邊嘅無線耳機', aliases: ['耳機', '無線耳機'] },
  { text: '風筒', category: 'objects', categoryLabel: '📦 物件美食', hint: '洗完頭吹乾頭髮用（2 字）', aliases: ['吹風機'] },
  { text: '開瓶器', category: 'objects', categoryLabel: '📦 物件美食', hint: '開啤酒蓋必備小物（3 字）', aliases: ['開罐器'] },
  { text: '指甲鉗', category: 'objects', categoryLabel: '📦 物件美食', hint: '剪手腳甲用（3 字）' },
  { text: '乾炒牛河', category: 'objects', categoryLabel: '📦 物件美食', hint: '茶餐廳碟頭王（4 字）', aliases: ['牛河'] },
  { text: '充氣獨角獸', category: 'objects', categoryLabel: '📦 物件美食', hint: '去泳池沙灘打卡水泡（5 字）', aliases: ['獨角獸', '水泡'] },
  { text: '盲盒公仔', category: 'objects', categoryLabel: '📦 物件美食', hint: '抽之前唔知入面係邊款（4 字）', aliases: ['盲盒'] },

  // 港式 Meme＆爆笑動作 (memes)
  { text: '黑人問號', category: 'memes', categoryLabel: '🤡 Meme', hint: '超經典滿頭問號表情包（4 字）', aliases: ['問號', '???'] },
  { text: 'Pepe 青蛙', category: 'memes', categoryLabel: '🤡 Meme', hint: '成日喊或者奸笑嘅綠色青蛙 Meme', aliases: ['pepe', '青蛙', '悲傷蛙'] },
  { text: '柴犬 Doge', category: 'memes', categoryLabel: '🤡 Meme', hint: '大隻狗打細隻喊狗嗰隻 Meme', aliases: ['doge', '柴犬', '肌肉柴犬'] },
  { text: '鹹魚翻生', category: 'memes', categoryLabel: '🤡 Meme', hint: '做人如果冇夢想同咩冇分別？（4 字）', aliases: ['鹹魚'] },
  { text: '打小人', category: 'memes', categoryLabel: '🤡 Meme', hint: '鵝頸橋底拎隻鞋係咁拍（3 字）' },
  { text: '老細畫大餅', category: 'memes', categoryLabel: '🤡 Meme', hint: '職場名言：講加人工永遠得個畫字（5 字）', aliases: ['畫大餅'] },
  { text: 'OT 無補水', category: 'memes', categoryLabel: '🤡 Meme', hint: '打工仔最慘加班狀態（5 字）', aliases: ['ot', '加班'] },
  { text: '踩中 LEGO', category: 'memes', categoryLabel: '🤡 Meme', hint: '人類史上最痛腳底意外', aliases: ['lego', '踩lego'] },
  { text: '捉曱甴', category: 'memes', categoryLabel: '🤡 Meme', hint: '家居最強恐懼尖叫現場（3 字）', aliases: ['曱甴', '打曱甴', '蟑螂'] },
  { text: '食花生', category: 'memes', categoryLabel: '🤡 Meme', hint: '喺隔離剝殼睇人出醜（3 字）' },
  { text: '已讀不回', category: 'memes', categoryLabel: '🤡 Meme', hint: '兩個藍剔但完全唔覆機（4 字）', aliases: ['藍剔', '已讀'] },
  { text: '佛系躺平', category: 'memes', categoryLabel: '🤡 Meme', hint: '咩都唔理直接攤喺度（4 字）', aliases: ['躺平', '佛系'] },
  { text: '中六合彩', category: 'memes', categoryLabel: '🤡 Meme', hint: '即刻辭職發達夢想（4 字）', aliases: ['六合彩'] },
  { text: '蜘蛛俠互指', category: 'memes', categoryLabel: '🤡 Meme', hint: '幾個一模一樣英雄指住對方卸膊（5 字）', aliases: ['蜘蛛俠', 'spiderman'] },
  { text: '貓貓食飯枱鬧交', category: 'memes', categoryLabel: '🤡 Meme', hint: '喊住指住白貓坐喺餐枱前嗰張 Meme', aliases: ['白貓', '貓meme', '女人鬧貓'] },
  { text: '地鐵迫沙甸魚', category: 'memes', categoryLabel: '🤡 Meme', hint: '返工放工逼到貼實玻璃門（6 字）', aliases: ['沙甸魚', '迫地鐵'] },
  { text: '飲醉酒訓街', category: 'memes', categoryLabel: '🤡 Meme', hint: '飲到斷片攬住條柱或者瞓地（5 字）', aliases: ['醉酒', '斷片'] },
  { text: '射波請病假', category: 'memes', categoryLabel: '🤡 Meme', hint: '扮病唔返工去玩（5 字）', aliases: ['射波', '請病假'] },
  { text: '開香檳噴到濕', category: 'memes', categoryLabel: '🤡 Meme', hint: '慶祝時支酒爆晒泡噴到周圍都係', aliases: ['開香檳'] },
  { text: 'This is Fine 著火狗', category: 'memes', categoryLabel: '🤡 Meme', hint: '成間屋燒緊仲坐喺度飲咖啡話冇事', aliases: ['this is fine', '著火狗', '火燒狗'] },
];

/* ==================== COLOR SNAP PHOTO GAME TARGETS ==================== */

export interface ColorSnapTarget {
  id: string;
  name: string;
  emoji: string;
  hex: string;
  rgb: [number, number, number];
}

export const COLOR_SNAP_TARGETS: ColorSnapTarget[] = [
  { id: 'red', name: '鮮紅色', emoji: '🔴', hex: '#ef4444', rgb: [230, 45, 45] },
  { id: 'orange', name: '活力橙色', emoji: '🟠', hex: '#f97316', rgb: [245, 120, 24] },
  { id: 'yellow', name: '檸檬黃色', emoji: '🟡', hex: '#eab308', rgb: [240, 200, 20] },
  { id: 'green', name: '翠綠色', emoji: '🟢', hex: '#22c55e', rgb: [34, 185, 85] },
  { id: 'sky', name: '天藍色', emoji: '🩵', hex: '#38bdf8', rgb: [56, 185, 245] },
  { id: 'blue', name: '深寶藍色', emoji: '🔵', hex: '#2563eb', rgb: [35, 95, 225] },
  { id: 'purple', name: '夢幻紫色', emoji: '🟣', hex: '#a855f7', rgb: [155, 75, 235] },
  { id: 'pink', name: '粉紅色', emoji: '🩷', hex: '#ec4899', rgb: [235, 95, 165] },
  { id: 'brown', name: '朱古力啡色', emoji: '🤎', hex: '#92400e', rgb: [135, 75, 35] },
  { id: 'gold', name: '香檳金色', emoji: '💛', hex: '#d4a13e', rgb: [212, 165, 62] },
  { id: 'white', name: '純白色', emoji: '⚪', hex: '#f8fafc', rgb: [245, 245, 245] },
  { id: 'black', name: '純黑色', emoji: '⚫', hex: '#111827', rgb: [20, 22, 26] },
];

/* ==================== HILARIOUS LOW-BRAINPOWER CARD PARTY CONFIGS ==================== */

export interface CardPartyConfig {
  id: CardPartyGameId;
  title: string;
  emoji: string;
  propsText: string;
  steps: string[];
  drinkRule: string;
}

export const CARD_PARTY_CONFIGS: Record<CardPartyGameId, CardPartyConfig> = {
  card_slap: {
    id: 'card_slap',
    title: '撲克心臟病・三文治極速搶拍',
    emoji: '🖐️',
    propsText: '實體啤牌 1–2 副（清走枱面酒杯＋除手錶戒指）',
    steps: [
      '全部牌平分晒畀所有人（唔准偷睇），輪流翻 1 張去枱面正中，同時大聲順次數：A、2、3… K 循環！',
      '撞中以下任何一樣全場即刻搶拍：① 翻出點數 = 口講數字；② 連續兩張同點（對子）；③ 夾心三文治（如 8→K→8）！',
      '隻手疊喺最頂（最慢）或者亂拍詐糊即輸！大電視幫你記數同記錄邊個飲最多！',
    ],
    drinkRule: '🍻 罰飲：反應最慢或者亂拍詐糊即飲 1 啖兼收走底牌！',
  },
  card_horse: {
    id: 'card_horse',
    title: '啤牌賽馬・買酒票全場狂叫',
    emoji: '🐎',
    propsText: '實體啤牌 1 副（4 隻 A 做賽馬，亦可直接用系統自動翻牌！）',
    steps: [
      '開跑前所有人先喺手機揀 1 隻花色（♠ ♥ ♣ ♦）同埋落注買幾多啖酒（1–5 啖）！',
      '開跑後按枱面實體翻牌撳對應花色，或者直接撳「🎲 系統翻下一張牌」推馬向前衝！',
      '每當 4 隻馬全部過晒同一格，自動翻開該格障礙牌——同花色馬即刻退後 1 格！冠軍花色支持者大派雙倍酒票！',
    ],
    drinkRule: '🍻 獎罰：買中冠軍花色派雙倍啖數畀全場飲；包尾馬支持者額外自飲 1 杯！',
  },
  card_pyramid: {
    id: 'card_pyramid',
    title: '啤牌金字塔・吹水指人飲',
    emoji: '🔺',
    propsText: '實體啤牌 1–2 副（枱面排 5-4-3-2-1 金字塔，每人 4 張暗牌）',
    steps: [
      '每人派 4 張暗牌限睇 5 秒記實後蓋低；枱面由最底第 1 層逐張向上翻到第 5 層！',
      '只要聲稱自己暗牌有同點數（真有或純吹水都得！）即可指全場 1 個人飲該層杯數！',
      '對方可揀乖乖飲或者嗌「吹水！」驗牌——開到真牌對方飲雙倍；吹水被捉／記錯自己牌自罰雙倍！',
    ],
    drinkRule: '🍻 層數倍率：第 1 層 1 啖 → 第 2 層 2 啖 → 第 3 層 3 啖 → 第 4 層半杯 → 頂層 1 整杯！',
  },
  card_liar: {
    id: 'card_liar',
    title: '大話啤牌・全場吹水清手牌',
    emoji: '🤥',
    propsText: '實體啤牌 1–2 副（平均派晒畀所有人）',
    steps: [
      '由拎黑桃 A 嗰位起手，每次蓋低出 1–4 張牌並照順序宣稱點數（A → 2 → 3… → K 循環），出假牌完全合法！',
      '出牌後 3 秒內全場任何人都可以拍枱嗌「吹水！」翻開剛剛蓋低嗰幾張牌驗貨！',
      '捉中講大話就出牌者食晒成疊牌＋飲；捉錯就嗌嗰個食晒＋飲！最快清晒手牌贏 +6 籌碼！',
    ],
    drinkRule: '🍻 獎罰：被捉到講大話或捉錯人各飲 1 杯；最先清手牌幫自己隊贏 +6 籌碼！',
  },
  card_killer: {
    id: 'card_killer',
    title: '啤牌眨眼殺手（全場眼神暗殺）',
    emoji: '😉',
    propsText: '實體啤牌（按人數：1 張黑桃 A 殺手 ＋ 其餘雜牌）',
    steps: [
      '每人暗抽 1 張牌偷睇後收好（抽中黑桃 A 係殺手），全場自由傾計同周圍對眼！',
      '殺手偷偷同目標對眼「眨一下眼」，中招者忍 3 秒後要誇張慘叫並喺手機撳「💀 我中招死咗」罰飲 1 啖！',
      '未死市民隨時喺手機公投捉殺手！捉中殺手自罰 1 杯、市民勝；殺手暗殺超過一半人即贏 +6 籌碼！',
    ],
    drinkRule: '🍻 獎罰：中眨眼即飲 1 啖出局；殺手被捉罰 1 杯，殺手成功屠場全場飲！',
  },
};

/* ==================== V1 PROP TEAM-BUILDING CONFIGS ==================== */

export interface PropTeamConfig {
  id: PropTeamGameId;
  title: string;
  emoji: string;
  archetype: 'relay_stopwatch' | 'tower_blow' | 'spoons_rounds' | 'poker_diplomacy';
  propsText: string;
  defaultDurationSec: number;
  maxRounds: number;
  rewardChips: number;
  foulLabel: string;
  steps: string[];
  drinkRule: string;
}

export const PROP_TEAM_CONFIGS: Record<PropTeamGameId, PropTeamConfig> = {
  tb_cuppyramid: {
    id: 'tb_cuppyramid',
    title: '膠杯金字塔・盲眼指揮官',
    emoji: '🥤',
    archetype: 'relay_stopwatch',
    propsText: '膠杯／紙杯 10–15 隻（加眼罩或合埋眼）',
    defaultDurationSec: 180,
    maxRounds: 1,
    rewardChips: 6,
    foulLabel: '冧杯重疊',
    steps: [
      '每隊派 1 位代表合埋眼（或戴眼罩），面前放 10 隻膠杯／紙杯。',
      '撳「開始計時」，隊友只准靠把口指揮「左少少、放低！」，嚴禁幫手掂杯！',
      '成功疊出 4-3-2-1 四層金字塔企穩 3 秒即停錶，各隊輪流挑機最快贏！',
    ],
    drinkRule: '🍻 獎罰：中途冧杯即罰飲 1 啖再疊；最快完成隊伍贏 +6 籌碼，最慢隊全隊飲半杯！',
  },
  tb_cardpass: {
    id: 'tb_cardpass',
    title: '啤牌／膠杯吸力傳遞接力',
    emoji: '🃏',
    archetype: 'relay_stopwatch',
    propsText: '啤牌 1 副（唔想太近可用飲管＋膠杯）',
    defaultDurationSec: 180,
    maxRounds: 1,
    rewardChips: 6,
    foulLabel: '跌牌／跌杯',
    steps: [
      '出戰隊伍排成一字長蛇陣，第 1 個人用口吸起 1 張啤牌（或飲管吸膠杯）。',
      '全程唔准用手掂，逐個交接傳去最後 1 個人收集，共傳完 5 張即停錶！',
      '中途跌牌／跌杯即刻記犯規罰飲 1 啖，並由第 1 個人重新開始傳！',
    ],
    drinkRule: '🍻 獎罰：每次跌牌相關隊員各飲 1 啖；最快傳完隊伍贏 +6 籌碼！',
  },
  tb_cupblow: {
    id: 'tb_cupblow',
    title: '膠杯吹波過河接力賽',
    emoji: '💨',
    archetype: 'relay_stopwatch',
    propsText: '膠杯／紙杯 6 隻（裝滿水）＋ 乒乓波或搓圓紙巾波',
    defaultDurationSec: 180,
    maxRounds: 1,
    rewardChips: 5,
    foulLabel: '吹出界重嚟',
    steps: [
      '將 6 隻裝滿水嘅膠杯緊貼排成一字直線，將粒波放喺第 1 隻杯水面。',
      '系統開錶後隊員輪流吹氣，令粒波一隻跳過一隻去到第 6 隻杯即停錶！',
      '吹出界跌落枱就要放返第 1 隻杯重嚟＋罰飲 1 啖！',
    ],
    drinkRule: '🍻 獎罰：吹跌出界飲 1 啖；最快吹到第 6 隻杯嗰隊贏 +5 籌碼！',
  },
  tb_cardtower: {
    id: 'tb_cardtower',
    title: '啤牌摩天大樓（限時起樓＋吹風測試）',
    emoji: '🏗️',
    archetype: 'tower_blow',
    propsText: '每隊 1 副完整啤牌（嚴禁膠紙或黏貼工具）',
    defaultDurationSec: 180,
    maxRounds: 1,
    rewardChips: 6,
    foulLabel: '手震冧樓',
    steps: [
      '每隊拎 1 副啤牌，撳「開始 3 分鐘倒數」，團隊分工鬥起最高獨立大樓！',
      '時間一到全體縮手！進入 10 秒「敵隊吹風測試」，敵隊代表喺 1 米外吹一口氣！',
      '頂得住吹風兼最高嗰隊，由全員喺手機投票公認證勝出！',
    ],
    drinkRule: '🍻 獎罰：起樓途中整冧自罰 1 啖；最終最高穩陣大樓贏 +6 籌碼！',
  },
  tb_spoons: {
    id: 'tb_spoons',
    title: '啤牌搶膠杯（Spoons 混戰版）',
    emoji: '🥄',
    archetype: 'spoons_rounds',
    propsText: '啤牌 1–2 副 ＋（人數 − 1）隻膠杯／籌碼放枱正中',
    defaultDurationSec: 0,
    maxRounds: 5,
    rewardChips: 6,
    foulLabel: '搶唔到膠杯',
    steps: [
      '枱正中放「人數減 1」隻膠杯／籌碼，每人派 4 張牌；莊家摸牌再蓋低傳去左邊。',
      '全員同時高速傳牌儲四條！第一個儲齊即暗搶（或暴衝！）中間 1 隻膠杯，全場即刻搶剩低嗰啲！',
      '每局完喺手機／大電視點名唯一搶唔到膠杯嗰位（即罰飲 1 杯），連打 5 局失手最少隊勝！',
    ],
    drinkRule: '🍻 獎罰：每局搶唔到膠杯即罰飲 1 杯；5 局總失手最少隊伍贏 +6 籌碼！',
  },
  tb_pokerteam: {
    id: 'tb_pokerteam',
    title: '分組湊大牌・限時談判換牌戰',
    emoji: '🤝',
    archetype: 'poker_diplomacy',
    propsText: '啤牌 1–2 副（每人派 5 張）',
    defaultDurationSec: 180,
    maxRounds: 1,
    rewardChips: 8,
    foulLabel: '換蝕牌外交官',
    steps: [
      '每人派 5 張實體啤牌（同組可以互相睇牌商量，嚴禁俾敵隊睇到）。',
      '撳「開始 3 分鐘談判」！隊內可自由重組手牌，仲可以派外交官搵敵隊進行「盲換牌談判」！',
      '夠鐘全員開牌！喺下方計分板登記各組湊出嘅 Poker 牌型，總分最高隊掃走 +8 籌碼！',
    ],
    drinkRule: '🍻 獎罰：勝方贏 +8 籌碼；輸隊全體飲半杯，換蝕最多嗰位外交官加飲 1 啖！',
  },
};

export const POKER_TEAM_HAND_SCORES: { label: string; pts: number }[] = [
  { label: '一對 One Pair', pts: 1 },
  { label: '兩對 Two Pair', pts: 2 },
  { label: '三條 Three of a Kind', pts: 3 },
  { label: '順子 Straight', pts: 4 },
  { label: '同花 Flush', pts: 5 },
  { label: '葫蘆 Full House', pts: 7 },
  { label: '四條 Four of a Kind', pts: 10 },
  { label: '同花順 Straight Flush', pts: 15 },
];

/* ==================== 7 NEW CAMERA / MIC / GYRO GAME CONTENT ==================== */

export interface HoleWallShapeDef {
  id: string;
  mode: 'solo' | 'duo';
  title: string;
  emoji: string;
  hint: string;
  difficulty: 1 | 2 | 3;
  /** SVG path(s) in 0..320 x 0..240 normalized viewBox representing the CUTOUT HOLE (where body must fit inside) */
  holePathD: string;
  /** Target anchor points (0..1 normalized x, y) the body should reach to prove pose accuracy */
  targetAnchors: { x: number; y: number; label: string }[];
}

export const HOLE_WALL_SHAPES: HoleWallShapeDef[] = [
  // ---- SOLO SHAPES (8) ----
  {
    id: 'solo_star',
    mode: 'solo',
    title: '海星大字型',
    emoji: '⭐',
    hint: '雙手張開斜舉、雙腳大步擘開企穩！',
    difficulty: 1,
    holePathD:
      'M 160 22 C 180 22 184 44 180 62 L 266 72 C 282 74 282 104 264 106 L 194 108 L 196 146 L 244 218 C 250 228 222 238 210 228 L 160 166 L 110 228 C 98 238 70 228 76 218 L 124 146 L 126 108 L 56 106 C 38 104 38 74 54 72 L 140 62 C 136 44 140 22 160 22 Z',
    targetAnchors: [
      { x: 0.5, y: 0.18, label: '頭' },
      { x: 0.22, y: 0.37, label: '右手' },
      { x: 0.78, y: 0.37, label: '左手' },
      { x: 0.32, y: 0.86, label: '右腳' },
      { x: 0.68, y: 0.86, label: '左腳' },
    ],
  },
  {
    id: 'solo_flamingo',
    mode: 'solo',
    title: '金雞獨立鶴形拳',
    emoji: '🦩',
    hint: '單腳企穩，另一隻腳屈起抬高，雙手平舉保平衡！',
    difficulty: 2,
    holePathD:
      'M 160 20 C 182 20 186 48 180 64 L 258 86 C 272 90 266 116 250 114 L 190 106 L 190 132 L 240 144 C 254 148 248 176 230 174 L 186 164 L 184 228 C 184 236 144 236 144 228 L 142 150 L 130 108 L 66 114 C 50 116 44 90 58 86 L 140 64 C 134 48 138 20 160 20 Z',
    targetAnchors: [
      { x: 0.5, y: 0.18, label: '頭' },
      { x: 0.22, y: 0.42, label: '伸左手' },
      { x: 0.76, y: 0.42, label: '伸右手' },
      { x: 0.51, y: 0.88, label: '企地腳' },
    ],
  },
  {
    id: 'solo_crab',
    mode: 'solo',
    title: '橫行螃蟹深蹲',
    emoji: '🦀',
    hint: '深蹲擘大雙腳，雙手屈肘舉起扮蟹鉗！',
    difficulty: 2,
    holePathD:
      'M 160 58 C 184 58 188 84 182 98 L 222 98 L 222 60 C 222 44 256 44 256 60 L 256 122 C 256 134 242 138 228 136 L 198 136 L 204 166 L 250 176 L 250 228 C 250 236 212 236 212 228 L 210 198 L 160 186 L 110 198 L 108 228 C 108 236 70 236 70 228 L 70 176 L 116 166 L 122 136 L 92 136 C 78 138 64 134 64 122 L 64 60 C 64 44 98 44 98 60 L 98 98 L 138 98 C 132 84 136 58 160 58 Z',
    targetAnchors: [
      { x: 0.5, y: 0.34, label: '頭' },
      { x: 0.25, y: 0.32, label: '右蟹鉗' },
      { x: 0.75, y: 0.32, label: '左蟹鉗' },
      { x: 0.28, y: 0.86, label: '右腳' },
      { x: 0.72, y: 0.86, label: '左腳' },
    ],
  },
  {
    id: 'solo_superman',
    mode: 'solo',
    title: '超人斜身起飛',
    emoji: '🦸',
    hint: '成個人向右傾側，右手高舉指天、左腳向後拉直！',
    difficulty: 3,
    holePathD:
      'M 232 24 C 248 20 264 38 250 54 L 212 96 L 224 114 L 186 154 L 210 224 C 214 236 178 238 172 226 L 146 176 L 82 214 C 66 222 52 196 66 184 L 136 138 L 116 112 L 70 120 C 54 122 50 96 66 92 L 132 82 L 174 52 C 178 32 198 22 214 34 Z',
    targetAnchors: [
      { x: 0.62, y: 0.26, label: '頭' },
      { x: 0.74, y: 0.16, label: '高舉手' },
      { x: 0.26, y: 0.82, label: '後伸腳' },
      { x: 0.6, y: 0.86, label: '支撐腳' },
    ],
  },
  {
    id: 'solo_y_cheer',
    mode: 'solo',
    title: 'Y 字舉高雙手歡呼',
    emoji: '🙌',
    hint: '雙腳拍埋企直，雙手高高舉起成個大 Y 字！',
    difficulty: 1,
    holePathD:
      'M 160 36 C 180 36 184 62 180 78 L 228 24 C 242 12 268 30 254 48 L 196 114 L 194 228 C 194 236 126 236 126 228 L 124 114 L 66 48 C 52 30 78 12 92 24 L 140 78 C 136 62 140 36 160 36 Z',
    targetAnchors: [
      { x: 0.5, y: 0.24, label: '頭' },
      { x: 0.24, y: 0.16, label: '右手' },
      { x: 0.76, y: 0.16, label: '左手' },
      { x: 0.5, y: 0.86, label: '雙腳拍埋' },
    ],
  },
  {
    id: 'solo_disco',
    mode: 'solo',
    title: '迪斯可單手指天',
    emoji: '🕺',
    hint: '一隻手斜指右上角天花板，另一隻手插腰，雙腳微張！',
    difficulty: 2,
    holePathD:
      'M 160 28 C 180 28 184 54 180 68 L 254 20 C 270 12 286 36 270 50 L 198 106 L 200 150 L 226 226 C 230 236 196 238 190 226 L 160 166 L 130 226 C 124 238 90 236 94 226 L 120 150 L 82 134 C 66 126 70 96 90 92 L 138 82 C 134 54 140 28 160 28 Z',
    targetAnchors: [
      { x: 0.5, y: 0.22, label: '頭' },
      { x: 0.82, y: 0.16, label: '指天手' },
      { x: 0.28, y: 0.48, label: '插腰手' },
      { x: 0.36, y: 0.86, label: '右腳' },
      { x: 0.64, y: 0.86, label: '左腳' },
    ],
  },
  {
    id: 'solo_squat_ball',
    mode: 'solo',
    title: '縮骨功踎低變波',
    emoji: '🍙',
    hint: '成個人縮成一舊飯糰踎低，頭同手全部縮入低矮拱洞！',
    difficulty: 2,
    holePathD:
      'M 160 112 C 218 112 238 164 238 228 C 238 236 82 236 82 228 C 82 164 102 112 160 112 Z',
    targetAnchors: [
      { x: 0.5, y: 0.6, label: '低頭縮身' },
      { x: 0.38, y: 0.82, label: '縮手縮腳' },
      { x: 0.62, y: 0.82, label: '企穩踎低' },
    ],
  },
  {
    id: 'solo_archer',
    mode: 'solo',
    title: '拉弓箭步神射手',
    emoji: '🏹',
    hint: '弓箭步大幅跨開，左手拉弓水平伸直，右手拉弦！',
    difficulty: 3,
    holePathD:
      'M 156 30 C 178 30 184 56 178 72 L 284 74 C 298 76 298 106 282 108 L 194 110 L 196 146 L 268 220 C 276 232 246 238 234 228 L 160 172 L 94 228 C 82 238 52 232 60 220 L 122 146 L 122 112 L 80 112 C 64 112 64 78 80 78 L 134 76 C 130 56 134 30 156 30 Z',
    targetAnchors: [
      { x: 0.49, y: 0.22, label: '頭' },
      { x: 0.84, y: 0.38, label: '伸直拉弓手' },
      { x: 0.26, y: 0.88, label: '後弓步腳' },
      { x: 0.78, y: 0.88, label: '前弓步腳' },
    ],
  },

  // ---- DUO SHAPES (6) ----
  {
    id: 'duo_heart',
    mode: 'duo',
    title: '雙人巨型心心合體',
    emoji: '🫶',
    hint: '2 個人面對面站立，雙手高舉喺頭頂合埋砌成一個巨型愛心洞！',
    difficulty: 2,
    holePathD:
      'M 160 66 C 184 22 254 22 258 84 L 262 226 C 262 236 186 236 186 226 L 186 124 L 160 108 L 134 124 L 134 226 C 134 236 58 236 58 226 L 62 84 C 66 22 136 22 160 66 Z',
    targetAnchors: [
      { x: 0.32, y: 0.36, label: '左邊隊友' },
      { x: 0.68, y: 0.36, label: '右邊隊友' },
      { x: 0.5, y: 0.28, label: '頭頂合體手' },
      { x: 0.3, y: 0.86, label: '左隊友腳' },
      { x: 0.7, y: 0.86, label: '右隊友腳' },
    ],
  },
  {
    id: 'duo_high_low',
    mode: 'duo',
    title: '雙人一高一低潛行',
    emoji: '🏔️',
    hint: '左邊隊友直企高舉雙手，右邊隊友全程踎低縮埋一舊！',
    difficulty: 2,
    holePathD:
      'M 96 20 C 122 20 132 48 132 76 L 140 128 L 222 128 C 258 128 276 164 276 228 C 276 236 48 236 48 228 L 54 76 C 54 48 70 20 96 20 Z',
    targetAnchors: [
      { x: 0.3, y: 0.22, label: '高企隊友頭' },
      { x: 0.3, y: 0.85, label: '高企隊友腳' },
      { x: 0.7, y: 0.68, label: '踎低隊友' },
    ],
  },
  {
    id: 'duo_twin_v',
    mode: 'duo',
    title: '雙人左右爆開 V 字',
    emoji: '👯',
    hint: '2 個人背靠背貼實，各自向外斜舉外邊隻手同張開外腳！',
    difficulty: 2,
    holePathD:
      'M 118 28 C 142 28 152 54 160 72 C 168 54 178 28 202 28 C 224 28 228 54 222 72 L 288 52 C 304 48 308 78 292 86 L 236 112 L 274 222 C 278 234 240 238 232 226 L 194 164 L 160 164 L 126 164 L 88 226 C 80 238 42 234 46 222 L 84 112 L 28 86 C 12 78 16 48 32 52 L 98 72 C 92 54 96 28 118 28 Z',
    targetAnchors: [
      { x: 0.36, y: 0.22, label: '左隊友頭' },
      { x: 0.64, y: 0.22, label: '右隊友頭' },
      { x: 0.14, y: 0.3, label: '最左手' },
      { x: 0.86, y: 0.3, label: '最右手' },
    ],
  },
  {
    id: 'duo_arch',
    mode: 'duo',
    title: '雙人凱旋門拱橋',
    emoji: '🌉',
    hint: '2 個人企開兩邊，上半身向中間彎腰高舉雙手搭成拱門！',
    difficulty: 3,
    holePathD:
      'M 160 28 C 242 28 282 90 282 228 C 282 236 218 236 218 228 C 218 148 196 102 160 102 C 124 102 102 148 102 228 C 102 236 38 236 38 228 C 38 90 78 28 160 28 Z',
    targetAnchors: [
      { x: 0.22, y: 0.85, label: '左柱腳' },
      { x: 0.78, y: 0.85, label: '右柱腳' },
      { x: 0.5, y: 0.26, label: '拱頂合手' },
    ],
  },
  {
    id: 'duo_hug_pillar',
    mode: 'duo',
    title: '雙人零距離擁抱直柱',
    emoji: '🫂',
    hint: '個洞極窄！2 個人要攬實拍埋企直（甚至抱起對方！）先塞得入！',
    difficulty: 3,
    holePathD:
      'M 110 22 L 210 22 C 224 22 226 42 226 60 L 222 228 C 222 236 98 236 98 228 L 94 60 C 94 42 96 22 110 22 Z',
    targetAnchors: [
      { x: 0.44, y: 0.24, label: '左隊友' },
      { x: 0.56, y: 0.24, label: '右隊友' },
      { x: 0.5, y: 0.86, label: '雙腳收窄' },
    ],
  },
  {
    id: 'duo_double_squat',
    mode: 'duo',
    title: '雙人極限低空滑行',
    emoji: '🦆',
    hint: '成塊牆上半部全部封死！2 個人要齊齊極限踎低／趴低先過到關！',
    difficulty: 3,
    holePathD:
      'M 42 132 L 278 132 C 294 132 296 154 296 172 L 296 228 C 296 236 24 236 24 228 L 24 172 C 24 154 26 132 42 132 Z',
    targetAnchors: [
      { x: 0.3, y: 0.75, label: '左隊友踎低' },
      { x: 0.7, y: 0.75, label: '右隊友踎低' },
    ],
  },
];

export const REVERSE_VOICE_PROMPTS: { text: string; category: string }[] = [
  { text: '凍檸茶少甜走冰', category: '🇭🇰 茶餐廳' },
  { text: '老細今晚唔使 OT', category: '💼 職場夢' },
  { text: '我真係冇飲醉呀', category: '🍻 酒局名言' },
  { text: '麻煩唔該落車', category: '🚌 小巴嗌落車' },
  { text: '聽日一齊去日本', category: '✈️ 旅遊幻想' },
  { text: '你個樣好似吳彥祖', category: '😎 甜言蜜語' },
  { text: '魚蛋燒賣撈烏冬', category: '🍢 街頭小食' },
  { text: '今鋪輸咗飲晒佢', category: '🥃 挑機宣言' },
  { text: '落雨唔記得帶遮', category: '☔ 香港日常' },
  { text: '恭喜發財利是逗來', category: '🧧 賀年必講' },
  { text: '星期一好想請病假', category: '🤒 返工心聲' },
  { text: '打邊爐最緊要肥牛', category: '🍲 美食真理' },
  { text: '今晚我係全場最靚', category: '✨ 自信爆棚' },
  { text: '一二三四五六七', category: '🔢 數字試煉' },
  { text: '唔好再叫我飲啦', category: '😵 求饒金句' },
  { text: '買六合彩中頭獎', category: '💰 發達夢' },
];

export const LONG_NOTE_CHANTS: string[] = [
  '「啊————————！」（最純粹丹田爆發）',
  '「飲勝————————！」（酒局氣勢拉長音）',
  '「我冇醉——————！」（面不改容死撐）',
  '「好想放假—————！」（打工仔靈魂吶喊）',
  '「嗚————————！」（火車響按低音）',
  '「呀媽我得咗啦———！」（最後一個字拉到斷氣）',
];

export const DECIBEL_SNIPER_PROMPTS: { targetDb: number; phrase: string; vibe: string }[] = [
  { targetDb: 56, phrase: '「其實…我細細聲同你講個秘密」', vibe: '🤫 溫柔氣音' },
  { targetDb: 62, phrase: '「唔該借借，行過少少」', vibe: '🗣️ 日常聲線' },
  { targetDb: 68, phrase: '「老細，今年可唔可以加人工？」', vibe: '💼 堅定中音' },
  { targetDb: 74, phrase: '「司機！前面燈位有落唔該！」', vibe: '🚌 小巴嗌落車' },
  { targetDb: 80, phrase: '「全場舉杯！今夜不醉無歸！」', vibe: '🔥 派對開咪' },
  { targetDb: 60, phrase: '「我真係一滴酒都冇飲過」', vibe: '😇 扮無辜' },
  { targetDb: 71, phrase: '「邊個食晒我最後一粒燒賣！」', vibe: '😤 微微嬲豬' },
  { targetDb: 77, phrase: '「救命呀！有隻曱甴飛緊過嚟！」', vibe: '😱 驚嚇尖叫' },
];

export const DONT_LAUGH_GAGS: string[] = [
  '🃏 全場輪流望住隔離位嘅雙眼，正經講一句：「你好似我以前隻倉鼠」',
  '🐸 全場一齊做一個最醜怪嘅鬥雞眼＋嘟嘴表情，互相對望 10 秒！',
  '🎭 每人用 TVB 師奶口吻講：「你條友仔真係唔見棺材唔流眼淚！」',
  '🤡 系統冷笑話：點解超人要著緊身衣？因為……救人要「緊」！（唔准笑！）',
  '🧊 冷笑話 2：猜一個生果——小明喺樓梯碌落嚟，估一隻歌：《跌落嚟》錯！係《提子》（提子＝跌死）！',
  '🦆 全場輪流學鴨仔叫「嘎嘎」講「我係全場最型」，邊個破功笑出聲即爆！',
  '🦖 舉起雙手扮暴龍仔，同時嚴肅咁互相讚對方：「你好有型呀」',
  '📱 輪流開自己手機相簿最底一張黑歷史相俾隔離位睇，邊個忍唔住笑即出局！',
  '🥶 冷笑話 3：邊種動物最容易跌倒？狐狸！因為「狡猾（腳滑）」！',
  '💃 企起身做一個最慢動作嘅 Sexy 撥頭髮，全場望實唔准出聲！',
];

export const FACE_MIMIC_PROMPTS: { emoji: string; title: string; desc: string }[] = [
  { emoji: '🍋', title: '一啖咬落極酸青檸', desc: '成塊面皺埋一舊，愈酸愈似滿分！' },
  { emoji: '🤑', title: '剛中六合彩 1 億但扮鎮定', desc: '嘴角壓唔住但眼神要強裝冷靜！' },
  { emoji: '👀', title: '見到前度拖住個新歡行過', desc: '驚訝＋白眼＋尷尬微笑三合一！' },
  { emoji: '💼', title: '星期五 5:59pm 老細叫開會', desc: '靈魂出竅、生無可戀嘅極致打工仔樣！' },
  { emoji: '🥵', title: '食到魔鬼辣米線但扮唔辣', desc: '撐大雙眼死頂，流淚都要保持微笑！' },
  { emoji: '👻', title: '半夜三點鏡入面見到鬼', desc: '最誇張嘅恐怖片尖叫表情！' },
  { emoji: '😎', title: '90 年代港產片賭神登場', desc: '單邊挑眉、自信爆棚嘅慢動作 Choker 樣！' },
  { emoji: '🤢', title: '飲咗啖伏特加以為係凍水', desc: '成個五官移位嘅極限痛苦表情！' },
  { emoji: '🤨', title: '聽緊朋友講一個極離譜嘅大話', desc: '極度懷疑人生嘅「你當我傻？」樣！' },
  { emoji: '🐶', title: '犯咗錯求大家原諒唔好罰飲', desc: '最委屈、眼濕濕嘅無辜狗狗眼！' },
];

export const STEADY_HAND_MISSIONS: { emoji: string; title: string; desc: string; durationSec: number }[] = [
  {
    emoji: '🦩',
    title: '金雞獨立捧炸彈',
    desc: '單腳企起，雙手伸直捧平部手機撐足 15 秒！手一震炸彈即爆！',
    durationSec: 15,
  },
  {
    emoji: '👑',
    title: '頭頂放手機穩陣王',
    desc: '將部手機平放喺頭頂（手可以輕扶邊緣唔好跌），保持唔震 12 秒！',
    durationSec: 12,
  },
  {
    emoji: '🌀',
    title: '極限慢動作自轉 1 圈',
    desc: '雙手拎穩部手機，用 15 秒超慢速原地轉一個 360° 圈而唔觸發震動警報！',
    durationSec: 15,
  },
  {
    emoji: '🏋️',
    title: '半蹲馬步單手托盤',
    desc: '紮馬半蹲，單手像侍應咁托住部手機喺胸前撐足 15 秒！',
    durationSec: 15,
  },
  {
    emoji: '🗽',
    title: '自由神像高舉單手',
    desc: '單手將部手機高舉過頭伸到最直，撐住 15 秒唔准手震！',
    durationSec: 15,
  },
  {
    emoji: '🚶',
    title: '醉漢行直線 5 步',
    desc: '平拎住部手機，喺客廳由起點腳跟貼腳尖慢慢行 5 步而唔爆彈！',
    durationSec: 15,
  },
];

export interface MesclaPaletteItem {
  hex: string;
  name: string;
  icon: string;
}

export const MESCLA_PALETTE: MesclaPaletteItem[] = [
  { hex: '#ef4444', name: '烈焰紅', icon: '❤️' },
  { hex: '#3b82f6', name: '寶石藍', icon: '💎' },
  { hex: '#f97316', name: '活力橙', icon: '🔥' },
  { hex: '#22c55e', name: '幸運綠', icon: '🍀' },
  { hex: '#06b6d4', name: '電光青', icon: '⚡' },
  { hex: '#ec4899', name: '櫻花粉', icon: '🌸' },
  { hex: '#a855f7', name: '魔幻紫', icon: '🔮' },
  { hex: '#eab308', name: '閃耀金', icon: '⭐' },
  { hex: '#14b8a6', name: '海豚藍綠', icon: '🐬' },
  { hex: '#fb7185', name: '珊瑚紅', icon: '🦊' },
  { hex: '#84cc16', name: '青檸綠', icon: '🐸' },
  { hex: '#6366f1', name: '星夜靛', icon: '🌙' },
  { hex: '#d946ef', name: '炫彩紫紅', icon: '🦋' },
  { hex: '#0ea5e9', name: '晴空藍', icon: '☁️' },
  { hex: '#b91c1c', name: '車厘子紅', icon: '🍒' },
  { hex: '#10b981', name: '薄荷翠', icon: '🌿' },
];

export function createShuffledDeck(): PlayingCardData[] {
  const suits: PlayingCardData['suit'][] = ['♠', '♥', '♣', '♦'];
  const ranks: PlayingCardData['rank'][] = [
    'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K',
  ];
  const deck: PlayingCardData[] = [];
  for (const suit of suits) {
    ranks.forEach((rank, idx) => {
      deck.push({
        suit,
        rank,
        value: idx + 1,
        color: suit === '♥' || suit === '♦' ? 'red' : 'black',
      });
    });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
