export type PropTeamGameId =
  | 'tb_cuppyramid'
  | 'tb_cardpass'
  | 'tb_cupblow'
  | 'tb_cardtower'
  | 'tb_spoons'
  | 'tb_pokerteam';

export type CardPartyGameId =
  | 'card_slap'
  | 'card_horse'
  | 'card_pyramid'
  | 'card_liar'
  | 'card_killer';

export type SensorPartyGameId =
  | 'hole_wall'
  | 'mescla_board'
  | 'taiko_drum'
  | 'reverse_voice'
  | 'long_note'
  | 'decibel_sniper'
  | 'dont_laugh'
  | 'face_mimic'
  | 'steady_hand';

export type GameId =
  | 'taboo'
  | 'kingscup'
  | 'bomb'
  | 'nhie'
  | 'card_ridethebus'
  | CardPartyGameId
  | 'headsup'
  | 'color_snap'
  | SensorPartyGameId
  | 'intro_song'
  | 'draw_friends'
  | 'songquiz'
  | 'blind10'
  | 'dp_memory_poker'
  | 'dp_virus'
  | 'dp_indian'
  | 'dp_auction'
  | 'dp_race'
  | 'duel'
  | 'wheel'
  | PropTeamGameId;

export type GameCategory =
  | 'drinking'
  | 'camera_mic'
  | 'interactive'
  | 'teambuilding'
  | 'devils_plan'
  | 'duel_wheel';

export type RoomPlayMode = 'vote' | 'direct';

export type RoomPhase =
  | 'LOBBY'
  | 'TEAM_DRAFT'
  | 'GAME_VOTE'
  | 'GAME_INTRO'
  | 'PLAYING'
  | 'GAME_SUMMARY';

export type McMood =
  | 'welcome'
  | 'hype'
  | 'suspense'
  | 'warning'
  | 'celebrate'
  | 'calm';

export type SoundCueType =
  | 'fanfare'
  | 'tick'
  | 'urgent'
  | 'explosion'
  | 'buzz'
  | 'card'
  | 'cheers'
  | 'gavel'
  | 'wheel';

export interface McLine {
  id: string;
  text: string;
  mood: McMood;
  createdAt: number;
}

export interface SoundCue {
  id: string;
  cue: SoundCueType;
  at: number;
}

export interface Team {
  id: string;
  name: string;
  emoji: string;
  color: string;
  chips: number;
  drinks: number;
  captainId: string | null;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  canDrink: boolean;
  teamId: string | null;
  ready: boolean;
  drinks: number;
  chipsEarned: number;
  joinedAt: number;
  lastSeenAt: number;
}

export interface DanmakuItem {
  id: string;
  playerId: string;
  playerName: string;
  avatar: string;
  text: string;
  createdAt: number;
}

export interface ActivityLog {
  id: string;
  timeLabel: string;
  text: string;
  kind: 'system' | 'chip' | 'drink' | 'game' | 'cogov';
  createdAt: number;
}

export type CoGovActionType =
  | 'END_GAME'
  | 'SKIP_ROUND'
  | 'REBALANCE_TEAMS'
  | 'UNDO_LAST';

export interface CoGovProposal {
  id: string;
  type: CoGovActionType;
  label: string;
  proposerId: string;
  proposerName: string;
  yesVotes: string[];
  noVotes: string[];
  createdAt: number;
  expiresAt: number;
}

export interface PlayingCardData {
  suit: '♠' | '♥' | '♣' | '♦';
  rank: 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
  value: number; // 1..13 (A=1 or 14 depending on game)
  color: 'red' | 'black';
}

/* ==================== GAME-SPECIFIC STATES ==================== */

export interface TabooGameState {
  gameId: 'taboo';
  mode: 'trap' | 'avoid' | 'smuggle';
  includeActions: boolean;
  autoRefreshSec: 0 | 300 | 600;
  nextRefreshAt: number | null;
  assignments: Record<string, { word: string; action: string | null; hits: number }>;
  recentHits: { id: string; victimName: string; reporterName: string; word: string; at: number }[];
}

