import { INTRO_SONG_TRACKS, pickRandom } from '../../data/gameContent';
import type { IntroSongGameState, RoomState } from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

function pickTrack(
  playlist: IntroSongGameState['playlist'],
  usedTrackIds: string[],
) {
  const byCategory =
    playlist === 'all'
      ? INTRO_SONG_TRACKS
      : INTRO_SONG_TRACKS.filter((t) => t.category === playlist);
  const unused = byCategory.filter((t) => !usedTrackIds.includes(t.id));
  const pool = unused.length > 0 ? unused : byCategory.length > 0 ? byCategory : INTRO_SONG_TRACKS;
  return pickRandom(pool);
}

function buildRound(
  round: number,
  playlist: IntroSongGameState['playlist'],
  mode: IntroSongGameState['mode'],
  usedTrackIds: string[],
  playNonce: number,
): IntroSongGameState {
  const track = pickTrack(playlist, usedTrackIds);
  const nextUsed = usedTrackIds.includes(track.id)
    ? [track.id]
    : [...usedTrackIds, track.id];
  return {
    gameId: 'intro_song',
    playlist,
    mode,
    round,
    trackId: track.id,
    trackTitle: track.title,
    artist: track.artist,
    year: track.year,
    searchQuery: track.searchQuery,
    hint: track.hint,
    lyricHint: track.lyricHint,
    clipSec: 3,
    playNonce,
    status: 'OPEN_BUZZ',
    buzzes: [],
    judgeVotes: {},
    phaseDeadline: null,
    usedTrackIds: nextUsed,
    lastOutcome: null,
  };
}

export function initIntroSong(state: RoomState, now: number): RoomState {
  const game = buildRound(1, 'all', 'itunes_preview', [], 1);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  next = sayMc(
    next,
    '3 秒前奏估歌仔開波！大電視即將播第 1 首 3 秒前奏，聽到歌名即刻狂撳手機搶答！',
    'hype',
    now,
  );
  return next;
}

function resolveIntroSongJudging(state: RoomState, game: IntroSongGameState, now: number): RoomState {
  const fastest = game.buzzes[0];
  const answerText = `《${game.trackTitle}》— ${game.artist}`;
  if (!fastest) {
    const nextGame: IntroSongGameState = {
      ...game,
      status: 'REVEALED',
      phaseDeadline: null,
      lastOutcome: `無人搶答！正確答案係 ${answerText}`,
    };
    return sayMc({ ...state, activeGame: nextGame }, `開估！呢首歌係 ${game.artist} 嘅 ${game.trackTitle}！`, 'calm', now);
  }

  const votes = Object.values(game.judgeVotes);
  const yesCount = votes.filter((v) => v === 'correct').length;
  const noCount = votes.filter((v) => v === 'wrong').length;
  const isCorrect = yesCount >= noCount;

  let next: RoomState = state;
  if (isCorrect) {
    if (fastest.teamId) {
      next = awardTeamChips(
        next,
        fastest.teamId,
        3,
        `${fastest.playerName} 3 秒估歌仔答啱《${game.trackTitle}》`,
        now,
        fastest.playerId,
      );
    }
    next = emitCue(next, 'fanfare', now);
  } else {
    next = recordPlayerDrink(next, fastest.playerId, 1, `3 秒估歌仔搶答答錯`, now);
    next = emitCue(next, 'explosion', now);
  }

  const outcome = isCorrect
    ? `✅ 全場認證 ${fastest.playerName} 估中歌名 ${game.mode === 'external' ? '' : answerText}！團隊 +3 籌碼！`
    : `❌ ${fastest.playerName} 估錯歌名！罰飲 1 杯！${game.mode === 'external' ? '' : `正確答案：${answerText}`}`;

  const nextGame: IntroSongGameState = {
    ...game,
    status: 'REVEALED',
    phaseDeadline: null,
    lastOutcome: outcome,
  };
  next = { ...next, activeGame: nextGame };
  next = sayMc(next, outcome, isCorrect ? 'celebrate' : 'warning', now);
  return next;
}

