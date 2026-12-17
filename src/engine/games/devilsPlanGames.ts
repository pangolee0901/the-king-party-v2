import {
  DP_AUCTION_LOTS,
  DP_RACE_SECRET_RULES,
  INITIAL_RACE_HORSES,
  shuffleArray,
} from '../../data/gameContent';
import type {
  DpAuctionGameState,
  DpIndianGameState,
  DpRaceGameState,
  DpVirusGameState,
  RaceHorse,
  RoomState,
  VirusPlayerSecret,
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

/* ==================== 9. DEVIL'S PLAN: VIRUS TERRORIST ==================== */

export function initDpVirus(state: RoomState, now: number): RoomState {
  const pids = shuffleArray(getSortedPlayerIds(state));
  const terroristCount = pids.length >= 6 ? 2 : 1;
  const hasScientist = pids.length >= 4;

  const secrets: Record<string, VirusPlayerSecret> = {};
  pids.forEach((pid, idx) => {
    let role: VirusPlayerSecret['role'] = 'citizen';
    if (idx < terroristCount) role = 'terrorist';
    else if (hasScientist && idx === terroristCount) role = 'scientist';
    secrets[pid] = { role, inspectedResults: [] };
  });

  const game: DpVirusGameState = {
    gameId: 'dp_virus',
    round: 1,
    phase: 'ROLE_REVEAL',
    phaseDeadline: now + 18000,
    aliveIds: getSortedPlayerIds(state),
    infectedIds: [],
    secrets,
    readyIds: [],
    nightChoices: {},
    votes: {},
    lastAnnouncement: '系統已經私密派發角色去每部手機，㩒住卡片偷睇自己身分！',
    winnerSide: null,
  };

  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    `病毒恐怖分子開局！系統已經將 ${terroristCount} 名恐怖分子同${hasScientist ? '科學家' : '市民'}秘密派去大家手機，快啲㩒住卡片睇身分！`,
    'suspense',
    now,
  );
  return next;
}

function resolveVirusNight(state: RoomState, game: DpVirusGameState, now: number): RoomState {
  const nextInfected = new Set(game.infectedIds);
  const nextSecrets: Record<string, VirusPlayerSecret> = { ...game.secrets };

  const newlyInfectedNames: string[] = [];

  for (const pid of game.aliveIds) {
    const secret = game.secrets[pid];
    const choice = game.nightChoices[pid];
    if (!secret || !choice || choice === 'pass') continue;

    if (secret.role === 'terrorist' && game.aliveIds.includes(choice) && !nextInfected.has(choice)) {
      nextInfected.add(choice);
      const targetName = state.players[choice]?.name ?? '玩家';
      newlyInfectedNames.push(targetName);
    }

    if (secret.role === 'scientist' && state.players[choice]) {
      const targetSecret = game.secrets[choice];
      const roleLabel =
        targetSecret?.role === 'terrorist'
          ? '⚠️ 恐怖分子！'
          : targetSecret?.role === 'scientist'
            ? '🔬 科學家'
            : '🙂 普通市民';
      nextSecrets[pid] = {
        ...secret,
        inspectedResults: [
          ...secret.inspectedResults,
          { targetName: state.players[choice].name, roleLabel },
        ],
      };
    }
  }

  const announcement =
    newlyInfectedNames.length > 0
      ? `昨晚爆發病毒！${newlyInfectedNames.join('、')} 已經受感染（但仍然有投票權，大家小心）！`
      : '昨晚風平浪靜，無人新增感染！';

  const nextGame: DpVirusGameState = {
    ...game,
    phase: 'DISCUSS',
    phaseDeadline: now + 45000,
    infectedIds: Array.from(nextInfected),
    secrets: nextSecrets,
    readyIds: [],
    lastAnnouncement: announcement,
  };

  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'gavel', now);
  next = sayMc(next, `天光啦！${announcement} 全場限時 45 秒討論捉鬼！`, 'warning', now);
  return next;
}

