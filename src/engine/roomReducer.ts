import { DANMAKU_PRESETS, pickRandom } from '../data/gameContent';
import { GAMES_CATALOG, getGameById } from '../data/gamesCatalog';
import { makeId } from '../lib/sync';
import type {
  ActionEnvelope,
  CoGovActionType,
  GameId,
  Player,
  RoomPlayMode,
  RoomState,
} from '../types/game';
import { initActiveGame, reduceActiveGame, tickActiveGame } from './games';
import {
  autoBalanceTeams,
  createTeams,
  emitCue,
  formatTime,
  pushLog,
  recordPlayerDrink,
  sayMc,
} from './helpers';

export function createInitialRoomState(
  roomCode: string,
  partyTitle = '今夜無醉不歸派對局',
  teamCount: 2 | 3 | 4 = 2,
  now = Date.now(),
  playMode: RoomPlayMode = 'vote',
): RoomState {
  return {
    version: 1,
    roomCode,
    partyTitle: partyTitle.trim() || '今夜無醉不歸派對局',
    createdAt: now,
    playMode,
    phase: 'LOBBY',
    phaseStartedAt: now,
    phaseDeadline: null,
    teamCount,
    teams: createTeams(teamCount),
    players: {},
    gameVotes: {},
    selectedGameId: null,
    introStep: 0,
    introSkipVotes: [],
    activeGame: null,
    lastSummary: null,
    coGov: null,
    danmaku: [],
    logs: [
      {
        id: makeId('log'),
        timeLabel: formatTime(now),
        text: `🤖 AI 司儀已開房（房號 ${roomCode}），等待大家掃描 QR Code 上線！`,
        kind: 'system',
        createdAt: now,
      },
    ],
    mcLine: {
      id: makeId('mc'),
      text: `歡迎嚟到「${partyTitle.trim() || '今夜無醉不歸派對局'}」！請大家用手機掃描大電視 QR Code 入房，齊人 Ready 我就幫大家自動分隊開波！`,
      mood: 'welcome',
      createdAt: now,
    },
    soundCue: null,
    timelineDoneIds: [],
    stats: {
      gamesPlayed: 0,
      totalDrinks: 0,
    },
    undoSnapshot: null,
  };
}

function transitionToTeamDraft(state: RoomState, teamCount: 2 | 3 | 4, now: number): RoomState {
  const { teams, players } = autoBalanceTeams(state.players, teamCount, state.teams);
  const summaryParts = teams.map((t) => {
    const members = Object.values(players)
      .filter((p) => p.teamId === t.id)
      .map((p) => p.name);
    return `${t.name}（${members.join('、') || '暫空'}）`;
  });

  let next: RoomState = {
    ...state,
    phase: 'TEAM_DRAFT',
    phaseStartedAt: now,
    phaseDeadline: now + 5000,
    teamCount,
    teams,
    players,
    gameVotes: {},
    activeGame: null,
    coGov: null,
  };
  next = emitCue(next, 'fanfare', now);
  next = pushLog(next, `🎲 AI 司儀完成自動平衡分組：${summaryParts.join(' ｜ ')}`, 'system', now);
  next = sayMc(
    next,
    `全員 Ready！系統已經平衡分好 ${teamCount} 隊：${summaryParts.join('；')}！馬上進入遊戲投票！`,
    'celebrate',
    now,
  );
  return next;
}

function startGameIntro(state: RoomState, gameId: GameId, reasonLabel: string, now: number): RoomState {
  const meta = getGameById(gameId) ?? GAMES_CATALOG[0];
  let next: RoomState = {
    ...state,
    phase: 'GAME_INTRO',
    phaseStartedAt: now,
    phaseDeadline: now + 5500,
    selectedGameId: meta.id,
    introStep: 0,
    introSkipVotes: [],
    activeGame: null,
    gameVotes: {},
    coGov: null,
  };
  next = emitCue(next, 'fanfare', now);
  next = pushLog(next, `🗳️ ${reasonLabel}：今晚玩 ${meta.emoji} 《${meta.title}》`, 'game', now);
  next = sayMc(
    next,
    `${reasonLabel}！揀中 ${meta.title}！規則第一步：${meta.introSteps[0]}`,
    'hype',
    now,
  );
  return next;
}

