import {
  BOMB_TOPICS,
  KINGSCUP_RULES,
  NHIE_PROMPTS,
  TABOO_ACTIONS,
  TABOO_WORDS,
  createShuffledDeck,
  pickRandom,
  shuffleArray,
} from '../../data/gameContent';
import { makeId } from '../../lib/sync';
import type {
  BombGameState,
  KingsCupGameState,
  NhieGameState,
  PlayingCardData,
  RideTheBusGameState,
  RoomState,
  TabooGameState,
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

/* ==================== 1. TABOO ==================== */

function dealTabooAssignments(
  playerIds: string[],
  includeActions: boolean,
  existingHits?: Record<string, number>,
): TabooGameState['assignments'] {
  const words = shuffleArray(TABOO_WORDS);
  const actions = shuffleArray(TABOO_ACTIONS);
  const out: TabooGameState['assignments'] = {};
  playerIds.forEach((pid, idx) => {
    out[pid] = {
      word: words[idx % words.length],
      action: includeActions ? actions[idx % actions.length] : null,
      hits: existingHits?.[pid] ?? 0,
    };
  });
  return out;
}

export function initTaboo(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const game: TabooGameState = {
    gameId: 'taboo',
    mode: 'trap',
    includeActions: true,
    autoRefreshSec: 0,
    nextRefreshAt: null,
    assignments: dealTabooAssignments(pids, true),
    recentHits: [],
  };
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(next, '禁語地雷已經派好去大家手機！設局引戰模式下，你睇到晒其他人嘅地雷但睇唔到自己，小心講錯嘢！', 'suspense', now);
  return next;
}

export function reduceTaboo(
  state: RoomState,
  game: TabooGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const pids = getSortedPlayerIds(state);
  const actor = state.players[playerId];

  if (op === 'SET_MODE') {
    const mode = (payload.mode as TabooGameState['mode']) || 'trap';
    const nextGame: TabooGameState = { ...game, mode };
    const modeNames = { trap: '設局引戰', avoid: '自覺避雷', smuggle: '秘密偷渡' };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = sayMc(next, `${actor?.name ?? '玩家'} 切換咗禁語玩法做「${modeNames[mode]}」！`, 'calm', now);
    return next;
  }

  if (op === 'TOGGLE_ACTIONS') {
    const includeActions = !game.includeActions;
    const hitsMap = Object.fromEntries(
      Object.entries(game.assignments).map(([k, v]) => [k, v.hits]),
    );
    const nextGame: TabooGameState = {
      ...game,
      includeActions,
      assignments: dealTabooAssignments(pids, includeActions, hitsMap),
    };
    return { ...state, activeGame: nextGame };
  }

  if (op === 'SET_REFRESH_INTERVAL') {
    const sec = (Number(payload.sec) || 0) as 0 | 300 | 600;
    const nextGame: TabooGameState = {
      ...game,
      autoRefreshSec: sec,
      nextRefreshAt: sec > 0 ? now + sec * 1000 : null,
    };
    return { ...state, activeGame: nextGame };
  }

  if (op === 'REFRESH_ALL') {
    const hitsMap = Object.fromEntries(
      Object.entries(game.assignments).map(([k, v]) => [k, v.hits]),
    );
    const nextGame: TabooGameState = {
      ...game,
      assignments: dealTabooAssignments(pids, game.includeActions, hitsMap),
      nextRefreshAt: game.autoRefreshSec > 0 ? now + game.autoRefreshSec * 1000 : null,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'card', now);
    next = sayMc(next, '全場禁語大洗牌！大家睇清楚新目標，繼續傾計陰人！', 'hype', now);
    return next;
  }

  if (op === 'REFRESH_SELF') {
    const usedWords = new Set(Object.values(game.assignments).map((a) => a.word));
    const available = TABOO_WORDS.filter((w) => !usedWords.has(w));
    const newWord = pickRandom(available.length ? available : TABOO_WORDS);
    const newAction = game.includeActions ? pickRandom(TABOO_ACTIONS) : null;
    const prev = game.assignments[playerId] ?? { word: newWord, action: newAction, hits: 0 };
    const nextGame: TabooGameState = {
      ...game,
      assignments: {
        ...game.assignments,
        [playerId]: { ...prev, word: newWord, action: newAction },
      },
    };
    return emitCue({ ...state, activeGame: nextGame }, 'card', now);
  }

  if (op === 'REPORT_HIT') {
    const victimId = (payload.victimId as string) || playerId;
    const victim = state.players[victimId];
    if (!victim) return state;
    const prevAssign = game.assignments[victimId];
    const hitWord = prevAssign?.word ?? '禁語';
    const nextWord = pickRandom(TABOO_WORDS.filter((w) => w !== hitWord));
    const nextAction = game.includeActions ? pickRandom(TABOO_ACTIONS) : null;

    const nextGame: TabooGameState = {
      ...game,
      assignments: {
        ...game.assignments,
        [victimId]: {
          word: nextWord,
          action: nextAction,
          hits: (prevAssign?.hits ?? 0) + 1,
        },
      },
      recentHits: [
        {
          id: makeId('hit'),
          victimName: victim.name,
          reporterName: actor?.name ?? '系統',
          word: hitWord,
          at: now,
        },
        ...game.recentHits,
      ].slice(0, 8),
    };

    let next: RoomState = { ...state, activeGame: nextGame };
    next = recordPlayerDrink(next, victimId, 1, `中禁語「${hitWord}」`, now);
    if (victim.teamId) {
      next = awardTeamChips(next, victim.teamId, -1, `中禁語「${hitWord}」`, now);
    }
    if (victimId !== playerId && actor?.teamId && actor.teamId !== victim.teamId) {
      next = awardTeamChips(next, actor.teamId, 1, `捉到 ${victim.name} 講禁語`, now, playerId);
    }
    next = emitCue(next, 'buzz', now);
    next = sayMc(
      next,
      `捉到正！${victim.name} 講中咗「${hitWord}」！罰飲一杯兼換新地雷！`,
      'warning',
      now,
    );
    return next;
  }

  if (op === 'FINISH') {
    const sorted = Object.entries(game.assignments).sort((a, b) => b[1].hits - a[1].hits);
    const topVictim = sorted[0] ? state.players[sorted[0][0]] : null;
    const headline =
      topVictim && sorted[0][1].hits > 0
        ? `今鋪大嘴巴地雷王係 ${topVictim.name}（中咗 ${sorted[0][1].hits} 次）！`
        : '全場口密過夾萬，平安收隊！';
    return finishGameToSummary(
      state,
      'taboo',
      headline,
      topVictim && sorted[0][1].hits > 0
        ? [{ label: `${topVictim.avatar} ${topVictim.name}`, deltaText: `中招 ${sorted[0][1].hits} 次`, tone: 'drink' }]
        : [],
      now,
    );
  }

  return state;
}

export function tickTaboo(state: RoomState, game: TabooGameState, now: number): RoomState {
  if (game.autoRefreshSec > 0 && game.nextRefreshAt && now >= game.nextRefreshAt) {
    const pids = getSortedPlayerIds(state);
    const hitsMap = Object.fromEntries(
      Object.entries(game.assignments).map(([k, v]) => [k, v.hits]),
    );
    const nextGame: TabooGameState = {
      ...game,
      assignments: dealTabooAssignments(pids, game.includeActions, hitsMap),
      nextRefreshAt: now + game.autoRefreshSec * 1000,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'card', now);
    next = sayMc(next, '夠鐘自動換新禁語！大家留意手機最新地雷字眼！', 'hype', now);
    return next;
  }
  return state;
}

/* ==================== 2. KING'S CUP ==================== */

export function initKingsCup(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const firstId = pids[0] ?? null;
  const game: KingsCupGameState = {
    gameId: 'kingscup',
    deck: createShuffledDeck(),
    drawnCount: 0,
    currentTurnPlayerId: firstId,
    turnDeadline: firstId ? now + 22000 : null,
    currentCard: null,
    lastDrawerName: null,
    lastRuleTitle: null,
    lastRuleDesc: null,
    kingsDrawn: 0,
    kingHolders: [],
    finished: false,
  };
  const firstPlayer = firstId ? state.players[firstId] : null;
  let next: RoomState = { ...state, activeGame: game };
  next = sayMc(
    next,
    `國王杯開局！第一棒請 ${firstPlayer?.name ?? '第一位玩家'} 喺手機抽第一張牌！`,
    'welcome',
    now,
  );
  return next;
}

function drawNextKingsCard(state: RoomState, game: KingsCupGameState, now: number, auto = false): RoomState {
  if (game.deck.length === 0 || game.finished) {
    return finishGameToSummary(state, 'kingscup', '52 張牌全部抽晒，國王杯圓滿散席！', [], now);
  }
  const [card, ...rest] = game.deck;
  const pids = getSortedPlayerIds(state);
  const drawerId = game.currentTurnPlayerId ?? pids[0];
  const drawer = drawerId ? state.players[drawerId] : null;
  const rule = KINGSCUP_RULES[card.rank];

  const isKing = card.rank === 'K';
  const nextKings = game.kingsDrawn + (isKing ? 1 : 0);
  const nextHolders = isKing && drawer ? [...game.kingHolders, drawer.name] : game.kingHolders;

  const currentIdx = drawerId ? pids.indexOf(drawerId) : 0;
  const nextPlayerId = pids.length > 0 ? pids[(currentIdx + 1) % pids.length] : null;
  const nextPlayer = nextPlayerId ? state.players[nextPlayerId] : null;
  const isFourthKing = isKing && nextKings >= 4;

  const nextGame: KingsCupGameState = {
    ...game,
    deck: rest,
    drawnCount: game.drawnCount + 1,
    currentTurnPlayerId: isFourthKing ? drawerId : nextPlayerId,
    turnDeadline: isFourthKing || rest.length === 0 ? null : now + 22000,
    currentCard: card,
    lastDrawerName: drawer?.name ?? '玩家',
    lastRuleTitle: rule.title,
    lastRuleDesc: rule.desc,
    kingsDrawn: nextKings,
    kingHolders: nextHolders,
    finished: isFourthKing || rest.length === 0,
  };

  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, isFourthKing ? 'explosion' : 'card', now);

  if (drawerId && rule.drinkCups > 0) {
    const cups = isFourthKing ? 2 : rule.drinkCups;
    next = recordPlayerDrink(
      next,
      drawerId,
      cups,
      isFourthKing ? '抽中第 4 張國王 K 爆杯！' : `國王杯抽中 ${card.rank} (${rule.title})`,
      now,
    );
  }

  if (isFourthKing) {
    next = sayMc(
      next,
      `大爆炸！${drawer?.name ?? '玩家'} 抽中第 4 張 K！國王杯一飲而盡啦！`,
      'celebrate',
      now,
    );
  } else {
    const prefix = auto ? `${drawer?.name ?? '玩家'} 超時由系統代抽！` : `${drawer?.name ?? '玩家'} 抽中 `;
    next = sayMc(
      next,
      `${prefix}${card.suit}${card.rank}：${rule.title}！${rule.desc} 下一位準備：${nextPlayer?.name ?? ''}！`,
      isKing ? 'warning' : 'hype',
      now,
    );
  }
  return next;
}

