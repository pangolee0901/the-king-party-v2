import { PROP_TEAM_CONFIGS } from '../../data/gameContent';
import type { PropTeamGameId, PropTeamGameState, RoomState } from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  pushLog,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

export function initPropTeam(gameId: PropTeamGameId, state: RoomState, now: number): RoomState {
  const cfg = PROP_TEAM_CONFIGS[gameId];
  const firstTeamId = state.teams[0]?.id ?? null;
  const teamPoints: Record<string, number> = {};
  const teamFouls: Record<string, number> = {};
  const pokerHands: Record<string, { label: string; pts: number }[]> = {};
  state.teams.forEach((t) => {
    teamPoints[t.id] = 0;
    teamFouls[t.id] = 0;
    pokerHands[t.id] = [];
  });

  const game: PropTeamGameState = {
    gameId,
    round: 1,
    maxRounds: cfg.maxRounds,
    phase: 'READY',
    activeTeamId: firstTeamId,
    timerStartedAt: null,
    timerDeadline: null,
    durationSec: cfg.defaultDurationSec,
    teamTimesMs: {},
    teamFouls,
    teamPoints,
    pokerHands,
    votes: {},
    roundLogs: [],
    winnerTeamId: null,
    settlementSummary: null,
  };

  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `團建小道具挑戰《${cfg.title}》！請先準備道具：${cfg.propsText}，準備好就撳開始！`,
    'welcome',
    now,
  );
  return next;
}