function resolveVirusVote(state: RoomState, game: DpVirusGameState, now: number): RoomState {
  const tally: Record<string, number> = {};
  for (const targetId of Object.values(game.votes)) {
    if (targetId !== 'skip' && game.aliveIds.includes(targetId)) {
      tally[targetId] = (tally[targetId] ?? 0) + 1;
    }
  }
  const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  const topTarget = sorted[0]?.[0] ?? null;
  const tied = sorted.length >= 2 && sorted[0][1] === sorted[1][1];
  const eliminatedId = topTarget && !tied ? topTarget : null;

  const nextAlive = eliminatedId
    ? game.aliveIds.filter((id) => id !== eliminatedId)
    : game.aliveIds;

  const remainingTerrorists = nextAlive.filter((id) => game.secrets[id]?.role === 'terrorist');
  const remainingGood = nextAlive.filter((id) => game.secrets[id]?.role !== 'terrorist');

  let next: RoomState = state;
  let elimMsg = '今輪平票或棄權，無人被隔離！';
  if (eliminatedId && state.players[eliminatedId]) {
    const elimPlayer = state.players[eliminatedId];
    const isT = game.secrets[eliminatedId]?.role === 'terrorist';
    elimMsg = `${elimPlayer.name} 被全場處決隔離！佢嘅真實身分係：${isT ? '🦠 恐怖分子！' : '😇 無辜市民／科學家！'}`;
    next = recordPlayerDrink(next, eliminatedId, 1, '病毒遊戲被公投處決', now);
  }

  let winnerSide: DpVirusGameState['winnerSide'] = null;
  if (remainingTerrorists.length === 0) {
    winnerSide = 'citizens';
  } else if (remainingTerrorists.length >= remainingGood.length || game.round >= 3) {
    winnerSide = 'terrorists';
  }

  if (winnerSide) {
    const winningIds = Object.keys(game.secrets).filter((pid) =>
      winnerSide === 'terrorists'
        ? game.secrets[pid]?.role === 'terrorist'
        : game.secrets[pid]?.role !== 'terrorist',
    );
    const awardedTeams = new Set<string>();
    for (const pid of winningIds) {
      const p = next.players[pid];
      if (p?.teamId && !awardedTeams.has(p.teamId)) {
        awardedTeams.add(p.teamId);
        next = awardTeamChips(
          next,
          p.teamId,
          winnerSide === 'terrorists' ? 6 : 5,
          `病毒遊戲${winnerSide === 'terrorists' ? '恐怖分子' : '市民陣營'}勝利`,
          now,
          pid,
        );
      }
    }
    const loserIds = Object.keys(game.secrets).filter((pid) => !winningIds.includes(pid));
    for (const pid of loserIds) {
      next = recordPlayerDrink(next, pid, 1, '病毒遊戲陣營落敗', now);
    }

    const nextGame: DpVirusGameState = {
      ...game,
      aliveIds: nextAlive,
      phase: 'GAME_OVER',
      phaseDeadline: null,
      lastAnnouncement: elimMsg,
      winnerSide,
    };
    next = { ...next, activeGame: nextGame };
    next = emitCue(next, 'fanfare', now);
    next = sayMc(
      next,
      `${elimMsg} 遊戲結束！${winnerSide === 'terrorists' ? '🦠 恐怖分子成功潛伏大獲全勝！' : '🛡️ 正義市民成功清剿所有恐怖分子！'}`,
      'celebrate',
      now,
    );
    return next;
  }

  const nextGame: DpVirusGameState = {
    ...game,
    round: game.round + 1,
    aliveIds: nextAlive,
    phase: 'NIGHT_ACTION',
    phaseDeadline: now + 22000,
    nightChoices: {},
    votes: {},
    readyIds: [],
    lastAnnouncement: `${elimMsg} 進入第 ${game.round + 1} 個黑夜！`,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, 'gavel', now);
  next = sayMc(next, `${elimMsg} 夜晚再次降臨，請大家喺手機秘密行動！`, 'suspense', now);
  return next;
}

