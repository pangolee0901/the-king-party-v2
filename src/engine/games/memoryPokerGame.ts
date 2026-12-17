import { createShuffledDeck } from '../../data/gameContent';
import type {
  DpMemoryPokerGameState,
  MemoryPokerHandEval,
  MemoryPokerRoundResult,
  PlayingCardData,
  RoomState,
} from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  getSortedPlayerIds,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

/* ==================== EXACT 5-CARD POKER EVALUATOR ==================== */

function pokerRankValue(card: PlayingCardData): number {
  return card.value === 1 ? 14 : card.value; // Ace high = 14
}

export function evaluateFiveCardHand(cards: PlayingCardData[]): MemoryPokerHandEval {
  const sorted = [...cards].sort((a, b) => pokerRankValue(b) - pokerRankValue(a));
  const vals = sorted.map(pokerRankValue);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  // Check straight (including A-2-3-4-5 wheel straight)
  const uniqueVals = Array.from(new Set(vals));
  let straightHigh = 0;
  if (uniqueVals.length === 5) {
    if (uniqueVals[0] - uniqueVals[4] === 4) {
      straightHigh = uniqueVals[0];
    } else if (
      uniqueVals[0] === 14 &&
      uniqueVals[1] === 5 &&
      uniqueVals[2] === 4 &&
      uniqueVals[3] === 3 &&
      uniqueVals[4] === 2
    ) {
      straightHigh = 5;
    }
  }
  const isStraight = straightHigh > 0;

  // Group frequencies
  const countsMap = new Map<number, number>();
  for (const v of vals) {
    countsMap.set(v, (countsMap.get(v) ?? 0) + 1);
  }
  const groups = Array.from(countsMap.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1]; // higher count first
    return b[0] - a[0]; // higher rank first
  });

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return { category: 9, name: '👑 同花大順 Royal Flush', tiebreakers: [14], bestFive: sorted };
    }
    return { category: 8, name: '🔥 同花順 Straight Flush', tiebreakers: [straightHigh], bestFive: sorted };
  }

  if (groups[0][1] === 4) {
    return {
      category: 7,
      name: '💎 鐵支 Four of a Kind',
      tiebreakers: [groups[0][0], groups[1][0]],
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      category: 6,
      name: '🏠 葫蘆 Full House',
      tiebreakers: [groups[0][0], groups[1][0]],
      bestFive: sorted,
    };
  }

  if (isFlush) {
    return {
      category: 5,
      name: '♠️ 同花 Flush',
      tiebreakers: vals,
      bestFive: sorted,
    };
  }

  if (isStraight) {
    return {
      category: 4,
      name: '📈 順子 Straight',
      tiebreakers: [straightHigh],
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 3,
      name: '🎯 三條 Three of a Kind',
      tiebreakers: [groups[0][0], ...kickers],
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      category: 2,
      name: '✌️ 兩對 Two Pair',
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 1,
      name: '🃏 一對 One Pair',
      tiebreakers: [groups[0][0], ...kickers],
      bestFive: sorted,
    };
  }

  return {
    category: 0,
    name: '高牌 High Card',
    tiebreakers: vals,
    bestFive: sorted,
  };
}