export interface KingsCupGameState {
  gameId: 'kingscup';
  deck: PlayingCardData[];
  drawnCount: number;
  currentTurnPlayerId: string | null;
  turnDeadline: number | null;
  currentCard: PlayingCardData | null;
  lastDrawerName: string | null;
  lastRuleTitle: string | null;
  lastRuleDesc: string | null;
  kingsDrawn: number;
  kingHolders: string[];
  finished: boolean;
}

export interface BombGameState {
  gameId: 'bomb';
  round: number;
  topic: string;
  holderId: string | null;
  status: 'READY' | 'TICKING' | 'EXPLODED';
  speedPreset: 'fast' | 'normal' | 'long';
  startedAt: number | null;
  explodeAt: number | null;
  lastExplodedName: string | null;
  passCount: number;
}

export interface NhieGameState {
  gameId: 'nhie';
  round: number;
  prompt: string;
  category: string;
  customQueue: string[];
  phase: 'VOTING' | 'REVEAL';
  phaseDeadline: number;
  responses: Record<string, 'did' | 'never'>;
  history: { round: number; prompt: string; drinkers: string[] }[];
}

export interface RideTheBusGameState {
  gameId: 'card_ridethebus';
  deck: PlayingCardData[];
  riderId: string | null;
  stage: 1 | 2 | 3 | 4; // 1=red/black, 2=higher/lower, 3=in/out, 4=suit
  cards: PlayingCardData[];
  stageDeadline: number | null;
  status: 'GUESSING' | 'BUSTED' | 'VICTORY';
  lastResultText: string | null;
  multiplier: number;
}

export interface HeadsUpGameState {
  gameId: 'headsup';
  deckId: string;
  guesserId: string | null;
  status: 'SETUP' | 'ACTIVE' | 'ROUND_END';
  roundEndsAt: number | null;
  words: string[];
  wordIndex: number;
  correctWords: string[];
  passedWords: string[];
  roundsPlayed: number;
}

export interface SongQuizGameState {
  gameId: 'songquiz';
  mode: 'builtin' | 'external';
  round: number;
  questionId: string;
  clueTitle: string;
  cluePrompt: string;
  hint1: string;
  hint2: string;
  answer: string;
  hintStage: 0 | 1 | 2;
  status: 'OPEN_BUZZ' | 'JUDGING' | 'REVEALED';
  buzzes: { playerId: string; playerName: string; teamId: string | null; buzzedAt: number }[];
  judgeVotes: Record<string, 'correct' | 'wrong'>;
  phaseDeadline: number | null;
  lastOutcome: string | null;
}

export interface Blind10GameState {
  gameId: 'blind10';
  round: number;
  targetMs: 7770 | 10000 | 15000;
  status: 'RUNNING' | 'REVEALED';
  roundDeadline: number | null;
  submissions: Record<string, { elapsedMs: number; diffMs: number; submittedAt: number }>;
}

export interface VirusPlayerSecret {
  role: 'terrorist' | 'scientist' | 'citizen';
  inspectedResults: { targetName: string; roleLabel: string }[];
}

export interface DpVirusGameState {
  gameId: 'dp_virus';
  round: number;
  phase: 'ROLE_REVEAL' | 'NIGHT_ACTION' | 'DISCUSS' | 'VOTE' | 'GAME_OVER';
  phaseDeadline: number | null;
  aliveIds: string[];
  infectedIds: string[];
  secrets: Record<string, VirusPlayerSecret>;
  readyIds: string[];
  nightChoices: Record<string, string>; // playerId -> targetId (or 'pass')
  votes: Record<string, string>; // voterId -> targetId
  lastAnnouncement: string;
  winnerSide: 'citizens' | 'terrorists' | null;
}