function settlePropWinner(
  state: RoomState,
  game: PropTeamGameState,
  winnerTeamId: string,
  reasonText: string,
  now: number,
): RoomState {
  const cfg = PROP_TEAM_CONFIGS[game.gameId];
  const winTeam = state.teams.find((t) => t.id === winnerTeamId);
  let next: RoomState = state;
  if (winTeam) {
    next = awardTeamChips(next, winTeam.id, cfg.rewardChips, `${cfg.title}勝出`, now);
  }
  const summary = `🏆 ${winTeam ? `${winTeam.emoji} ${winTeam.name}` : '勝方'} 勝出《${cfg.title}》，贏走 +${cfg.rewardChips} 籌碼！（${reasonText}）`;
  const nextGame: PropTeamGameState = {
    ...game,
    phase: 'SETTLED',
    timerStartedAt: null,
    timerDeadline: null,
    winnerTeamId,
    settlementSummary: summary,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(next, summary, 'celebrate', now);
  return next;
}

export function reducePropTeam(
  state: RoomState,
  game: PropTeamGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const cfg = PROP_TEAM_CONFIGS[game.gameId];

  if (op === 'SELECT_TEAM') {
    const teamId = String(payload.teamId || '');
    if (!state.teams.some((t) => t.id === teamId)) return state;
    const team = state.teams.find((t) => t.id === teamId);
    const nextGame: PropTeamGameState = {
      ...game,
      activeTeamId: teamId,
      phase: game.phase === 'SETTLED' ? 'READY' : game.phase === 'RUNNING' ? 'READY' : game.phase,
      timerStartedAt: null,
      timerDeadline: null,
    };
    return sayMc({ ...state, activeGame: nextGame }, `依家輪到 ${team?.name ?? '隊伍'} 出戰！`, 'hype', now);
  }

  if (op === 'SET_DURATION' && game.phase === 'READY') {
    const sec = Math.max(30, Math.min(600, Math.round(Number(payload.sec) || 180)));
    return {
      ...state,
      activeGame: {
        ...game,
        durationSec: sec,
      },
    };
  }

  // Relay stopwatch OR countdown start
  if (op === 'START_TIMER') {
    if (cfg.archetype === 'relay_stopwatch') {
      const teamId = String(payload.teamId || game.activeTeamId || state.teams[0]?.id || '');
      const team = state.teams.find((t) => t.id === teamId);
      const nextGame: PropTeamGameState = {
        ...game,
        activeTeamId: teamId || null,
        phase: 'RUNNING',
        timerStartedAt: now,
        timerDeadline: null,
      };
      let next: RoomState = { ...state, activeGame: nextGame };
      next = emitCue(next, 'buzz', now);
      next = sayMc(next, `3、2、1 開始！${team?.name ?? '隊伍'} 衝呀！完成即刻撳停錶！`, 'hype', now);
      return next;
    }

    if (cfg.archetype === 'tower_blow' || cfg.archetype === 'poker_diplomacy') {
      const dur = game.durationSec || cfg.defaultDurationSec || 180;
      const nextGame: PropTeamGameState = {
        ...game,
        phase: 'RUNNING',
        timerStartedAt: now,
        timerDeadline: now + dur * 1000,
      };
      let next: RoomState = { ...state, activeGame: nextGame };
      next = emitCue(next, 'buzz', now);
      next = sayMc(
        next,
        cfg.archetype === 'tower_blow'
          ? `${Math.round(dur / 60)} 分鐘倒數開始！各隊鬥快起最高啤牌摩天大樓，嚴禁膠紙！`
          : `${Math.round(dur / 60)} 分鐘限時開始！隊內夾牌同派外交官搵敵隊盲換牌！`,
        'hype',
        now,
      );
      return next;
    }

    if (cfg.archetype === 'spoons_rounds') {
      const nextGame: PropTeamGameState = {
        ...game,
        phase: 'RUNNING',
        timerStartedAt: now,
      };
      let next: RoomState = { ...state, activeGame: nextGame };
      next = emitCue(next, 'buzz', now);
      next = sayMc(
        next,
        `第 ${game.round} 局搶膠杯開波！大家同時高速傳牌儲四條，見到有人搶膠杯即刻暴衝！`,
        'hype',
        now,
      );
      return next;
    }
  }

  // Stop relay stopwatch and record finish time for active team
  if (op === 'STOP_TIMER' && cfg.archetype === 'relay_stopwatch' && game.phase === 'RUNNING') {
    const teamId = game.activeTeamId ?? state.teams[0]?.id;
    if (!teamId || !game.timerStartedAt) return state;
    const elapsedMs = Math.max(500, now - game.timerStartedAt);
    const nextTimes = { ...game.teamTimesMs, [teamId]: elapsedMs };
    const team = state.teams.find((t) => t.id === teamId);

    // Pick next team that hasn't run yet if any
    const nextPendingTeam = state.teams.find((t) => !nextTimes[t.id]);
    const nextGame: PropTeamGameState = {
      ...game,
      phase: 'READY',
      timerStartedAt: null,
      teamTimesMs: nextTimes,
      activeTeamId: nextPendingTeam?.id ?? teamId,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'cheers', now);
    next = pushLog(
      next,
      `⏱️ ${team?.emoji ?? ''} ${team?.name ?? '隊伍'} 完成《${cfg.title}》：${(elapsedMs / 1000).toFixed(2)} 秒`,
      'game',
      now,
    );
    next = sayMc(
      next,
      `${team?.name ?? '隊伍'} 停錶！成績 ${(elapsedMs / 1000).toFixed(2)} 秒！${
        nextPendingTeam ? `下一棒準備交俾 ${nextPendingTeam.name}！` : '全部隊伍都完成挑戰，可以撳「結算最快隊伍」頒獎！'
      }`,
      'celebrate',
      now,
    );
    return next;
  }

  // Log a foul / collapse / drop + optional player drink
  if (op === 'LOG_FOUL') {
    const targetPlayerId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
    const explicitTeamId = typeof payload.teamId === 'string' ? payload.teamId : '';
    const targetPlayer = targetPlayerId ? state.players[targetPlayerId] : null;
    const teamId = explicitTeamId || targetPlayer?.teamId || game.activeTeamId || '';
    const nextFouls = { ...game.teamFouls };
    if (teamId) {
      nextFouls[teamId] = (nextFouls[teamId] ?? 0) + 1;
    }
    let next: RoomState = {
      ...state,
      activeGame: {
        ...game,
        teamFouls: nextFouls,
      },
    };
    if (targetPlayer) {
      next = recordPlayerDrink(next, targetPlayer.id, 1, `${cfg.title}：${cfg.foulLabel}`, now);
    }
    next = emitCue(next, 'explosion', now);
    next = sayMc(
      next,
      `哎呀！${targetPlayer ? `${targetPlayer.name} ` : ''}${cfg.foulLabel}！快啲飲 1 啖再嚟過！`,
      'warning',
      now,
    );
    return next;
  }

  // Card tower: move to 10-second blow test
  if (op === 'START_BLOW_TEST' && cfg.archetype === 'tower_blow') {
    const nextGame: PropTeamGameState = {
      ...game,
      phase: 'BLOW_TEST',
      timerStartedAt: now,
      timerDeadline: now + 10000,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'urgent', now);
    next = sayMc(
      next,
      '時間到！全體縮手！進入 10 秒敵隊吹風測試：企喺 1 米外用力吹一口氣，睇下邊座大樓頂得住！',
      'warning',
      now,
    );
    return next;
  }

  // Open scoring/voting phase
  if (op === 'OPEN_SCORING') {
    const nextGame: PropTeamGameState = {
      ...game,
      phase: 'SCORING',
      timerStartedAt: null,
      timerDeadline: null,
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      cfg.archetype === 'poker_diplomacy'
        ? '談判時間結束！全員開牌！請喺手機或大電視幫各隊登記湊出嘅 Poker 牌型計分！'
        : '吹風測試完成！大家喺手機投票認證邊隊嘅大樓企得最穩最高！',
      'hype',
      now,
    );
  }

  // Mobile crowd vote for winning team (e.g. tb_cardtower)
  if (op === 'VOTE_TEAM' && game.phase === 'SCORING') {
    const teamId = String(payload.teamId || '');
    if (!state.teams.some((t) => t.id === teamId)) return state;
    const nextVotes = { ...game.votes, [playerId]: teamId };
    return {
      ...state,
      activeGame: {
        ...game,
        votes: nextVotes,
      },
    };
  }

  // Poker team: add / undo hand score for a team
  if (op === 'ADD_POKER_HAND' && cfg.archetype === 'poker_diplomacy') {
    const teamId = String(payload.teamId || '');
    const label = String(payload.label || '');
    const pts = Math.max(0, Math.min(20, Number(payload.pts) || 0));
    if (!state.teams.some((t) => t.id === teamId) || !label || pts <= 0) return state;
    const prevList = game.pokerHands[teamId] ?? [];
    const nextList = [...prevList, { label, pts }];
    const nextHands = { ...game.pokerHands, [teamId]: nextList };
    const nextPoints = {
      ...game.teamPoints,
      [teamId]: nextList.reduce((acc, h) => acc + h.pts, 0),
    };
    return emitCue(
      {
        ...state,
        activeGame: {
          ...game,
          phase: 'SCORING',
          pokerHands: nextHands,
          teamPoints: nextPoints,
        },
      },
      'card',
      now,
    );
  }

  if (op === 'UNDO_POKER_HAND' && cfg.archetype === 'poker_diplomacy') {
    const teamId = String(payload.teamId || '');
    const prevList = game.pokerHands[teamId] ?? [];
    if (prevList.length === 0) return state;
    const nextList = prevList.slice(0, -1);
    const nextHands = { ...game.pokerHands, [teamId]: nextList };
    const nextPoints = {
      ...game.teamPoints,
      [teamId]: nextList.reduce((acc, h) => acc + h.pts, 0),
    };
    return {
      ...state,
      activeGame: {
        ...game,
        pokerHands: nextHands,
        teamPoints: nextPoints,
      },
    };
  }

  // Spoons: record who missed the cup in current round
  if (op === 'RECORD_SPOONS_MISS' && cfg.archetype === 'spoons_rounds') {
    const loserId = String(payload.loserId || '');
    const loser = state.players[loserId];
    if (!loser) return state;

    const nextFouls = { ...game.teamFouls };
    const nextPoints = { ...game.teamPoints };
    if (loser.teamId) {
      nextFouls[loser.teamId] = (nextFouls[loser.teamId] ?? 0) + 1;
    }
    state.teams.forEach((t) => {
      if (t.id !== loser.teamId) {
        nextPoints[t.id] = (nextPoints[t.id] ?? 0) + 1;
      }
    });

    const logLine = `第 ${game.round} 局：${loser.avatar} ${loser.name} 搶唔到膠杯，罰飲 1 杯！`;
    let next: RoomState = recordPlayerDrink(state, loser.id, 1, `搶膠杯 Spoons 第 ${game.round} 局失手`, now);

    const updatedGame: PropTeamGameState = {
      ...game,
      round: game.round + 1,
      phase: 'READY',
      teamFouls: nextFouls,
      teamPoints: nextPoints,
      roundLogs: [logLine, ...game.roundLogs].slice(0, 10),
    };
    next = { ...next, activeGame: updatedGame };
    next = emitCue(next, 'explosion', now);

    if (game.round >= game.maxRounds) {
      const rankedTeams = [...state.teams].sort(
        (a, b) => (nextPoints[b.id] ?? 0) - (nextPoints[a.id] ?? 0),
      );
      const topTeam = rankedTeams[0];
      if (topTeam) {
        return settlePropWinner(
          next,
          updatedGame,
          topTeam.id,
          `5 局戰罷累計 ${nextPoints[topTeam.id] ?? 0} 生存分`,
          now,
        );
      }
    }

    next = sayMc(
      next,
      `${loser.name} 慢半拍搶唔到膠杯，罰飲 1 杯！準備開第 ${game.round + 1} 局！`,
      'warning',
      now,
    );
    return next;
  }

  // Settle winner manually or automatically from recorded scores/times/votes
  if (op === 'SETTLE_WINNER') {
    let winnerTeamId = typeof payload.teamId === 'string' ? payload.teamId : '';
    let reason = '現場確認勝出';

    if (!winnerTeamId) {
      if (cfg.archetype === 'relay_stopwatch') {
        const timed = Object.entries(game.teamTimesMs).sort((a, b) => a[1] - b[1]);
        if (timed.length > 0) {
          winnerTeamId = timed[0][0];
          reason = `最速成績 ${(timed[0][1] / 1000).toFixed(2)} 秒`;
        }
      } else if (cfg.archetype === 'tower_blow') {
        const counts: Record<string, number> = {};
        Object.values(game.votes).forEach((tid) => {
          counts[tid] = (counts[tid] ?? 0) + 1;
        });
        const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        if (ranked.length > 0) {
          winnerTeamId = ranked[0][0];
          reason = `全場公投最高穩陣大樓（${ranked[0][1]} 票）`;
        }
      } else {
        const ranked = [...state.teams].sort(
          (a, b) => (game.teamPoints[b.id] ?? 0) - (game.teamPoints[a.id] ?? 0),
        );
        if (ranked.length > 0) {
          winnerTeamId = ranked[0].id;
          reason = `總分 ${game.teamPoints[winnerTeamId] ?? 0} 分稱霸`;
        }
      }
    }

    if (!winnerTeamId && state.teams[0]) {
      winnerTeamId = state.teams[0].id;
    }
    if (!winnerTeamId) return state;

    return settlePropWinner(state, game, winnerTeamId, reason, now);
  }

  if (op === 'RESET_MATCH') {
    return initPropTeam(game.gameId, state, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      game.gameId,
      game.settlementSummary ?? `《${cfg.title}》團建小道具挑戰完成！`,
      [],
      now,
    );
  }

  return state;
}

export function tickPropTeam(state: RoomState, game: PropTeamGameState, now: number): RoomState {
  if (!game.timerDeadline || now < game.timerDeadline) return state;
  const cfg = PROP_TEAM_CONFIGS[game.gameId];

  if (game.phase === 'RUNNING') {
    if (cfg.archetype === 'tower_blow') {
      return reducePropTeam(state, game, 'tv_system', 'START_BLOW_TEST', {}, now);
    }
    if (cfg.archetype === 'poker_diplomacy') {
      return reducePropTeam(state, game, 'tv_system', 'OPEN_SCORING', {}, now);
    }
  }

  if (game.phase === 'BLOW_TEST') {
    return reducePropTeam(state, game, 'tv_system', 'OPEN_SCORING', {}, now);
  }

  return state;
}
