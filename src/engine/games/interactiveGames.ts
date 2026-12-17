import {
  HEADSUP_DECKS,
  SONGQUIZ_QUESTIONS,
  pickRandom,
  shuffleArray,
} from '../../data/gameContent';
import type {
  Blind10GameState,
  HeadsUpGameState,
  RoomState,
  SongQuizGameState,
} from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  getSortedPlayerIds,
  pushLog,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

/* ==================== 6. HEADS UP! ==================== */

function getHeadsUpWords(state: RoomState, deckId: string): string[] {
  if (deckId === 'room_players') {
    const names = Object.values(state.players).map((p) => p.name);
    const extras = HEADSUP_DECKS.find((d) => d.id === 'room_players')?.words ?? [];
    return shuffleArray([...names, ...extras, ...HEADSUP_DECKS[0].words.slice(0, 8)]);
  }
  const deck = HEADSUP_DECKS.find((d) => d.id === deckId) ?? HEADSUP_DECKS[0];
  return shuffleArray(deck.words);
}

export function initHeadsUp(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const guesserId = pids[0] ?? null;
  const guesser = guesserId ? state.players[guesserId] : null;
  const game: HeadsUpGameState = {
    gameId: 'headsup',
    deckId: HEADSUP_DECKS[0].id,
    guesserId,
    status: 'SETUP',
    roundEndsAt: null,
    words: getHeadsUpWords(state, HEADSUP_DECKS[0].id),
    wordIndex: 0,
    correctWords: [],
    passedWords: [],
    roundsPlayed: 0,
  };
  let next: RoomState = { ...state, activeGame: game };
  next = sayMc(
    next,
    `放頭頂估人物！第一棒請 ${guesser?.name ?? '猜題手'} 喺手機揀好主題，放上手機喺額頭然後撳「開始 60 秒」！`,
    'welcome',
    now,
  );
  return next;
}

function endHeadsUpRound(state: RoomState, game: HeadsUpGameState, now: number): RoomState {
  const guesser = game.guesserId ? state.players[game.guesserId] : null;
  const score = game.correctWords.length;
  const nextGame: HeadsUpGameState = {
    ...game,
    status: 'ROUND_END',
    roundEndsAt: null,
    roundsPlayed: game.roundsPlayed + 1,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  if (guesser?.teamId && score > 0) {
    next = awardTeamChips(
      next,
      guesser.teamId,
      score,
      `放頭頂估答啱 ${score} 題`,
      now,
      guesser.id,
    );
  } else if (guesser && score === 0) {
    next = recordPlayerDrink(next, guesser.id, 1, '放頭頂估食白果 (0 題)', now);
  }
  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `時間到！${guesser?.name ?? '猜題手'} 一共估啱 ${score} 題！${score > 0 ? `幫團隊搶到 ${score} 個籌碼！` : '食白果罰飲 1 杯！'}`,
    'celebrate',
    now,
  );
  return next;
}