export function reduceDpVirus(
  state: RoomState,
  game: DpVirusGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'READY_NEXT') {
    if (game.readyIds.includes(playerId)) return state;
    const readyIds = [...game.readyIds, playerId];
    const nextGame: DpVirusGameState = { ...game, readyIds };
    const next: RoomState = { ...state, activeGame: nextGame };

    const needed = game.phase === 'ROLE_REVEAL' ? Object.keys(state.players).length : game.aliveIds.length;
    const threshold = game.phase === 'DISCUSS' ? Math.ceil(needed / 2) : needed;
    if (readyIds.length >= Math.max(1, threshold)) {
      if (game.phase === 'ROLE_REVEAL') {
        const nightGame: DpVirusGameState = {
          ...nextGame,
          phase: 'NIGHT_ACTION',
          phaseDeadline: now + 22000,
          readyIds: [],
        };
        return sayMc(
          { ...next, activeGame: nightGame },
          '全員確認身分！第 1 晚黑夜降臨，恐怖分子揀人感染，科學家查驗，市民撳偽裝掣！',
          'suspense',
          now,
        );
      }
      if (game.phase === 'DISCUSS') {
        const voteGame: DpVirusGameState = {
          ...nextGame,
          phase: 'VOTE',
          phaseDeadline: now + 25000,
          votes: {},
          readyIds: [],
        };
        return sayMc(
          { ...next, activeGame: voteGame },
          '討論結束！請大家喺手機匿名投票處決最可疑嗰位！',
          'warning',
          now,
        );
      }
    }
    return next;
  }

  if (op === 'NIGHT_ACTION' && game.phase === 'NIGHT_ACTION') {
    if (!game.aliveIds.includes(playerId)) return state;
    const targetId = String(payload.targetId || 'pass');
    const nextChoices = { ...game.nightChoices, [playerId]: targetId };
    const nextGame: DpVirusGameState = { ...game, nightChoices: nextChoices };
    const next: RoomState = { ...state, activeGame: nextGame };
    if (Object.keys(nextChoices).length >= game.aliveIds.length) {
      return resolveVirusNight(next, nextGame, now);
    }
    return next;
  }

  if (op === 'CAST_VOTE' && game.phase === 'VOTE') {
    if (!game.aliveIds.includes(playerId)) return state;
    const targetId = String(payload.targetId || 'skip');
    const nextVotes = { ...game.votes, [playerId]: targetId };
    const nextGame: DpVirusGameState = { ...game, votes: nextVotes };
    const next: RoomState = { ...state, activeGame: nextGame };
    if (Object.keys(nextVotes).length >= game.aliveIds.length) {
      return resolveVirusVote(next, nextGame, now);
    }
    return next;
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      'dp_virus',
      game.winnerSide === 'terrorists' ? '恐怖分子完美潛伏勝出！' : '市民陣營清剿成功！',
      [],
      now,
    );
  }

  return state;
}

export function tickDpVirus(state: RoomState, game: DpVirusGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;
  if (game.phase === 'ROLE_REVEAL') {
    const nextGame: DpVirusGameState = {
      ...game,
      phase: 'NIGHT_ACTION',
      phaseDeadline: now + 22000,
      readyIds: [],
    };
    return sayMc({ ...state, activeGame: nextGame }, '黑夜降臨！請大家秘密操作手機！', 'suspense', now);
  }
  if (game.phase === 'NIGHT_ACTION') {
    return resolveVirusNight(state, game, now);
  }
  if (game.phase === 'DISCUSS') {
    const nextGame: DpVirusGameState = {
      ...game,
      phase: 'VOTE',
      phaseDeadline: now + 25000,
      votes: {},
      readyIds: [],
    };
    return sayMc({ ...state, activeGame: nextGame }, '討論時間到！開始匿名投票處決嫌疑人！', 'warning', now);
  }
  if (game.phase === 'VOTE') {
    return resolveVirusVote(state, game, now);
  }
  return state;
}

/* ==================== 10. DEVIL'S PLAN: INDIAN POKER ==================== */

function startIndianRound(state: RoomState, round: number, now: number): DpIndianGameState {
  const pids = getSortedPlayerIds(state);
  const deck = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const cards: Record<string, number> = {};
  const bets: Record<string, number> = {};
  pids.forEach((pid, idx) => {
    cards[pid] = deck[idx % deck.length];
    bets[pid] = 1;
  });
  return {
    gameId: 'dp_indian',
    round,
    phase: 'BETTING',
    cards,
    activeIds: pids,
    foldedIds: [],
    bets,
    currentHighBet: 1,
    pot: pids.length,
    turnPlayerId: pids[0] ?? null,
    turnDeadline: pids[0] ? now + 18000 : null,
    actedThisCycle: [],
    winnerIds: [],
    loserIds: [],
  };
}

export function initDpIndian(state: RoomState, now: number): RoomState {
  const game = startIndianRound(state, 1, now);
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    '額頭秘密數字開局！你手機只睇到其他人幾多點，睇唔到自己！輪流睇面色揀跟注、加注定棄牌！',
    'suspense',
    now,
  );
  return next;
}