export function reduceKingsCup(
  state: RoomState,
  game: KingsCupGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'DRAW_CARD') {
    if (game.finished) return state;
    if (game.currentTurnPlayerId && game.currentTurnPlayerId !== playerId) {
      return state;
    }
    return drawNextKingsCard(state, game, now, false);
  }

  if (op === 'ASSIGN_DRINK') {
    const targetId = payload.targetId as string;
    const actor = state.players[playerId];
    let next = recordPlayerDrink(state, targetId, 1, `國王杯由 ${actor?.name ?? '玩家'} 指定`, now);
    next = emitCue(next, 'cheers', now);
    return next;
  }

  if (op === 'RESHUFFLE') {
    return initKingsCup(state, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'kingscup',
      `總共抽咗 ${game.drawnCount} 張牌（開出 ${game.kingsDrawn} 張 K）！`,
      game.kingHolders.map((n) => ({ label: `👑 ${n}`, deltaText: '抽中 K', tone: 'gold' as const })),
      now,
    );
  }

  return state;
}

export function tickKingsCup(state: RoomState, game: KingsCupGameState, now: number): RoomState {
  if (!game.finished && game.turnDeadline && now >= game.turnDeadline) {
    return drawNextKingsCard(state, game, now, true);
  }
  return state;
}

