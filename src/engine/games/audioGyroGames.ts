import {
  DECIBEL_SNIPER_PROMPTS,
  DONT_LAUGH_GAGS,
  LONG_NOTE_CHANTS,
  REVERSE_VOICE_PROMPTS,
  STEADY_HAND_MISSIONS,
  pickRandom,
} from '../../data/gameContent';
import type {
  DecibelSniperGameState,
  DontLaughGameState,
  LongNoteGameState,
  ReverseVoiceGameState,
  RoomState,
  SteadyHandGameState,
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

/* ==================== 1. REVERSE VOICE (倒帶廣東話傳聲筒) ==================== */

function createReverseVoiceRound(
  state: RoomState,
  round: number,
  usedPrompts: string[],
  now: number,
): ReverseVoiceGameState {
  const unused = REVERSE_VOICE_PROMPTS.filter((p) => !usedPrompts.includes(p.text));
  const picked = pickRandom(unused.length > 0 ? unused : REVERSE_VOICE_PROMPTS);
  const nextUsed = unused.length > 0 ? [...usedPrompts, picked.text] : [picked.text];
  const pids = getSortedPlayerIds(state);
  const speakerId = pids.length > 0 ? pids[(round - 1) % pids.length] : null;
  const mimickerId = pids.length >= 2 ? pids[round % pids.length] : speakerId;

  void now;
  return {
    gameId: 'reverse_voice',
    round,
    speakerId,
    mimickerId,
    promptText: picked.text,
    promptCategory: picked.category,
    phase: 'RECORD_ORIGINAL',
    originalAudioUrl: null,
    reversedAudioUrl: null,
    restoredAudioUrl: null,
    votes: {},
    outcomeText: null,
    usedPrompts: nextUsed,
  };
}

export function initReverseVoice(state: RoomState, now: number): RoomState {
  const game = createReverseVoiceRound(state, 1, [], now);
  const speaker = game.speakerId ? state.players[game.speakerId]?.name : '玩家 A';
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  return sayMc(
    next,
    `倒帶廣東話傳聲筒開波！先由 ${speaker} 喺手機秘密錄一句廣東話，系統即刻倒轉變外星文考下家！`,
    'hype',
    now,
  );
}

function settleReverseVoice(state: RoomState, game: ReverseVoiceGameState, passed: boolean, now: number): RoomState {
  let next: RoomState = state;
  const mimicker = game.mimickerId ? next.players[game.mimickerId] : null;
  const speaker = game.speakerId ? next.players[game.speakerId] : null;
  let outcome = '';

  if (passed) {
    const awardedTeams = new Set<string>();
    for (const p of [mimicker, speaker]) {
      if (p?.teamId && !awardedTeams.has(p.teamId)) {
        awardedTeams.add(p.teamId);
        next = awardTeamChips(next, p.teamId, 4, `${p.name} 倒帶廣東話神還原《${game.promptText}》`, now, p.id);
      }
    }
    outcome = `🏆 神還原成功！聽得出係「${game.promptText}」！拍檔贏走 +4 籌碼！`;
    next = emitCue(next, 'fanfare', now);
  } else {
    if (mimicker) {
      next = recordPlayerDrink(next, mimicker.id, 1, `倒帶廣東話變外星文《${game.promptText}》`, now);
    }
    outcome = `👽 徹底變咗外星文！原句其實係「${game.promptText}」，${mimicker?.name ?? '模仿者'} 罰飲 1 杯！`;
    next = emitCue(next, 'explosion', now);
  }

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'SETTLED',
      outcomeText: outcome,
    },
  };
  return sayMc(next, outcome, passed ? 'celebrate' : 'warning', now);
}

