import { MESCLA_PALETTE, pickRandom } from '../../data/gameContent';
import { makeId } from '../../lib/sync';
import type {
  MesclaBoardGameState,
  MesclaMode,
  MesclaPlayerMeta,
  MesclaSlotState,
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

const HALVES: ('top' | 'bottom')[] = ['top', 'bottom'];

function assignPlayerMeta(state: RoomState): Record<string, MesclaPlayerMeta> {
  const pids = getSortedPlayerIds(state);
  const meta: Record<string, MesclaPlayerMeta> = {};
  pids.forEach((pid, idx) => {
    const pal = MESCLA_PALETTE[idx % MESCLA_PALETTE.length];
    meta[pid] = { colorHex: pal.hex, colorName: pal.name, icon: pal.icon };
  });
  return meta;
}

function getBoardPhoneIds(state: RoomState): string[] {
  const pids = getSortedPlayerIds(state);
  if (pids.length >= 2) return pids;
  if (pids.length === 1) return [pids[0], 'tv_board'];
  return ['tv_board_1', 'tv_board_2'];
}

function createEmptyBoards(phoneIds: string[]): MesclaBoardGameState['boards'] {
  const boards: MesclaBoardGameState['boards'] = {};
  for (const id of phoneIds) {
    boards[id] = { top: null, bottom: null };
  }
  return boards;
}

function getOwnerIds(state: RoomState, meta: Record<string, MesclaPlayerMeta>): string[] {
  const pids = Object.keys(meta);
  if (pids.length > 0) return pids;
  const fallback = getSortedPlayerIds(state);
  return fallback.length > 0 ? fallback : ['tv_board_1', 'tv_board_2'];
}

function getOwnerVisual(ownerId: string, meta: Record<string, MesclaPlayerMeta>): MesclaPlayerMeta {
  if (meta[ownerId]) return meta[ownerId];
  const pal = ownerId === 'tv_board_2' ? MESCLA_PALETTE[1] : MESCLA_PALETTE[0];
  return { colorHex: pal.hex, colorName: pal.name, icon: pal.icon };
}

function spawnRushTargets(
  state: RoomState,
  game: MesclaBoardGameState,
  now: number,
): MesclaBoardGameState['boards'] {
  const phoneIds = Object.keys(game.boards);
  const owners = getOwnerIds(state, game.playerMeta);
  const nextBoards: MesclaBoardGameState['boards'] = {};

  // Clone and clear expired tiles
  let activeCount = 0;
  for (const pid of phoneIds) {
    const b = game.boards[pid];
    const top = b?.top && b.top.expiresAt > now ? b.top : null;
    const bottom = b?.bottom && b.bottom.expiresAt > now ? b.bottom : null;
    if (top) activeCount++;
    if (bottom) activeCount++;
    nextBoards[pid] = { top, bottom };
  }

  // Pace accelerates as round progresses (3800ms -> 1850ms)
  const totalMs = game.durationSec * 1000;
  const remainMs = game.phaseDeadline ? Math.max(0, game.phaseDeadline - now) : totalMs;
  const progress = Math.max(0, Math.min(1, 1 - remainMs / totalMs));
  const lifetimeMs = Math.round(3800 - progress * 1950);
  const desiredCount = Math.min(phoneIds.length * 2, Math.max(2, Math.round(phoneIds.length * (0.75 + progress * 0.45))));

  const freeSlots: { phoneId: string; half: 'top' | 'bottom' }[] = [];
  for (const pid of phoneIds) {
    if (!nextBoards[pid].top) freeSlots.push({ phoneId: pid, half: 'top' });
    if (!nextBoards[pid].bottom) freeSlots.push({ phoneId: pid, half: 'bottom' });
  }

  while (activeCount < desiredCount && freeSlots.length > 0) {
    const pickIdx = Math.floor(Math.random() * freeSlots.length);
    const slot = freeSlots.splice(pickIdx, 1)[0];
    const ownerId = pickRandom(owners);
    const vis = getOwnerVisual(ownerId, game.playerMeta);
    const tile: MesclaSlotState = {
      tileId: makeId('mt'),
      ownerId,
      colorHex: vis.colorHex,
      icon: vis.icon,
      kind: 'tap',
      spawnedAt: now,
      expiresAt: now + lifetimeMs,
    };
    nextBoards[slot.phoneId][slot.half] = tile;
    activeCount++;
  }

  return nextBoards;
}

function spawnHoldTargets(
  state: RoomState,
  game: MesclaBoardGameState,
  now: number,
): { boards: MesclaBoardGameState['boards']; expiredCount: number } {
  const phoneIds = Object.keys(game.boards);
  const owners = getOwnerIds(state, game.playerMeta);
  const nextBoards: MesclaBoardGameState['boards'] = {};
  let expiredCount = 0;
  let activeCount = 0;

  for (const pid of phoneIds) {
    const b = game.boards[pid];
    let top = b?.top ?? null;
    let bottom = b?.bottom ?? null;
    if (top && top.expiresAt <= now) {
      top = null;
      expiredCount++;
    }
    if (bottom && bottom.expiresAt <= now) {
      bottom = null;
      expiredCount++;
    }
    if (top) activeCount++;
    if (bottom) activeCount++;
    nextBoards[pid] = { top, bottom };
  }

  // Co-op escalates: starts at 1 hold target, grows to 2-3 simultaneous targets across phones!
  const desiredCount = Math.min(
    Math.max(1, phoneIds.length),
    game.coopScore >= 10 ? 3 : game.coopScore >= 4 ? 2 : 1,
  );
  const freeSlots: { phoneId: string; half: 'top' | 'bottom' }[] = [];
  for (const pid of phoneIds) {
    if (!nextBoards[pid].top) freeSlots.push({ phoneId: pid, half: 'top' });
    if (!nextBoards[pid].bottom) freeSlots.push({ phoneId: pid, half: 'bottom' });
  }

  while (activeCount < desiredCount && freeSlots.length > 0) {
    const pickIdx = Math.floor(Math.random() * freeSlots.length);
    const slot = freeSlots.splice(pickIdx, 1)[0];
    const ownerId = pickRandom(owners);
    const vis = getOwnerVisual(ownerId, game.playerMeta);
    nextBoards[slot.phoneId][slot.half] = {
      tileId: makeId('mh'),
      ownerId,
      colorHex: vis.colorHex,
      icon: vis.icon,
      kind: 'hold',
      spawnedAt: now,
      expiresAt: now + 6500,
      holdMs: 1350,
    };
    activeCount++;
  }

  return { boards: nextBoards, expiredCount };
}

function buildEchoStep(phoneIds: string[]): { phoneId: string; half: 'top' | 'bottom'; noteIdx: number } {
  return {
    phoneId: pickRandom(phoneIds),
    half: pickRandom(HALVES),
    noteIdx: Math.floor(Math.random() * 6),
  };
}

function renderEchoShowBoard(
  phoneIds: string[],
  turnPlayerId: string,
  meta: Record<string, MesclaPlayerMeta>,
  step: { phoneId: string; half: 'top' | 'bottom'; noteIdx: number } | null,
  now: number,
  stepDurationMs: number,
): MesclaBoardGameState['boards'] {
  const boards = createEmptyBoards(phoneIds);
  if (step && boards[step.phoneId]) {
    const vis = getOwnerVisual(turnPlayerId, meta);
    boards[step.phoneId][step.half] = {
      tileId: makeId('me'),
      ownerId: turnPlayerId,
      colorHex: vis.colorHex,
      icon: vis.icon,
      kind: 'echo_flash',
      spawnedAt: now,
      expiresAt: now + stepDurationMs,
      noteIdx: step.noteIdx,
    };
  }
  return boards;
}

function pickDuelPair(owners: string[]): [string, string] {
  if (owners.length >= 2) {
    const a = pickRandom(owners);
    const others = owners.filter((id) => id !== a);
    const b = pickRandom(others);
    return [a, b];
  }
  return [owners[0] ?? 'tv_board_1', 'tv_board_2'];
}

function buildSetupState(state: RoomState, mode: MesclaMode, durationSec: 45 | 60 | 90): MesclaBoardGameState {
  const playerMeta = assignPlayerMeta(state);
  const phoneIds = getBoardPhoneIds(state);
  const scores: Record<string, number> = {};
  Object.keys(playerMeta).forEach((pid) => {
    scores[pid] = 0;
  });

  return {
    gameId: 'mescla_board',
    mode,
    durationSec,
    phase: 'SETUP',
    phaseDeadline: null,
    countdownEndAt: null,
    playerMeta,
    boards: createEmptyBoards(phoneIds),
    scores,
    coopScore: 0,
    coopLives: 3,
    echoTurnPlayerId: null,
    echoPhase: 'SHOWING',
    echoSeq: [],
    echoShowIdx: 0,
    echoInputIdx: 0,
    echoNextStepAt: null,
    echoAliveIds: Object.keys(playerMeta),
    duelPair: null,
    duelState: 'WAIT',
    duelNextAt: null,
    duelRoundMsg: null,
    lastEventText: null,
    headline: null,
  };
}

export function initMesclaBoard(state: RoomState, now: number): RoomState {
  const game = buildSetupState(state, 'rush', 60);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  return sayMc(
    next,
    '桌面合體大棋盤 MESCLA 開波！每人記實手機專屬顏色同圖案，然後將全場所有手機平放散開喺張枱面，準備 3 2 1 跨枱狂拍！',
    'welcome',
    now,
  );
}

function startActiveMatch(state: RoomState, game: MesclaBoardGameState, now: number): RoomState {
  const playerMeta = assignPlayerMeta(state);
  const phoneIds = getBoardPhoneIds(state);
  const owners = getOwnerIds(state, playerMeta);
  const scores: Record<string, number> = {};
  owners.forEach((id) => {
    scores[id] = 0;
  });

  let nextGame: MesclaBoardGameState = {
    ...game,
    phase: 'PLAYING',
    countdownEndAt: null,
    playerMeta,
    scores,
    coopScore: 0,
    coopLives: 3,
    boards: createEmptyBoards(phoneIds),
    lastEventText: '🔥 開戰！',
    headline: null,
  };

  if (game.mode === 'rush') {
    nextGame.phaseDeadline = now + game.durationSec * 1000;
    nextGame.boards = spawnRushTargets(state, nextGame, now);
  } else if (game.mode === 'hold') {
    nextGame.phaseDeadline = now + game.durationSec * 1000;
    const spawned = spawnHoldTargets(state, nextGame, now);
    nextGame.boards = spawned.boards;
  } else if (game.mode === 'echo') {
    const firstTurn = owners[0];
    const seq = [buildEchoStep(phoneIds), buildEchoStep(phoneIds)];
    nextGame = {
      ...nextGame,
      phaseDeadline: null,
      echoAliveIds: [...owners],
      echoTurnPlayerId: firstTurn,
      echoPhase: 'SHOWING',
      echoSeq: seq,
      echoShowIdx: 0,
      echoInputIdx: 0,
      echoNextStepAt: now + 900,
      boards: renderEchoShowBoard(phoneIds, firstTurn, playerMeta, seq[0], now, 850),
      lastEventText: `🎵 睇實 ${state.players[firstTurn]?.name ?? '玩家'} 嘅顏色點跳！`,
    };
  } else if (game.mode === 'duel') {
    const pair = pickDuelPair(owners);
    const delayMs = 2000 + Math.floor(Math.random() * 2400);
    nextGame = {
      ...nextGame,
      phaseDeadline: null,
      duelPair: pair,
      duelState: 'WAIT',
      duelNextAt: now + delayMs,
      duelRoundMsg: `⚔️ ${state.players[pair[0]]?.name ?? 'P1'} vs ${state.players[pair[1]]?.name ?? 'P2'} — 準備睇燈閃！`,
      lastEventText: '👀 全場靜止等兩隻顏色突襲亮燈…',
    };
  }

  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'buzz', now);
  return sayMc(next, '3、2、1，開拍！', 'hype', now);
}