export function compareMemoryHands(a: MemoryPokerHandEval, b: MemoryPokerHandEval): number {
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const av = a.tiebreakers[i] ?? 0;
    const bv = b.tiebreakers[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0; // Exact tie (suits do NOT break ties per official Devil's Plan 3 rules)
}

/* ==================== MEMORY POKER ENGINE ==================== */

function dealMemoryRound(
  round: number,
  targetWins: number,
  memorizeSec: 15 | 20 | 30,
  roundWins: Record<string, number>,
  now: number,
): DpMemoryPokerGameState {
  const deck = createShuffledDeck();
  const gridCards = deck.slice(0, 16);
  const communityCards = deck.slice(16, 19);
  return {
    gameId: 'dp_memory_poker',
    round,
    targetWins,
    memorizeSec,
    phase: 'MEMORIZE',
    phaseDeadline: now + memorizeSec * 1000,
    gridCards,
    communityCards,
    picks: {},
    roundWins,
    lastRoundResults: [],
    lastRoundHeadline: null,
    championId: null,
  };
}

export function initDpMemoryPoker(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const roundWins: Record<string, number> = {};
  pids.forEach((pid) => {
    roundWins[pid] = 0;
  });
  const game = dealMemoryRound(1, 3, 20, roundWins, now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    '魔鬼的計謀 3・記憶撲克開局！16 張牌亮牌 20 秒，快啲死背每張牌嘅花色同位置！五局三勝制！',
    'suspense',
    now,
  );
  return next;
}

function enterPickingPhase(state: RoomState, game: DpMemoryPokerGameState, now: number): RoomState {
  const commText = game.communityCards.map((c) => `${c.suit}${c.rank}`).join(' ');
  const nextGame: DpMemoryPokerGameState = {
    ...game,
    phase: 'PICKING',
    phaseDeadline: now + 30000,
    picks: {},
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'buzz', now);
  next = sayMc(
    next,
    `時間到，16 張牌全部蓋實！3 張公牌已經翻開：${commText}！30 秒內憑記憶喺手機揀 2 張蓋住嘅牌湊最大牌型！`,
    'hype',
    now,
  );
  return next;
}

function resolveMemoryShowdown(state: RoomState, game: DpMemoryPokerGameState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const results: MemoryPokerRoundResult[] = pids.map((pid) => {
    const p = state.players[pid];
    const pickedIndices = game.picks[pid] ?? null;
    if (!pickedIndices) {
      return {
        playerId: pid,
        playerName: p?.name ?? '玩家',
        pickedIndices: null,
        pickedCards: [],
        hand: null,
        isWinner: false,
      };
    }
    const c1 = game.gridCards[pickedIndices[0]];
    const c2 = game.gridCards[pickedIndices[1]];
    const pickedCards = [c1, c2].filter(Boolean);
    const hand = pickedCards.length === 2 ? evaluateFiveCardHand([...game.communityCards, ...pickedCards]) : null;
    return {
      playerId: pid,
      playerName: p?.name ?? '玩家',
      pickedIndices,
      pickedCards,
      hand,
      isWinner: false,
    };
  });

  // Sort best hand first
  results.sort((a, b) => {
    if (a.hand && !b.hand) return -1;
    if (!a.hand && b.hand) return 1;
    if (!a.hand && !b.hand) return 0;
    return compareMemoryHands(b.hand!, a.hand!);
  });

  const validResults = results.filter((r) => r.hand !== null);
  let topWinners: MemoryPokerRoundResult[] = [];
  if (validResults.length > 0) {
    const bestHand = validResults[0].hand!;
    topWinners = validResults.filter((r) => compareMemoryHands(r.hand!, bestHand) === 0);
  }

  const isExactTie = topWinners.length > 1;
  const nextRoundWins: Record<string, number> = { ...game.roundWins };
  let next: RoomState = state;
  let headline = '今局冇人成功交牌，準備重發下一副！';
  let championId: string | null = null;

  if (validResults.length === 0) {
    headline = '今局全場超時未揀牌！重發一副再戰！';
  } else if (isExactTie) {
    const tieNames = topWinners.map((w) => w.playerName).join('、');
    headline = `🤝 ${tieNames} 牌型同點數完全一樣（${topWinners[0].hand!.name}）！按官方規則平手唔計分，重發一副！`;
  } else {
    const winner = topWinners[0];
    winner.isWinner = true;
    nextRoundWins[winner.playerId] = (nextRoundWins[winner.playerId] ?? 0) + 1;
    const winsNow = nextRoundWins[winner.playerId];
    const winnerPlayer = state.players[winner.playerId];
    if (winnerPlayer?.teamId) {
      next = awardTeamChips(
        next,
        winnerPlayer.teamId,
        2,
        `記憶撲克第 ${game.round} 局勝出（${winner.hand!.name}）`,
        now,
        winner.playerId,
      );
    }

    // Weakest player drinks 1 cup when >= 2 players participated
    const loser = results[results.length - 1];
    if (results.length >= 2 && loser && loser.playerId !== winner.playerId) {
      next = recordPlayerDrink(
        next,
        loser.playerId,
        1,
        loser.hand ? `記憶撲克包尾（${loser.hand.name}）` : '記憶撲克超時未揀牌',
        now,
      );
    }

    if (winsNow >= game.targetWins) {
      championId = winner.playerId;
      if (winnerPlayer?.teamId) {
        next = awardTeamChips(
          next,
          winnerPlayer.teamId,
          6,
          `🏆 記憶撲克五局三勝總冠軍（${winner.playerName}）`,
          now,
          winner.playerId,
        );
      }
      headline = `👑 ${winner.playerName} 以「${winner.hand!.name}」率先拎夠 ${game.targetWins} 勝奪得記憶撲克總冠軍！團隊額外暴贏 +6 籌碼！`;
    } else {
      headline = `🏆 ${winner.playerName} 以「${winner.hand!.name}」贏出第 ${game.round} 局（累計 ${winsNow}/${game.targetWins} 勝）！`;
    }
  }

  const nextGame: DpMemoryPokerGameState = {
    ...game,
    phase: championId ? 'MATCH_OVER' : 'SHOWDOWN',
    phaseDeadline: null,
    roundWins: nextRoundWins,
    lastRoundResults: results,
    lastRoundHeadline: headline,
    championId,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, championId ? 'fanfare' : isExactTie ? 'gavel' : 'cheers', now);
  next = sayMc(next, headline, championId ? 'celebrate' : 'hype', now);
  return next;
}

export function reduceDpMemoryPoker(
  state: RoomState,
  game: DpMemoryPokerGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_MEMORIZE_SEC' && game.phase !== 'PICKING') {
    const raw = Number(payload.sec || 20);
    const sec: 15 | 20 | 30 = raw === 15 ? 15 : raw === 30 ? 30 : 20;
    const nextGame: DpMemoryPokerGameState = {
      ...game,
      memorizeSec: sec,
      phaseDeadline: game.phase === 'MEMORIZE' ? now + sec * 1000 : game.phaseDeadline,
    };
    return sayMc({ ...state, activeGame: nextGame }, `記牌時間已改為 ${sec} 秒！`, 'calm', now);
  }

  if (op === 'SKIP_MEMORIZE' && game.phase === 'MEMORIZE') {
    return enterPickingPhase(state, game, now);
  }

  if (op === 'SUBMIT_PICKS' && game.phase === 'PICKING') {
    if (!state.players[playerId]) return state;
    const i1 = Number(payload.first);
    const i2 = Number(payload.second);
    if (
      !Number.isInteger(i1) ||
      !Number.isInteger(i2) ||
      i1 < 0 ||
      i1 > 15 ||
      i2 < 0 ||
      i2 > 15 ||
      i1 === i2
    ) {
      return state;
    }
    const nextPicks: Record<string, [number, number]> = {
      ...game.picks,
      [playerId]: [i1, i2],
    };
    const nextGame: DpMemoryPokerGameState = {
      ...game,
      picks: nextPicks,
    };
    const next: RoomState = emitCue({ ...state, activeGame: nextGame }, 'card', now);

    const pids = getSortedPlayerIds(state);
    if (pids.length > 0 && pids.every((pid) => Boolean(nextPicks[pid]))) {
      return resolveMemoryShowdown(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_SHOWDOWN' && game.phase === 'PICKING') {
    return resolveMemoryShowdown(state, game, now);
  }

  if (op === 'NEXT_ROUND' && (game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER')) {
    const resetWins = game.phase === 'MATCH_OVER';
    const baseWins: Record<string, number> = {};
    getSortedPlayerIds(state).forEach((pid) => {
      baseWins[pid] = resetWins ? 0 : (game.roundWins[pid] ?? 0);
    });
    const nextRound = resetWins ? 1 : game.round + 1;
    const nextGame = dealMemoryRound(nextRound, game.targetWins, game.memorizeSec, baseWins, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'card', now);
    next = sayMc(
      next,
      `記憶撲克第 ${nextRound} 局！全新 16 張牌亮牌 ${game.memorizeSec} 秒，即刻死背！`,
      'suspense',
      now,
    );
    return next;
  }

  if (op === 'FINISH') {
    const champ = game.championId ? state.players[game.championId] : null;
    return finishGameToSummary(
      state,
      'dp_memory_poker',
      champ
        ? `記憶撲克總冠軍：${champ.avatar} ${champ.name}！`
        : `記憶撲克完成 ${game.round} 局燒腦對決！`,
      [],
      now,
    );
  }

  return state;
}

export function tickDpMemoryPoker(state: RoomState, game: DpMemoryPokerGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;

  if (game.phase === 'MEMORIZE') {
    return enterPickingPhase(state, game, now);
  }

  if (game.phase === 'PICKING') {
    return resolveMemoryShowdown(state, game, now);
  }

  return state;
}
