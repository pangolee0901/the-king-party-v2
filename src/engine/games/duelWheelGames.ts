import {
  DUEL_DISCIPLINES,
  WHEEL_PRESETS,
  pickRandom,
} from '../../data/gameContent';
import type {
  DuelGameState,
  RoomState,
  WheelGameState,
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

/* ==================== 13. 1v1 DUEL + MUTUAL CONFIRMATION ==================== */

function pickTwoChallengers(state: RoomState): [string | null, string | null] {
  const players = Object.values(state.players);
  if (players.length === 0) return [null, null];
  if (players.length === 1) return [players[0].id, null];

  const t0 = state.teams[0]?.id;
  const t1 = state.teams[1]?.id;
  const pA = players.find((p) => p.teamId === t0) ?? players[0];
  const pB = players.find((p) => p.id !== pA.id && p.teamId === t1) ?? players.find((p) => p.id !== pA.id) ?? players[1];
  return [pA.id, pB?.id ?? null];
}

export function initDuel(state: RoomState, now: number): RoomState {
  const disc = pickRandom(DUEL_DISCIPLINES);
  const [aId, bId] = pickTwoChallengers(state);
  const pA = aId ? state.players[aId] : null;
  const pB = bId ? state.players[bId] : null;

  const game: DuelGameState = {
    gameId: 'duel',
    disciplineId: disc.id,
    disciplineName: disc.name,
    disciplineEmoji: disc.emoji,
    disciplineRule: disc.rule,
    phase: 'MATCHUP',
    phaseDeadline: now + 15000,
    challengerAId: aId,
    challengerBId: bId,
    bets: {},
    confirmA: null,
    confirmB: null,
    crowdVotes: {},
    winnerSide: null,
    settlementSummary: null,
  };

  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `單挑擂台！系統抽出項目：${disc.name}！由 ${pA?.name ?? 'A方'} 對戰 ${pB?.name ?? 'B方'}！手機可以換人或換項目，準備開押注！`,
    'hype',
    now,
  );
  return next;
}

