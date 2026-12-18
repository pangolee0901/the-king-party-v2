import { DRAW_PROMPTS, shuffleArray } from '../../data/gameContent';
import { makeId } from '../../lib/sync';
import type { DrawFriendsGameState, DrawStroke, RoomState } from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  getSortedPlayerIds,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

function buildPromptOptions(
  mode: DrawFriendsGameState['promptMode'],
): DrawFriendsGameState['promptOptions'] {
  if (mode === 'all') {
    const places = shuffleArray(DRAW_PROMPTS.filter((p) => p.category === 'places'));
    const objects = shuffleArray(DRAW_PROMPTS.filter((p) => p.category === 'objects'));
    const memes = shuffleArray(DRAW_PROMPTS.filter((p) => p.category === 'memes'));
    const picked = [places[0], objects[0], memes[0]].filter(Boolean);
    return picked.map((p) => ({
      text: p.text,
      categoryLabel: p.categoryLabel,
      hint: `${p.categoryLabel} · ${p.hint}`,
      aliases: p.aliases ?? [],
    }));
  }

  const pool = shuffleArray(DRAW_PROMPTS.filter((p) => p.category === mode));
  return pool.slice(0, 3).map((p) => ({
    text: p.text,
    categoryLabel: p.categoryLabel,
    hint: `${p.categoryLabel} · ${p.hint}`,
    aliases: p.aliases ?? [],
  }));
}

