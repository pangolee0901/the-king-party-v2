import { COLOR_SNAP_TARGETS, pickRandom } from '../../data/gameContent';
import type { ColorSnapGameState, ColorSnapSubmission, RoomState } from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  getSortedPlayerIds,
  pushLog,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

function buildIndividualRoast(
  score: number,
  targetName: string,
  detectedName: string,
  coveragePct: number,
): string {
  if (score >= 82) {
    return `🔥 鷹眼級神準！成張相 ${coveragePct}% 都係純粹${targetName}，直接滿分教科書！`;
  }
  if (score >= 62) {
    return `👏 唔錯喎！確實搵到${targetName}，不過仲有少少背景雜色干擾。`;
  }
  if (score >= 38) {
    return `😅 勉強擦邊球啦！系統睇落偏似「${detectedName}」，係咪跑唔切求其影呀？`;
  }
  return `💀 大災難！叫你影「${targetName}」，你影嚿「${detectedName}」上嚟交功課，係咪飲大咗色盲呀？`;
}

function createColorRound(
  round: number,
  durationSec: 30 | 45 | 60,
  usedColorIds: string[],
  now: number,
): ColorSnapGameState {
  const unused = COLOR_SNAP_TARGETS.filter((c) => !usedColorIds.includes(c.id));
  const target = pickRandom(unused.length > 0 ? unused : COLOR_SNAP_TARGETS);
  const nextUsed = unused.length > 0 ? [...usedColorIds, target.id] : [target.id];
  return {
    gameId: 'color_snap',
    round,
    durationSec,
    phase: 'HUNTING',
    phaseDeadline: now + durationSec * 1000,
    targetColorId: target.id,
    targetColorName: target.name,
    targetColorHex: target.hex,
    targetColorRgb: target.rgb,
    targetColorEmoji: target.emoji,
    submissions: {},
    bestPlayerId: null,
    worstPlayerId: null,
    verdictHeadline: null,
    usedColorIds: nextUsed,
  };
}

