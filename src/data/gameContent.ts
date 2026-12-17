import type { PlayingCardData, RaceHorse } from '../types/game';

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
    title: '廣東歌接歌詞',
    prompt: '「誰能憑愛意要＿＿＿＿私有～」',
    hint1: '陳奕迅經典 K 歌，講日本一座山',
    hint2: '4 個字，第一隻字係「富」',
    answer: '《富士山下》（富士山）',
  },
  {
    id: 'sq2',
    title: 'Emoji 估廣東歌',
    prompt: '💔 🌧️ 🌃 🚕',
    hint1: '張學友／或者經典失戀落雨夜金曲，講坐車離開',
    hint2: '許志安名曲：《＿＿＿》（唔止一首，睇下邊個答到最貼切！）',
    answer: '《爛泥》/《分手總要在雨天》/《雨夜的浪漫》',
  },
  {
    id: 'sq3',
    title: '廣東歌接歌詞',
    prompt: '「如若全世界都變了＿＿，還有你這對眼睛～」',
    hint1: '陳奕迅 2003 年大熱金曲，講時間流逝',
    hint2: '兩個字：十＿＿／＿＿年',
    answer: '《十年》（《明年今日》姊妹作，或者講出「暗」/「十年」）',
  },
  {
    id: 'sq4',
    title: '周星馳電影金句',
    prompt: '「做人如果冇夢想，同＿＿＿＿＿＿＿有咩分別呀？」',
    hint1: '出自電影《少林足球》經典對白',
    hint2: '一種曬乾咗嘅魚',
    answer: '「一條鹹魚」',
  },
  {
    id: 'sq5',
    title: '廣東歌極速估歌名',
    prompt: '「我應該在車底，不應該在車裡……」',
    hint1: '阿杜經典苦情歌',
    hint2: '歌名有三個字，講汽車相關',
    answer: '《他一定很愛你》',
  },
  {
    id: 'sq6',
    title: '廣東歌接歌詞',
    prompt: '「就算你壯闊胸膛，不敵＿＿＿＿＿……」',
    hint1: '楊千嬅 K 場必點，《姊妹》同《小城大事》同年代',
    hint2: '出自《可惜我是水瓶座》下一句定《野孩子》？',
    answer: '《野孩子》：「就算你壯闊胸膛，不敵天氣」（或《姊妹》／《少女的祈禱》）',
  },
  {
    id: 'sq7',
    title: 'Emoji 估香港電影',
    prompt: '🕵️‍♂️ 📱 🏢 🔫',
    hint1: '梁朝偉同劉德華天台經典對峙',
    hint2: '「對唔住，我係差人。」',
    answer: '《無間道》',
  },
  {
    id: 'sq8',
    title: '廣東歌估歌名',
    prompt: '「記憶無論再輕，輕不過＿＿＿＿」',
    hint1: 'MC 張天賦大熱爆紅情歌',
    hint2: '四字歌名，講兩個人分開嘅距離或時間',
    answer: '《記憶棉》',
  },
  {
    id: 'sq9',
    title: '香港常識快問快答',
    prompt: '港鐵荃灣線一共有幾多個車站？（講出大約數字誤差 1 個内都算啱）',
    hint1: '由中環去到荃灣',
    hint2: '15 至 18 個之間',
    answer: '16 個車站',
  },
  {
    id: 'sq10',
    title: '廣東歌接歌詞',
    prompt: '「還記得櫻花正開，還未懂跟你＿＿＿……」',
    hint1: '張敬軒必唱神曲',
    hint2: '兩個字：示＿',
    answer: '《櫻花樹下》（還未懂跟你示愛）',
  },
  {
    id: 'sq11',
    title: 'Emoji 估廣東歌',
    prompt: '🎡 🌅 ⏳ 💑',
    hint1: 'Eason 講坐摩天輪睇盡人生起跌',
    hint2: '四字歌名，開頭係「天佑」？唔係，係「幸福＿＿＿＿」！',
    answer: '《幸福摩天輪》',
  },
  {
    id: 'sq12',
    title: '廣東歌估歌手',
    prompt: '「其實我再去愛惜你又有何用，難道這次我抱緊你未必落空……」',
    hint1: '林家謙曲詞唱作，講一個人嘅孤單',
    hint2: '五字歌名，講「一人之境」定「時光倒流一句話」？',
    answer: '《時光倒流一句話》（林家謙）',
  },
  {
    id: 'sq13',
    title: '經典港劇對白',
    prompt: '「做人最緊要＿＿，餓唔餓呀？我煮個＿＿俾你食？」',
    hint1: 'TVB 萬能金句，兩格合共四個字',
    hint2: '開心 ＋ 麵',
    answer: '「開心」、「麵」',
  },
  {
    id: 'sq14',
    title: '廣東歌接歌詞',
    prompt: '「你瞞我瞞，＿＿＿＿＿，唔講我知你喺邊度玩……」',
    hint1: '陳柏宇成名代表作',
    hint2: '「約會過後這晚上，＿＿＿……」',
    answer: '《你瞞我瞞》',
  },
  {
    id: 'sq15',
    title: 'Emoji 估職業／人物',
    prompt: '🎤 🤖 📺 🍻',
    hint1: '今晚幫大家分隊、讀規則、計分兼管酒局嘅角色',
    hint2: '就喺你前面個大電視度！',
    answer: 'AI 系統司儀 / 系統主持人',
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
