import { TAIKO_SONGS } from '../../lib/taikoAudio';
import type { RoomState, TaikoDrumGameState, TaikoPlayerScore, TaikoSongId } from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

function createSetupState(round: number, songId: TaikoSongId): TaikoDrumGameState {
  const song = TAIKO_SONGS[songId];
  return {
    gameId: 'taiko_drum',
    round,
    songId,
    durationSec: song.durationSec,
    phase: 'SETUP',
    countdownEndAt: null,
    songStartedAt: null,
    phaseDeadline: null,
    scores: {},
    headline: null,
  };
}

export function initTaikoDrum(state: RoomState, now: number): RoomState {
  const game = createSetupState(1, 'matsuri');
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  return sayMc(
    next,
    '太鼓之達人手機鼓棍節拍祭開波！大家先喺手機解鎖陀螺儀，揸實部手機當鼓棍——直劈向下揮係紅色「咚」、側掃係藍色「咔」，準備打爆 1 分鐘祭典樂曲！',
    'welcome',
    now,
  );
}

function settleTaiko(state: RoomState, game: TaikoDrumGameState, now: number): RoomState {
  const ranked = Object.values(game.scores).sort((a, b) => b.score - a.score);
  let next: RoomState = state;
  let headline = '🥁 60 秒太鼓祭典完滿落幕！';

  if (ranked.length > 0) {
    const champ = ranked[0];
    const cp = next.players[champ.playerId];
    if (cp?.teamId && champ.score > 0) {
      next = awardTeamChips(
        next,
        cp.teamId,
        5,
        `${cp.name} 太鼓之達人奪冠 (${champ.score} 分 · 最高 ${champ.maxCombo} 連擊)`,
        now,
        cp.id,
      );
    }
    if (ranked.length >= 2) {
      const last = ranked[ranked.length - 1];
      if (last.playerId !== champ.playerId && next.players[last.playerId]) {
        next = recordPlayerDrink(
          next,
          last.playerId,
          1,
          `太鼓之達人節拍包尾 (${last.score} 分)`,
          now,
        );
        headline = `🏆 太鼓達人：${champ.playerName}（${champ.score.toLocaleString()} 分・最高 ${champ.maxCombo} 連擊，贏 +5 籌碼！）｜ 💀 包尾：${last.playerName}（${last.score.toLocaleString()} 分，罰飲 1 杯！）`;
      } else {
        headline = `🏆 太鼓達人：${champ.playerName} 狂掃 ${champ.score.toLocaleString()} 分（最高 ${champ.maxCombo} 連擊，+5 籌碼！）`;
      }
    } else {
      headline = `🥁 ${champ.playerName} 完賽！總分 ${champ.score.toLocaleString()} 分（良 ${champ.great} / 可 ${champ.good} / 最高 ${champ.maxCombo} 連擊）！`;
    }
  }

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'SETTLED',
      countdownEndAt: null,
      phaseDeadline: null,
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceTaikoDrum(
  state: RoomState,
  game: TaikoDrumGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_SONG') {
    const raw = String(payload.songId || 'matsuri');
    const songId: TaikoSongId = raw === 'guren' ? 'guren' : raw === 'oni' ? 'oni' : 'matsuri';
    const nextGame = createSetupState(game.round, songId);
    return emitCue({ ...state, activeGame: nextGame }, 'tick', now);
  }

  if (op === 'START_SONG' && (game.phase === 'SETUP' || game.phase === 'SETTLED')) {
    const song = TAIKO_SONGS[game.songId];
    const nextGame: TaikoDrumGameState = {
      ...game,
      round: game.phase === 'SETTLED' ? game.round + 1 : game.round,
      durationSec: song.durationSec,
      phase: 'COUNTDOWN',
      countdownEndAt: now + 3000,
      songStartedAt: null,
      phaseDeadline: null,
      scores: {},
      headline: null,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    return sayMc(next, `《${song.title}》準備！揸實手機鼓棍，3、2、1，開打！`, 'hype', now);
  }

  if (op === 'SYNC_SCORE' && (game.phase === 'PLAYING' || game.phase === 'SETTLED')) {
    const actor = state.players[playerId];
    const playerName = actor?.name ?? (playerId === 'tv_system' ? '大電視試玩' : '鼓手');
    const score = Math.max(0, Math.min(999999, Math.round(Number(payload.score) || 0)));
    const combo = Math.max(0, Math.min(999, Math.round(Number(payload.combo) || 0)));
    const maxCombo = Math.max(combo, Math.min(999, Math.round(Number(payload.maxCombo) || 0)));
    const great = Math.max(0, Math.round(Number(payload.great) || 0));
    const good = Math.max(0, Math.round(Number(payload.good) || 0));
    const miss = Math.max(0, Math.round(Number(payload.miss) || 0));
    const rolls = Math.max(0, Math.round(Number(payload.rolls) || 0));
    const lastHitKind =
      payload.lastHitKind === 'don' || payload.lastHitKind === 'ka' || payload.lastHitKind === 'roll'
        ? payload.lastHitKind
        : undefined;
    const lastJudge =
      payload.lastJudge === 'GREAT' ||
      payload.lastJudge === 'GOOD' ||
      payload.lastJudge === 'MISS' ||
      payload.lastJudge === 'ROLL'
        ? payload.lastJudge
        : undefined;

    const entry: TaikoPlayerScore = {
      playerId,
      playerName,
      score,
      combo,
      maxCombo,
      great,
      good,
      miss,
      rolls,
      lastHitKind,
      lastJudge,
      updatedAt: now,
    };

    return {
      ...state,
      activeGame: {
        ...game,
        scores: {
          ...game.scores,
          [playerId]: entry,
        },
      },
    };
  }

  if (op === 'FORCE_SETTLE' && game.phase === 'PLAYING') {
    return settleTaiko(state, game, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'taiko_drum',
      game.headline ?? `太鼓之達人完成 ${game.round} 首祭典樂曲！`,
      [],
      now,
    );
  }

  return state;
}

export function tickTaikoDrum(state: RoomState, game: TaikoDrumGameState, now: number): RoomState {
  if (game.phase === 'COUNTDOWN' && game.countdownEndAt && now >= game.countdownEndAt) {
    const song = TAIKO_SONGS[game.songId];
    return {
      ...state,
      activeGame: {
        ...game,
        phase: 'PLAYING',
        countdownEndAt: null,
        songStartedAt: now,
        phaseDeadline: now + song.durationSec * 1000,
      },
    };
  }

  if (game.phase === 'PLAYING' && game.phaseDeadline && now >= game.phaseDeadline + 1200) {
    return settleTaiko(state, game, now);
  }

  return state;
}
