import { TEAM_TEMPLATES, shuffleArray } from '../data/gameContent';
import { getGameById } from '../data/gamesCatalog';
import { makeId } from '../lib/sync';
import type {
  ActivityLog,
  GameId,
  GameSummaryData,
  McMood,
  Player,
  RoomState,
  SoundCueType,
  Team,
} from '../types/game';

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function saveUndoSnapshot(state: RoomState): RoomState {
  return {
    ...state,
    undoSnapshot: {
      teams: state.teams.map((t) => ({ ...t })),
      players: Object.fromEntries(
        Object.entries(state.players).map(([k, p]) => [k, { ...p }]),
      ),
      logs: [...state.logs],
    },
  };
}

export function pushLog(
  state: RoomState,
  text: string,
  kind: ActivityLog['kind'],
  now: number,
): RoomState {
  const entry: ActivityLog = {
    id: makeId('log'),
    timeLabel: formatTime(now),
    text,
    kind,
    createdAt: now,
  };
  return {
    ...state,
    logs: [entry, ...state.logs].slice(0, 60),
  };
}

export function sayMc(
  state: RoomState,
  text: string,
  mood: McMood,
  now: number,
): RoomState {
  return {
    ...state,
    mcLine: {
      id: makeId('mc'),
      text,
      mood,
      createdAt: now,
    },
  };
}

export function emitCue(
  state: RoomState,
  cue: SoundCueType,
  now: number,
): RoomState {
  return {
    ...state,
    soundCue: {
      id: makeId('sfx'),
      cue,
      at: now,
    },
  };
}

export function awardTeamChips(
  state: RoomState,
  teamId: string | null | undefined,
  delta: number,
  reason: string,
  now: number,
  playerId?: string,
): RoomState {
  if (!teamId || delta === 0) return state;
  let next = saveUndoSnapshot(state);
  const targetTeam = next.teams.find((t) => t.id === teamId);
  if (!targetTeam) return state;

  next = {
    ...next,
    teams: next.teams.map((t) =>
      t.id === teamId ? { ...t, chips: Math.max(0, t.chips + delta) } : t,
    ),
  };

  if (playerId && next.players[playerId]) {
    next = {
      ...next,
      players: {
        ...next.players,
        [playerId]: {
          ...next.players[playerId],
          chipsEarned: Math.max(0, next.players[playerId].chipsEarned + delta),
        },
      },
    };
  }

  const sign = delta > 0 ? `+${delta}` : `${delta}`;
  next = pushLog(
    next,
    `${targetTeam.emoji} ${targetTeam.name} ${sign} 籌碼（${reason}）`,
    'chip',
    now,
  );
  return next;
}

export function recordPlayerDrink(
  state: RoomState,
  playerId: string | null | undefined,
  cups: number,
  reason: string,
  now: number,
): RoomState {
  if (!playerId || cups <= 0) return state;
  const player = state.players[playerId];
  if (!player) return state;

  let next = saveUndoSnapshot(state);
  const p = next.players[playerId];
  next = {
    ...next,
    players: {
      ...next.players,
      [playerId]: {
        ...p,
        drinks: p.drinks + cups,
      },
    },
    teams: next.teams.map((t) =>
      t.id === p.teamId ? { ...t, drinks: t.drinks + cups } : t,
    ),
    stats: {
      ...next.stats,
      totalDrinks: next.stats.totalDrinks + cups,
    },
  };

  const drinkVerb = p.canDrink ? `罰飲 ${cups} 杯` : `代飲特飲 ${cups} 杯`;
  next = pushLog(
    next,
    `🍻 ${p.avatar} ${p.name} ${drinkVerb}（${reason}）`,
    'drink',
    now,
  );
  return next;
}

export function createTeams(count: 2 | 3 | 4, existingTeams?: Team[]): Team[] {
  return TEAM_TEMPLATES.slice(0, count).map((tpl) => {
    const prev = existingTeams?.find((t) => t.id === tpl.id);
    return {
      id: tpl.id,
      name: prev?.name ?? tpl.name,
      emoji: tpl.emoji,
      color: tpl.color,
      chips: prev?.chips ?? 0,
      drinks: prev?.drinks ?? 0,
      captainId: null,
    };
  });
}

export function autoBalanceTeams(
  playersMap: Record<string, Player>,
  teamCount: 2 | 3 | 4,
  existingTeams?: Team[],
): { teams: Team[]; players: Record<string, Player> } {
  const teams = createTeams(teamCount, existingTeams);
  const allPlayers = Object.values(playersMap);
  const drinkers = shuffleArray(allPlayers.filter((p) => p.canDrink));
  const nonDrinkers = shuffleArray(allPlayers.filter((p) => !p.canDrink));
  const ordered = [...drinkers, ...nonDrinkers];

  const updatedPlayers: Record<string, Player> = { ...playersMap };
  ordered.forEach((p, idx) => {
    const team = teams[idx % teams.length];
    if (!team.captainId) {
      team.captainId = p.id;
    }
    updatedPlayers[p.id] = {
      ...p,
      teamId: team.id,
    };
  });

  return { teams, players: updatedPlayers };
}

export function finishGameToSummary(
  state: RoomState,
  gameId: GameId,
  headline: string,
  awards: GameSummaryData['awards'],
  now: number,
): RoomState {
  const meta = getGameById(gameId);
  let next: RoomState = {
    ...state,
    phase: 'GAME_SUMMARY',
    phaseStartedAt: now,
    phaseDeadline: now + 18000,
    activeGame: null,
    stats: {
      ...state.stats,
      gamesPlayed: state.stats.gamesPlayed + 1,
    },
    lastSummary: {
      gameId,
      title: meta?.title ?? '派對遊戲',
      emoji: meta?.emoji ?? '🎉',
      headline,
      awards,
    },
  };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(next, `${meta?.title ?? '呢局'}完滿結束！${headline} 準備投票下一隻 Game！`, 'celebrate', now);
  next = pushLog(next, `🏁 《${meta?.title ?? gameId}》完結：${headline}`, 'game', now);
  return next;
}

export function getSortedPlayerIds(state: RoomState): string[] {
  return Object.values(state.players)
    .sort((a, b) => a.joinedAt - b.joinedAt)
    .map((p) => p.id);
}