function launchActiveGame(state: RoomState, now: number): RoomState {
  const gameId = state.selectedGameId ?? GAMES_CATALOG[0].id;
  const nextBase: RoomState = {
    ...state,
    phase: 'PLAYING',
    phaseStartedAt: now,
    phaseDeadline: null,
    introSkipVotes: [],
  };
  return initActiveGame(gameId, nextBase, now);
}

function tallyGameVotesAndProceed(state: RoomState, now: number, reason: string): RoomState {
  const entries = Object.values(state.gameVotes);
  if (entries.length === 0) {
    const picked = pickRandom(GAMES_CATALOG).id;
    return startGameIntro(state, picked, '無人投票・系統隨機抽選', now);
  }
  const counts: Record<string, number> = {};
  for (const c of entries) {
    counts[c] = (counts[c] ?? 0) + 1;
  }
  const maxVotes = Math.max(...Object.values(counts));
  const topChoices = Object.keys(counts).filter((k) => counts[k] === maxVotes);
  const chosen = pickRandom(topChoices);
  const finalGameId: GameId =
    chosen === 'RANDOM' ? pickRandom(GAMES_CATALOG).id : (chosen as GameId);
  return startGameIntro(
    state,
    finalGameId,
    chosen === 'RANDOM' ? '全場揀系統隨機盲盒' : reason,
    now,
  );
}

function executeCoGov(state: RoomState, type: CoGovActionType, now: number): RoomState {
  if (type === 'END_GAME') {
    const isDirect = state.playMode === 'direct';
    let next: RoomState = {
      ...state,
      phase: 'GAME_VOTE',
      phaseStartedAt: now,
      phaseDeadline: isDirect ? null : now + 35000,
      activeGame: null,
      selectedGameId: null,
      gameVotes: {},
      coGov: null,
    };
    next = emitCue(next, 'gavel', now);
    next = pushLog(
      next,
      isDirect ? '🗳️ 全場共治通過：結束當前遊戲，返遊戲選單直接揀下一隻' : '🗳️ 全場共治通過：結束當前遊戲，返大廳重新投票',
      'cogov',
      now,
    );
    next = sayMc(
      next,
      isDirect
        ? '全場過半數通過提早結束本局！可以直接揀下一隻 Game 即刻開波！'
        : '全場過半數通過提早結束本局！請大家喺手機投票揀下一隻 Game！',
      'calm',
      now,
    );
    return next;
  }

  if (type === 'REBALANCE_TEAMS') {
    const { teams, players } = autoBalanceTeams(state.players, state.teamCount, state.teams);
    let next: RoomState = { ...state, teams, players, coGov: null };
    next = emitCue(next, 'fanfare', now);
    next = pushLog(next, '⚖️ 全場共治通過：重新隨機平衡分組！', 'cogov', now);
    next = sayMc(next, '共治議案通過！系統已經重新打亂平衡分隊！', 'hype', now);
    return next;
  }

  if (type === 'UNDO_LAST') {
    if (!state.undoSnapshot) {
      return sayMc({ ...state, coGov: null }, '暫時冇可撤銷嘅上一筆紀錄！', 'calm', now);
    }
    let next: RoomState = {
      ...state,
      teams: state.undoSnapshot.teams,
      players: state.undoSnapshot.players,
      logs: state.undoSnapshot.logs,
      undoSnapshot: null,
      coGov: null,
    };
    next = emitCue(next, 'gavel', now);
    next = pushLog(next, '↩️ 全場共治通過：已撤銷上一筆籌碼／飲酒紀錄', 'cogov', now);
    next = sayMc(next, '已按照全場決定撤銷上一筆記錄！', 'calm', now);
    return next;
  }

  if (type === 'SKIP_ROUND' && state.activeGame) {
    const gId = state.activeGame.gameId;
    const next = reduceActiveGame(
      { ...state, coGov: null },
      'system',
      gId,
      'NEXT_ROUND',
      {},
      now,
    );
    return pushLog(next, '⏭️ 全場共治通過：跳過當前回合！', 'cogov', now);
  }

  return { ...state, coGov: null };
}