/* ==================== 3. BOMB ==================== */

function getBombDurationMs(preset: BombGameState['speedPreset']): number {
  if (preset === 'fast') return 14000 + Math.floor(Math.random() * 14000);
  if (preset === 'long') return 28000 + Math.floor(Math.random() * 24000);
  return 18000 + Math.floor(Math.random() * 18000);
}

export function initBomb(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const holderId = pids[0] ?? null;
  const topic = pickRandom(BOMB_TOPICS);
  const game: BombGameState = {
    gameId: 'bomb',
    round: 1,
    topic,
    holderId,
    status: 'READY',
    speedPreset: 'normal',
    startedAt: null,
    explodeAt: null,
    lastExplodedName: null,
    passCount: 0,
  };
  let next: RoomState = { ...state, activeGame: game };
  next = sayMc(
    next,
    `定時炸彈準備！題目係：「${topic}」。${holderId ? state.players[holderId]?.name : '大家'} 準備喺手機點火！`,
    'suspense',
    now,
  );
  return next;
}

export function reduceBomb(
  state: RoomState,
  game: BombGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const pids = getSortedPlayerIds(state);

  if (op === 'SET_SPEED') {
    const preset = (payload.preset as BombGameState['speedPreset']) || 'normal';
    return { ...state, activeGame: { ...game, speedPreset: preset } };
  }

  if (op === 'NEW_TOPIC') {
    const topic = pickRandom(BOMB_TOPICS.filter((t) => t !== game.topic));
    const nextGame: BombGameState = { ...game, topic };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = sayMc(next, `換新題目：「${topic}」！準備好就撳開始引爆倒數！`, 'calm', now);
    return next;
  }

  if (op === 'START_BOMB') {
    const dur = getBombDurationMs(game.speedPreset);
    const startHolder = game.holderId ?? pids[0] ?? null;
    const nextGame: BombGameState = {
      ...game,
      status: 'TICKING',
      holderId: startHolder,
      startedAt: now,
      explodeAt: now + dur,
      passCount: 0,
      lastExplodedName: null,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'urgent', now);
    next = sayMc(
      next,
      `炸彈倒數開始！題目係「${game.topic}」！快啲答完傳俾下一個！`,
      'warning',
      now,
    );
    return next;
  }

  if (op === 'PASS_BOMB') {
    if (game.status !== 'TICKING' || pids.length === 0) return state;
    const curIdx = game.holderId ? pids.indexOf(game.holderId) : 0;
    const targetId =
      typeof payload.targetId === 'string' && state.players[payload.targetId]
        ? payload.targetId
        : pids[(curIdx + 1) % pids.length];
    const nextHolder = state.players[targetId];
    const nextGame: BombGameState = {
      ...game,
      holderId: targetId,
      passCount: game.passCount + 1,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    if (nextHolder) {
      next = pushLog(next, `💣 炸彈傳到 ${nextHolder.name} 手上（第 ${nextGame.passCount} 傳）`, 'game', now);
    }
    return next;
  }

  if (op === 'NEXT_ROUND') {
    const topic = pickRandom(BOMB_TOPICS.filter((t) => t !== game.topic));
    const nextHolder = pids.length > 0 ? pids[game.round % pids.length] : null;
    const nextGame: BombGameState = {
      ...game,
      round: game.round + 1,
      topic,
      holderId: nextHolder,
      status: 'READY',
      startedAt: null,
      explodeAt: null,
      passCount: 0,
      lastExplodedName: null,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = sayMc(next, `第 ${nextGame.round} 局新題目：「${topic}」，準備隨時開波！`, 'hype', now);
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'bomb',
      `炸彈快答玩足 ${game.round} 局，手速同反應大考驗完成！`,
      [],
      now,
    );
  }

  void playerId;
  return state;
}

export function tickBomb(state: RoomState, game: BombGameState, now: number): RoomState {
  if (game.status === 'TICKING' && game.explodeAt && now >= game.explodeAt) {
    const victimId = game.holderId;
    const victim = victimId ? state.players[victimId] : null;
    const nextGame: BombGameState = {
      ...game,
      status: 'EXPLODED',
      lastExplodedName: victim?.name ?? '無人認頭',
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'explosion', now);
    if (victimId) {
      next = recordPlayerDrink(next, victimId, 1, `定時炸彈手執引爆（${game.topic}）`, now);
      if (victim?.teamId) {
        next = awardTeamChips(next, victim.teamId, -1, '炸彈爆炸扣分', now);
      }
    }
    next = sayMc(
      next,
      `BOOM！炸彈喺 ${victim?.name ?? '手上'} 爆開咗！傳咗 ${game.passCount} 手都走唔甩，即刻飲 1 杯！`,
      'warning',
      now,
    );
    return next;
  }
  return state;
}

/* ==================== 4. NEVER HAVE I EVER ==================== */

export function initNhie(state: RoomState, now: number): RoomState {
  const first = pickRandom(NHIE_PROMPTS);
  const game: NhieGameState = {
    gameId: 'nhie',
    round: 1,
    prompt: first.text,
    category: first.category,
    customQueue: [],
    phase: 'VOTING',
    phaseDeadline: now + 15000,
    responses: {},
    history: [],
  };
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(next, `真心話第 1 題：「${first.text}」！大家喺手機揀做過定冇做過！`, 'hype', now);
  return next;
}

function revealNhieRound(state: RoomState, game: NhieGameState, now: number): RoomState {
  const drinkers: string[] = [];
  let next: RoomState = state;
  for (const [pid, choice] of Object.entries(game.responses)) {
    if (choice === 'did' && state.players[pid]) {
      drinkers.push(state.players[pid].name);
      next = recordPlayerDrink(next, pid, 1, `真心話自爆：${game.prompt}`, now);
    }
  }
  const nextGame: NhieGameState = {
    ...game,
    phase: 'REVEAL',
    phaseDeadline: now + 10000,
    history: [{ round: game.round, prompt: game.prompt, drinkers }, ...game.history].slice(0, 12),
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, drinkers.length > 0 ? 'cheers' : 'tick', now);
  if (drinkers.length === 0) {
    next = sayMc(next, '嘩，竟然全場都話冇做過！係咪個個扮純情先？準備下一題！', 'calm', now);
  } else {
    next = sayMc(
      next,
      `揭曉！做過嘅有：${drinkers.join('、')}！乖乖哋飲 1 杯啦！`,
      'celebrate',
      now,
    );
  }
  return next;
}

function advanceNhieRound(state: RoomState, game: NhieGameState, now: number): RoomState {
  let promptText = '';
  let category = '匿名投稿';
  let nextQueue = [...game.customQueue];
  if (nextQueue.length > 0) {
    promptText = nextQueue.shift()!;
  } else {
    const picked = pickRandom(NHIE_PROMPTS.filter((p) => p.text !== game.prompt));
    promptText = picked.text;
    category = picked.category;
  }
  const nextGame: NhieGameState = {
    ...game,
    round: game.round + 1,
    prompt: promptText,
    category,
    customQueue: nextQueue,
    phase: 'VOTING',
    phaseDeadline: now + 15000,
    responses: {},
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'card', now);
  next = sayMc(next, `第 ${nextGame.round} 題：「${promptText}」！15 秒秘密作答！`, 'hype', now);
  return next;
}

export function reduceNhie(
  state: RoomState,
  game: NhieGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'RESPOND') {
    if (game.phase !== 'VOTING') return state;
    const choice = (payload.choice as 'did' | 'never') || 'never';
    const nextGame: NhieGameState = {
      ...game,
      responses: { ...game.responses, [playerId]: choice },
    };
    const next: RoomState = { ...state, activeGame: nextGame };
    const totalPlayers = Object.keys(state.players).length;
    if (totalPlayers > 0 && Object.keys(nextGame.responses).length >= totalPlayers) {
      return revealNhieRound(next, nextGame, now);
    }
    return next;
  }

  if (op === 'ADD_CUSTOM') {
    const raw = String(payload.text ?? '').trim().slice(0, 60);
    if (!raw) return state;
    const formatted = raw.startsWith('我從來') ? raw : `我從來冇試過 ${raw}`;
    const nextGame: NhieGameState = {
      ...game,
      customQueue: [...game.customQueue, formatted],
    };
    return pushLog({ ...state, activeGame: nextGame }, '📝 收到 1 條匿名真心話投稿！', 'game', now);
  }

  if (op === 'NEXT_PROMPT') {
    if (game.phase === 'VOTING') {
      return revealNhieRound(state, game, now);
    }
    return advanceNhieRound(state, game, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'nhie',
      `真心話酒局玩咗 ${game.round} 條秘密問題，秘密揭曉完畢！`,
      [],
      now,
    );
  }

  return state;
}