export interface DpIndianGameState {
  gameId: 'dp_indian';
  round: number;
  phase: 'BETTING' | 'SHOWDOWN';
  cards: Record<string, number>; // 1..10 hidden from self in UI
  activeIds: string[];
  foldedIds: string[];
  bets: Record<string, number>;
  currentHighBet: number;
  pot: number;
  turnPlayerId: string | null;
  turnDeadline: number | null;
  actedThisCycle: string[];
  winnerIds: string[];
  loserIds: string[];
}

export interface DpAuctionGameState {
  gameId: 'dp_auction';
  lotIndex: number;
  totalLots: number;
  lotTitle: string;
  lotDesc: string;
  lotEffect: 'chips_6' | 'chips_4' | 'drink_transfer_2' | 'shield' | 'team_sabotage';
  phase: 'BIDDING' | 'REVEAL' | 'TRANSFER_PICK' | 'DONE';
  phaseDeadline: number | null;
  uniqueRule: boolean;
  coins: Record<string, number>; // personal auction currency (starts at 100)
  bids: Record<string, number>;
  lastBidsSnapshot: { playerId: string; playerName: string; amount: number; collided: boolean; won: boolean }[];
  winnerId: string | null;
  pendingTransferFromId: string | null;
}

export interface RaceHorse {
  id: 'red' | 'blue' | 'gold' | 'green';
  name: string;
  emoji: string;
  color: string;
  pos: number; // 0..10
}

export interface DpRaceGameState {
  gameId: 'dp_race';
  round: number;
  maxRounds: number;
  phase: 'PLANNING' | 'ROUND_RESULT' | 'FINAL';
  phaseDeadline: number | null;
  horses: RaceHorse[];
  secretRules: Record<string, { ruleId: string; title: string; desc: string }>;
  bets: Record<string, RaceHorse['id']>;
  boosts: Record<string, { horseId: RaceHorse['id']; type: 'boost' | 'trip' }>;
  usedBoostIds: string[];
  roundLogs: string[];
  winningHorseId: RaceHorse['id'] | null;
}

export interface DuelGameState {
  gameId: 'duel';
  disciplineId: string;
  disciplineName: string;
  disciplineEmoji: string;
  disciplineRule: string;
  phase: 'MATCHUP' | 'BETTING' | 'FIGHTING' | 'CROWD_DISPUTE' | 'SETTLED';
  phaseDeadline: number | null;
  challengerAId: string | null;
  challengerBId: string | null;
  bets: Record<string, { side: 'A' | 'B'; amount: number }>;
  confirmA: 'A' | 'B' | null;
  confirmB: 'A' | 'B' | null;
  crowdVotes: Record<string, 'A' | 'B'>;
  winnerSide: 'A' | 'B' | null;
  settlementSummary: string | null;
}

export interface WheelGameState {
  gameId: 'wheel';
  preset: 'mild' | 'wild';
  slices: string[];
  targetPlayerId: string | null;
  spinning: boolean;
  spinNonce: number;
  targetIndex: number;
  rotationDeg: number;
  lastResult: string | null;
  lastTargetName: string | null;
}

export interface IntroSongGameState {
  gameId: 'intro_song';
  playlist: 'all' | 'cantopop' | 'new_hk' | 'mandarin_anime';
  mode: 'itunes_preview' | 'external';
  round: number;
  trackId: string;
  trackTitle: string;
  artist: string;
  year: string;
  searchQuery: string;
  hint: string;
  lyricHint: string;
  clipSec: 3 | 6 | 10;
  playNonce: number;
  status: 'OPEN_BUZZ' | 'JUDGING' | 'REVEALED';
  buzzes: { playerId: string; playerName: string; teamId: string | null; buzzedAt: number }[];
  judgeVotes: Record<string, 'correct' | 'wrong'>;
  phaseDeadline: number | null;
  usedTrackIds: string[];
  lastOutcome: string | null;
}

export interface DrawStroke {
  color: string;
  width: number;
  /** Flat integer coordinate array [x0, y0, x1, y1, ...] in 0..320 x 0..220 space */
  pts: number[];
}

export interface DrawGuessItem {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  correct: boolean;
  at: number;
}