function showdownIndian(state: RoomState, game: DpIndianGameState, now: number): RoomState {
  const contenders = game.activeIds.filter((id) => !game.foldedIds.includes(id));
  const pool = contenders.length > 0 ? contenders : game.activeIds;
  let maxCard = -1;
  let minCard = 99;
  for (const pid of pool) {
    const val = game.cards[pid] ?? 0;
    if (val > maxCard) maxCard = val;
    if (val < minCard) minCard = val;
  }

  const winnerIds = pool.filter((pid) => (game.cards[pid] ?? 0) === maxCard);
  const loserIds = pool.filter((pid) => (game.cards[pid] ?? 0) === minCard && !winnerIds.includes(pid));

  let next: RoomState = state;
  const winNames: string[] = [];
  for (const wid of winnerIds) {
    const wp = next.players[wid];
    if (wp) {
      winNames.push(`${wp.name} (${game.cards[wid]}點)`);
      if (wp.teamId) {
        next = awardTeamChips(next, wp.teamId, Math.max(2, Math.floor(game.pot / winnerIds.length)), '印度啤牌開牌大贏家', now, wid);
      }
    }
  }
  for (const lid of [...loserIds, ...game.foldedIds]) {
    if (next.players[lid]) {
      next = recordPlayerDrink(
        next,
        lid,
        1,
        game.foldedIds.includes(lid) ? '印度啤牌棄牌' : `印度啤牌開牌最細 (${game.cards[lid]}點)`,
        now,
      );
    }
  }

  const nextGame: DpIndianGameState = {
    ...game,
    phase: 'SHOWDOWN',
    turnPlayerId: null,
    turnDeadline: null,
    winnerIds,
    loserIds,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, 'fanfare', now);
  next = sayMc(
    next,
    `全場開牌！大贏家係 ${winNames.join('、')}，掃走 ${game.pot} 籌碼彩池！輸家同棄牌者飲 1 杯！`,
    'celebrate',
    now,
  );
  return next;
}

function advanceIndianTurn(
  state: RoomState,
  game: DpIndianGameState,
  now: number,
): RoomState {
  const contenders = game.activeIds.filter((id) => !game.foldedIds.includes(id));
  if (contenders.length <= 1) {
    return showdownIndian(state, game, now);
  }
  const allEqual = contenders.every((id) => (game.bets[id] ?? 0) === game.currentHighBet);
  const allActed = contenders.every((id) => game.actedThisCycle.includes(id));
  if (allEqual && allActed) {
    return showdownIndian(state, game, now);
  }

  const curIdx = game.turnPlayerId ? contenders.indexOf(game.turnPlayerId) : -1;
  const nextPlayerId = contenders[(curIdx + 1) % contenders.length];
  const nextPlayer = state.players[nextPlayerId];

  const nextGame: DpIndianGameState = {
    ...game,
    turnPlayerId: nextPlayerId,
    turnDeadline: now + 18000,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = sayMc(next, `輪到 ${nextPlayer?.name ?? '玩家'} 決定：跟注、加注定棄牌！`, 'hype', now);
  return next;
}

export function reduceDpIndian(
  state: RoomState,
  game: DpIndianGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'ACTION' && game.phase === 'BETTING') {
    if (game.turnPlayerId && game.turnPlayerId !== playerId) return state;
    const move = String(payload.move || 'call');
    const curBet = game.bets[playerId] ?? 1;

    if (move === 'fold') {
      const nextGame: DpIndianGameState = {
        ...game,
        foldedIds: [...game.foldedIds, playerId],
        actedThisCycle: [...game.actedThisCycle, playerId],
      };
      return advanceIndianTurn(emitCue({ ...state, activeGame: nextGame }, 'card', now), nextGame, now);
    }

    const raiseAdd = move === 'raise2' ? 2 : move === 'raise1' ? 1 : 0;
    const targetBet = Math.max(game.currentHighBet + raiseAdd, curBet);
    const added = targetBet - curBet;
    const raised = targetBet > game.currentHighBet;

    const nextGame: DpIndianGameState = {
      ...game,
      bets: { ...game.bets, [playerId]: targetBet },
      currentHighBet: Math.max(game.currentHighBet, targetBet),
      pot: game.pot + added,
      actedThisCycle: raised ? [playerId] : Array.from(new Set([...game.actedThisCycle, playerId])),
    };
    return advanceIndianTurn(emitCue({ ...state, activeGame: nextGame }, 'tick', now), nextGame, now);
  }

  if (op === 'NEXT_ROUND') {
    const nextGame = startIndianRound(state, game.round + 1, now);
    return sayMc(
      emitCue({ ...state, activeGame: nextGame }, 'card', now),
      `第 ${nextGame.round} 局新數字已經貼上額頭！請開始新一輪心戰！`,
      'suspense',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'dp_indian', `額頭秘密數字玩足 ${game.round} 回合！`, [], now);
  }

  return state;
}

export function tickDpIndian(state: RoomState, game: DpIndianGameState, now: number): RoomState {
  if (game.phase === 'BETTING' && game.turnDeadline && now >= game.turnDeadline && game.turnPlayerId) {
    const pid = game.turnPlayerId;
    const curBet = game.bets[pid] ?? 1;
    const needed = Math.max(0, game.currentHighBet - curBet);
    const nextGame: DpIndianGameState = {
      ...game,
      bets: { ...game.bets, [pid]: game.currentHighBet },
      pot: game.pot + needed,
      actedThisCycle: Array.from(new Set([...game.actedThisCycle, pid])),
    };
    return advanceIndianTurn({ ...state, activeGame: nextGame }, nextGame, now);
  }
  return state;
}