export function processRoomAction(state: RoomState, envelope: ActionEnvelope, now = Date.now()): RoomState {
  const { playerId, action } = envelope;

  switch (action.type) {
    case 'JOIN': {
      const existing = state.players[playerId];
      let assignedTeamId = existing?.teamId ?? null;
      let nextTeams = state.teams;

      if (!assignedTeamId && state.phase !== 'LOBBY') {
        // Assign latecomer to team with fewest members
        const counts = state.teams.map((t) => ({
          id: t.id,
          count: Object.values(state.players).filter((p) => p.teamId === t.id).length,
        }));
        counts.sort((a, b) => a.count - b.count);
        assignedTeamId = counts[0]?.id ?? state.teams[0]?.id ?? null;
        if (assignedTeamId) {
          nextTeams = state.teams.map((t) =>
            t.id === assignedTeamId && !t.captainId ? { ...t, captainId: playerId } : t,
          );
        }
      }

      const player: Player = {
        id: playerId,
        name: action.name.trim().slice(0, 16) || '神秘玩家',
        avatar: action.avatar || '🍻',
        canDrink: Boolean(action.canDrink),
        teamId: assignedTeamId,
        ready: existing?.ready ?? false,
        drinks: existing?.drinks ?? 0,
        chipsEarned: existing?.chipsEarned ?? 0,
        joinedAt: existing?.joinedAt ?? now,
        lastSeenAt: now,
      };

      let next: RoomState = {
        ...state,
        teams: nextTeams,
        players: { ...state.players, [playerId]: player },
      };

      if (!existing) {
        next = emitCue(next, 'cheers', now);
        next = pushLog(
          next,
          `${player.avatar} ${player.name} 加入咗派對（${player.canDrink ? '🍻 飲酒戰隊' : '🥤 養生特飲'}）`,
          'system',
          now,
        );
        next = sayMc(
          next,
          `歡迎 ${player.name} 入局！${state.phase === 'LOBBY' ? '睇好陣容就喺手機撳「我準備好」啦！' : ''}`,
          'welcome',
          now,
        );
      }
      return next;
    }

    case 'LEAVE': {
      if (!state.players[playerId]) return state;
      const leaving = state.players[playerId];
      const nextPlayers = { ...state.players };
      delete nextPlayers[playerId];
      const nextVotes = { ...state.gameVotes };
      delete nextVotes[playerId];
      const nextTeams = state.teams.map((t) => {
        if (t.captainId !== playerId) return t;
        const replacement = Object.values(nextPlayers).find((p) => p.teamId === t.id);
        return { ...t, captainId: replacement?.id ?? null };
      });
      return pushLog(
        { ...state, players: nextPlayers, gameVotes: nextVotes, teams: nextTeams },
        `👋 ${leaving.name} 暫時離開房間`,
        'system',
        now,
      );
    }

    case 'UPDATE_PROFILE': {
      const p = state.players[playerId];
      if (!p) return state;
      return {
        ...state,
        players: {
          ...state.players,
          [playerId]: {
            ...p,
            name: action.name ? action.name.trim().slice(0, 16) : p.name,
            avatar: action.avatar ?? p.avatar,
            canDrink: action.canDrink ?? p.canDrink,
            lastSeenAt: now,
          },
        },
      };
    }

    case 'SET_READY': {
      const p = state.players[playerId];
      if (!p) return state;
      const nextPlayers = {
        ...state.players,
        [playerId]: { ...p, ready: action.ready, lastSeenAt: now },
      };
      const next: RoomState = { ...state, players: nextPlayers };

      if (state.phase === 'LOBBY') {
        const list = Object.values(nextPlayers);
        if (list.length >= 2 && list.every((x) => x.ready)) {
          return transitionToTeamDraft(next, state.teamCount, now);
        }
      }
      return next;
    }

    case 'START_TEAM_DRAFT': {
      const playerCount = Object.keys(state.players).length;
      if (playerCount < 1) return state;
      const teamCount = action.teamCount ?? state.teamCount;
      return transitionToTeamDraft(state, teamCount, now);
    }

    case 'SET_PLAY_MODE': {
      const nextMode = action.playMode;
      const nextDeadline =
        state.phase === 'GAME_VOTE' ? (nextMode === 'direct' ? null : now + 35000) : state.phaseDeadline;
      let next: RoomState = {
        ...state,
        playMode: nextMode,
        phaseDeadline: nextDeadline,
        gameVotes: nextMode === 'direct' ? {} : state.gameVotes,
      };
      next = sayMc(
        next,
        nextMode === 'direct'
          ? '已切換為「直接開 Game 模式」！唔使每局投票，大電視或手機點邊隻即刻開波！'
          : '已切換為「全場投票模式」！每局由大家手機投票揀下一隻 Game！',
        'calm',
        now,
      );
      return next;
    }

    case 'OPEN_GAME_PICKER': {
      const hasUnassigned = Object.values(state.players).some((p) => !p.teamId);
      const balanced = hasUnassigned
        ? autoBalanceTeams(state.players, state.teamCount, state.teams)
        : { teams: state.teams, players: state.players };
      const isDirect = state.playMode === 'direct';
      let next: RoomState = {
        ...state,
        teams: balanced.teams,
        players: balanced.players,
        phase: 'GAME_VOTE',
        phaseStartedAt: now,
        phaseDeadline: isDirect ? null : now + 35000,
        activeGame: null,
        selectedGameId: null,
        gameVotes: {},
        lastSummary: null,
        coGov: null,
      };
      next = emitCue(next, 'card', now);
      next = sayMc(
        next,
        isDirect
          ? '已經進入自由選遊戲大廳！唔使投票，點邊隻 Game 即刻開波！'
          : '返到遊戲投票大廳！大家喺手機揀下一隻想玩嘅 Game！',
        'hype',
        now,
      );
      return next;
    }

    case 'LAUNCH_GAME_DIRECT': {
      const meta = getGameById(action.gameId);
      if (!meta) return state;
      const hasUnassigned = Object.values(state.players).some((p) => !p.teamId);
      const balanced = hasUnassigned
        ? autoBalanceTeams(state.players, state.teamCount, state.teams)
        : { teams: state.teams, players: state.players };
      const base: RoomState = {
        ...state,
        teams: balanced.teams,
        players: balanced.players,
        selectedGameId: meta.id,
        gameVotes: {},
        coGov: null,
        lastSummary: null,
      };
      if (action.skipIntro === false) {
        return startGameIntro(base, meta.id, '直接點選開局', now);
      }
      let next = launchActiveGame(base, now);
      next = pushLog(next, `⚡ 直接開波：${meta.emoji} 《${meta.title}》`, 'game', now);
      return next;
    }

    case 'SWITCH_TEAM': {
      const p = state.players[playerId];
      if (!p || !state.teams.some((t) => t.id === action.targetTeamId)) return state;
      const nextPlayers = {
        ...state.players,
        [playerId]: { ...p, teamId: action.targetTeamId },
      };
      const nextTeams = state.teams.map((t) => {
        if (t.id === action.targetTeamId && !t.captainId) {
          return { ...t, captainId: playerId };
        }
        if (t.id !== action.targetTeamId && t.captainId === playerId) {
          const replacement = Object.values(nextPlayers).find((x) => x.teamId === t.id);
          return { ...t, captainId: replacement?.id ?? null };
        }
        return t;
      });
      return pushLog(
        { ...state, players: nextPlayers, teams: nextTeams },
        `🔁 ${p.name} 轉隊加入 ${state.teams.find((t) => t.id === action.targetTeamId)?.name ?? ''}`,
        'system',
        now,
      );
    }

    case 'VOTE_GAME': {
      if (state.phase !== 'GAME_VOTE' && state.phase !== 'TEAM_DRAFT') return state;
      if (state.playMode === 'direct') {
        const pickedId: GameId =
          action.choice === 'RANDOM' ? pickRandom(GAMES_CATALOG).id : action.choice;
        return processRoomAction(
          state,
          { ...envelope, action: { type: 'LAUNCH_GAME_DIRECT', gameId: pickedId, skipIntro: true } },
          now,
        );
      }

      const base: RoomState =
        state.phase === 'TEAM_DRAFT'
          ? {
              ...state,
              phase: 'GAME_VOTE',
              phaseStartedAt: now,
              phaseDeadline: now + 35000,
              gameVotes: {},
            }
          : state;

      const nextVotes = { ...base.gameVotes, [playerId]: action.choice };
      const next: RoomState = { ...base, gameVotes: nextVotes };

      const totalPlayers = Math.max(1, Object.keys(next.players).length);
      const votedCount = Object.keys(nextVotes).length;

      // Tally if everyone voted OR strict majority voted for exact same option (when >=2 players)
      const freq: Record<string, number> = {};
      for (const c of Object.values(nextVotes)) {
        freq[c] = (freq[c] ?? 0) + 1;
      }
      const majorityThreshold = totalPlayers >= 2 ? Math.floor(totalPlayers / 2) + 1 : 1;
      const hasMajority = Object.values(freq).some((cnt) => cnt >= majorityThreshold);

      if (votedCount >= totalPlayers || (totalPlayers >= 3 && hasMajority)) {
        return tallyGameVotesAndProceed(
          next,
          now,
          votedCount >= totalPlayers ? '全場投票一致結果' : '過半數極速鎖定',
        );
      }
      return emitCue(next, 'tick', now);
    }

    case 'SKIP_INTRO': {
      const isDirect = state.playMode === 'direct';
      if (state.phase === 'TEAM_DRAFT') {
        return {
          ...state,
          phase: 'GAME_VOTE',
          phaseStartedAt: now,
          phaseDeadline: isDirect ? null : now + 35000,
          gameVotes: {},
        };
      }
      if (state.phase === 'GAME_SUMMARY') {
        return {
          ...state,
          phase: 'GAME_VOTE',
          phaseStartedAt: now,
          phaseDeadline: isDirect ? null : now + 35000,
          gameVotes: {},
          lastSummary: null,
        };
      }
      if (state.phase !== 'GAME_INTRO') return state;
      if (state.introSkipVotes.includes(playerId)) return state;
      const skipVotes = [...state.introSkipVotes, playerId];
      const next: RoomState = { ...state, introSkipVotes: skipVotes };
      const total = Math.max(1, Object.keys(state.players).length);
      if (skipVotes.length >= Math.ceil(total / 2)) {
        return launchActiveGame(next, now);
      }
      return next;
    }

    case 'RETURN_TO_VOTE': {
      const isDirect = state.playMode === 'direct';
      let next: RoomState = {
        ...state,
        phase: 'GAME_VOTE',
        phaseStartedAt: now,
        phaseDeadline: isDirect ? null : now + 35000,
        activeGame: null,
        selectedGameId: null,
        gameVotes: {},
        lastSummary: null,
        coGov: null,
      };
      next = sayMc(
        next,
        isDirect ? '返到自由選遊戲大廳！直接點邊隻 Game 即刻開波！' : '返到大廳投票區！大家揀下隻想玩嘅 Game 啦！',
        'hype',
        now,
      );
      return next;
    }

    case 'SEND_DANMAKU': {
      const p = state.players[playerId];
      const clean = action.text.trim().slice(0, 40) || pickRandom(DANMAKU_PRESETS);
      const item = {
        id: makeId('dm'),
        playerId,
        playerName: p?.name ?? '匿名玩家',
        avatar: p?.avatar ?? '🍻',
        text: clean,
        createdAt: now,
      };
      return emitCue(
        {
          ...state,
          danmaku: [...state.danmaku, item].slice(-12),
        },
        'cheers',
        now,
      );
    }

    case 'RECORD_SELF_DRINK': {
      const cups = Math.max(1, Math.min(5, Math.round(action.cups || 1)));
      let next = recordPlayerDrink(state, playerId, cups, '手機自覺報飲', now);
      next = emitCue(next, 'cheers', now);
      const p = state.players[playerId];
      if (p) {
        next = sayMc(next, `敬酒時間！${p.name} 好爽快自認飲咗 ${cups} 杯！Cheers！`, 'cheers' === 'cheers' ? 'celebrate' : 'hype', now);
      }
      return next;
    }

    case 'TOGGLE_TIMELINE': {
      const exists = state.timelineDoneIds.includes(action.itemId);
      const timelineDoneIds = exists
        ? state.timelineDoneIds.filter((id) => id !== action.itemId)
        : [...state.timelineDoneIds, action.itemId];
      return { ...state, timelineDoneIds };
    }

    case 'PROPOSE_COGOV': {
      if (state.coGov && now < state.coGov.expiresAt) return state;
      const p = state.players[playerId];
      const labels: Record<CoGovActionType, string> = {
        END_GAME: '結束呢隻 Game・返去揀新 Game',
        SKIP_ROUND: '跳過呢回合・開下一題',
        REBALANCE_TEAMS: '重新隨機平衡分隊',
        UNDO_LAST: '撤銷上一筆籌碼／飲酒紀錄',
      };
      const total = Math.max(1, Object.keys(state.players).length);
      if (total <= 1) {
        return executeCoGov(state, action.proposalType, now);
      }
      const proposal = {
        id: makeId('cg'),
        type: action.proposalType,
        label: labels[action.proposalType],
        proposerId: playerId,
        proposerName: p?.name ?? '玩家',
        yesVotes: [playerId],
        noVotes: [],
        createdAt: now,
        expiresAt: now + 20000,
      };
      if (proposal.yesVotes.length >= Math.ceil(total / 2)) {
        return executeCoGov(state, action.proposalType, now);
      }
      let next: RoomState = { ...state, coGov: proposal };
      next = emitCue(next, 'gavel', now);
      next = sayMc(
        next,
        `${p?.name ?? '有玩家'} 發起全場共治投票：「${proposal.label}」！請大家喺手機贊成或反對！`,
        'warning',
        now,
      );
      return next;
    }

    case 'VOTE_COGOV': {
      if (!state.coGov) return state;
      const cg = state.coGov;
      const yesVotes = cg.yesVotes.filter((id) => id !== playerId);
      const noVotes = cg.noVotes.filter((id) => id !== playerId);
      if (action.support) yesVotes.push(playerId);
      else noVotes.push(playerId);

      const nextProposal = { ...cg, yesVotes, noVotes };
      const total = Math.max(1, Object.keys(state.players).length);
      const threshold = Math.ceil(total / 2);

      if (yesVotes.length >= threshold) {
        return executeCoGov({ ...state, coGov: nextProposal }, cg.type, now);
      }
      if (noVotes.length > total - threshold) {
        return sayMc({ ...state, coGov: null }, `議案「${cg.label}」未獲過半數通過，繼續進行！`, 'calm', now);
      }
      return { ...state, coGov: nextProposal };
    }

    case 'GAME_ACTION': {
      if (state.phase !== 'PLAYING') return state;
      return reduceActiveGame(
        state,
        playerId,
        action.gameId,
        action.op,
        action.payload ?? {},
        now,
      );
    }

    default:
      return state;
  }
}