export interface DrawFriendsGameState {
  gameId: 'draw_friends';
  promptMode: 'all' | 'places' | 'objects' | 'memes';
  round: number;
  drawerId: string | null;
  status: 'PICK_PROMPT' | 'DRAWING' | 'ROUND_END';
  promptOptions: { text: string; categoryLabel: string; hint: string; aliases: string[] }[];
  secretPrompt: string;
  promptAliases: string[];
  promptHint: string;
  strokes: DrawStroke[];
  guesses: DrawGuessItem[];
  winnerId: string | null;
  phaseDeadline: number | null;
  roundsPlayed: number;
}

export interface ColorSnapSubmission {
  playerId: string;
  playerName: string;
  imageDataUrl: string; // compact JPEG dataURL (~6-12 KB)
  matchScore: number; // 0..100
  coveragePct: number; // 0..100
  detectedHex: string;
  detectedColorName: string;
  roast: string;
  submittedAt: number;
}

export interface ColorSnapGameState {
  gameId: 'color_snap';
  round: number;
  durationSec: 30 | 45 | 60;
  phase: 'HUNTING' | 'JUDGED';
  phaseDeadline: number | null;
  targetColorId: string;
  targetColorName: string;
  targetColorHex: string;
  targetColorRgb: [number, number, number];
  targetColorEmoji: string;
  submissions: Record<string, ColorSnapSubmission>;
  bestPlayerId: string | null;
  worstPlayerId: string | null;
  verdictHeadline: string | null;
  usedColorIds: string[];
}

export type CardSuitKey = '♠' | '♥' | '♣' | '♦';

export interface CardPartyGameState {
  gameId: CardPartyGameId;
  round: number;
  phase: 'BETTING' | 'ACTIVE' | 'VOTING' | 'SETTLED';
  /** For card_horse: 4 Ace horses pos 0..6, 6 obstacle cards (flipped when all 4 pass row) */
  horsePositions: Record<CardSuitKey, number>;
  horseBets: Record<string, { suit: CardSuitKey; cups: number }>;
  horseObstacles: { suit: CardSuitKey; flipped: boolean }[];
  horseWinnerSuit: CardSuitKey | null;
  lastFlippedCard: PlayingCardData | null;
  /** For card_pyramid: current tier 1..5 (1啖, 2啖, 3啖, 半杯, 1整杯) */
  pyramidTier: 1 | 2 | 3 | 4 | 5;
  /** For card_slap: current spoken rank index 0..12 (A..K) */
  slapCountIdx: number;
  /** For card_killer: players who dramatically died from wink + anonymous accusation votes */
  deadPlayerIds: string[];
  killerVotes: Record<string, string>;
  /** Shared logs & round winner summary */
  eventLogs: string[];
  summaryText: string | null;
}

export interface MemoryPokerHandEval {
  category: number; // 9=Royal Flush .. 0=High Card
  name: string;
  tiebreakers: number[];
  bestFive: PlayingCardData[];
}

export interface MemoryPokerRoundResult {
  playerId: string;
  playerName: string;
  pickedIndices: [number, number] | null;
  pickedCards: PlayingCardData[];
  hand: MemoryPokerHandEval | null;
  isWinner: boolean;
}

export interface DpMemoryPokerGameState {
  gameId: 'dp_memory_poker';
  round: number;
  targetWins: number; // Best of 5 -> first to 3
  memorizeSec: 15 | 20 | 30;
  phase: 'MEMORIZE' | 'PICKING' | 'SHOWDOWN' | 'MATCH_OVER';
  phaseDeadline: number | null;
  gridCards: PlayingCardData[]; // 16 cards in 4x4 grid
  communityCards: PlayingCardData[]; // 3 community cards
  picks: Record<string, [number, number]>; // playerId -> 2 grid indices
  roundWins: Record<string, number>; // playerId -> rounds won
  lastRoundResults: MemoryPokerRoundResult[];
  lastRoundHeadline: string | null;
  championId: string | null;
}