/* ==================== 11. DEVIL'S PLAN: BLIND AUCTION ==================== */

export function initDpAuction(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const coins: Record<string, number> = {};
  pids.forEach((pid) => {
    coins[pid] = 100;
  });
  const lot = DP_AUCTION_LOTS[0];
  const game: DpAuctionGameState = {
    gameId: 'dp_auction',
    lotIndex: 0,
    totalLots: DP_AUCTION_LOTS.length,
    lotTitle: lot.title,
    lotDesc: lot.desc,
    lotEffect: lot.effect,
    phase: 'BIDDING',
    phaseDeadline: now + 22000,
    uniqueRule: true,
    coins,
    bids: {},
    lastBidsSnapshot: [],
    winnerId: null,
    pendingTransferFromId: null,
  };
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'gavel', now);
  next = sayMc(
    next,
    `魔鬼暗標拍賣行開幕！每人手執 100 拍賣幣。第一件拍品：${lot.title}！撞價會抵銷，22 秒秘密出價！`,
    'suspense',
    now,
  );
  return next;
}

function resolveAuctionLot(state: RoomState, game: DpAuctionGameState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const entries = pids.map((pid) => ({
    pid,
    amount: Math.max(0, Math.min(game.coins[pid] ?? 0, game.bids[pid] ?? 0)),
  }));

  const freq: Record<number, number> = {};
  for (const e of entries) {
    if (e.amount > 0) freq[e.amount] = (freq[e.amount] ?? 0) + 1;
  }

  let winnerEntry: { pid: string; amount: number } | null = null;
  for (const e of [...entries].sort((a, b) => b.amount - a.amount)) {
    if (e.amount <= 0) continue;
    const isCollision = game.uniqueRule && freq[e.amount] > 1;
    if (!isCollision) {
      winnerEntry = e;
      break;
    }
  }

  const nextCoins = { ...game.coins };
  if (winnerEntry) {
    nextCoins[winnerEntry.pid] = Math.max(0, (nextCoins[winnerEntry.pid] ?? 0) - winnerEntry.amount);
  }

  const snapshot = entries
    .map((e) => ({
      playerId: e.pid,
      playerName: state.players[e.pid]?.name ?? '玩家',
      amount: e.amount,
      collided: game.uniqueRule && e.amount > 0 && freq[e.amount] > 1,
      won: winnerEntry?.pid === e.pid,
    }))
    .sort((a, b) => b.amount - a.amount);

  let next: RoomState = state;
  let phase: DpAuctionGameState['phase'] = 'REVEAL';
  let pendingTransferFromId: string | null = null;

  if (winnerEntry) {
    const winner = next.players[winnerEntry.pid];
    if (game.lotEffect === 'chips_6' && winner?.teamId) {
      next = awardTeamChips(next, winner.teamId, 6, `拍賣搶到 ${game.lotTitle}`, now, winner.id);
    } else if (game.lotEffect === 'chips_4' && winner?.teamId) {
      next = awardTeamChips(next, winner.teamId, 4, `拍賣搶到 ${game.lotTitle}`, now, winner.id);
    } else if (game.lotEffect === 'shield' && winner?.teamId) {
      next = awardTeamChips(next, winner.teamId, 2, '免飲神盾附帶獎勵', now, winner.id);
    } else if (game.lotEffect === 'team_sabotage') {
      const sortedTeams = [...next.teams].sort((a, b) => b.chips - a.chips);
      const targetTeam = sortedTeams.find((t) => t.id !== winner?.teamId);
      if (targetTeam) {
        next = awardTeamChips(next, targetTeam.id, -3, `${winner?.name} 使用抽水炸彈`, now);
      }
      if (winner?.teamId) {
        next = awardTeamChips(next, winner.teamId, 2, '抽水炸彈回贈', now, winner.id);
      }
    } else if (game.lotEffect === 'drink_transfer_2') {
      phase = 'TRANSFER_PICK';
      pendingTransferFromId = winnerEntry.pid;
    }

    next = emitCue(next, 'gavel', now);
    next = sayMc(
      next,
      `成交！${winner?.name ?? '買家'} 以 ${winnerEntry.amount} 拍賣幣奪得 ${game.lotTitle}！`,
      'celebrate',
      now,
    );
  } else {
    next = emitCue(next, 'explosion', now);
    next = sayMc(next, '嘩！全場撞價抵銷或者零出價，呢件拍賣品流拍作廢！', 'warning', now);
  }

  const nextGame: DpAuctionGameState = {
    ...game,
    phase,
    phaseDeadline: phase === 'TRANSFER_PICK' ? now + 15000 : now + 9000,
    coins: nextCoins,
    lastBidsSnapshot: snapshot,
    winnerId: winnerEntry?.pid ?? null,
    pendingTransferFromId,
  };
  return { ...next, activeGame: nextGame };
}