export function reduceIntroSong(
  state: RoomState,
  game: IntroSongGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_PLAYLIST') {
    const pl = String(payload.playlist || 'all') as IntroSongGameState['playlist'];
    const valid = ['all', 'cantopop', 'new_hk', 'mandarin_anime'].includes(pl) ? pl : 'all';
    const nextGame = buildRound(game.round, valid, game.mode, [], game.playNonce + 1);
    return sayMc({ ...state, activeGame: nextGame }, '已切換歌單並抽出新歌，準備聽 3 秒前奏估歌名！', 'calm', now);
  }

  if (op === 'TOGGLE_MODE') {
    const nextMode: IntroSongGameState['mode'] =
      game.mode === 'itunes_preview' ? 'external' : 'itunes_preview';
    const nextGame: IntroSongGameState = {
      ...game,
      mode: nextMode,
      status: 'OPEN_BUZZ',
      buzzes: [],
      judgeVotes: {},
      phaseDeadline: null,
      lastOutcome: null,
      playNonce: nextMode === 'itunes_preview' ? game.playNonce + 1 : game.playNonce,
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      nextMode === 'external'
        ? '已轉用外播 Spotify / YouTube 模式！現場播前奏，全員手機搶答估歌名！'
        : '已切返系統內置 3 秒原聲前奏模式！',
      'calm',
      now,
    );
  }

  if (op === 'PLAY_CLIP') {
    const rawSec = Number(payload.clipSec || 3);
    const clipSec: 3 | 6 | 10 = rawSec === 10 ? 10 : rawSec === 6 ? 6 : 3;
    const nextGame: IntroSongGameState = {
      ...game,
      clipSec,
      playNonce: game.playNonce + 1,
    };
    return { ...state, activeGame: nextGame };
  }

  if (op === 'REOPEN_BUZZ' && game.status === 'JUDGING') {
    const nextGame: IntroSongGameState = {
      ...game,
      status: 'OPEN_BUZZ',
      buzzes: [],
      judgeVotes: {},
      phaseDeadline: null,
    };
    return sayMc({ ...state, activeGame: nextGame }, '重新打開搶答閘口，繼續聽前奏估歌名！', 'hype', now);
  }

  if (op === 'BUZZ') {
    if (game.status !== 'OPEN_BUZZ') return state;
    const actor = state.players[playerId];
    if (!actor) return state;
    if (game.buzzes.some((b) => b.playerId === playerId)) return state;
    const nextBuzzes = [
      ...game.buzzes,
      { playerId, playerName: actor.name, teamId: actor.teamId, buzzedAt: now },
    ];
    const isFirst = nextBuzzes.length === 1;
    const nextGame: IntroSongGameState = {
      ...game,
      buzzes: nextBuzzes,
      status: isFirst ? 'JUDGING' : game.status,
      judgeVotes: isFirst ? {} : game.judgeVotes,
      phaseDeadline: isFirst ? now + 18000 : game.phaseDeadline,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    if (isFirst) {
      next = emitCue(next, 'buzz', now);
      next = sayMc(
        next,
        `叮咚！${actor.name} 最快搶到！快啲大聲講出歌名（唔使唱歌詞），全場手機做裁判！`,
        'warning',
        now,
      );
    }
    return next;
  }

  if (op === 'JUDGE') {
    if (game.status !== 'JUDGING') return state;
    const fastest = game.buzzes[0];
    if (fastest && fastest.playerId === playerId) return state;
    const verdict: 'correct' | 'wrong' = payload.verdict === 'wrong' ? 'wrong' : 'correct';
    // TV direct override if playerId is tv_system
    if (playerId === 'tv_system') {
      const forcedGame: IntroSongGameState = {
        ...game,
        judgeVotes: { tv_system: verdict },
      };
      return resolveIntroSongJudging({ ...state, activeGame: forcedGame }, forcedGame, now);
    }
    const nextVotes: IntroSongGameState['judgeVotes'] = { ...game.judgeVotes, [playerId]: verdict };
    const nextGame: IntroSongGameState = { ...game, judgeVotes: nextVotes };
    const next: RoomState = { ...state, activeGame: nextGame };
    const eligibleJudges = Math.max(1, Object.keys(state.players).length - 1);
    if (Object.keys(nextVotes).length >= eligibleJudges) {
      return resolveIntroSongJudging(next, nextGame, now);
    }
    return next;
  }

  if (op === 'REVEAL_NOW') {
    const answerText = `《${game.trackTitle}》— ${game.artist}（${game.year}）`;
    const nextGame: IntroSongGameState = {
      ...game,
      status: 'REVEALED',
      phaseDeadline: null,
      lastOutcome: `開估答案：${answerText}`,
    };
    return sayMc({ ...state, activeGame: nextGame }, `開估！呢首歌係 ${game.artist} 嘅 ${game.trackTitle}！`, 'calm', now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = buildRound(
      game.round + 1,
      game.playlist,
      game.mode,
      game.usedTrackIds,
      game.playNonce + 1,
    );
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(next, `第 ${nextGame.round} 首 3 秒前奏準備好！聽清楚即刻搶答！`, 'hype', now);
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'intro_song',
      `3 秒前奏估歌仔一共聽咗 ${game.round} 首金曲大比拼！`,
      [],
      now,
    );
  }

  return state;
}

export function tickIntroSong(state: RoomState, game: IntroSongGameState, now: number): RoomState {
  if (game.status === 'JUDGING' && game.phaseDeadline && now >= game.phaseDeadline) {
    return resolveIntroSongJudging(state, game, now);
  }
  return state;
}