function settleDuel(
  state: RoomState,
  game: DuelGameState,
  winnerSide: 'A' | 'B',
  reasonLabel: string,
  now: number,
): RoomState {
  const winId = winnerSide === 'A' ? game.challengerAId : game.challengerBId;
  const loseId = winnerSide === 'A' ? game.challengerBId : game.challengerAId;
  const winPlayer = winId ? state.players[winId] : null;
  const losePlayer = loseId ? state.players[loseId] : null;

  let next: RoomState = state;
  if (winPlayer?.teamId) {
    next = awardTeamChips(next, winPlayer.teamId, 4, `單挑 ${game.disciplineName} 勝出`, now, winPlayer.id);
  }
  if (losePlayer) {
    next = recordPlayerDrink(next, losePlayer.id, 1, `單挑 ${game.disciplineName} 落敗`, now);
  }

  let betWinCount = 0;
  for (const [pid, bet] of Object.entries(game.bets)) {
    const bettor = next.players[pid];
    if (!bettor?.teamId) continue;
    if (bet.side === winnerSide) {
      betWinCount += 1;
      next = awardTeamChips(next, bettor.teamId, bet.amount, `單挑押中 ${winPlayer?.name ?? winnerSide}`, now, pid);
    } else {
      next = awardTeamChips(next, bettor.teamId, -Math.max(1, Math.floor(bet.amount / 2)), `單挑押錯邊`, now);
    }
  }

  const summary = `${reasonLabel}｜🏆 ${winPlayer?.name ?? winnerSide} 勝出（隊伍 +4 籌碼），${losePlayer?.name ?? '敗方'} 罰飲 1 杯！共有 ${betWinCount} 位觀眾押中贏彩池！`;
  const nextGame: DuelGameState = {
    ...game,
    phase: 'SETTLED',
    phaseDeadline: null,
    winnerSide,
    settlementSummary: summary,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(next, summary, 'celebrate', now);
  return next;
}

function resolveCrowdDispute(state: RoomState, game: DuelGameState, now: number): RoomState {
  const votes = Object.values(game.crowdVotes);
  const aCount = votes.filter((v) => v === 'A').length;
  const bCount = votes.filter((v) => v === 'B').length;
  const winner: 'A' | 'B' = aCount > bCount ? 'A' : bCount > aCount ? 'B' : Math.random() < 0.5 ? 'A' : 'B';
  const note = aCount === bCount ? '全場平票系統擲毫裁決' : `全場公審投票 (${aCount}:${bCount})`;
  return settleDuel(state, game, winner, note, now);
}

function isSideAuthorized(state: RoomState, game: DuelGameState, side: 'A' | 'B', playerId: string): boolean {
  const cid = side === 'A' ? game.challengerAId : game.challengerBId;
  if (cid === playerId) return true;
  const cTeamId = cid ? state.players[cid]?.teamId : null;
  const team = state.teams.find((t) => t.id === cTeamId);
  return team?.captainId === playerId;
}

export function reduceDuel(
  state: RoomState,
  game: DuelGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_DISCIPLINE' && game.phase === 'MATCHUP') {
    const found = DUEL_DISCIPLINES.find((d) => d.id === payload.disciplineId) ?? pickRandom(DUEL_DISCIPLINES);
    const nextGame: DuelGameState = {
      ...game,
      disciplineId: found.id,
      disciplineName: found.name,
      disciplineEmoji: found.emoji,
      disciplineRule: found.rule,
    };
    return sayMc({ ...state, activeGame: nextGame }, `單挑項目轉為：${found.name}！`, 'calm', now);
  }

  if (op === 'SHUFFLE_MATCHUP' && game.phase === 'MATCHUP') {
    const pids = getSortedPlayerIds(state);
    if (pids.length >= 2) {
      const idxA = Math.floor(Math.random() * pids.length);
      let idxB = Math.floor(Math.random() * pids.length);
      if (idxB === idxA) idxB = (idxA + 1) % pids.length;
      const aId = pids[idxA];
      const bId = pids[idxB];
      const nextGame: DuelGameState = {
        ...game,
        challengerAId: aId,
        challengerBId: bId,
      };
      return sayMc(
        { ...state, activeGame: nextGame },
        `重新抽籤！由 ${state.players[aId]?.name} 對戰 ${state.players[bId]?.name}！`,
        'hype',
        now,
      );
    }
    return state;
  }

  if (op === 'VOLUNTEER' && game.phase === 'MATCHUP') {
    const side = payload.side === 'B' ? 'B' : 'A';
    if (side === 'A' && game.challengerBId === playerId) return state;
    if (side === 'B' && game.challengerAId === playerId) return state;
    const nextGame: DuelGameState = {
      ...game,
      challengerAId: side === 'A' ? playerId : game.challengerAId,
      challengerBId: side === 'B' ? playerId : game.challengerBId,
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `${state.players[playerId]?.name ?? '玩家'} 自告奮勇出任挑戰方 ${side}！`,
      'hype',
      now,
    );
  }

  if (op === 'OPEN_BETTING' && game.phase === 'MATCHUP') {
    const nextGame: DuelGameState = {
      ...game,
      phase: 'BETTING',
      phaseDeadline: now + 20000,
    };
    return sayMc(
      emitCue({ ...state, activeGame: nextGame }, 'gavel', now),
      '全場押注開盤！20 秒內喺手機揀你睇好邊個贏！',
      'hype',
      now,
    );
  }

  if (op === 'PLACE_BET' && game.phase === 'BETTING') {
    if (playerId === game.challengerAId || playerId === game.challengerBId) return state;
    const side: 'A' | 'B' = payload.side === 'B' ? 'B' : 'A';
    const amount = Math.max(1, Math.min(3, Math.round(Number(payload.amount) || 1)));
    const nextBets: DuelGameState['bets'] = { ...game.bets, [playerId]: { side, amount } };
    const nextGame: DuelGameState = { ...game, bets: nextBets };
    const next: RoomState = pushLog(
      { ...state, activeGame: nextGame },
      `🎰 ${state.players[playerId]?.name ?? '觀眾'} 押 ${amount} 籌碼撐 ${side} 方`,
      'game',
      now,
    );
    const spectatorCount = Math.max(0, getSortedPlayerIds(state).length - 2);
    if (spectatorCount > 0 && Object.keys(nextBets).length >= spectatorCount) {
      const fightGame: DuelGameState = {
        ...nextGame,
        phase: 'FIGHTING',
        phaseDeadline: null,
      };
      return sayMc(
        emitCue({ ...next, activeGame: fightGame }, 'buzz', now),
        '全場押注齊晒！正式開打！打完由雙方或隊長喺手機互認贏家！',
        'hype',
        now,
      );
    }
    return next;
  }

  if (op === 'START_FIGHT' && (game.phase === 'BETTING' || game.phase === 'MATCHUP')) {
    const nextGame: DuelGameState = {
      ...game,
      phase: 'FIGHTING',
      phaseDeadline: null,
    };
    return sayMc(
      emitCue({ ...state, activeGame: nextGame }, 'buzz', now),
      '正式開打！打完請雙方或隊長各自喺手機確認贏家！',
      'hype',
      now,
    );
  }

  if (op === 'CONFIRM_WINNER' && game.phase === 'FIGHTING') {
    const chosen = payload.winnerSide === 'B' ? 'B' : 'A';
    const canA = isSideAuthorized(state, game, 'A', playerId);
    const canB = isSideAuthorized(state, game, 'B', playerId);
    if (!canA && !canB) return state;

    const nextConfirmA = canA ? chosen : game.confirmA;
    const nextConfirmB = canB ? chosen : game.confirmB;

    const nextGame: DuelGameState = {
      ...game,
      confirmA: nextConfirmA,
      confirmB: nextConfirmB,
    };
    let next: RoomState = { ...state, activeGame: nextGame };

    if (nextConfirmA && nextConfirmB) {
      if (nextConfirmA === nextConfirmB) {
        return settleDuel(next, nextGame, nextConfirmA, '雙方手機互認一致', now);
      }
      const totalPlayers = getSortedPlayerIds(state).length;
      if (totalPlayers <= 2) {
        const coinWin: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
        return settleDuel(next, nextGame, coinWin, '2 人對決互不相讓・系統擲毫裁決', now);
      }
      const disputeGame: DuelGameState = {
        ...nextGame,
        phase: 'CROWD_DISPUTE',
        phaseDeadline: now + 15000,
        crowdVotes: {},
      };
      next = { ...next, activeGame: disputeGame };
      next = emitCue(next, 'warning' === 'warning' ? 'gavel' : 'buzz', now);
      next = sayMc(
        next,
        '⚠️ 雙方口供唔一致！系統開啟 15 秒全場公審投票，由觀眾決定真正贏家！',
        'warning',
        now,
      );
      return next;
    }

    return sayMc(
      emitCue(next, 'tick', now),
      `${state.players[playerId]?.name ?? '一方'} 已經確認結果，等待另一方手機互認！`,
      'calm',
      now,
    );
  }

  if (op === 'CROWD_VOTE' && game.phase === 'CROWD_DISPUTE') {
    const side: 'A' | 'B' = payload.winnerSide === 'B' ? 'B' : 'A';
    const nextVotes: DuelGameState['crowdVotes'] = { ...game.crowdVotes, [playerId]: side };
    const nextGame: DuelGameState = { ...game, crowdVotes: nextVotes };
    const next: RoomState = { ...state, activeGame: nextGame };
    if (Object.keys(nextVotes).length >= getSortedPlayerIds(state).length) {
      return resolveCrowdDispute(next, nextGame, now);
    }
    return next;
  }

  if (op === 'REMATCH') {
    return initDuel(state, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'duel',
      game.settlementSummary ?? '單挑擂台圓滿收官！',
      [],
      now,
    );
  }

  return state;
}