function advanceAuctionLot(state: RoomState, game: DpAuctionGameState, now: number): RoomState {
  const nextIndex = game.lotIndex + 1;
  if (nextIndex >= DP_AUCTION_LOTS.length) {
    return finishGameToSummary(
      state,
      'dp_auction',
      `魔鬼暗標拍賣行 ${DP_AUCTION_LOTS.length} 件拍品全數拍賣完畢！`,
      [],
      now,
    );
  }
  const lot = DP_AUCTION_LOTS[nextIndex];
  const nextGame: DpAuctionGameState = {
    ...game,
    lotIndex: nextIndex,
    lotTitle: lot.title,
    lotDesc: lot.desc,
    lotEffect: lot.effect,
    phase: 'BIDDING',
    phaseDeadline: now + 22000,
    bids: {},
    lastBidsSnapshot: [],
    winnerId: null,
    pendingTransferFromId: null,
  };
  let next: RoomState = { ...state, activeGame: nextGame };
  next = emitCue(next, 'gavel', now);
  next = sayMc(
    next,
    `第 ${nextIndex + 1} 件拍品：${lot.title}！請喺 22 秒內暗標出價！`,
    'hype',
    now,
  );
  return next;
}

export function reduceDpAuction(
  state: RoomState,
  game: DpAuctionGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SUBMIT_BID' && game.phase === 'BIDDING') {
    const maxCoin = game.coins[playerId] ?? 0;
    const amount = Math.max(0, Math.min(maxCoin, Math.round(Number(payload.amount) || 0)));
    const nextBids = { ...game.bids, [playerId]: amount };
    const nextGame: DpAuctionGameState = { ...game, bids: nextBids };
    const next: RoomState = { ...state, activeGame: nextGame };
    if (Object.keys(nextBids).length >= getSortedPlayerIds(state).length) {
      return resolveAuctionLot(next, nextGame, now);
    }
    return next;
  }

  if (op === 'PICK_DRINK_TARGET' && game.phase === 'TRANSFER_PICK') {
    if (game.pendingTransferFromId && game.pendingTransferFromId !== playerId) return state;
    const targetId = String(payload.targetId || '');
    if (!state.players[targetId]) return state;
    const actor = state.players[playerId];
    let next = recordPlayerDrink(
      state,
      targetId,
      2,
      `拍賣會被 ${actor?.name ?? '買家'} 轉嫁飲 2 杯`,
      now,
    );
    const targetName = state.players[targetId].name;
    next = sayMc(next, `${actor?.name ?? '買家'} 將 2 杯罰酒轉嫁俾 ${targetName}！`, 'warning', now);
    const updatedGame: DpAuctionGameState = {
      ...(next.activeGame as DpAuctionGameState),
      phase: 'REVEAL',
      phaseDeadline: now + 6000,
      pendingTransferFromId: null,
    };
    return { ...next, activeGame: updatedGame };
  }

  if (op === 'NEXT_LOT') {
    return advanceAuctionLot(state, game, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'dp_auction', '魔鬼暗標拍賣行落槌收市！', [], now);
  }

  return state;
}

export function tickDpAuction(state: RoomState, game: DpAuctionGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;
  if (game.phase === 'BIDDING') {
    return resolveAuctionLot(state, game, now);
  }
  if (game.phase === 'TRANSFER_PICK' && game.pendingTransferFromId) {
    const candidates = getSortedPlayerIds(state).filter((id) => id !== game.pendingTransferFromId);
    const fallbackTarget = candidates[0] ?? game.pendingTransferFromId;
    const next = recordPlayerDrink(state, fallbackTarget, 2, '拍賣轉嫁酒杯超時自動鎖定', now);
    return advanceAuctionLot(next, next.activeGame as DpAuctionGameState, now);
  }
  if (game.phase === 'REVEAL') {
    return advanceAuctionLot(state, game, now);
  }
  return state;
}

/* ==================== 12. DEVIL'S PLAN: SECRET RULE HORSE RACE ==================== */