export function processRoomTick(state: RoomState, now = Date.now()): RoomState {
  let next = state;

  // Expire active co-governance proposal
  if (next.coGov && now >= next.coGov.expiresAt) {
    next = { ...next, coGov: null };
  }

  // Prune old danmaku > 15s
  if (next.danmaku.some((d) => now - d.createdAt > 15000)) {
    next = {
      ...next,
      danmaku: next.danmaku.filter((d) => now - d.createdAt <= 15000),
    };
  }

  if (next.phase === 'TEAM_DRAFT' && next.phaseDeadline && now >= next.phaseDeadline) {
    const isDirect = next.playMode === 'direct';
    next = {
      ...next,
      phase: 'GAME_VOTE',
      phaseStartedAt: now,
      phaseDeadline: isDirect ? null : now + 35000,
      gameVotes: {},
    };
    next = sayMc(
      next,
      isDirect
        ? '分隊完成！直接點選任何一隻 Game 即刻開波！'
        : '請大家望住手機揀今晚玩邊隻 Game，或者投「系統隨機抽」！',
      'hype',
      now,
    );
    return next;
  }

  if (next.phase === 'GAME_VOTE' && next.playMode !== 'direct' && next.phaseDeadline && now >= next.phaseDeadline) {
    return tallyGameVotesAndProceed(next, now, '投票時間到');
  }

  if (next.phase === 'GAME_INTRO' && next.phaseDeadline && now >= next.phaseDeadline) {
    const meta = getGameById(next.selectedGameId);
    if (next.introStep < 2 && meta) {
      const nextStep = (next.introStep + 1) as 1 | 2;
      next = {
        ...next,
        introStep: nextStep,
        phaseDeadline: now + 5500,
      };
      next = emitCue(next, 'tick', now);
      next = sayMc(next, `規則第 ${nextStep + 1} 步：${meta.introSteps[nextStep]}`, 'hype', now);
      return next;
    }
    return launchActiveGame(next, now);
  }

  if (next.phase === 'PLAYING') {
    return tickActiveGame(next, now);
  }

  if (next.phase === 'GAME_SUMMARY' && next.phaseDeadline && now >= next.phaseDeadline) {
    const isDirect = next.playMode === 'direct';
    next = {
      ...next,
      phase: 'GAME_VOTE',
      phaseStartedAt: now,
      phaseDeadline: isDirect ? null : now + 35000,
      gameVotes: {},
      lastSummary: null,
    };
    next = sayMc(
      next,
      isDirect ? '返到自由選遊戲大廳！直接揀下一隻想玩嘅 Game！' : '準備下一輪狂歡！大家喺手機投票揀下隻 Game！',
      'hype',
      now,
    );
    return next;
  }

  return next;
}
