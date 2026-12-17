import {
  DRAW_CLASSIC_WORDS,
  DRAW_FRIEND_SCENARIOS,
  pickRandom,
  shuffleArray,
} from '../../data/gameContent';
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
  state: RoomState,
  drawerId: string | null,
  mode: DrawFriendsGameState['promptMode'],
): DrawFriendsGameState['promptOptions'] {
  const otherPlayers = Object.values(state.players).filter((p) => p.id !== drawerId);
  const allPlayers = Object.values(state.players);
  const friendPool = otherPlayers.length > 0 ? otherPlayers : allPlayers;

  const makeFriendOption = (withScenario: boolean) => {
    if (friendPool.length === 0) {
      const fallback = pickRandom(DRAW_CLASSIC_WORDS);
      return { text: fallback.word, targetPlayerName: null, hint: fallback.hint };
    }
    const target = pickRandom(friendPool);
    if (!withScenario) {
      return {
        text: target.name,
        targetPlayerName: target.name,
        hint: '👥 畫緊今場其中一位 Frd！（純靠外貌／神態／梗！）',
      };
    }
    const action = pickRandom(DRAW_FRIEND_SCENARIOS);
    return {
      text: `${target.name} ${action}`,
      targetPlayerName: target.name,
      hint: `👥 今場一位 Frd ＋ 爆笑動作（估中佢個名即算中！）`,
    };
  };

  if (mode === 'friends') {
    const opt1 = makeFriendOption(false);
    const opt2 = makeFriendOption(true);
    return [opt1, opt2];
  }

  if (mode === 'classic') {
    const shuffled = shuffleArray(DRAW_CLASSIC_WORDS);
    return [
      { text: shuffled[0].word, targetPlayerName: null, hint: shuffled[0].hint },
      { text: shuffled[1].word, targetPlayerName: null, hint: shuffled[1].hint },
    ];
  }

  // mixed
  const classic = pickRandom(DRAW_CLASSIC_WORDS);
  return [
    makeFriendOption(Math.random() > 0.45),
    { text: classic.word, targetPlayerName: null, hint: classic.hint },
  ];
}

function normalizeGuess(raw: string): string {
  return raw.toLowerCase().replace(/[\s《》「」"'.,!?！？\-_]+/g, '');
}

function isGuessMatch(guessText: string, game: DrawFriendsGameState): boolean {
  const g = normalizeGuess(guessText);
  if (!g) return false;
  const full = normalizeGuess(game.secretPrompt);
  if (g === full || (full.length >= 2 && g.includes(full))) return true;
  if (game.targetPlayerName) {
    const target = normalizeGuess(game.targetPlayerName);
    if (target.length >= 1 && (g === target || g.includes(target))) {
      return true;
    }
  }
  return false;
}

function createDrawRound(
  state: RoomState,
  round: number,
  drawerId: string | null,
  promptMode: DrawFriendsGameState['promptMode'],
  roundsPlayed: number,
  now: number,
): DrawFriendsGameState {
  const options = buildPromptOptions(state, drawerId, promptMode);
  return {
    gameId: 'draw_friends',
    promptMode,
    round,
    drawerId,
    status: 'PICK_PROMPT',
    promptOptions: options,
    secretPrompt: options[0]?.text ?? '菠蘿油',
    targetPlayerName: options[0]?.targetPlayerName ?? null,
    promptHint: options[0]?.hint ?? '港式題目',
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
  const game = createDrawRound(state, 1, drawerId, 'friends', 0, now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    `猜猜畫畫啲 Frd 開波！第 1 棒靈魂畫師係 ${drawer?.name ?? '畫師'}，請喺手機 2 選 1 秘密題目開始畫畫！`,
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
    const mode = String(payload.mode || 'friends') as DrawFriendsGameState['promptMode'];
    const valid = ['friends', 'classic', 'mixed'].includes(mode) ? mode : 'friends';
    const nextGame = createDrawRound(state, game.round, game.drawerId, valid, game.roundsPlayed, now);
    return sayMc(
      { ...state, activeGame: nextGame },
      valid === 'friends'
        ? '已切換為「畫今場啲 Frd」主題！'
        : valid === 'classic'
          ? '已切換為「港式爆笑詞庫」主題！'
          : '已切換為「混合大亂鬥」主題！',
      'calm',
      now,
    );
  }

  if (op === 'PICK_PROMPT' && game.status === 'PICK_PROMPT') {
    if (game.drawerId && playerId !== game.drawerId && playerId !== 'tv_system') return state;
    const idx = Number(payload.index) === 1 ? 1 : 0;
    const chosen = game.promptOptions[idx] ?? game.promptOptions[0];
    if (!chosen) return state;
    const drawer = game.drawerId ? state.players[game.drawerId] : null;
    const nextGame: DrawFriendsGameState = {
      ...game,
      status: 'DRAWING',
      secretPrompt: chosen.text,
      targetPlayerName: chosen.targetPlayerName,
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
      state,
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
      `第 ${nextGame.round} 局交棒俾 ${nextDrawer?.name ?? '下一位畫師'}！請喺手機揀題目開始畫！`,
      'hype',
      now,
    );
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'draw_friends',
      `猜猜畫畫啲 Frd 一共畫咗 ${Math.max(game.roundsPlayed, game.round)} 輪靈魂神作！`,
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