export function tickDuel(state: RoomState, game: DuelGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;
  if (game.phase === 'MATCHUP') {
    const nextGame: DuelGameState = {
      ...game,
      phase: 'BETTING',
      phaseDeadline: now + 20000,
    };
    return sayMc(
      emitCue({ ...state, activeGame: nextGame }, 'gavel', now),
      '自動開盤押注！20 秒內喺手機揀你睇好邊位選手！',
      'hype',
      now,
    );
  }
  if (game.phase === 'BETTING') {
    const nextGame: DuelGameState = {
      ...game,
      phase: 'FIGHTING',
      phaseDeadline: null,
    };
    return sayMc(
      emitCue({ ...state, activeGame: nextGame }, 'buzz', now),
      '押注截止，單挑正式開始！打完由雙方或隊長喺手機互認贏家！',
      'hype',
      now,
    );
  }
  if (game.phase === 'CROWD_DISPUTE') {
    return resolveCrowdDispute(state, game, now);
  }
  return state;
}

/* ==================== 14. PUNISHMENT WHEEL ==================== */

export function initWheel(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const targetId = pids.length ? pickRandom(pids) : null;
  const game: WheelGameState = {
    gameId: 'wheel',
    preset: 'mild',
    slices: [...WHEEL_PRESETS.mild],
    targetPlayerId: targetId,
    spinning: false,
    spinNonce: 0,
    targetIndex: 0,
    rotationDeg: 0,
    lastResult: null,
    lastTargetName: null,
  };
  let next: RoomState = { ...state, activeGame: game };
  next = sayMc(
    next,
    `酒局懲罰大輪盤準備！系統隨機鎖定受罰者：${targetId ? state.players[targetId]?.name : '幸運兒'}！隨時喺手機開轉！`,
    'hype',
    now,
  );
  return next;
}

