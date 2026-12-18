import { FACE_MIMIC_PROMPTS, HOLE_WALL_SHAPES, pickRandom } from '../../data/gameContent';
import type {
  FaceMimicGameState,
  HoleWallGameState,
  HoleWallResult,
  RoomState,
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

/* ==================== 1. HOLE IN THE WALL (獎門人穿牆 Pose) ==================== */

function pickHoleCast(
  pids: string[],
  mode: 'solo' | 'duo',
  round: number,
): { poserIds: string[]; photographerId: string | null } {
  if (pids.length === 0) return { poserIds: [], photographerId: null };
  const startIdx = (round - 1) % pids.length;
  if (mode === 'duo' && pids.length >= 2) {
    const p1 = pids[startIdx];
    const p2 = pids[(startIdx + 1) % pids.length];
    const photo = pids.length >= 3 ? pids[(startIdx + 2) % pids.length] : p2;
    return { poserIds: [p1, p2], photographerId: photo };
  }
  const p1 = pids[startIdx];
  const photo = pids.length >= 2 ? pids[(startIdx + 1) % pids.length] : p1;
  return { poserIds: [p1], photographerId: photo };
}

function buildHoleWallRound(
  state: RoomState,
  mode: 'solo' | 'duo',
  round: number,
  durationSec: 20 | 30 | 45,
  usedWallIds: string[],
  now: number,
): HoleWallGameState {
  const pool = HOLE_WALL_SHAPES.filter((w) => w.mode === mode);
  const unused = pool.filter((w) => !usedWallIds.includes(w.id));
  const picked = pickRandom(unused.length > 0 ? unused : pool);
  const nextUsed = unused.length > 0 ? [...usedWallIds, picked.id] : [picked.id];
  const pids = getSortedPlayerIds(state);
  const { poserIds, photographerId } = pickHoleCast(pids, mode, round);

  return {
    gameId: 'hole_wall',
    mode,
    round,
    wallId: picked.id,
    wallTitle: picked.title,
    wallEmoji: picked.emoji,
    wallHint: picked.hint,
    difficulty: picked.difficulty,
    poserIds,
    photographerId,
    phase: 'POSE',
    phaseDeadline: now + durationSec * 1000,
    durationSec,
    result: null,
    usedWallIds: nextUsed,
  };
}

export function initHoleWall(state: RoomState, now: number): RoomState {
  const game = buildHoleWallRound(state, 'solo', 1, 30, [], now);
  const poserNames = game.poserIds.map((id) => state.players[id]?.name ?? '隊員').join(' ＋ ');
  const photoName = game.photographerId ? state.players[game.photographerId]?.name ?? '攝影師' : '任意隊友';
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  next = sayMc(
    next,
    `獎門人超級無敵穿牆 Pose 第 1 關《${game.wallTitle}》！${poserNames || '隊員'}快啲出嚟擺 Pose，${photoName}拎手機對準透明洞口影相！`,
    'hype',
    now,
  );
  return next;
}

export function reduceHoleWall(
  state: RoomState,
  game: HoleWallGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_MODE') {
    const mode: 'solo' | 'duo' = payload.mode === 'duo' ? 'duo' : 'solo';
    const nextGame = buildHoleWallRound(state, mode, game.round, game.durationSec, [], now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    next = sayMc(
      next,
      `已切換去「${mode === 'duo' ? '雙人合體穿牆' : '單人穿牆'}」模式！今關係《${nextGame.wallTitle}》！`,
      'hype',
      now,
    );
    return next;
  }

  if (op === 'SET_DURATION') {
    const raw = Number(payload.sec || 30);
    const sec: 20 | 30 | 45 = raw === 20 ? 20 : raw === 45 ? 45 : 30;
    return {
      ...state,
      activeGame: {
        ...game,
        durationSec: sec,
        phaseDeadline: game.phase === 'POSE' ? now + sec * 1000 : game.phaseDeadline,
      },
    };
  }

  if (op === 'SHUFFLE_CAST' && game.phase === 'POSE') {
    const pids = getSortedPlayerIds(state);
    const { poserIds, photographerId } = pickHoleCast(pids, game.mode, game.round + 1);
    const nextGame: HoleWallGameState = {
      ...game,
      poserIds,
      photographerId,
      phaseDeadline: now + game.durationSec * 1000,
    };
    const names = poserIds.map((id) => state.players[id]?.name ?? '隊員').join(' ＋ ');
    return sayMc({ ...state, activeGame: nextGame }, `換人上陣！今關由 ${names || '隊員'} 擺 Pose 挑戰穿牆！`, 'calm', now);
  }

  if (op === 'SUBMIT_CAPTURE' && game.phase === 'POSE') {
    const imageDataUrl = typeof payload.imageDataUrl === 'string' ? payload.imageDataUrl.slice(0, 44000) : '';
    if (!imageDataUrl.startsWith('data:image/')) return state;
    const score = Math.max(0, Math.min(100, Math.round(Number(payload.score) || 0)));
    const passed = Boolean(payload.passed);
    const insidePct = Math.max(0, Math.min(100, Math.round(Number(payload.insidePct) || 0)));
    const hitParts = Array.isArray(payload.hitParts)
      ? payload.hitParts.map((x) => String(x)).slice(0, 8)
      : [];
    const usedAi = Boolean(payload.usedAi);
    const roast = typeof payload.roast === 'string' ? payload.roast.slice(0, 200) : '';
    const actorName = state.players[playerId]?.name ?? '攝影師';

    const result: HoleWallResult = {
      imageDataUrl,
      score,
      passed,
      insidePct,
      hitParts,
      usedAi,
      roast,
      submittedBy: actorName,
    };

    let next: RoomState = {
      ...state,
      activeGame: {
        ...game,
        phase: 'RESULT',
        phaseDeadline: null,
        result,
      },
    };

    const targets = game.poserIds.length > 0 ? game.poserIds : [playerId].filter((id) => Boolean(state.players[id]));
    if (passed) {
      const awardedTeams = new Set<string>();
      for (const pid of targets) {
        const p = next.players[pid];
        if (p?.teamId && !awardedTeams.has(p.teamId)) {
          awardedTeams.add(p.teamId);
          next = awardTeamChips(next, p.teamId, 4, `${p.name} 穿牆 Pose《${game.wallTitle}》過關 (${score}分)`, now, pid);
        }
      }
      next = emitCue(next, 'fanfare', now);
      next = sayMc(next, roast || `穿牆成功（${score} 分）！贏走 +4 籌碼！`, 'celebrate', now);
    } else {
      for (const pid of targets) {
        if (next.players[pid]) {
          next = recordPlayerDrink(next, pid, 1, `穿牆 Pose《${game.wallTitle}》撞牆落水 (${score}分)`, now);
        }
      }
      next = emitCue(next, 'explosion', now);
      next = sayMc(next, roast || `撞牆落水（${score} 分）！乖乖罰飲 1 杯！`, 'warning', now);
    }
    return next;
  }

  if (op === 'OVERRIDE_VERDICT' && game.phase === 'RESULT' && game.result) {
    const verdict: 'pass' | 'fail' = payload.verdict === 'pass' ? 'pass' : 'fail';
    const nextResult: HoleWallResult = {
      ...game.result,
      passed: verdict === 'pass',
      overridden: verdict,
      roast:
        verdict === 'pass'
          ? '⚖️ 全場公審上訴得直！改判成功穿牆過關（補發 +4 籌碼）！'
          : '⚖️ 全場公審裁定犯規撞牆！改判落水罰飲 1 杯！',
    };
    let next: RoomState = {
      ...state,
      activeGame: { ...game, result: nextResult },
    };
    const targets = game.poserIds;
    if (verdict === 'pass') {
      const first = targets.map((id) => next.players[id]).find((p) => Boolean(p?.teamId));
      if (first?.teamId) {
        next = awardTeamChips(next, first.teamId, 4, `穿牆 Pose 上訴得直過關`, now, first.id);
      }
      next = emitCue(next, 'fanfare', now);
    } else {
      for (const pid of targets) {
        if (next.players[pid]) next = recordPlayerDrink(next, pid, 1, '穿牆 Pose 公審改判落水', now);
      }
      next = emitCue(next, 'gavel', now);
    }
    return sayMc(next, nextResult.roast, 'calm', now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = buildHoleWallRound(
      state,
      game.mode,
      game.round + 1,
      game.durationSec,
      game.usedWallIds,
      now,
    );
    const poserNames = nextGame.poserIds.map((id) => state.players[id]?.name ?? '隊員').join(' ＋ ');
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(
      next,
      `穿牆第 ${nextGame.round} 關《${nextGame.wallTitle}》推過嚟啦！${poserNames || '隊員'} 準備擺 Pose！`,
      'hype',
      now,
    );
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'hole_wall',
      `獎門人穿牆 Pose 完成 ${game.round} 關爆笑挑戰！`,
      [],
      now,
    );
  }

  return state;
}

export function tickHoleWall(state: RoomState, game: HoleWallGameState, now: number): RoomState {
  if (game.phase === 'POSE' && game.phaseDeadline && now >= game.phaseDeadline) {
    let next: RoomState = state;
    for (const pid of game.poserIds) {
      if (next.players[pid]) {
        next = recordPlayerDrink(next, pid, 1, `穿牆《${game.wallTitle}》超時未影到相直接撞牆！`, now);
      }
    }
    const timeoutResult: HoleWallResult = {
      imageDataUrl: '',
      score: 0,
      passed: false,
      insidePct: 0,
      hitParts: ['超時被牆推落水'],
      usedAi: false,
      roast: `💦 夠鐘都未影到相！發泡膠牆直接將你推落水，罰飲 1 杯！`,
      submittedBy: '系統計時器',
    };
    next = {
      ...next,
      activeGame: {
        ...game,
        phase: 'RESULT',
        phaseDeadline: null,
        result: timeoutResult,
      },
    };
    next = emitCue(next, 'explosion', now);
    return sayMc(next, timeoutResult.roast, 'warning', now);
  }
  return state;
}

/* ==================== 2. FACE MIMIC (表情包影帝大賽) ==================== */

function createFaceMimicRound(
  round: number,
  durationSec: 25 | 40 | 60,
  usedPrompts: string[],
  now: number,
): FaceMimicGameState {
  const unused = FACE_MIMIC_PROMPTS.filter((p) => !usedPrompts.includes(p.title));
  const picked = pickRandom(unused.length > 0 ? unused : FACE_MIMIC_PROMPTS);
  const nextUsed = unused.length > 0 ? [...usedPrompts, picked.title] : [picked.title];
  return {
    gameId: 'face_mimic',
    round,
    durationSec,
    promptTitle: picked.title,
    promptEmoji: picked.emoji,
    promptDesc: picked.desc,
    phase: 'SHOOTING',
    phaseDeadline: now + durationSec * 1000,
    submissions: {},
    bestVotes: {},
    worstVotes: {},
    bestPlayerId: null,
    worstPlayerId: null,
    headline: null,
    usedPrompts: nextUsed,
  };
}

export function initFaceMimic(state: RoomState, now: number): RoomState {
  const game = createFaceMimicRound(1, 40, [], now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  next = sayMc(
    next,
    `表情包影帝大賽第 1 局！題目係《${game.promptTitle}》！限時 ${game.durationSec} 秒全員自拍交戲！`,
    'hype',
    now,
  );
  return next;
}

function enterFaceMimicVoting(state: RoomState, game: FaceMimicGameState, now: number): RoomState {
  const nextGame: FaceMimicGameState = {
    ...game,
    phase: 'VOTING',
    phaseDeadline: null,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `時間到！大電視公開全場《${game.promptTitle}》表情包！大家即刻喺手機投選「🏆 最佳影帝」同「💀 最敷衍罰飲」！`,
    'celebrate',
    now,
  );
  return next;
}

function settleFaceMimicVotes(state: RoomState, game: FaceMimicGameState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const bestTally: Record<string, number> = {};
  const worstTally: Record<string, number> = {};

  Object.values(game.bestVotes).forEach((id) => {
    bestTally[id] = (bestTally[id] ?? 0) + 1;
  });
  Object.values(game.worstVotes).forEach((id) => {
    worstTally[id] = (worstTally[id] ?? 0) + 1;
  });

  const bestSorted = Object.entries(bestTally).sort((a, b) => b[1] - a[1]);
  const worstSorted = Object.entries(worstTally).sort((a, b) => b[1] - a[1]);
  const missingPids = pids.filter((id) => !game.submissions[id]);

  const bestPlayerId = bestSorted[0]?.[0] ?? Object.keys(game.submissions)[0] ?? null;
  const worstPlayerId =
    worstSorted[0]?.[0] ?? (missingPids[0] ?? null);

  let next: RoomState = state;
  const parts: string[] = [];

  if (bestPlayerId && next.players[bestPlayerId]) {
    const bp = next.players[bestPlayerId];
    if (bp.teamId) {
      next = awardTeamChips(next, bp.teamId, 4, `${bp.name} 奪得表情包影帝《${game.promptTitle}》`, now, bp.id);
    }
    parts.push(`🏆 影帝：${bp.name}（+4 籌碼！）`);
  }

  if (worstPlayerId && worstPlayerId !== bestPlayerId && next.players[worstPlayerId]) {
    const wp = next.players[worstPlayerId];
    next = recordPlayerDrink(next, wp.id, 1, `表情包大賽最敷衍／交白卷《${game.promptTitle}》`, now);
    parts.push(`💀 最敷衍：${wp.name}（罰飲 1 杯！）`);
  }

  const headline = parts.length > 0 ? parts.join(' ｜ ') : '本局表情包公投結束！';
  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'SETTLED',
      bestPlayerId,
      worstPlayerId,
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceFaceMimic(
  state: RoomState,
  game: FaceMimicGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_DURATION') {
    const raw = Number(payload.sec || 40);
    const sec: 25 | 40 | 60 = raw === 25 ? 25 : raw === 60 ? 60 : 40;
    return {
      ...state,
      activeGame: {
        ...game,
        durationSec: sec,
        phaseDeadline: game.phase === 'SHOOTING' ? now + sec * 1000 : game.phaseDeadline,
      },
    };
  }

  if (op === 'SUBMIT_SELFIE' && game.phase === 'SHOOTING') {
    const actor = state.players[playerId];
    if (!actor) return state;
    const imageDataUrl = typeof payload.imageDataUrl === 'string' ? payload.imageDataUrl.slice(0, 32000) : '';
    if (!imageDataUrl.startsWith('data:image/')) return state;

    const nextSubs = {
      ...game.submissions,
      [playerId]: {
        playerId,
        playerName: actor.name,
        imageDataUrl,
        submittedAt: now,
      },
    };
    const nextGame: FaceMimicGameState = { ...game, submissions: nextSubs };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    next = pushLog(next, `😜 ${actor.avatar} ${actor.name} 已交出表情包自拍`, 'game', now);

    const pids = getSortedPlayerIds(state);
    if (pids.length > 0 && pids.every((id) => Boolean(nextSubs[id]))) {
      return enterFaceMimicVoting(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_VOTING' && game.phase === 'SHOOTING') {
    return enterFaceMimicVoting(state, game, now);
  }

  if (op === 'VOTE_BEST' && game.phase === 'VOTING') {
    const targetId = String(payload.targetId || '');
    if (!state.players[targetId]) return state;
    return emitCue(
      {
        ...state,
        activeGame: { ...game, bestVotes: { ...game.bestVotes, [playerId]: targetId } },
      },
      'tick',
      now,
    );
  }

  if (op === 'VOTE_WORST' && game.phase === 'VOTING') {
    const targetId = String(payload.targetId || '');
    if (!state.players[targetId]) return state;
    return emitCue(
      {
        ...state,
        activeGame: { ...game, worstVotes: { ...game.worstVotes, [playerId]: targetId } },
      },
      'tick',
      now,
    );
  }

  if (op === 'SETTLE_VOTES' && game.phase === 'VOTING') {
    return settleFaceMimicVotes(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createFaceMimicRound(game.round + 1, game.durationSec, game.usedPrompts, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    return sayMc(
      next,
      `表情包第 ${nextGame.round} 局！今次演技題係《${nextGame.promptTitle}》！快啲自拍！`,
      'hype',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'face_mimic',
      `表情包影帝大賽完成 ${game.round} 局全員崩壞演技！`,
      [],
      now,
    );
  }

  return state;
}

export function tickFaceMimic(state: RoomState, game: FaceMimicGameState, now: number): RoomState {
  if (game.phase === 'SHOOTING' && game.phaseDeadline && now >= game.phaseDeadline) {
    return enterFaceMimicVoting(state, game, now);
  }
  return state;
}