export function initDpRace(state: RoomState, now: number): RoomState {
  const pids = getSortedPlayerIds(state);
  const rulesPool = shuffleArray(DP_RACE_SECRET_RULES);
  const secretRules: DpRaceGameState['secretRules'] = {};
  pids.forEach((pid, idx) => {
    const r = rulesPool[idx % rulesPool.length];
    secretRules[pid] = { ruleId: r.ruleId, title: r.title, desc: r.desc };
  });

  const game: DpRaceGameState = {
    gameId: 'dp_race',
    round: 1,
    maxRounds: 3,
    phase: 'PLANNING',
    phaseDeadline: now + 26000,
    horses: INITIAL_RACE_HORSES.map((h) => ({ ...h })),
    secretRules,
    bets: {},
    boosts: {},
    usedBoostIds: [],
    roundLogs: ['第 1 回合準備：大家秘密睇手機專屬賽道規則，商量完就押注兼決定出唔出道具卡！'],
    winningHorseId: null,
  };
  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    '秘密規則賽馬開鑼！每人手機已經收到獨一無二嘅隱藏賽道規則，26 秒內傾掂數秘密押注！',
    'suspense',
    now,
  );
  return next;
}

function resolveRaceRound(state: RoomState, game: DpRaceGameState, now: number): RoomState {
  const betCounts: Record<RaceHorse['id'], number> = { red: 0, blue: 0, gold: 0, green: 0 };
  for (const hId of Object.values(game.bets)) {
    betCounts[hId] = (betCounts[hId] ?? 0) + 1;
  }

  const boostCounts: Record<RaceHorse['id'], number> = { red: 0, blue: 0, gold: 0, green: 0 };
  const tripCounts: Record<RaceHorse['id'], number> = { red: 0, blue: 0, gold: 0, green: 0 };
  for (const b of Object.values(game.boosts)) {
    if (b.type === 'boost') boostCounts[b.horseId] += 1;
    else tripCounts[b.horseId] += 1;
  }

  const activeRuleIds = new Set(Object.values(game.secretRules).map((r) => r.ruleId));
  const sortedByPos = [...game.horses].sort((a, b) => b.pos - a.pos);
  const leaderId = sortedByPos[0]?.id;
  const minBetCount = Math.min(...Object.values(betCounts));
  const logs: string[] = [];

  const nextHorses = game.horses.map((h) => {
    let delta = 1 + Math.floor(Math.random() * 2); // base 1..2 steps
    delta += boostCounts[h.id] * 2;
    delta -= tripCounts[h.id];

    // Apply dealt secret rules deterministically!
    if (h.id === 'blue' && activeRuleIds.has('CROWD_PENALTY_BLUE') && betCounts.blue >= 2) {
      delta = -1;
      logs.push('💥 觸發秘密規則【藍飛箭怕熱鬧】：2+ 人買藍馬，反而倒退 1 步！');
    }
    if (
      h.id === 'gold' &&
      activeRuleIds.has('UNDERDOG_SURGE_GOLD') &&
      (sortedByPos.findIndex((x) => x.id === 'gold') >= 2)
    ) {
      delta += 2;
      logs.push('⚡ 觸發秘密規則【金霸王絕地反擊】：落後發力再衝 +2 步！');
    }
    if (h.id === 'red' && activeRuleIds.has('ODD_ROUND_RED_BOOST') && game.round % 2 === 1) {
      delta += 1;
      logs.push('🔥 觸發秘密規則【紅閃電單數回合爆走】：額外 +1 步！');
    }
    if (h.id === 'green' && activeRuleIds.has('GREEN_LOVES_ALONE') && betCounts.green === minBetCount) {
      delta += 2;
      logs.push('🌪️ 觸發秘密規則【綠旋風獨行俠】：最少人押注，靜靜雞爆衝 +2 步！');
    }
    if (
      activeRuleIds.has('EVEN_ROUND_LEADER_DRAG') &&
      game.round % 2 === 0 &&
      h.id === leaderId
    ) {
      delta = Math.max(0, delta - 1);
      logs.push(`🪨 觸發秘密規則【雙數回合榜首阻力】：${h.name} 被拉慢 1 步！`);
    }
    if (activeRuleIds.has('BOOST_DOUBLE_BACKFIRE') && boostCounts[h.id] >= 2) {
      delta = 1;
      logs.push(`🧨 觸發秘密規則【雙倍加速變內爆】：${h.name} 食太多加速卡，今round 只行 1 步！`);
    }

    const nextPos = Math.max(0, Math.min(10, h.pos + delta));
    return { ...h, pos: nextPos };
  });

  if (logs.length === 0) {
    logs.push(`第 ${game.round} 回合順風跑完，未觸發特殊陷阱！`);
  }

  const finishedByGoal = nextHorses.some((h) => h.pos >= 10);
  const isFinal = finishedByGoal || game.round >= game.maxRounds;

  let next: RoomState = state;
  if (isFinal) {
    const ranked = [...nextHorses].sort((a, b) => b.pos - a.pos);
    const winner = ranked[0];
    const loser = ranked[ranked.length - 1];

    const winnerBackers: string[] = [];
    for (const [pid, horseId] of Object.entries(game.bets)) {
      const p = next.players[pid];
      if (!p) continue;
      if (horseId === winner.id) {
        winnerBackers.push(p.name);
        if (p.teamId) {
          next = awardTeamChips(next, p.teamId, 5, `秘密賽馬買中冠軍 ${winner.name}`, now, pid);
        }
      } else if (horseId === loser.id) {
        next = recordPlayerDrink(next, pid, 1, `秘密賽馬買中包尾 ${loser.name}`, now);
      }
    }

    const nextGame: DpRaceGameState = {
      ...game,
      phase: 'FINAL',
      phaseDeadline: null,
      horses: nextHorses,
      roundLogs: logs,
      winningHorseId: winner.id,
    };
    next = { ...next, activeGame: nextGame };
    next = emitCue(next, 'fanfare', now);
    next = sayMc(
      next,
      `衝線！冠軍馬係 ${winner.name}！${
        winnerBackers.length ? `恭喜 ${winnerBackers.join('、')} 贏得 +5 籌碼！` : '可惜今鋪冇人買中冠軍馬！'
      }`,
      'celebrate',
      now,
    );
    return next;
  }

  const nextGame: DpRaceGameState = {
    ...game,
    phase: 'ROUND_RESULT',
    phaseDeadline: now + 9000,
    horses: nextHorses,
    roundLogs: logs,
  };
  next = { ...next, activeGame: nextGame };
  next = emitCue(next, 'cheers', now);
  next = sayMc(next, `第 ${game.round} 回合賽果出爐！${logs[0]}`, 'hype', now);
  return next;
}