function settleMescla(state: RoomState, game: MesclaBoardGameState, now: number, customHeadline?: string): RoomState {
  const phoneIds = Object.keys(game.boards);
  let next: RoomState = state;
  let headline = customHeadline ?? '';

  if (game.mode === 'hold') {
    const survived = game.coopLives > 0;
    const chips = Math.min(6, Math.max(2, Math.floor(game.coopScore / 3)));
    if (survived && game.coopScore > 0) {
      next.teams.forEach((t) => {
        next = awardTeamChips(next, t.id, chips, `MESCLA 合作長按攞到 ${game.coopScore} 分`, now);
      });
      headline = `🤝 全場齊心合作攞到 ${game.coopScore} 分！每隊獎勵 +${chips} 籌碼！`;
    } else {
      headline = `💥 合作紅心扣晒！總分 ${game.coopScore} 分，全場一齊乾 1 啖再挑機！`;
    }
  } else {
    const ranked = Object.entries(game.scores)
      .filter(([pid]) => Boolean(next.players[pid]))
      .sort((a, b) => b[1] - a[1]);

    if (ranked.length > 0) {
      const [winId, winScore] = ranked[0];
      const winner = next.players[winId];
      if (winner?.teamId && winScore > 0) {
        next = awardTeamChips(next, winner.teamId, 5, `${winner.name} MESCLA 大棋盤奪冠 (${winScore} 分)`, now, winId);
      }
      if (ranked.length >= 2) {
        const [loseId, loseScore] = ranked[ranked.length - 1];
        const loser = next.players[loseId];
        if (loser && loseId !== winId) {
          next = recordPlayerDrink(next, loseId, 1, `MESCLA 大棋盤包尾 (${loseScore} 分)`, now);
          if (!headline) {
            headline = `🏆 ${winner?.avatar ?? ''} ${winner?.name ?? '冠軍'} 以 ${winScore} 分稱霸全枱贏 +5 籌碼！💀 包尾 ${loser.name}（${loseScore} 分）罰飲 1 杯！`;
          }
        }
      }
      if (!headline) {
        headline = `🏆 ${winner?.name ?? '冠軍'} 以 ${winScore} 分贏出大棋盤挑戰 (+5 籌碼)！`;
      }
    } else if (!headline) {
      headline = '📱 本局大棋盤結束！';
    }
  }

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'SETTLED',
      phaseDeadline: null,
      boards: createEmptyBoards(phoneIds),
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceMesclaBoard(
  state: RoomState,
  game: MesclaBoardGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_MODE') {
    const raw = String(payload.mode || 'rush');
    const mode: MesclaMode = raw === 'hold' || raw === 'echo' || raw === 'duel' ? raw : 'rush';
    const nextGame = buildSetupState(state, mode, game.durationSec);
    return emitCue({ ...state, activeGame: nextGame }, 'tick', now);
  }

  if (op === 'SET_DURATION') {
    const raw = Number(payload.sec || 60);
    const sec: 45 | 60 | 90 = raw === 45 ? 45 : raw === 90 ? 90 : 60;
    return { ...state, activeGame: { ...game, durationSec: sec } };
  }

  if (op === 'START_MATCH' && (game.phase === 'SETUP' || game.phase === 'SETTLED')) {
    const fresh = buildSetupState(state, game.mode, game.durationSec);
    const nextGame: MesclaBoardGameState = {
      ...fresh,
      phase: 'COUNTDOWN',
      countdownEndAt: now + 3000,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    return sayMc(next, '全部手機平放枱面準備！3、2、1！', 'hype', now);
  }

  /* ---- RUSH TAP ---- */
  if (op === 'TAP_TILE' && game.phase === 'PLAYING' && game.mode === 'rush') {
    const phoneId = String(payload.phoneId || playerId);
    const half: 'top' | 'bottom' = payload.half === 'bottom' ? 'bottom' : 'top';
    const tileId = String(payload.tileId || '');
    const board = game.boards[phoneId];
    const slot = board?.[half];
    if (!slot || (tileId && slot.tileId !== tileId)) return state;

    const ownerId = slot.ownerId;
    const nextScores = { ...game.scores, [ownerId]: (game.scores[ownerId] ?? 0) + 1 };
    const clearedBoards = {
      ...game.boards,
      [phoneId]: { ...board, [half]: null },
    };
    const tempGame: MesclaBoardGameState = { ...game, boards: clearedBoards, scores: nextScores };
    const respawnedBoards = spawnRushTargets(state, tempGame, now);
    const ownerName = state.players[ownerId]?.name ?? '玩家';

    return emitCue(
      {
        ...state,
        activeGame: {
          ...tempGame,
          boards: respawnedBoards,
          lastEventText: `${slot.icon} ${ownerName} +1 分！（共 ${nextScores[ownerId]} 分）`,
        },
      },
      'tick',
      now,
    );
  }

  /* ---- HOLD COMPLETE ---- */
  if (op === 'HOLD_COMPLETE' && game.phase === 'PLAYING' && game.mode === 'hold') {
    const phoneId = String(payload.phoneId || playerId);
    const half: 'top' | 'bottom' = payload.half === 'bottom' ? 'bottom' : 'top';
    const tileId = String(payload.tileId || '');
    const board = game.boards[phoneId];
    const slot = board?.[half];
    if (!slot || (tileId && slot.tileId !== tileId)) return state;

    const nextCoop = game.coopScore + 1;
    const clearedBoards = {
      ...game.boards,
      [phoneId]: { ...board, [half]: null },
    };
    const tempGame: MesclaBoardGameState = { ...game, boards: clearedBoards, coopScore: nextCoop };
    const spawned = spawnHoldTargets(state, tempGame, now);

    return emitCue(
      {
        ...state,
        activeGame: {
          ...tempGame,
          boards: spawned.boards,
          lastEventText: `🤝 合作長按成功！團隊總分 ${nextCoop}！`,
        },
      },
      'tick',
      now,
    );
  }

  /* ---- ECHO INPUT TAP ---- */
  if (op === 'ECHO_TAP' && game.phase === 'PLAYING' && game.mode === 'echo' && game.echoPhase === 'INPUT') {
    const phoneId = String(payload.phoneId || playerId);
    const half: 'top' | 'bottom' = payload.half === 'bottom' ? 'bottom' : 'top';
    const expected = game.echoSeq[game.echoInputIdx];
    const turnId = game.echoTurnPlayerId;
    if (!expected || !turnId) return state;

    const phoneIds = Object.keys(game.boards);
    const turnName = state.players[turnId]?.name ?? '玩家';

    if (expected.phoneId === phoneId && expected.half === half) {
      const nextIdx = game.echoInputIdx + 1;
      // Completed full sequence? Grow sequence & pass or continue!
      if (nextIdx >= game.echoSeq.length) {
        const nextScore = Math.max(game.scores[turnId] ?? 0, game.echoSeq.length);
        const nextScores = { ...game.scores, [turnId]: nextScore };
        const alive = game.echoAliveIds.length > 0 ? game.echoAliveIds : [turnId];
        const curPos = alive.indexOf(turnId);
        const nextTurn = alive[(curPos + 1) % alive.length];
        const nextSeq = [...game.echoSeq, buildEchoStep(phoneIds)];
        const stepMs = Math.max(480, 860 - nextSeq.length * 45);

        const nextGame: MesclaBoardGameState = {
          ...game,
          scores: nextScores,
          echoTurnPlayerId: nextTurn,
          echoPhase: 'SHOWING',
          echoSeq: nextSeq,
          echoShowIdx: 0,
          echoInputIdx: 0,
          echoNextStepAt: now + stepMs,
          boards: renderEchoShowBoard(phoneIds, nextTurn, game.playerMeta, nextSeq[0], now, stepMs),
          lastEventText: `✅ ${turnName} 完美記晒 ${game.echoSeq.length} 步！下位輪到 ${state.players[nextTurn]?.name ?? '下家'}（升級至 ${nextSeq.length} 步！）`,
        };
        return emitCue({ ...state, activeGame: nextGame }, 'fanfare', now);
      }

      // Flash confirmed step briefly
      const vis = getOwnerVisual(turnId, game.playerMeta);
      const boards = createEmptyBoards(phoneIds);
      boards[phoneId][half] = {
        tileId: makeId('meok'),
        ownerId: turnId,
        colorHex: vis.colorHex,
        icon: vis.icon,
        kind: 'echo_flash',
        spawnedAt: now,
        expiresAt: now + 350,
        noteIdx: expected.noteIdx,
      };
      return emitCue(
        {
          ...state,
          activeGame: {
            ...game,
            echoInputIdx: nextIdx,
            boards,
            lastEventText: `🎵 啱咗第 ${nextIdx}/${game.echoSeq.length} 步！繼續！`,
          },
        },
        'tick',
        now,
      );
    }

    // Wrong phone/half -> eliminate turnPlayer!
    let next: RoomState = state;
    if (next.players[turnId]) {
      next = recordPlayerDrink(next, turnId, 1, `MESCLA Echo 記憶跳燈撳錯出局`, now);
    }
    const remaining = game.echoAliveIds.filter((id) => id !== turnId);
    if (remaining.length <= 1) {
      const champId = remaining[0];
      const nextScores = champId
        ? { ...game.scores, [champId]: Math.max((game.scores[champId] ?? 0) + 2, game.echoSeq.length) }
        : game.scores;
      const champName = champId ? next.players[champId]?.name : '';
      return settleMescla(
        next,
        { ...game, scores: nextScores, echoAliveIds: remaining },
        now,
        champName
          ? `🎵 ${turnName} 記錯出局罰飲！🏆 ${champName} 成為最後記憶之王贏 +5 籌碼！`
          : `🎵 ${turnName} 撳錯出局罰飲 1 杯！`,
      );
    }

    const nextTurn = remaining[0];
    const stepMs = Math.max(520, 860 - game.echoSeq.length * 40);
    const nextGame: MesclaBoardGameState = {
      ...game,
      echoAliveIds: remaining,
      echoTurnPlayerId: nextTurn,
      echoPhase: 'SHOWING',
      echoShowIdx: 0,
      echoInputIdx: 0,
      echoNextStepAt: now + stepMs,
      boards: renderEchoShowBoard(phoneIds, nextTurn, game.playerMeta, game.echoSeq[0], now, stepMs),
      lastEventText: `💥 ${turnName} 撳錯出局飲 1 杯！輪到 ${next.players[nextTurn]?.name ?? '下家'} 挑戰！`,
    };
    next = { ...next, activeGame: nextGame };
    next = emitCue(next, 'explosion', now);
    return sayMc(next, `${turnName} 記錯位置出局罰飲 1 杯！`, 'warning', now);
  }

  /* ---- DUEL TAP ---- */
  if (op === 'DUEL_TAP' && game.phase === 'PLAYING' && game.mode === 'duel' && game.duelState === 'FLASH') {
    const phoneId = String(payload.phoneId || playerId);
    const half: 'top' | 'bottom' = payload.half === 'bottom' ? 'bottom' : 'top';
    const slot = game.boards[phoneId]?.[half];
    if (!slot) return state;

    const winnerId = slot.ownerId;
    const nextScores = { ...game.scores, [winnerId]: (game.scores[winnerId] ?? 0) + 1 };
    const winName = state.players[winnerId]?.name ?? '勝方';
    const phoneIds = Object.keys(game.boards);

    if (nextScores[winnerId] >= 3) {
      return settleMescla(
        state,
        { ...game, scores: nextScores },
        now,
        `⚔️ ${winName} 率先搶贏 3 局閃電決鬥稱霸全枱（+5 籌碼）！`,
      );
    }

    const nextGame: MesclaBoardGameState = {
      ...game,
      scores: nextScores,
      boards: createEmptyBoards(phoneIds),
      duelState: 'POINT_PAUSE',
      duelNextAt: now + 1800,
      duelRoundMsg: `⚡ ${slot.icon} ${winName} 閃電搶贏呢 1 分！（${nextScores[winnerId]}/3）`,
      lastEventText: `⚡ ${winName} 快手搶贏 1 分！準備下一組對決…`,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'fanfare', now);
    return next;
  }

  if (op === 'FORCE_END') {
    return settleMescla(state, game, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'mescla_board',
      game.headline ?? '桌面合體大棋盤 MESCLA 完滿結束！',
      [],
      now,
    );
  }

  return state;
}

export function tickMesclaBoard(state: RoomState, game: MesclaBoardGameState, now: number): RoomState {
  // 1. Countdown 3-2-1 -> Start
  if (game.phase === 'COUNTDOWN' && game.countdownEndAt && now >= game.countdownEndAt) {
    return startActiveMatch(state, game, now);
  }

  if (game.phase !== 'PLAYING') return state;

  // 2. Rush mode tick
  if (game.mode === 'rush') {
    if (game.phaseDeadline && now >= game.phaseDeadline) {
      return settleMescla(state, game, now);
    }
    const nextBoards = spawnRushTargets(state, game, now);
    return { ...state, activeGame: { ...game, boards: nextBoards } };
  }

  // 3. Hold mode tick
  if (game.mode === 'hold') {
    if (game.phaseDeadline && now >= game.phaseDeadline) {
      return settleMescla(state, game, now);
    }
    const { boards, expiredCount } = spawnHoldTargets(state, game, now);
    const nextLives = Math.max(0, game.coopLives - expiredCount);
    if (nextLives <= 0) {
      return settleMescla(state, { ...game, boards, coopLives: 0 }, now);
    }
    if (expiredCount > 0) {
      return emitCue(
        {
          ...state,
          activeGame: {
            ...game,
            boards,
            coopLives: nextLives,
            lastEventText: `💔 走漏咗長按目標！剩餘 ${nextLives} 粒心！`,
          },
        },
        'explosion',
        now,
      );
    }
    return { ...state, activeGame: { ...game, boards } };
  }

  // 4. Echo mode tick
  if (game.mode === 'echo') {
    const phoneIds = Object.keys(game.boards);
    if (game.echoPhase === 'SHOWING' && game.echoNextStepAt && now >= game.echoNextStepAt) {
      const nextShowIdx = game.echoShowIdx + 1;
      const turnId = game.echoTurnPlayerId ?? getOwnerIds(state, game.playerMeta)[0];
      if (nextShowIdx >= game.echoSeq.length) {
        return {
          ...state,
          activeGame: {
            ...game,
            echoPhase: 'INPUT',
            echoInputIdx: 0,
            echoNextStepAt: null,
            boards: createEmptyBoards(phoneIds),
            lastEventText: `👆 到 ${state.players[turnId]?.name ?? '你'} 出手！跟住剛才次序拍返嗰 ${game.echoSeq.length} 格！`,
          },
        };
      }
      const stepMs = Math.max(480, 860 - game.echoSeq.length * 45);
      return emitCue(
        {
          ...state,
          activeGame: {
            ...game,
            echoShowIdx: nextShowIdx,
            echoNextStepAt: now + stepMs,
            boards: renderEchoShowBoard(phoneIds, turnId, game.playerMeta, game.echoSeq[nextShowIdx], now, stepMs),
          },
        },
        'tick',
        now,
      );
    }
    return state;
  }

  // 5. Duel mode tick
  if (game.mode === 'duel' && game.duelNextAt && now >= game.duelNextAt) {
    const phoneIds = Object.keys(game.boards);
    const owners = getOwnerIds(state, game.playerMeta);

    if (game.duelState === 'POINT_PAUSE') {
      const pair = pickDuelPair(owners);
      const delayMs = 1800 + Math.floor(Math.random() * 2600);
      return {
        ...state,
        activeGame: {
          ...game,
          duelPair: pair,
          duelState: 'WAIT',
          duelNextAt: now + delayMs,
          boards: createEmptyBoards(phoneIds),
          duelRoundMsg: `⚔️ ${state.players[pair[0]]?.name ?? 'P1'} vs ${state.players[pair[1]]?.name ?? 'P2'} — 屏息等亮燈！`,
        },
      };
    }

    if (game.duelState === 'WAIT' && game.duelPair) {
      const [a, b] = game.duelPair;
      const boards = createEmptyBoards(phoneIds);
      const slots: { phoneId: string; half: 'top' | 'bottom' }[] = [];
      for (const pid of phoneIds) {
        slots.push({ phoneId: pid, half: 'top' });
        slots.push({ phoneId: pid, half: 'bottom' });
      }
      const s1 = slots.splice(Math.floor(Math.random() * slots.length), 1)[0];
      const s2 = slots.splice(Math.floor(Math.random() * slots.length), 1)[0] ?? s1;

      const visA = getOwnerVisual(a, game.playerMeta);
      const visB = getOwnerVisual(b, game.playerMeta);
      boards[s1.phoneId][s1.half] = {
        tileId: makeId('md1'),
        ownerId: a,
        colorHex: visA.colorHex,
        icon: visA.icon,
        kind: 'duel',
        spawnedAt: now,
        expiresAt: now + 8000,
      };
      boards[s2.phoneId][s2.half] = {
        tileId: makeId('md2'),
        ownerId: b,
        colorHex: visB.colorHex,
        icon: visB.icon,
        kind: 'duel',
        spawnedAt: now,
        expiresAt: now + 8000,
      };

      return emitCue(
        {
          ...state,
          activeGame: {
            ...game,
            duelState: 'FLASH',
            duelNextAt: null,
            boards,
            duelRoundMsg: '⚡ 亮燈啦！快手拍爆你自己隻顏色！！',
            lastEventText: '⚡ 雙色亮燈！鬥快拍！',
          },
        },
        'buzz',
        now,
      );
    }
  }

  return state;
}