export function tickNhie(state: RoomState, game: NhieGameState, now: number): RoomState {
  if (now >= game.phaseDeadline) {
    if (game.phase === 'VOTING') {
      return revealNhieRound(state, game, now);
    }
    return advanceNhieRound(state, game, now);
  }
  return state;
}

/* ==================== 5. RIDE THE BUS ==================== */

export function initRideTheBus(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const riderId = pids[0] ?? null;
  const game: RideTheBusGameState = {
    gameId: 'card_ridethebus',
    deck: createShuffledDeck(),
    riderId,
    stage: 1,
    cards: [],
    stageDeadline: riderId ? now + 20000 : null,
    status: 'GUESSING',
    lastResultText: null,
    multiplier: 1,
  };
  const rider = riderId ? state.players[riderId] : null;
  let next: RoomState = { ...state, activeGame: game };
  next = sayMc(
    next,
    `地獄搭巴士開車！第一位乘客係 ${rider?.name ?? '玩家'}！第一關：估下張牌係紅色定黑色！`,
    'suspense',
    now,
  );
  return next;
}

function evaluateBusGuess(
  game: RideTheBusGameState,
  card: PlayingCardData,
  guess: string,
): boolean {
  if (game.stage === 1) {
    return (guess === 'red' && card.color === 'red') || (guess === 'black' && card.color === 'black');
  }
  if (game.stage === 2) {
    const first = game.cards[0];
    if (!first) return false;
    if (guess === 'higher') return card.value > first.value;
    if (guess === 'lower') return card.value < first.value;
    return false;
  }
  if (game.stage === 3) {
    const a = game.cards[0]?.value ?? 0;
    const b = game.cards[1]?.value ?? 0;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (guess === 'inside') return card.value > lo && card.value < hi;
    if (guess === 'outside') return card.value < lo || card.value > hi;
    return false;
  }
  return card.suit === guess;
}