export interface PropTeamGameState {
  gameId: PropTeamGameId;
  round: number;
  maxRounds: number;
  phase: 'READY' | 'RUNNING' | 'BLOW_TEST' | 'SCORING' | 'SETTLED';
  activeTeamId: string | null;
  timerStartedAt: number | null;
  timerDeadline: number | null;
  durationSec: number;
  /** Recorded best/latest finish times in ms per team (for relay race games) */
  teamTimesMs: Record<string, number>;
  /** Fouls / drops / tower collapses per team */
  teamFouls: Record<string, number>;
  /** Points per team (e.g. poker hand total or spoons survival points) */
  teamPoints: Record<string, number>;
  /** Poker hand items added per team in tb_pokerteam */
  pokerHands: Record<string, { label: string; pts: number }[]>;
  /** Crowd votes for winning team (e.g. tb_cardtower) */
  votes: Record<string, string>;
  /** Spoons round log */
  roundLogs: string[];
  winnerTeamId: string | null;
  settlementSummary: string | null;
}

export interface HoleWallResult {
  imageDataUrl: string;
  score: number; // 0..100
  passed: boolean;
  insidePct: number; // 0..100
  hitParts: string[];
  usedAi: boolean;
  roast: string;
  submittedBy: string;
  overridden?: 'pass' | 'fail';
}

export interface HoleWallGameState {
  gameId: 'hole_wall';
  mode: 'solo' | 'duo';
  round: number;
  wallId: string;
  wallTitle: string;
  wallEmoji: string;
  wallHint: string;
  difficulty: 1 | 2 | 3;
  poserIds: string[];
  photographerId: string | null;
  phase: 'POSE' | 'RESULT';
  phaseDeadline: number | null;
  durationSec: 20 | 30 | 45;
  result: HoleWallResult | null;
  usedWallIds: string[];
}

export interface ReverseVoiceGameState {
  gameId: 'reverse_voice';
  round: number;
  speakerId: string | null;
  mimickerId: string | null;
  promptText: string;
  promptCategory: string;
  phase: 'RECORD_ORIGINAL' | 'RECORD_MIMIC' | 'JUDGE' | 'SETTLED';
  originalAudioUrl: string | null;
  reversedAudioUrl: string | null;
  restoredAudioUrl: string | null;
  votes: Record<string, 'pass' | 'fail'>;
  outcomeText: string | null;
  usedPrompts: string[];
}

export interface LongNoteSubmission {
  playerId: string;
  playerName: string;
  durationMs: number;
  avgDb: number;
  submittedAt: number;
}

export interface LongNoteGameState {
  gameId: 'long_note';
  round: number;
  chantPrompt: string;
  phase: 'RECORDING' | 'REVEALED';
  phaseDeadline: number | null;
  submissions: Record<string, LongNoteSubmission>;
  headline: string | null;
}

export interface DecibelSniperSubmission {
  playerId: string;
  playerName: string;
  measuredDb: number;
  diffDb: number;
  submittedAt: number;
}

export interface DecibelSniperGameState {
  gameId: 'decibel_sniper';
  round: number;
  targetDb: number;
  phrase: string;
  vibe: string;
  phase: 'SHOOTING' | 'REVEALED';
  phaseDeadline: number | null;
  submissions: Record<string, DecibelSniperSubmission>;
  headline: string | null;
}

export interface DontLaughBust {
  playerId: string;
  playerName: string;
  peakDb: number;
  at: number;
}

export interface DontLaughGameState {
  gameId: 'dont_laugh';
  round: number;
  sensitivity: 'strict' | 'normal' | 'chill';
  durationSec: 45 | 60 | 90;
  currentGag: string;
  phase: 'READY' | 'MONITORING' | 'SETTLED';
  phaseDeadline: number | null;
  busted: Record<string, DontLaughBust>;
  headline: string | null;
  usedGags: string[];
}