export function initColorSnap(state: RoomState, now: number): RoomState {
  const game = createColorRound(1, 45, [], now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  next = sayMc(
    next,
    `限時搵色影相大賽第 1 局！目標顏色係「${game.targetColorName}」！限時 ${game.durationSec} 秒，即刻拎起手機跑勻成間屋影相交功課！`,
    'hype',
    now,
  );
  return next;
}

function judgeColorSnapRound(state: RoomState, game: ColorSnapGameState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const submittedEntries = Object.values(game.submissions).sort((a, b) => b.matchScore - a.matchScore);
  const missingPids = pids.filter((pid) => !game.submissions[pid]);

  let next: RoomState = state;
  let bestPlayerId: string | null = null;
  let worstPlayerId: string | null = null;
  let headline = '今鋪冇人影到相交上嚟呀！大家快啲起身跑啦！';

  if (submittedEntries.length > 0) {
    const best = submittedEntries[0];
    bestPlayerId = best.playerId;
    const bestPlayer = state.players[best.playerId];
    if (bestPlayer?.teamId) {
      next = awardTeamChips(
        next,
        bestPlayer.teamId,
        4,
        `${bestPlayer.name} 搵色影相奪冠（${best.matchScore} 分）`,
        now,
        best.playerId,
      );
    }

    // Worst player: someone who failed to submit (if any), else lowest score (when >= 2 players)
    if (missingPids.length > 0) {
      worstPlayerId = missingPids[0];
      const worstPlayer = state.players[worstPlayerId];
      next = recordPlayerDrink(
        next,
        worstPlayerId,
        1,
        `搵色影相超時交白卷（目標：${game.targetColorName}）`,
        now,
      );
      headline = `🏆 ${best.playerName} 以 ${best.matchScore} 分稱霸贏 +4 籌碼！💀 最差係 ${worstPlayer?.name ?? '玩家'} 連相都影唔切交白卷，直接 0 分罰飲 1 杯！`;
    } else if (submittedEntries.length >= 2) {
      const worst = submittedEntries[submittedEntries.length - 1];
      worstPlayerId = worst.playerId;
      next = recordPlayerDrink(
        next,
        worst.playerId,
        1,
        `搵色影相包尾（${worst.matchScore} 分・影咗${worst.detectedColorName}）`,
        now,
      );
      headline = `🏆 ${best.playerName}（${best.matchScore} 分）鷹眼奪冠贏 +4 籌碼！💀 系統點評影得最差係 ${worst.playerName}（只得 ${worst.matchScore} 分）——叫你影${game.targetColorName}，你影嚿「${worst.detectedColorName}」上嚟，罰飲 1 杯！`;
    } else {
      headline = `📸 ${best.playerName} 拎到 ${best.matchScore} 分！系統評語：${best.roast}`;
    }
  } else if (missingPids.length > 0) {
    worstPlayerId = missingPids[0];
    headline = `😂 全場超時交白卷！一齊罰飲 1 啖再影過！`;
  }

  const nextGame: ColorSnapGameState = {
    ...game,
    phase: 'JUDGED',
    phaseDeadline: null,
    bestPlayerId,
    worstPlayerId,
    verdictHeadline: headline,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(next, headline, 'celebrate', now);
  return next;
}

export function reduceColorSnap(
  state: RoomState,
  game: ColorSnapGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_DURATION') {
    const raw = Number(payload.sec || 45);
    const sec: 30 | 45 | 60 = raw === 30 ? 30 : raw === 60 ? 60 : 45;
    const nextGame: ColorSnapGameState = {
      ...game,
      durationSec: sec,
      phaseDeadline: game.phase === 'HUNTING' ? now + sec * 1000 : game.phaseDeadline,
    };
    return sayMc({ ...state, activeGame: nextGame }, `影相限時已改為 ${sec} 秒！`, 'calm', now);
  }

  if (op === 'SUBMIT_PHOTO' && game.phase === 'HUNTING') {
    const actor = state.players[playerId];
    if (!actor) return state;
    const imageDataUrl = typeof payload.imageDataUrl === 'string' ? payload.imageDataUrl.slice(0, 32000) : '';
    if (!imageDataUrl.startsWith('data:image/')) return state;
    const matchScore = Math.max(0, Math.min(100, Math.round(Number(payload.matchScore) || 0)));
    const coveragePct = Math.max(0, Math.min(100, Math.round(Number(payload.coveragePct) || 0)));
    const detectedHex = typeof payload.detectedHex === 'string' ? payload.detectedHex.slice(0, 12) : '#888888';
    const detectedColorName = typeof payload.detectedColorName === 'string' ? payload.detectedColorName.slice(0, 20) : '神秘色';

    const submission: ColorSnapSubmission = {
      playerId,
      playerName: actor.name,
      imageDataUrl,
      matchScore,
      coveragePct,
      detectedHex,
      detectedColorName,
      roast: buildIndividualRoast(matchScore, game.targetColorName, detectedColorName, coveragePct),
      submittedAt: now,
    };

    const nextSubmissions = { ...game.submissions, [playerId]: submission };
    const nextGame: ColorSnapGameState = {
      ...game,
      submissions: nextSubmissions,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    next = pushLog(next, `📸 ${actor.avatar} ${actor.name} 已提交搵色相片`, 'game', now);

    const pids = getSortedPlayerIds(state);
    if (pids.length > 0 && pids.every((pid) => Boolean(nextSubmissions[pid]))) {
      return judgeColorSnapRound(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_JUDGE' && game.phase === 'HUNTING') {
    return judgeColorSnapRound(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createColorRound(game.round + 1, game.durationSec, game.usedColorIds, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(
      next,
      `搵色影相第 ${nextGame.round} 局！今次要搵「${nextGame.targetColorName}」！限時 ${nextGame.durationSec} 秒，即刻跑！`,
      'hype',
      now,
    );
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'color_snap',
      `限時搵色影相大賽完成 ${game.round} 局全屋大搜查！`,
      [],
      now,
    );
  }

  return state;
}

export function tickColorSnap(state: RoomState, game: ColorSnapGameState, now: number): RoomState {
  if (game.phase === 'HUNTING' && game.phaseDeadline && now >= game.phaseDeadline) {
    return judgeColorSnapRound(state, game, now);
  }
  return state;
}
