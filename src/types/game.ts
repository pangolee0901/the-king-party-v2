export type GameId =
  | 'taboo'
  | 'kingscup'
  | 'bomb'
  | 'nhie'
  | 'card_ridethebus'
  | 'headsup'
  | 'songquiz'
  | 'blind10'
  | 'dp_virus'
  | 'dp_indian'
  | 'dp_auction'
  | 'dp_race'
  | 'duel'
  | 'wheel';

export type GameCategory =
  | 'drinking'
  | 'interactive'
  | 'devils_plan'
  | 'duel_wheel';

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

export type ActiveGameState =
  | TabooGameState
  | KingsCupGameState
  | BombGameState
  | NhieGameState
  | RideTheBusGameState
  | HeadsUpGameState
  | SongQuizGameState
  | Blind10GameState
  | DpVirusGameState
  | DpIndianGameState
  | DpAuctionGameState
  | DpRaceGameState
  | DuelGameState
  | WheelGameState;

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