export function reduceDpRace(
  state: RoomState,
  game: DpRaceGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  if (op === 'SUBMIT_BET' && game.phase === 'PLANNING') {
    const horseId = (payload.horseId as RaceHorse['id']) || 'red';
    const boostType = payload.boostType as 'boost' | 'trip' | undefined;
    const boostHorseId = (payload.boostHorseId as RaceHorse['id']) || horseId;

    const nextBets = { ...game.bets, [playerId]: horseId };
    let nextBoosts = { ...game.boosts };
    let nextUsed = [...game.usedBoostIds];

    if (boostType && !game.usedBoostIds.includes(playerId)) {
      nextBoosts[playerId] = { horseId: boostHorseId, type: boostType };
      nextUsed.push(playerId);
    }

    const nextGame: DpRaceGameState = {
      ...game,
      bets: nextBets,
      boosts: nextBoosts,
      usedBoostIds: nextUsed,
    };
    const next: RoomState = pushLog({ ...state, activeGame: nextGame }, `🐎 ${state.players[playerId]?.name ?? '玩家'} 已秘密落注`, 'game', now);

    if (Object.keys(nextBets).length >= getSortedPlayerIds(state).length) {
      return resolveRaceRound(next, nextGame, now);
    }
    return next;
  }

  if (op === 'NEXT_ROUND' && game.phase === 'ROUND_RESULT') {
    const nextGame: DpRaceGameState = {
      ...game,
      round: game.round + 1,
      phase: 'PLANNING',
      phaseDeadline: now + 24000,
      bets: {},
      boosts: {},
      roundLogs: [`第 ${game.round + 1} 回合開始！可以轉押其他馬匹或出秘密道具卡！`],
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `第 ${nextGame.round} 回合賽馬押注開始！24 秒內落注！`,
      'hype',
      now,
    );
  }

  if (op === 'FINISH') {
    return finishGameToSummary(state, 'dp_race', '秘密規則賽馬終點衝線！', [], now);
  }

  return state;
}

export function tickDpRace(state: RoomState, game: DpRaceGameState, now: number): RoomState {
  if (!game.phaseDeadline || now < game.phaseDeadline) return state;
  if (game.phase === 'PLANNING') {
    return resolveRaceRound(state, game, now);
  }
  if (game.phase === 'ROUND_RESULT') {
    const nextGame: DpRaceGameState = {
      ...game,
      round: game.round + 1,
      phase: 'PLANNING',
      phaseDeadline: now + 24000,
      bets: {},
      boosts: {},
      roundLogs: [`第 ${game.round + 1} 回合自動開始！`],
    };
    return sayMc(
      { ...state, activeGame: nextGame },
      `進入第 ${nextGame.round} 回合賽馬！`,
      'hype',
      now,
    );
  }
  return state;
}