export interface FaceMimicSubmission {
  playerId: string;
  playerName: string;
  imageDataUrl: string;
  submittedAt: number;
}

export interface FaceMimicGameState {
  gameId: 'face_mimic';
  round: number;
  durationSec: 25 | 40 | 60;
  promptTitle: string;
  promptEmoji: string;
  promptDesc: string;
  phase: 'SHOOTING' | 'VOTING' | 'SETTLED';
  phaseDeadline: number | null;
  submissions: Record<string, FaceMimicSubmission>;
  bestVotes: Record<string, string>;
  worstVotes: Record<string, string>;
  bestPlayerId: string | null;
  worstPlayerId: string | null;
  headline: string | null;
  usedPrompts: string[];
}

export interface SteadyHandResult {
  playerId: string;
  playerName: string;
  status: 'survived' | 'exploded';
  peakShake: number; // 0..100+
  survivedMs: number;
  at: number;
}

export interface SteadyHandGameState {
  gameId: 'steady_hand';
  round: number;
  missionTitle: string;
  missionEmoji: string;
  missionDesc: string;
  durationSec: number;
  sensitivity: 'strict' | 'normal' | 'chill';
  phase: 'READY' | 'ACTIVE' | 'SETTLED';
  phaseDeadline: number | null;
  results: Record<string, SteadyHandResult>;
  headline: string | null;
  usedMissions: string[];
}

export type MesclaMode = 'rush' | 'hold' | 'echo' | 'duel';

export interface MesclaPlayerMeta {
  colorHex: string;
  colorName: string;
  icon: string;
}

export interface MesclaSlotState {
  tileId: string;
  ownerId: string;
  colorHex: string;
  icon: string;
  kind: 'tap' | 'hold' | 'echo_flash' | 'duel';
  spawnedAt: number;
  expiresAt: number;
  holdMs?: number;
  noteIdx?: number;
}

export interface MesclaBoardGameState {
  gameId: 'mescla_board';
  mode: MesclaMode;
  durationSec: 45 | 60 | 90;
  phase: 'SETUP' | 'COUNTDOWN' | 'PLAYING' | 'SETTLED';
  phaseDeadline: number | null;
  countdownEndAt: number | null;
  playerMeta: Record<string, MesclaPlayerMeta>;
  boards: Record<string, { top: MesclaSlotState | null; bottom: MesclaSlotState | null }>;
  scores: Record<string, number>;
  coopScore: number;
  coopLives: number;
  echoTurnPlayerId: string | null;
  echoPhase: 'SHOWING' | 'INPUT';
  echoSeq: { phoneId: string; half: 'top' | 'bottom'; noteIdx: number }[];
  echoShowIdx: number;
  echoInputIdx: number;
  echoNextStepAt: number | null;
  echoAliveIds: string[];
  duelPair: [string, string] | null;
  duelState: 'WAIT' | 'FLASH' | 'POINT_PAUSE';
  duelNextAt: number | null;
  duelRoundMsg: string | null;
  lastEventText: string | null;
  headline: string | null;
}

export type TaikoSongId = 'matsuri' | 'guren' | 'oni';

export interface TaikoPlayerScore {
  playerId: string;
  playerName: string;
  score: number;
  combo: number;
  maxCombo: number;
  great: number;
  good: number;
  miss: number;
  rolls: number;
  lastHitKind?: 'don' | 'ka' | 'roll';
  lastJudge?: 'GREAT' | 'GOOD' | 'MISS' | 'ROLL';
  updatedAt: number;
}

export interface TaikoDrumGameState {
  gameId: 'taiko_drum';
  round: number;
  songId: TaikoSongId;
  durationSec: number; // ~60s
  phase: 'SETUP' | 'COUNTDOWN' | 'PLAYING' | 'SETTLED';
  countdownEndAt: number | null;
  songStartedAt: number | null;
  phaseDeadline: number | null;
  scores: Record<string, TaikoPlayerScore>;
  headline: string | null;
}