export function reduceHeadsUp(
  state: RoomState,
  game: HeadsUpGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const pids = getSortedPlayerIds(state);

  if (op === 'SET_DECK' && game.status === 'SETUP') {
    const deckId = String(payload.deckId || HEADSUP_DECKS[0].id);
    const nextGame: HeadsUpGameState = {
      ...game,
      deckId,
      words: getHeadsUpWords(state, deckId),
      wordIndex: 0,
    };
    return { ...state, activeGame: nextGame };
  }

  if (op === 'PICK_GUESSER' && game.status !== 'ACTIVE') {
    const guesserId = String(payload.guesserId || playerId);
    if (!state.players[guesserId]) return state;
    const nextGame: HeadsUpGameState = {
      ...game,
      guesserId,
      status: 'SETUP',
      correctWords: [],
      passedWords: [],
      words: getHeadsUpWords(state, game.deckId),
      wordIndex: 0,
    };
    const guesser = state.players[guesserId];
    return sayMc({ ...state, activeGame: nextGame }, `換 ${guesser.name} 上陣放額頭猜題！`, 'hype', now);
  }

  if (op === 'START_ROUND') {
    const guesserId = game.guesserId ?? playerId;
    const nextGame: HeadsUpGameState = {
      ...game,
      guesserId,
      status: 'ACTIVE',
      roundEndsAt: now + 60000,
      words: getHeadsUpWords(state, game.deckId),
      wordIndex: 0,
      correctWords: [],
      passedWords: [],
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(next, '60 秒計時開始！隊友快啲出力做動作同提示，唔好講中個字呀！', 'hype', now);
    return next;
  }

  if (op === 'MARK_WORD' && game.status === 'ACTIVE') {
    if (game.guesserId && game.guesserId !== playerId) return state;
    const result = payload.result === 'correct' ? 'correct' : 'pass';
    const currentWord = game.words[game.wordIndex % game.words.length];
    const nextCorrect = result === 'correct' ? [...game.correctWords, currentWord] : game.correctWords;
    const nextPassed = result === 'pass' ? [...game.passedWords, currentWord] : game.passedWords;
    const nextGame: HeadsUpGameState = {
      ...game,
      wordIndex: game.wordIndex + 1,
      correctWords: nextCorrect,
      passedWords: nextPassed,
    };
    return emitCue({ ...state, activeGame: nextGame }, result === 'correct' ? 'cheers' : 'tick', now);
  }

  if (op === 'END_ROUND_NOW' && game.status === 'ACTIVE') {
    return endHeadsUpRound(state, game, now);
  }

  if (op === 'NEXT_PLAYER') {
    const curIdx = game.guesserId ? pids.indexOf(game.guesserId) : 0;
    const nextGuesserId = pids.length > 0 ? pids[(curIdx + 1) % pids.length] : null;
    const nextGuesser = nextGuesserId ? state.players[nextGuesserId] : null;
    const nextGame: HeadsUpGameState = {
      ...game,
      guesserId: nextGuesserId,
      status: 'SETUP',
      roundEndsAt: null,
      words: getHeadsUpWords(state, game.deckId),
      wordIndex: 0,
      correctWords: [],
      passedWords: [],
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `下一棒交俾 ${nextGuesser?.name ?? '隊友'}！揀好題庫撳開始！`,
      'hype',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'headsup',
      `放頭頂估人物共完成 ${game.roundsPlayed} 輪激戰！`,
      [],
      now,
    );
  }

  return state;
}

export function tickHeadsUp(state: RoomState, game: HeadsUpGameState, now: number): RoomState {
  if (game.status === 'ACTIVE' && game.roundEndsAt && now >= game.roundEndsAt) {
    return endHeadsUpRound(state, game, now);
  }
  return state;
}

/* ==================== 7. SONG QUIZ / BUZZER ==================== */

function createQuizRound(
  round: number,
  mode: 'builtin' | 'external',
  prevQuestionId: string | null,
  now: number,
): SongQuizGameState {
  const pool = SONGQUIZ_QUESTIONS.filter((q) => q.id !== prevQuestionId);
  const q = pickRandom(pool.length ? pool : SONGQUIZ_QUESTIONS);
  return {
    gameId: 'songquiz',
    mode,
    round,
    questionId: q.id,
    clueTitle: mode === 'external' ? '外播音樂極速搶咪' : q.title,
    cluePrompt:
      mode === 'external'
        ? '請現場任何一部電話播歌前奏，諗到歌名即刻狂撳手機搶答！'
        : q.prompt,
    hint1: mode === 'external' ? '可自定計歌手定歌名，搶到咪即刻唱出或講出答案' : q.hint1,
    hint2: mode === 'external' ? '全場眾人手機投票決定答啱定罰飲' : q.hint2,
    answer: mode === 'external' ? '由現場播放音樂者／大家確認答案' : q.answer,
    hintStage: 0,
    status: 'OPEN_BUZZ',
    buzzes: [],
    judgeVotes: {},
    phaseDeadline: mode === 'builtin' ? now + 9000 : null,
    lastOutcome: null,
  };
}

export function initSongQuiz(state: RoomState, now: number): RoomState {
  const game = createQuizRound(1, 'builtin', null, now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  next = sayMc(
    next,
    `極速搶答大戰第 1 題：${game.clueTitle}！${game.cluePrompt} 搶答閘口已經打開！`,
    'hype',
    now,
  );
  return next;
}

function resolveSongQuizJudging(state: RoomState, game: SongQuizGameState, now: number): RoomState {
  const fastest = game.buzzes[0];
  if (!fastest) {
    return {
      ...state,
      activeGame: {
        ...game,
        status: 'REVEALED',
        phaseDeadline: now + 6000,
        lastOutcome: '無人搶答，開估！',
      },
    };
  }
  const votes = Object.values(game.judgeVotes);
  const yesCount = votes.filter((v) => v === 'correct').length;
  const noCount = votes.filter((v) => v === 'wrong').length;
  const isCorrect = yesCount >= noCount;

  let next: RoomState = state;
  if (isCorrect) {
    if (fastest.teamId) {
      next = awardTeamChips(next, fastest.teamId, 3, `${fastest.playerName} 搶答成功`, now, fastest.playerId);
    }
    next = emitCue(next, 'fanfare', now);
  } else {
    next = recordPlayerDrink(next, fastest.playerId, 1, '搶答答錯自爆', now);
    next = emitCue(next, 'explosion', now);
  }

  const outcome = isCorrect
    ? `✅ 全場認證 ${fastest.playerName} 答啱！團隊 +3 籌碼！（答案：${game.answer}）`
    : `❌ 全場判 ${fastest.playerName} 答錯！罰飲 1 杯！（正確答案：${game.answer}）`;

  const nextGame: SongQuizGameState = {
    ...game,
    status: 'REVEALED',
    phaseDeadline: now + 7000,
    lastOutcome: outcome,
  };
  next = { ...next, activeGame: nextGame };
  next = sayMc(next, outcome, isCorrect ? 'celebrate' : 'warning', now);
  return next;
}

export function reduceSongQuiz(
  state: RoomState,
  game: SongQuizGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const actor = state.players[playerId];
  if (!actor) return state;

  if (op === 'TOGGLE_MODE') {
    const newMode = game.mode === 'builtin' ? 'external' : 'builtin';
    const nextGame = createQuizRound(game.round, newMode, game.questionId, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = sayMc(
      next,
      newMode === 'external'
        ? '轉用外播音樂搶答模式！任何朋友播前奏，大家用手機搶第一！'
        : `返去系統題庫模式！題目：${nextGame.cluePrompt}`,
      'calm',
      now,
    );
    return next;
  }

  if (op === 'BUZZ') {
    if (game.status !== 'OPEN_BUZZ') return state;
    if (game.buzzes.some((b) => b.playerId === playerId)) return state;
    const nextBuzzes = [
      ...game.buzzes,
      { playerId, playerName: actor.name, teamId: actor.teamId, buzzedAt: now },
    ];
    const isFirst = nextBuzzes.length === 1;
    const nextGame: SongQuizGameState = {
      ...game,
      buzzes: nextBuzzes,
      status: isFirst ? 'JUDGING' : game.status,
      judgeVotes: isFirst ? {} : game.judgeVotes,
      phaseDeadline: isFirst ? now + 14000 : game.phaseDeadline,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    if (isFirst) {
      next = emitCue(next, 'buzz', now);
      next = sayMc(
        next,
        `叮咚！${actor.name} 最快搶到！快啲大聲講出答案，其他人喺手機撳答啱定答錯！`,
        'warning',
        now,
      );
    }
    return next;
  }

  if (op === 'JUDGE') {
    if (game.status !== 'JUDGING') return state;
    const fastest = game.buzzes[0];
    if (fastest && fastest.playerId === playerId) return state; // Buzzer doesn't judge self
    const verdict: 'correct' | 'wrong' = payload.verdict === 'wrong' ? 'wrong' : 'correct';
    const nextVotes: SongQuizGameState['judgeVotes'] = { ...game.judgeVotes, [playerId]: verdict };
    const nextGame: SongQuizGameState = { ...game, judgeVotes: nextVotes };
    const next: RoomState = { ...state, activeGame: nextGame };

    const eligibleJudges = Math.max(1, Object.keys(state.players).length - 1);
    if (Object.keys(nextVotes).length >= eligibleJudges) {
      return resolveSongQuizJudging(next, nextGame, now);
    }
    return next;
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createQuizRound(game.round + 1, game.mode, game.questionId, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(next, `第 ${nextGame.round} 題：${nextGame.cluePrompt} 搶答閘口再開！`, 'hype', now);
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'songquiz', `極速搶答大戰完成 ${game.round} 題比拼！`, [], now);
  }

  return state;
}

export function tickSongQuiz(state: RoomState, game: SongQuizGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;

  if (game.status === 'OPEN_BUZZ' && game.mode === 'builtin') {
    if (game.hintStage === 0) {
      const nextGame: SongQuizGameState = {
        ...game,
        hintStage: 1,
        phaseDeadline: now + 9000,
      };
      return sayMc({ ...state, activeGame: nextGame }, `貼士 1：${game.hint1}`, 'calm', now);
    }
    if (game.hintStage === 1) {
      const nextGame: SongQuizGameState = {
        ...game,
        hintStage: 2,
        phaseDeadline: now + 10000,
      };
      return sayMc({ ...state, activeGame: nextGame }, `終極貼士 2：${game.hint2}`, 'suspense', now);
    }
    const nextGame: SongQuizGameState = {
      ...game,
      status: 'REVEALED',
      phaseDeadline: now + 6000,
      lastOutcome: `無人搶到，開估答案係：${game.answer}`,
    };
    return sayMc({ ...state, activeGame: nextGame }, `無人搶答！正確答案係 ${game.answer}！`, 'calm', now);
  }

  if (game.status === 'JUDGING') {
    return resolveSongQuizJudging(state, game, now);
  }

  if (game.status === 'REVEALED') {
    const nextGame = createQuizRound(game.round + 1, game.mode, game.questionId, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(next, `下一題（第 ${nextGame.round} 題）：${nextGame.cluePrompt}`, 'hype', now);
    return next;
  }

  return state;
}

/* ==================== 8. BLIND 10.00 SECONDS ==================== */

export function initBlind10(state: RoomState, now: number): RoomState {
  const game: Blind10GameState = {
    gameId: 'blind10',
    round: 1,
    targetMs: 10000,
    status: 'RUNNING',
    roundDeadline: now + 35000,
    submissions: {},
  };
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'tick', now);
  next = sayMc(
    next,
    '盲數 10.00 秒心戰開始！大家喺手機按下開始計時，2 秒後數字會隱形，憑感覺啱啱好喺 10 秒停錶！',
    'suspense',
    now,
  );
  return next;
}

function revealBlind10(state: RoomState, game: Blind10GameState, now: number): RoomState {
  const entries = Object.entries(game.submissions).sort((a, b) => a[1].diffMs - b[1].diffMs);
  const nextGame: Blind10GameState = {
    ...game,
    status: 'REVEALED',
    roundDeadline: null,
  };
  let next: RoomState = { ...state, activeGame: nextGame };

  if (entries.length === 0) {
    return sayMc(next, '今鋪冇人交到秒數呀！可以即刻重開下一回合！', 'calm', now);
  }

  const [bestPid, bestSub] = entries[0];
  const bestPlayer = state.players[bestPid];
  if (bestPlayer?.teamId) {
    next = awardTeamChips(
      next,
      bestPlayer.teamId,
      4,
      `${bestPlayer.name} 盲數誤差僅 ${(bestSub.diffMs / 1000).toFixed(2)}s`,
      now,
      bestPid,
    );
  }

  const [worstPid, worstSub] = entries[entries.length - 1];
  const worstPlayer = state.players[worstPid];
  if (entries.length >= 2 && worstPid !== bestPid) {
    next = recordPlayerDrink(
      next,
      worstPid,
      1,
      `盲數包尾（${(worstSub.elapsedMs / 1000).toFixed(2)}s）`,
      now,
    );
  }

  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `開獎！最準神人係 ${bestPlayer?.name ?? ''}（${(bestSub.elapsedMs / 1000).toFixed(2)} 秒，誤差 ${(bestSub.diffMs / 1000).toFixed(2)} 秒），幫團隊贏 4 籌碼！${
      entries.length >= 2 && worstPlayer ? `${worstPlayer.name} 最離譜包尾罰飲 1 杯！` : ''
    }`,
    'celebrate',
    now,
  );
  return next;
}

export function reduceBlind10(
  state: RoomState,
  game: Blind10GameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_TARGET') {
    const targetMs = (Number(payload.targetMs) || 10000) as 7770 | 10000 | 15000;
    const nextGame: Blind10GameState = {
      ...game,
      targetMs,
      status: 'RUNNING',
      roundDeadline: now + 35000,
      submissions: {},
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `目標改為 ${(targetMs / 1000).toFixed(2)} 秒！大家重新盲數！`,
      'hype',
      now,
    );
  }

  if (op === 'SUBMIT') {
    if (game.status !== 'RUNNING') return state;
    const elapsedMs = Math.max(200, Math.min(60000, Math.round(Number(payload.elapsedMs) || 0)));
    const diffMs = Math.abs(elapsedMs - game.targetMs);
    const nextGame: Blind10GameState = {
      ...game,
      submissions: {
        ...game.submissions,
        [playerId]: { elapsedMs, diffMs, submittedAt: now },
      },
    };
    const p = state.players[playerId];
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    if (p) {
      next = pushLog(next, `⏱️ ${p.name} 已鎖定盲數成績`, 'game', now);
    }
    const total = getSortedPlayerIds(state).length;
    if (total > 0 && Object.keys(nextGame.submissions).length >= total) {
      return revealBlind10(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_REVEAL' && game.status === 'RUNNING') {
    return revealBlind10(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame: Blind10GameState = {
      ...game,
      round: game.round + 1,
      status: 'RUNNING',
      roundDeadline: now + 35000,
      submissions: {},
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `第 ${nextGame.round} 局盲數 ${(game.targetMs / 1000).toFixed(2)} 秒開始！`,
      'hype',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'blind10', `盲數挑戰賽完成 ${game.round} 回合！`, [], now);
  }

  return state;
}

export function tickBlind10(state: RoomState, game: Blind10GameState, now: number): RoomState {
  if (game.status === 'RUNNING' && game.roundDeadline && now >= game.roundDeadline) {
    return revealBlind10(state, game, now);
  }
  return state;
}