export function reduceReverseVoice(
  state: RoomState,
  game: ReverseVoiceGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SHUFFLE_PAIR' && game.phase === 'RECORD_ORIGINAL') {
    const pids = getSortedPlayerIds(state);
    if (pids.length === 0) return state;
    const idx = Math.floor(Math.random() * pids.length);
    const speakerId = pids[idx];
    const mimickerId = pids.length >= 2 ? pids[(idx + 1) % pids.length] : speakerId;
    return {
      ...state,
      activeGame: { ...game, speakerId, mimickerId },
    };
  }

  if (op === 'NEXT_PROMPT' && game.phase === 'RECORD_ORIGINAL') {
    const picked = pickRandom(REVERSE_VOICE_PROMPTS);
    return {
      ...state,
      activeGame: { ...game, promptText: picked.text, promptCategory: picked.category },
    };
  }

  if (op === 'SUBMIT_ORIGINAL' && game.phase === 'RECORD_ORIGINAL') {
    const reversedAudioUrl = typeof payload.reversedAudioUrl === 'string' ? payload.reversedAudioUrl.slice(0, 62000) : '';
    const originalAudioUrl = typeof payload.originalAudioUrl === 'string' ? payload.originalAudioUrl.slice(0, 62000) : null;
    if (!reversedAudioUrl.startsWith('data:audio/')) return state;
    const mimickerName = game.mimickerId ? state.players[game.mimickerId]?.name ?? '下家' : '下家';
    const nextGame: ReverseVoiceGameState = {
      ...game,
      phase: 'RECORD_MIMIC',
      originalAudioUrl,
      reversedAudioUrl,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'card', now);
    return sayMc(
      next,
      `外星文倒帶音準備好啦！請 ${mimickerName} 聽清楚大電視同手機段倒帶聲，跟住學返錄一次！`,
      'hype',
      now,
    );
  }

  if (op === 'SUBMIT_MIMIC' && game.phase === 'RECORD_MIMIC') {
    const restoredAudioUrl = typeof payload.restoredAudioUrl === 'string' ? payload.restoredAudioUrl.slice(0, 62000) : '';
    if (!restoredAudioUrl.startsWith('data:audio/')) return state;
    const nextGame: ReverseVoiceGameState = {
      ...game,
      phase: 'JUDGE',
      restoredAudioUrl,
      votes: {},
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'fanfare', now);
    return sayMc(
      next,
      `奇蹟時刻！系統已經將模仿錄音倒轉返正！快啲喺大電視播嚟聽下似唔似原句「${game.promptText}」再投票！`,
      'celebrate',
      now,
    );
  }

  if (op === 'VOTE_VERDICT' && game.phase === 'JUDGE') {
    const v: 'pass' | 'fail' = payload.verdict === 'pass' ? 'pass' : 'fail';
    const nextVotes = { ...game.votes, [playerId]: v };
    const nextGame: ReverseVoiceGameState = { ...game, votes: nextVotes };
    const totalVoters = Math.max(1, Object.keys(state.players).length);
    const yes = Object.values(nextVotes).filter((x) => x === 'pass').length;
    const no = Object.values(nextVotes).filter((x) => x === 'fail').length;
    if (yes + no >= totalVoters) {
      return settleReverseVoice(state, nextGame, yes >= no, now);
    }
    return emitCue({ ...state, activeGame: nextGame }, 'tick', now);
  }

  if (op === 'SETTLE_JUDGE' && game.phase === 'JUDGE') {
    const passed = payload.verdict === 'pass';
    return settleReverseVoice(state, game, passed, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createReverseVoiceRound(state, game.round + 1, game.usedPrompts, now);
    const speaker = nextGame.speakerId ? state.players[nextGame.speakerId]?.name : '下位玩家';
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    return sayMc(next, `倒帶廣東話第 ${nextGame.round} 局！輪到 ${speaker} 秘密錄原句！`, 'hype', now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'reverse_voice', `倒帶廣東話完成 ${game.round} 局爆笑外星文！`, [], now);
  }

  return state;
}

/* ==================== 2. LONG NOTE (丹田拉長音大賽) ==================== */