function handleBusGuess(
  state: RoomState,
  game: RideTheBusGameState,
  guess: string,
  now: number,
  auto = false,
): RoomState {
  if (game.status !== 'GUESSING') return state;
  const deck = game.deck.length > 0 ? game.deck : createShuffledDeck();
  const [card, ...rest] = deck;
  const riderId = game.riderId;
  const rider = riderId ? state.players[riderId] : null;
  const correct = evaluateBusGuess(game, card, guess);
  const nextCards = [...game.cards, card];

  if (!correct) {
    const penaltyCups = game.stage;
    const nextGame: RideTheBusGameState = {
      ...game,
      deck: rest,
      cards: nextCards,
      status: 'BUSTED',
      stageDeadline: now + 7000,
      lastResultText: `開出 ${card.suit}${card.rank}！${auto ? '超時' : ''}估錯第 ${game.stage} 關，落車罰飲 ${penaltyCups} 啖／杯！`,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'explosion', now);
    if (riderId) {
      next = recordPlayerDrink(next, riderId, penaltyCups, `搭巴士第 ${game.stage} 關炒車`, now);
    }
    next = sayMc(
      next,
      `炒車啦！開出 ${card.suit}${card.rank}！${rider?.name ?? '乘客'} 喺第 ${game.stage} 關落車罰飲！`,
      'warning',
      now,
    );
    return next;
  }

  if (game.stage === 4) {
    const nextGame: RideTheBusGameState = {
      ...game,
      deck: rest,
      cards: nextCards,
      status: 'VICTORY',
      stageDeadline: now + 8000,
      lastResultText: `神級通關！開出 ${card.suit}${card.rank}！${rider?.name ?? '乘客'} 過晒 4 關幫全隊贏 +5 籌碼！`,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'fanfare', now);
    if (rider?.teamId) {
      next = awardTeamChips(next, rider.teamId, 5, `${rider.name} 搭巴士連過 4 關！`, now, riderId ?? undefined);
    }
    next = sayMc(
      next,
      `神乎其技！${rider?.name ?? '乘客'} 連過四關順利落車，幫團隊爆賺 5 個籌碼！`,
      'celebrate',
      now,
    );
    return next;
  }

  const nextStage = (game.stage + 1) as 2 | 3 | 4;
  const stagePrompts: Record<2 | 3 | 4, string> = {
    2: '第二關：估下張牌比頭先大定細！',
    3: '第三關：估下張牌喺頭兩張之間定之外！',
    4: '終極第四關：估最後一張牌嘅花色（♠♥♣♦）！',
  };
  const nextGame: RideTheBusGameState = {
    ...game,
    deck: rest,
    stage: nextStage,
    cards: nextCards,
    stageDeadline: now + 20000,
    multiplier: nextStage,
    lastResultText: `過關！開出 ${card.suit}${card.rank}，進入第 ${nextStage} 關！`,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'card', now);
  next = sayMc(next, `估中咗 ${card.suit}${card.rank}！${stagePrompts[nextStage]}`, 'hype', now);
  return next;
}