export type ActiveGameState =
  | TabooGameState
  | KingsCupGameState
  | BombGameState
  | NhieGameState
  | RideTheBusGameState
  | CardPartyGameState
  | HeadsUpGameState
  | ColorSnapGameState
  | HoleWallGameState
  | MesclaBoardGameState
  | TaikoDrumGameState
  | ReverseVoiceGameState
  | LongNoteGameState
  | DecibelSniperGameState
  | DontLaughGameState
  | FaceMimicGameState
  | SteadyHandGameState
  | IntroSongGameState
  | DrawFriendsGameState
  | SongQuizGameState
  | Blind10GameState
  | DpMemoryPokerGameState
  | DpVirusGameState
  | DpIndianGameState
  | DpAuctionGameState
  | DpRaceGameState
  | DuelGameState
  | WheelGameState
  | PropTeamGameState;

export interface GameSummaryData {
  gameId: GameId;
  title: string;
  emoji: string;
  headline: string;
  awards: { label: string; deltaText: string; tone: 'gold' | 'blue' | 'drink' }[];
}

export interface UndoSnapshot {
  teams: Team[];
  players: Record<string, Player>;
  logs: ActivityLog[];
}

export interface RoomState {
  version: number;
  roomCode: string;
  partyTitle: string;
  createdAt: number;
  playMode?: RoomPlayMode;
  phase: RoomPhase;
  phaseStartedAt: number;
  phaseDeadline: number | null;
  teamCount: 2 | 3 | 4;
  teams: Team[];
  players: Record<string, Player>;
  gameVotes: Record<string, GameId | 'RANDOM'>;
  selectedGameId: GameId | null;
  introStep: 0 | 1 | 2;
  introSkipVotes: string[];
  activeGame: ActiveGameState | null;
  lastSummary: GameSummaryData | null;
  coGov: CoGovProposal | null;
  danmaku: DanmakuItem[];
  logs: ActivityLog[];
  mcLine: McLine;
  soundCue: SoundCue | null;
  timelineDoneIds: string[];
  stats: {
    gamesPlayed: number;
    totalDrinks: number;
  };
  undoSnapshot: UndoSnapshot | null;
}

/* ==================== PLAYER ACTIONS ==================== */

export interface ActionEnvelope {
  actionId: string;
  roomCode: string;
  playerId: string;
  createdAt: number;
  action: PlayerAction;
}

export type PlayerAction =
  | {
      type: 'JOIN';
      name: string;
      avatar: string;
      canDrink: boolean;
    }
  | {
      type: 'LEAVE';
    }
  | {
      type: 'UPDATE_PROFILE';
      name?: string;
      avatar?: string;
      canDrink?: boolean;
    }
  | {
      type: 'SET_READY';
      ready: boolean;
    }
  | {
      type: 'START_TEAM_DRAFT';
      teamCount?: 2 | 3 | 4;
    }
  | {
      type: 'SET_PLAY_MODE';
      playMode: RoomPlayMode;
    }
  | {
      type: 'OPEN_GAME_PICKER';
    }
  | {
      type: 'LAUNCH_GAME_DIRECT';
      gameId: GameId;
      skipIntro?: boolean;
    }
  | {
      type: 'SWITCH_TEAM';
      targetTeamId: string;
    }
  | {
      type: 'VOTE_GAME';
      choice: GameId | 'RANDOM';
    }
  | {
      type: 'SKIP_INTRO';
    }
  | {
      type: 'SEND_DANMAKU';
      text: string;
    }
  | {
      type: 'RECORD_SELF_DRINK';
      cups: number;
    }
  | {
      type: 'TOGGLE_TIMELINE';
      itemId: string;
    }
  | {
      type: 'PROPOSE_COGOV';
      proposalType: CoGovActionType;
    }
  | {
      type: 'VOTE_COGOV';
      support: boolean;
    }
  | {
      type: 'RETURN_TO_VOTE';
    }
  | {
      type: 'GAME_ACTION';
      gameId: GameId;
      op: string;
      payload?: Record<string, unknown>;
    };
