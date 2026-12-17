import type { PlayingCardData, PropTeamGameId, RaceHorse } from '../types/game';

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

/* ==================== DRAW FRIENDS PROMPTS ==================== */

export const DRAW_FRIEND_SCENARIOS: string[] = [
  '飲醉酒行直線',
  '返工偷懶訓覺',
  '唱 K 搶咪飆高音',
  '中六合彩頭獎',
  '俾老細鬧緊',
  '食辣嘢辣到噴火',
  '喺廁所唔記得帶紙',
  '打麻雀食十三么',
  '趕地鐵差一秒夾門',
  '扮飲大咗打畀前度',
  '做 Gym 影相多過操',
  '踩中 LEGO 痛到飛起',
];

export const DRAW_CLASSIC_WORDS: { word: string; hint: string }[] = [
  { word: '菠蘿油', hint: '香港茶餐廳美食（3 字）' },
  { word: '絲襪奶茶', hint: '香港經典飲品（4 字）' },
  { word: '打邊爐', hint: '香港人最愛聚餐（3 字）' },
  { word: '周星馳', hint: '香港喜劇之王（3 字）' },
  { word: '乾炒牛河', hint: '茶餐廳碟頭飯麵（4 字）' },
  { word: '捉曱甴', hint: '家居恐怖動作（3 字）' },
  { word: '蘭桂坊', hint: '香港夜蒲聖地（3 字）' },
  { word: '八達通', hint: '香港人日日嘟（3 字）' },
  { word: '蛋撻', hint: '港式餅店必買（2 字）' },
  { word: '燒賣魚蛋', hint: '街頭小食孖寶（4 字）' },
  { word: '天星小輪', hint: '維港經典交通（4 字）' },
  { word: '搭紅 Van', hint: '香港極速交通（3 字）' },
  { word: '放煙花', hint: '維港節日活動（3 字）' },
  { word: '開香檳', hint: '派對慶祝動作（3 字）' },
  { word: '大話骰', hint: '酒局必玩遊戲（3 字）' },
  { word: '搶包山', hint: '長洲經典盛事（3 字）' },
  { word: '叮叮電車', hint: '港島慢遊交通（4 字）' },
  { word: '臭豆腐', hint: '隔住條街聞到（3 字）' },
  { word: 'OT 無補水', hint: '打工仔惡夢（5 字）' },
  { word: '飲早茶', hint: '一盅兩件（3 字）' },
];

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