export function reduceWheel(
  state: RoomState,
  game: WheelGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const pids = getSortedPlayerIds(state);

  if (op === 'SET_PRESET' && !game.spinning) {
    const preset = payload.preset === 'wild' ? 'wild' : 'mild';
    const nextGame: WheelGameState = {
      ...game,
      preset,
      slices: [...WHEEL_PRESETS[preset]],
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `輪盤切換為「${preset === 'wild' ? '劈酒刺激版' : '微醺搞笑版'}」！`,
      'calm',
      now,
    );
  }

  if (op === 'ADD_SLICE' && !game.spinning) {
    const text = String(payload.text ?? '').trim().slice(0, 28);
    if (!text) return state;
    const nextGame: WheelGameState = {
      ...game,
      slices: [...game.slices.slice(0, 11), text],
    };
    return pushLog({ ...state, activeGame: nextGame }, `🎡 輪盤新增格仔：「${text}」`, 'game', now);
  }

  if (op === 'PICK_TARGET' && !game.spinning) {
    const targetId =
      typeof payload.targetId === 'string' && state.players[payload.targetId]
        ? payload.targetId
        : pids.length
          ? pickRandom(pids)
          : null;
    const targetName = targetId ? state.players[targetId]?.name : '玩家';
    return sayMc(
      { ...state, activeGame: { ...game, targetPlayerId: targetId } },
      `輪盤目標鎖定：${targetName}！`,
      'hype',
      now,
    );
  }

  if (op === 'SPIN' && !game.spinning) {
    const count = Math.max(1, game.slices.length);
    const targetIndex = Math.floor(Math.random() * count);
    const sliceAngle = 360 / count;
    // Pointer sits at top (-90deg / 270deg). Canvas draws slice 0 starting at -90deg.
    // To land slice `targetIndex` center under top pointer:
    const centerOffset = targetIndex * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - (centerOffset % 360)) % 360;
    const currentMod = ((game.rotationDeg % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 3));
    const nextRotation = game.rotationDeg + extraSpins + deltaMod;

    const victimId = game.targetPlayerId ?? pids[0] ?? playerId;
    const victimName = state.players[victimId]?.name ?? '幸運兒';
    const nextGame: WheelGameState = {
      ...game,
      targetPlayerId: victimId,
      spinning: true,
      spinNonce: game.spinNonce + 1,
      targetIndex,
      rotationDeg: nextRotation,
      lastTargetName: victimName,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'wheel', now);
    next = sayMc(next, `${victimName} 轉緊大輪盤啦！到底會中咩懲罰呢？！`, 'suspense', now);
    return next;
  }

  if (op === 'SPIN_COMPLETE' && game.spinning) {
    const resultText = game.slices[game.targetIndex] ?? '飲 1 杯';
    const victimId = game.targetPlayerId;
    const victimName = victimId ? state.players[victimId]?.name ?? '幸運兒' : '幸運兒';
    const nextGame: WheelGameState = {
      ...game,
      spinning: false,
      lastResult: resultText,
      lastTargetName: victimName,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    const involvesDrink = /飲|杯|酒|shot|啖|乾/i.test(resultText) && !/豁免|天使/.test(resultText);
    if (victimId && involvesDrink) {
      const cups = /2/.test(resultText) ? 2 : 1;
      next = recordPlayerDrink(next, victimId, cups, `輪盤中咗：${resultText}`, now);
    } else {
      next = pushLog(next, `🎡 ${victimName} 轉中：${resultText}`, 'game', now);
    }
    next = emitCue(next, 'cheers', now);
    next = sayMc(next, `停定！${victimName} 中咗：「${resultText}」！即刻執行！`, 'celebrate', now);
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'wheel',
      game.lastResult ? `最後懲罰：「${game.lastResult}」圓滿執行！` : '懲罰輪盤收爐！',
      [],
      now,
    );
  }

  return state;
}

export function tickWheel(state: RoomState, _game: WheelGameState, _now: number): RoomState {
  return state;
}