function normalizeGuess(raw: string): string {
  return raw.toLowerCase().replace(/[\s《》「」"'.,!?！？\-_]+/g, '');
}

function isGuessMatch(guessText: string, game: DrawFriendsGameState): boolean {
  const g = normalizeGuess(guessText);
  if (!g) return false;
  const full = normalizeGuess(game.secretPrompt);
  if (g === full || (full.length >= 2 && g.includes(full))) return true;
  for (const alias of game.promptAliases) {
    const normAlias = normalizeGuess(alias);
    if (normAlias.length >= 2 && (g === normAlias || g.includes(normAlias))) {
      return true;
    }
  }
  return false;
}

function createDrawRound(
  round: number,
  drawerId: string | null,
  promptMode: DrawFriendsGameState['promptMode'],
  roundsPlayed: number,
  now: number,
): DrawFriendsGameState {
  const options = buildPromptOptions(promptMode);
  const first = options[0];
  return {
    gameId: 'draw_friends',
    promptMode,
    round,
    drawerId,
    status: 'PICK_PROMPT',
    promptOptions: options,
    secretPrompt: first?.text ?? '菠蘿油',
    promptAliases: first?.aliases ?? [],
    promptHint: first?.hint ?? '📦 物件美食',
    strokes: [],
    guesses: [],
    winnerId: null,
    phaseDeadline: now + 12000,
    roundsPlayed,
  };
}

export function initDrawFriends(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const drawerId = pids[0] ?? null;
  const drawer = drawerId ? state.players[drawerId] : null;
  const game = createDrawRound(1, drawerId, 'all', 0, now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    `猜猜畫畫開波！第 1 棒靈魂畫師係 ${drawer?.name ?? '畫師'}，請喺手機 3 選 1 秘密題目（地點、物件定 Meme）開始畫畫！`,
    'welcome',
    now,
  );
  return next;
}

function finishDrawRoundWithWinner(
  state: RoomState,
  game: DrawFriendsGameState,
  winnerId: string,
  now: number,
): RoomState {
  const winner = state.players[winnerId];
  const drawer = game.drawerId ? state.players[game.drawerId] : null;
  const nextGame: DrawFriendsGameState = {
    ...game,
    status: 'ROUND_END',
    winnerId,
    phaseDeadline: null,
    roundsPlayed: game.roundsPlayed + 1,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  if (winner?.teamId) {
    next = awardTeamChips(
      next,
      winner.teamId,
      3,
      `${winner.name} 猜猜畫畫估中「${game.secretPrompt}」`,
      now,
      winner.id,
    );
  }
  if (drawer?.teamId && drawer.id !== winnerId) {
    next = awardTeamChips(
      next,
      drawer.teamId,
      2,
      `${drawer.name} 靈魂畫功令人估中`,
      now,
      drawer.id,
    );
  }
  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `估中啦！${winner?.name ?? '玩家'} 秒殺估中「${game.secretPrompt}」！估中隊 +3 籌碼，畫師 ${drawer?.name ?? ''} 幫隊拎 +2 籌碼！`,
    'celebrate',
    now,
  );
  return next;
}

function finishDrawRoundTimeout(state: RoomState, game: DrawFriendsGameState, now: number): RoomState {
  const drawer = game.drawerId ? state.players[game.drawerId] : null;
  const nextGame: DrawFriendsGameState = {
    ...game,
    status: 'ROUND_END',
    winnerId: null,
    phaseDeadline: null,
    roundsPlayed: game.roundsPlayed + 1,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  if (drawer) {
    next = recordPlayerDrink(next, drawer.id, 1, `猜猜畫畫無人估中（${game.secretPrompt}）`, now);
  }
  next = emitCue(next, 'explosion', now);
  next = sayMc(
    next,
    `夠鐘！全場冇人估到 ${drawer?.name ?? '畫師'} 畫乜！謎底係「${game.secretPrompt}」，靈魂畫師自罰飲 1 杯！`,
    'warning',
    now,
  );
  return next;
}

export function reduceDrawFriends(
  state: RoomState,
  game: DrawFriendsGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const pids = getSortedPlayerIds(state);

  if (op === 'SET_PROMPT_MODE' && game.status !== 'DRAWING') {
    const mode = String(payload.mode || 'all') as DrawFriendsGameState['promptMode'];
    const valid = ['all', 'places', 'objects', 'memes'].includes(mode) ? mode : 'all';
    const nextGame = createDrawRound(game.round, game.drawerId, valid, game.roundsPlayed, now);
    const labelMap: Record<DrawFriendsGameState['promptMode'], string> = {
      all: '全場大雜燴（地點＋物件＋Meme）',
      places: '地點＆旅遊',
      objects: '日常物件＆美食',
      memes: '港式 Meme＆動作',
    };
    return sayMc({ ...state, activeGame: nextGame }, `已切換題庫為「${labelMap[valid]}」！`, 'calm', now);
  }

  if (op === 'PICK_PROMPT' && game.status === 'PICK_PROMPT') {
    if (game.drawerId && playerId !== game.drawerId && playerId !== 'tv_system') return state;
    const rawIdx = Number(payload.index);
    const idx = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < game.promptOptions.length ? rawIdx : 0;
    const chosen = game.promptOptions[idx] ?? game.promptOptions[0];
    if (!chosen) return state;
    const drawer = game.drawerId ? state.players[game.drawerId] : null;
    const nextGame: DrawFriendsGameState = {
      ...game,
      status: 'DRAWING',
      secretPrompt: chosen.text,
      promptAliases: chosen.aliases,
      promptHint: chosen.hint,
      strokes: [],
      guesses: [],
      phaseDeadline: now + 65000,
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'buzz', now);
    next = sayMc(
      next,
      `${drawer?.name ?? '畫師'} 揀好題目開始作畫！限時 65 秒，提示：${chosen.hint}，大家快啲望住大電視搶估！`,
      'hype',
      now,
    );
    return next;
  }

  if (op === 'ADD_STROKE' && game.status === 'DRAWING') {
    if (game.drawerId && playerId !== game.drawerId) return state;
    const rawPts = Array.isArray(payload.pts) ? payload.pts : [];
    const pts = rawPts
      .slice(0, 120)
      .map((n) => Math.max(0, Math.min(320, Math.round(Number(n) || 0))));
    if (pts.length < 2) return state;
    const stroke: DrawStroke = {
      color: typeof payload.color === 'string' ? payload.color.slice(0, 20) : '#f8fafc',
      width: Math.max(2, Math.min(18, Math.round(Number(payload.width) || 4))),
      pts,
    };
    const nextStrokes = [...game.strokes.slice(-59), stroke];
    return {
      ...state,
      activeGame: {
        ...game,
        strokes: nextStrokes,
      },
    };
  }

  if (op === 'UNDO_STROKE' && game.status === 'DRAWING') {
    if (game.drawerId && playerId !== game.drawerId && playerId !== 'tv_system') return state;
    return {
      ...state,
      activeGame: {
        ...game,
        strokes: game.strokes.slice(0, -1),
      },
    };
  }

  if (op === 'CLEAR_CANVAS' && game.status === 'DRAWING') {
    if (game.drawerId && playerId !== game.drawerId && playerId !== 'tv_system') return state;
    return {
      ...state,
      activeGame: {
        ...game,
        strokes: [],
      },
    };
  }

  if (op === 'SUBMIT_GUESS' && game.status === 'DRAWING') {
    if (playerId === game.drawerId) return state;
    const actor = state.players[playerId];
    if (!actor) return state;
    const text = String(payload.text || '').trim().slice(0, 40);
    if (!text) return state;

    const correct = isGuessMatch(text, game);
    const nextGuesses = [
      {
        id: makeId('gs'),
        playerId,
        playerName: actor.name,
        text: correct ? `🎯 估中咗！` : text,
        correct,
        at: now,
      },
      ...game.guesses,
    ].slice(0, 24);

    const updatedGame: DrawFriendsGameState = {
      ...game,
      guesses: nextGuesses,
    };
    const updatedState: RoomState = { ...state, activeGame: updatedGame };
    if (correct) {
      return finishDrawRoundWithWinner(updatedState, updatedGame, playerId, now);
    }
    return emitCue(updatedState, 'tick', now);
  }

  if (op === 'AWARD_PLAYER' && game.status === 'DRAWING') {
    if (game.drawerId && playerId !== game.drawerId && playerId !== 'tv_system') return state;
    const winnerId = String(payload.winnerId || '');
    if (!winnerId || !state.players[winnerId]) return state;
    return finishDrawRoundWithWinner(state, game, winnerId, now);
  }

  if (op === 'GIVE_UP' && game.status === 'DRAWING') {
    return finishDrawRoundTimeout(state, game, now);
  }

  if (op === 'NEXT_ROUND') {
    const curIdx = game.drawerId ? pids.indexOf(game.drawerId) : 0;
    const nextDrawerId = pids.length > 0 ? pids[(curIdx + 1) % pids.length] : null;
    const nextDrawer = nextDrawerId ? state.players[nextDrawerId] : null;
    const nextGame = createDrawRound(
      game.round + 1,
      nextDrawerId,
      game.promptMode,
      game.roundsPlayed,
      now,
    );
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'card', now);
    next = sayMc(
      next,
      `第 ${nextGame.round} 局交棒俾 ${nextDrawer?.name ?? '下一位畫師'}！請喺手機 3 選 1 開始畫！`,
      'hype',
      now,
    );
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'draw_friends',
      `猜猜畫畫一共畫咗 ${Math.max(game.roundsPlayed, game.round)} 輪靈魂神作！`,
      [],
      now,
    );
  }

  return state;
}

export function tickDrawFriends(state: RoomState, game: DrawFriendsGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;

  if (game.status === 'PICK_PROMPT') {
    return reduceDrawFriends(state, game, 'tv_system', 'PICK_PROMPT', { index: 0 }, now);
  }

  if (game.status === 'DRAWING') {
    return finishDrawRoundTimeout(state, game, now);
  }

  return state;
}