function rotateNextBusRider(state: RoomState, game: RideTheBusGameState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const curIdx = game.riderId ? pids.indexOf(game.riderId) : 0;
  const nextRiderId = pids.length > 0 ? pids[(curIdx + 1) % pids.length] : null;
  const nextRider = nextRiderId ? state.players[nextRiderId] : null;
  const nextGame: RideTheBusGameState = {
    gameId: 'card_ridethebus',
    deck: game.deck.length >= 10 ? game.deck : createShuffledDeck(),
    riderId: nextRiderId,
    stage: 1,
    cards: [],
    stageDeadline: nextRiderId ? now + 20000 : null,
    status: 'GUESSING',
    lastResultText: null,
    multiplier: 1,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = sayMc(
    next,
    `下一位上車乘客：${nextRider?.name ?? '玩家'}！第一關估紅定黑！`,
    'hype',
    now,
  );
  return next;
}

export function reduceRideTheBus(
  state: RoomState,
  game: RideTheBusGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'GUESS') {
    if (game.riderId && game.riderId !== playerId) return state;
    const guess = String(payload.guess || 'red');
    return handleBusGuess(state, game, guess, now, false);
  }
  if (op === 'NEXT_RIDER') {
    return rotateNextBusRider(state, game, now);
  }
  if (op === 'FINISH') {
    return finishGameToSummary(state, 'card_ridethebus', '搭巴士挑戰賽圓滿落幕！', [], now);
  }
  return state;
}

export function tickRideTheBus(state: RoomState, game: RideTheBusGameState, now: number): RoomState {
  if (!game.stageDeadline || now < game.stageDeadline) return state;
  if (game.status === 'GUESSING') {
    const defaultGuesses: Record<1 | 2 | 3 | 4, string> = {
      1: 'red',
      2: 'higher',
      3: 'inside',
      4: '♠',
    };
    return handleBusGuess(state, game, defaultGuesses[game.stage], now, true);
  }
  return rotateNextBusRider(state, game, now);
}