export function initLongNote(state: RoomState, now: number): RoomState {
  const chant = pickRandom(LONG_NOTE_CHANTS);
  const game: LongNoteGameState = {
    gameId: 'long_note',
    round: 1,
    chantPrompt: chant,
    phase: 'RECORDING',
    phaseDeadline: now + 90000,
    submissions: {},
    headline: null,
  };
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  return sayMc(
    next,
    `丹田拉長音大賽開波！今局口號係 ${chant}！對住手機咪一口氣拉到底，最短氣即罰飲！`,
    'hype',
    now,
  );
}

function revealLongNote(state: RoomState, game: LongNoteGameState, now: number): RoomState {
  const ranked = Object.values(game.submissions).sort((a, b) => b.durationMs - a.durationMs);
  let next: RoomState = state;
  let headline = '本局無人提交拉長音紀錄！';

  if (ranked.length > 0) {
    const best = ranked[0];
    const bp = next.players[best.playerId];
    if (bp?.teamId) {
      next = awardTeamChips(
        next,
        bp.teamId,
        4,
        `${bp.name} 丹田拉長音奪冠（${(best.durationMs / 1000).toFixed(2)} 秒）`,
        now,
        bp.id,
      );
    }
    if (ranked.length >= 2) {
      const worst = ranked[ranked.length - 1];
      next = recordPlayerDrink(
        next,
        worst.playerId,
        1,
        `丹田拉長音最短氣（僅撐 ${(worst.durationMs / 1000).toFixed(2)} 秒）`,
        now,
      );
      headline = `🫁 肺活量之王：${best.playerName}（${(best.durationMs / 1000).toFixed(2)} 秒，+4 籌碼）！💀 最短氣：${worst.playerName}（僅 ${(worst.durationMs / 1000).toFixed(2)} 秒，罰飲 1 杯！）`;
    } else {
      headline = `🫁 ${best.playerName} 一口氣拉足 ${(best.durationMs / 1000).toFixed(2)} 秒！贏 +4 籌碼！`;
    }
  }

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'REVEALED',
      phaseDeadline: null,
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceLongNote(
  state: RoomState,
  game: LongNoteGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SUBMIT_NOTE' && game.phase === 'RECORDING') {
    const actor = state.players[playerId];
    if (!actor) return state;
    const durationMs = Math.max(100, Math.min(60000, Math.round(Number(payload.durationMs) || 0)));
    const avgDb = Math.max(35, Math.min(100, Math.round(Number(payload.avgDb) || 65)));
    const nextSubs = {
      ...game.submissions,
      [playerId]: { playerId, playerName: actor.name, durationMs, avgDb, submittedAt: now },
    };
    const nextGame: LongNoteGameState = { ...game, submissions: nextSubs };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    next = pushLog(next, `🫁 ${actor.avatar} ${actor.name} 一口氣拉咗 ${(durationMs / 1000).toFixed(2)} 秒！`, 'game', now);

    const pids = getSortedPlayerIds(state);
    if (pids.length > 0 && pids.every((id) => Boolean(nextSubs[id]))) {
      return revealLongNote(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_REVEAL' && game.phase === 'RECORDING') {
    return revealLongNote(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const chant = pickRandom(LONG_NOTE_CHANTS);
    const nextGame: LongNoteGameState = {
      gameId: 'long_note',
      round: game.round + 1,
      chantPrompt: chant,
      phase: 'RECORDING',
      phaseDeadline: now + 90000,
      submissions: {},
      headline: null,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    return sayMc(next, `拉長音第 ${nextGame.round} 局！今局口號：${chant}！吸飽氣準備！`, 'hype', now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'long_note', `丹田拉長音大賽完成 ${game.round} 局肺活量對決！`, [], now);
  }
  return state;
}

export function tickLongNote(state: RoomState, game: LongNoteGameState, now: number): RoomState {
  if (game.phase === 'RECORDING' && game.phaseDeadline && now >= game.phaseDeadline) {
    return revealLongNote(state, game, now);
  }
  return state;
}

/* ==================== 3. DECIBEL SNIPER (分貝神射手) ==================== */

function createDecibelRound(round: number, now: number): DecibelSniperGameState {
  const picked = pickRandom(DECIBEL_SNIPER_PROMPTS);
  return {
    gameId: 'decibel_sniper',
    round,
    targetDb: picked.targetDb,
    phrase: picked.phrase,
    vibe: picked.vibe,
    phase: 'SHOOTING',
    phaseDeadline: now + 60000,
    submissions: {},
    headline: null,
  };
}

export function initDecibelSniper(state: RoomState, now: number): RoomState {
  const game = createDecibelRound(1, now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'buzz', now);
  return sayMc(
    next,
    `分貝神射手第 1 局！目標係精準講出 ${game.targetDb} 分貝！台詞係 ${game.phrase}，頭 0.8 秒後數值隱形！`,
    'hype',
    now,
  );
}

function revealDecibelSniper(state: RoomState, game: DecibelSniperGameState, now: number): RoomState {
  const ranked = Object.values(game.submissions).sort((a, b) => a.diffDb - b.diffDb);
  let next: RoomState = state;
  let headline = '本局暫時無人交音量成績！';

  if (ranked.length > 0) {
    const best = ranked[0];
    const bp = next.players[best.playerId];
    if (bp?.teamId) {
      next = awardTeamChips(
        next,
        bp.teamId,
        4,
        `${bp.name} 分貝神射手最準（${best.measuredDb} dB，誤差 ${best.diffDb} dB）`,
        now,
        bp.id,
      );
    }
    if (ranked.length >= 2) {
      const worst = ranked[ranked.length - 1];
      next = recordPlayerDrink(
        next,
        worst.playerId,
        1,
        `分貝神射手誤差最大（${worst.measuredDb} dB，偏離 ${worst.diffDb} dB）`,
        now,
      );
      headline = `🎯 神射手：${best.playerName}（${best.measuredDb} dB，誤差僅 ${best.diffDb} dB，+4 籌碼）！💀 包尾：${worst.playerName}（${worst.measuredDb} dB，罰飲 1 杯！）`;
    } else {
      headline = `🎯 ${best.playerName} 錄得 ${best.measuredDb} dB（誤差 ${best.diffDb} dB）！贏 +4 籌碼！`;
    }
  }

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'REVEALED',
      phaseDeadline: null,
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceDecibelSniper(
  state: RoomState,
  game: DecibelSniperGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SUBMIT_DB' && game.phase === 'SHOOTING') {
    const actor = state.players[playerId];
    if (!actor) return state;
    const measuredDb = Math.max(35, Math.min(100, Math.round(Number(payload.measuredDb) * 10) / 10));
    const diffDb = Math.round(Math.abs(measuredDb - game.targetDb) * 10) / 10;
    const nextSubs = {
      ...game.submissions,
      [playerId]: { playerId, playerName: actor.name, measuredDb, diffDb, submittedAt: now },
    };
    const nextGame: DecibelSniperGameState = { ...game, submissions: nextSubs };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'tick', now);
    next = pushLog(next, `🔊 ${actor.avatar} ${actor.name} 已鎖定音量成績！`, 'game', now);

    const pids = getSortedPlayerIds(state);
    if (pids.length > 0 && pids.every((id) => Boolean(nextSubs[id]))) {
      return revealDecibelSniper(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_REVEAL' && game.phase === 'SHOOTING') {
    return revealDecibelSniper(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createDecibelRound(game.round + 1, now);
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    return sayMc(
      next,
      `分貝神射手第 ${nextGame.round} 局！今次目標係 ${nextGame.targetDb} dB，台詞：${nextGame.phrase}`,
      'hype',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'decibel_sniper', `分貝神射手完成 ${game.round} 局精準控音大戰！`, [], now);
  }
  return state;
}

export function tickDecibelSniper(state: RoomState, game: DecibelSniperGameState, now: number): RoomState {
  if (game.phase === 'SHOOTING' && game.phaseDeadline && now >= game.phaseDeadline) {
    return revealDecibelSniper(state, game, now);
  }
  return state;
}

/* ==================== 4. DON'T LAUGH (忍笑特工) ==================== */

function createDontLaughRound(
  round: number,
  sensitivity: 'strict' | 'normal' | 'chill',
  durationSec: 45 | 60 | 90,
  usedGags: string[],
): DontLaughGameState {
  const unused = DONT_LAUGH_GAGS.filter((g) => !usedGags.includes(g));
  const gag = pickRandom(unused.length > 0 ? unused : DONT_LAUGH_GAGS);
  const nextUsed = unused.length > 0 ? [...usedGags, gag] : [gag];
  return {
    gameId: 'dont_laugh',
    round,
    sensitivity,
    durationSec,
    currentGag: gag,
    phase: 'READY',
    phaseDeadline: null,
    busted: {},
    headline: null,
    usedGags: nextUsed,
  };
}

export function initDontLaugh(state: RoomState, now: number): RoomState {
  const game = createDontLaughRound(1, 'normal', 60, []);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'tick', now);
  return sayMc(
    next,
    '忍笑特工準備！大家喺手機開好靜音雷達，大電視撳開始後千祈唔准笑出聲，一爆笑即響警報罰飲！',
    'welcome',
    now,
  );
}

function settleDontLaugh(state: RoomState, game: DontLaughGameState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const survivors = pids.filter((id) => !game.busted[id]);
  let next: RoomState = state;
  const awardedTeams = new Set<string>();

  for (const pid of survivors) {
    const p = next.players[pid];
    if (p?.teamId && !awardedTeams.has(p.teamId)) {
      awardedTeams.add(p.teamId);
      next = awardTeamChips(next, p.teamId, 3, `忍笑特工成功忍到尾`, now, pid);
    }
  }

  const survivorNames = survivors.map((id) => next.players[id]?.name ?? '特工').join('、');
  const bustedCount = Object.keys(game.busted).length;
  const headline =
    survivors.length > 0
      ? `🤫 忍笑神人：${survivorNames} 零破功撐到尾（+3 籌碼）！共 ${bustedCount} 人爆笑出局罰飲！`
      : `😂 全場全軍覆沒！冇一個人忍得到笑！`;

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'SETTLED',
      phaseDeadline: null,
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceDontLaugh(
  state: RoomState,
  game: DontLaughGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_SENSITIVITY') {
    const s = String(payload.sensitivity || 'normal');
    const sensitivity: 'strict' | 'normal' | 'chill' =
      s === 'strict' ? 'strict' : s === 'chill' ? 'chill' : 'normal';
    return { ...state, activeGame: { ...game, sensitivity } };
  }

  if (op === 'SET_DURATION') {
    const raw = Number(payload.sec || 60);
    const sec: 45 | 60 | 90 = raw === 45 ? 45 : raw === 90 ? 90 : 60;
    return { ...state, activeGame: { ...game, durationSec: sec } };
  }

  if (op === 'START_MONITORING' && game.phase === 'READY') {
    let next: RoomState = {
      ...state,
      activeGame: {
        ...game,
        phase: 'MONITORING',
        phaseDeadline: now + game.durationSec * 1000,
        busted: {},
      },
    };
    next = emitCue(next, 'buzz', now);
    return sayMc(next, `靜音雷達正式啟動！限時 ${game.durationSec} 秒，邊個笑出聲即響警報！`, 'hype', now);
  }

  if (op === 'NEXT_GAG') {
    const unused = DONT_LAUGH_GAGS.filter((g) => !game.usedGags.includes(g));
    const gag = pickRandom(unused.length > 0 ? unused : DONT_LAUGH_GAGS);
    const nextUsed = unused.length > 0 ? [...game.usedGags, gag] : [gag];
    return emitCue(
      { ...state, activeGame: { ...game, currentGag: gag, usedGags: nextUsed } },
      'card',
      now,
    );
  }

  if (op === 'REPORT_BUSTED' && game.phase === 'MONITORING') {
    const actor = state.players[playerId];
    if (!actor || game.busted[playerId]) return state;
    const peakDb = Math.round(Number(payload.peakDb) || 75);
    let next = recordPlayerDrink(state, playerId, 1, `忍笑特工爆笑破功（${peakDb} dB）`, now);
    const nextBusted = {
      ...game.busted,
      [playerId]: { playerId, playerName: actor.name, peakDb, at: now },
    };
    const nextGame: DontLaughGameState = { ...game, busted: nextBusted };
    next = { ...next, activeGame: nextGame };
    next = emitCue(next, 'explosion', now);
    next = sayMc(next, `🚨 爆笑警報！${actor.name} 忍唔住發出 ${peakDb} 分貝笑聲破功，即刻罰飲 1 杯！`, 'warning', now);

    const pids = getSortedPlayerIds(next);
    if (pids.length >= 2 && pids.every((id) => Boolean(nextBusted[id]))) {
      return settleDontLaugh(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_SETTLE' && game.phase === 'MONITORING') {
    return settleDontLaugh(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createDontLaughRound(game.round + 1, game.sensitivity, game.durationSec, game.usedGags);
    return sayMc({ ...state, activeGame: nextGame }, `忍笑特工第 ${nextGame.round} 局準備就緒！`, 'calm', now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'dont_laugh', `忍笑特工完成 ${game.round} 局笑聲雷達挑戰！`, [], now);
  }

  return state;
}

export function tickDontLaugh(state: RoomState, game: DontLaughGameState, now: number): RoomState {
  if (game.phase === 'MONITORING' && game.phaseDeadline && now >= game.phaseDeadline) {
    return settleDontLaugh(state, game, now);
  }
  return state;
}

/* ==================== 5. STEADY HAND (手震拆彈專家) ==================== */

function createSteadyHandRound(
  round: number,
  sensitivity: 'strict' | 'normal' | 'chill',
  usedMissions: string[],
): SteadyHandGameState {
  const unused = STEADY_HAND_MISSIONS.filter((m) => !usedMissions.includes(m.title));
  const picked = pickRandom(unused.length > 0 ? unused : STEADY_HAND_MISSIONS);
  const nextUsed = unused.length > 0 ? [...usedMissions, picked.title] : [picked.title];
  return {
    gameId: 'steady_hand',
    round,
    missionTitle: picked.title,
    missionEmoji: picked.emoji,
    missionDesc: picked.desc,
    durationSec: picked.durationSec,
    sensitivity,
    phase: 'READY',
    phaseDeadline: null,
    results: {},
    headline: null,
    usedMissions: nextUsed,
  };
}

export function initSteadyHand(state: RoomState, now: number): RoomState {
  const game = createSteadyHandRound(1, 'normal', []);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'tick', now);
  return sayMc(
    next,
    `手震拆彈專家第 1 關《${game.missionTitle}》！大家先喺手機解鎖陀螺儀感應，擺好姿勢再一齊開始倒數！`,
    'welcome',
    now,
  );
}

function settleSteadyHand(state: RoomState, game: SteadyHandGameState, now: number): RoomState {
  const results = Object.values(game.results);
  const survivors = results.filter((r) => r.status === 'survived').sort((a, b) => a.peakShake - b.peakShake);
  const exploded = results.filter((r) => r.status === 'exploded');

  let next: RoomState = state;
  const awardedTeams = new Set<string>();
  for (const s of survivors) {
    const p = next.players[s.playerId];
    if (p?.teamId && !awardedTeams.has(p.teamId)) {
      awardedTeams.add(p.teamId);
      next = awardTeamChips(next, p.teamId, 3, `${p.name} 拆彈成功（《${game.missionTitle}》）`, now, p.id);
    }
  }

  let headline = '本關拆彈結束！';
  if (survivors.length > 0) {
    headline = `🏆 最穩拆彈王：${survivors[0].playerName}（最高震幅僅 ${survivors[0].peakShake}%）！共 ${survivors.length} 人成功過關 (+3 籌碼)，${exploded.length} 人手震爆彈罰飲！`;
  } else if (exploded.length > 0) {
    headline = `💥 全場手震爆晒彈！冇一個人過到《${game.missionTitle}》！`;
  }

  next = {
    ...next,
    activeGame: {
      ...game,
      phase: 'SETTLED',
      phaseDeadline: null,
      headline,
    },
  };
  next = emitCue(next, 'fanfare', now);
  return sayMc(next, headline, 'celebrate', now);
}

export function reduceSteadyHand(
  state: RoomState,
  game: SteadyHandGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SET_SENSITIVITY') {
    const s = String(payload.sensitivity || 'normal');
    const sensitivity: 'strict' | 'normal' | 'chill' =
      s === 'strict' ? 'strict' : s === 'chill' ? 'chill' : 'normal';
    return { ...state, activeGame: { ...game, sensitivity } };
  }

  if (op === 'START_MISSION' && game.phase === 'READY') {
    let next: RoomState = {
      ...state,
      activeGame: {
        ...game,
        phase: 'ACTIVE',
        phaseDeadline: now + (game.durationSec + 5) * 1000,
        results: {},
      },
    };
    next = emitCue(next, 'buzz', now);
    return sayMc(
      next,
      `拆彈開始！《${game.missionTitle}》撐足 ${game.durationSec} 秒，千祈唔好手震！`,
      'hype',
      now,
    );
  }

  if (op === 'REPORT_RESULT' && game.phase === 'ACTIVE') {
    const actor = state.players[playerId];
    if (!actor || game.results[playerId]) return state;
    const status: 'survived' | 'exploded' = payload.status === 'survived' ? 'survived' : 'exploded';
    const peakShake = Math.max(0, Math.min(200, Math.round(Number(payload.peakShake) || 0)));
    const survivedMs = Math.max(0, Math.round(Number(payload.survivedMs) || 0));

    let next: RoomState = state;
    if (status === 'exploded') {
      next = recordPlayerDrink(next, playerId, 1, `手震拆彈引爆炸彈（《${game.missionTitle}》）`, now);
      next = emitCue(next, 'explosion', now);
      next = sayMc(next, `💥 BOOM！${actor.name} 手震爆錶引爆炸彈，即刻罰飲 1 杯！`, 'warning', now);
    } else {
      next = emitCue(next, 'tick', now);
      next = pushLog(next, `✅ ${actor.avatar} ${actor.name} 成功拆彈（最高震幅 ${peakShake}%）`, 'game', now);
    }

    const nextResults = {
      ...game.results,
      [playerId]: { playerId, playerName: actor.name, status, peakShake, survivedMs, at: now },
    };
    const nextGame: SteadyHandGameState = { ...game, results: nextResults };
    next = { ...next, activeGame: nextGame };

    const pids = getSortedPlayerIds(next);
    if (pids.length > 0 && pids.every((id) => Boolean(nextResults[id]))) {
      return settleSteadyHand(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FORCE_SETTLE' && game.phase === 'ACTIVE') {
    return settleSteadyHand(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = createSteadyHandRound(game.round + 1, game.sensitivity, game.usedMissions);
    return sayMc(
      { ...state, activeGame: nextGame },
      `手震拆彈第 ${nextGame.round} 關《${nextGame.missionTitle}》！大家擺好姿勢準備！`,
      'hype',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'steady_hand', `手震拆彈專家完成 ${game.round} 關平衡對決！`, [], now);
  }

  return state;
}

export function tickSteadyHand(state: RoomState, game: SteadyHandGameState, now: number): RoomState {
  if (game.phase === 'ACTIVE' && game.phaseDeadline && now >= game.phaseDeadline) {
    return settleSteadyHand(state, game, now);
  }
  return state;
}
