import { CARD_PARTY_CONFIGS, createShuffledDeck, pickRandom } from '../../data/gameContent';
import type { CardPartyGameId, CardPartyGameState, CardSuitKey, RoomState } from '../../types/game';
import {
  awardTeamChips,
  emitCue,
  finishGameToSummary,
  pushLog,
  recordPlayerDrink,
  sayMc,
} from '../helpers';

const SUITS: CardSuitKey[] = ['♠', '♥', '♣', '♦'];
const SUIT_NAMES: Record<CardSuitKey, string> = {
  '♠': '黑桃 ♠',
  '♥': '紅心 ♥',
  '♣': '梅花 ♣',
  '♦': '階磚 ♦',
};

const SLAP_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PYRAMID_LABELS: Record<1 | 2 | 3 | 4 | 5, { label: string; cups: number }> = {
  1: { label: '第 1 層（底層）· 1 啖', cups: 1 },
  2: { label: '第 2 層 · 2 啖', cups: 1 },
  3: { label: '第 3 層 · 3 啖', cups: 1 },
  4: { label: '第 4 層 · 半杯', cups: 1 },
  5: { label: '第 5 層（頂層）· 1 整杯！', cups: 2 },
};

function makeObstacles(): { suit: CardSuitKey; flipped: boolean }[] {
  return Array.from({ length: 6 }, () => ({ suit: pickRandom(SUITS), flipped: false }));
}

export function initCardParty(gameId: CardPartyGameId, state: RoomState, now: number): RoomState {
  const cfg = CARD_PARTY_CONFIGS[gameId];
  const game: CardPartyGameState = {
    gameId,
    round: 1,
    phase: gameId === 'card_horse' ? 'BETTING' : 'ACTIVE',
    horsePositions: { '♠': 0, '♥': 0, '♣': 0, '♦': 0 },
    horseBets: {},
    horseObstacles: makeObstacles(),
    horseWinnerSuit: null,
    lastFlippedCard: null,
    pyramidTier: 1,
    slapCountIdx: 0,
    deadPlayerIds: [],
    killerVotes: {},
    eventLogs: [],
    summaryText: null,
  };

  let next: RoomState = { ...state, activeGame: game };
  next = emitCue(next, 'card', now);
  next = sayMc(
    next,
    `搞笑啤牌局《${cfg.title}》開波！請準備：${cfg.propsText}！${
      gameId === 'card_horse' ? '先喺手機押邊個花色買酒票，買完即刻開跑！' : '隨時開打，唔使用腦笑爆全場！'
    }`,
    'welcome',
    now,
  );
  return next;
}

export function reduceCardParty(
  state: RoomState,
  game: CardPartyGameState,
  playerId: string,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const cfg = CARD_PARTY_CONFIGS[game.gameId];

  /* ---- 1. CARD HORSE RACE ---- */
  if (game.gameId === 'card_horse') {
    if (op === 'PLACE_HORSE_BET' && game.phase === 'BETTING') {
      const suit = String(payload.suit || '') as CardSuitKey;
      const cups = Math.max(1, Math.min(5, Math.round(Number(payload.cups) || 2)));
      if (!SUITS.includes(suit) || !state.players[playerId]) return state;
      const nextBets = { ...game.horseBets, [playerId]: { suit, cups } };
      return emitCue({ ...state, activeGame: { ...game, horseBets: nextBets } }, 'tick', now);
    }

    if (op === 'START_RACE' && game.phase === 'BETTING') {
      let next: RoomState = {
        ...state,
        activeGame: {
          ...game,
          phase: 'ACTIVE',
          horsePositions: { '♠': 0, '♥': 0, '♣': 0, '♦': 0 },
          horseObstacles: makeObstacles(),
          horseWinnerSuit: null,
          lastFlippedCard: null,
        },
      };
      next = emitCue(next, 'buzz', now);
      next = sayMc(next, '買定離手！啤牌賽馬正式開跑！逐張翻牌睇邊隻 A 率先衝過第 6 格！', 'hype', now);
      return next;
    }

    if (op === 'FLIP_HORSE_CARD' && game.phase === 'ACTIVE') {
      const explicitSuit = String(payload.suit || '') as CardSuitKey;
      const deckCard = createShuffledDeck().find((c) => c.rank !== 'A' && (!SUITS.includes(explicitSuit) || c.suit === explicitSuit));
      const suit: CardSuitKey = SUITS.includes(explicitSuit) ? explicitSuit : (deckCard?.suit ?? pickRandom(SUITS));
      const flippedCard = deckCard ?? { suit, rank: '7', value: 7, color: suit === '♥' || suit === '♦' ? 'red' : 'black' };

      const nextPos: Record<CardSuitKey, number> = {
        ...game.horsePositions,
        [suit]: Math.min(6, game.horsePositions[suit] + 1),
      };
      const nextObstacles = game.horseObstacles.map((o) => ({ ...o }));
      const logs = [...game.eventLogs];
      let mcText = `翻出 ${flippedCard.suit}${flippedCard.rank}！${SUIT_NAMES[suit]} 向前衝去第 ${nextPos[suit]} 格！`;

      // Check obstacle flip: when ALL 4 horses have passed grid row (idx + 1)
      for (let i = 0; i < 6; i++) {
        if (!nextObstacles[i].flipped && SUITS.every((s) => nextPos[s] >= i + 1)) {
          nextObstacles[i].flipped = true;
          const hitSuit = nextObstacles[i].suit;
          nextPos[hitSuit] = Math.max(0, nextPos[hitSuit] - 1);
          const obsMsg = `⚠️ 翻開第 ${i + 1} 格障礙牌：${SUIT_NAMES[hitSuit]} 跣腳退後 1 格！`;
          logs.unshift(obsMsg);
          mcText = `${mcText} ${obsMsg}`;
        }
      }

      // Check winner (first to reach 6)
      const winnerSuit = SUITS.find((s) => nextPos[s] >= 6) ?? null;
      if (winnerSuit) {
        let next: RoomState = state;
        const winners: string[] = [];
        Object.entries(game.horseBets).forEach(([pid, bet]) => {
          const p = next.players[pid];
          if (!p) return;
          if (bet.suit === winnerSuit) {
            winners.push(`${p.name}（派 ${bet.cups * 2} 啖！）`);
            if (p.teamId) {
              next = awardTeamChips(next, p.teamId, 3, `${p.name} 啤牌賽馬買中 ${SUIT_NAMES[winnerSuit]}`, now, pid);
            }
          }
        });
        const minPos = Math.min(...SUITS.map((s) => nextPos[s]));
        const lastSuits = SUITS.filter((s) => nextPos[s] === minPos);
        Object.entries(game.horseBets).forEach(([pid, bet]) => {
          if (lastSuits.includes(bet.suit)) {
            next = recordPlayerDrink(next, pid, 1, `啤牌賽馬買中包尾馬 ${SUIT_NAMES[bet.suit]}`, now);
          }
        });

        const summary = `🏆 ${SUIT_NAMES[winnerSuit]} 衝線奪冠！${
          winners.length > 0 ? `買中派雙倍酒票：${winners.join('、')}` : '全場冇人買中呢隻爆冷馬！'
        }`;
        const settledGame: CardPartyGameState = {
          ...game,
          phase: 'SETTLED',
          horsePositions: nextPos,
          horseObstacles: nextObstacles,
          horseWinnerSuit: winnerSuit,
          lastFlippedCard: flippedCard,
          eventLogs: [summary, ...logs].slice(0, 12),
          summaryText: summary,
        };
        next = { ...next, activeGame: settledGame };
        next = emitCue(next, 'fanfare', now);
        next = sayMc(next, summary, 'celebrate', now);
        return next;
      }

      const nextGame: CardPartyGameState = {
        ...game,
        horsePositions: nextPos,
        horseObstacles: nextObstacles,
        lastFlippedCard: flippedCard,
        eventLogs: [`翻出 ${flippedCard.suit}${flippedCard.rank} → ${SUIT_NAMES[suit]} 第 ${nextPos[suit]} 格`, ...logs].slice(0, 12),
      };
      let next: RoomState = { ...state, activeGame: nextGame };
      next = emitCue(next, 'card', now);
      next = sayMc(next, mcText, 'hype', now);
      return next;
    }
  }

  /* ---- 2. SLAP JACK (撲克心臟病) ---- */
  if (game.gameId === 'card_slap' && op === 'SLAP_NEXT_COUNT') {
    const nextIdx = (game.slapCountIdx + 1) % 13;
    const rankLabel = SLAP_RANKS[nextIdx];
    const nextGame: CardPartyGameState = {
      ...game,
      slapCountIdx: nextIdx,
      eventLogs: [`🖐️ 下一張口數：「${rankLabel}」`, ...game.eventLogs].slice(0, 12),
    };
    return emitCue({ ...state, activeGame: nextGame }, 'tick', now);
  }

  /* ---- 3. PYRAMID (啤牌金字塔) ---- */
  if (game.gameId === 'card_pyramid' && op === 'SET_PYRAMID_TIER') {
    const raw = Number(payload.tier || 1);
    const tier = (Math.max(1, Math.min(5, Math.round(raw))) as 1 | 2 | 3 | 4 | 5);
    const info = PYRAMID_LABELS[tier];
    const nextGame: CardPartyGameState = {
      ...game,
      pyramidTier: tier,
      eventLogs: [`🔺 進入 ${info.label}`, ...game.eventLogs].slice(0, 12),
    };
    let next: RoomState = { ...state, activeGame: nextGame };
    next = emitCue(next, 'card', now);
    next = sayMc(next, `啤牌金字塔升上 ${info.label}！吹水被捉飲雙倍！`, 'hype', now);
    return next;
  }

  /* ---- 4. WINK KILLER (啤牌眨眼殺手) ---- */
  if (game.gameId === 'card_killer') {
    if (op === 'REPORT_WINK_DEATH') {
      const victimId = String(payload.victimId || playerId);
      const victim = state.players[victimId];
      if (!victim || game.deadPlayerIds.includes(victimId)) return state;
      const nextDead = [...game.deadPlayerIds, victimId];
      let next: RoomState = recordPlayerDrink(state, victimId, 1, '中咗殺手致命眨眼！', now);
      const logLine = `💀 ${victim.avatar} ${victim.name} 慘叫中伏倒地！（已倒地 ${nextDead.length} 人）`;
      next = {
        ...next,
        activeGame: {
          ...game,
          deadPlayerIds: nextDead,
          eventLogs: [logLine, ...game.eventLogs].slice(0, 12),
        },
      };
      next = emitCue(next, 'explosion', now);
      next = sayMc(next, `啊！${victim.name} 中咗殺手眨眼倒地！飲 1 啖出局！大家仲未捉到殺手呀？`, 'warning', now);
      return next;
    }

    if (op === 'VOTE_KILLER') {
      const suspectId = String(payload.suspectId || '');
      if (!state.players[suspectId]) return state;
      const nextVotes = { ...game.killerVotes, [playerId]: suspectId };
      return emitCue({ ...state, activeGame: { ...game, killerVotes: nextVotes } }, 'tick', now);
    }

    if (op === 'REVEAL_KILLER') {
      const outcome = String(payload.outcome || 'citizens'); // 'citizens' | 'killer'
      const killerId = String(payload.killerId || '');
      const killer = killerId ? state.players[killerId] : null;
      let next: RoomState = state;
      let summary = '';
      if (outcome === 'killer') {
        if (killer?.teamId) {
          next = awardTeamChips(next, killer.teamId, 6, `${killer.name} 眨眼殺手暗殺稱霸`, now, killer.id);
        }
        summary = `😈 眨眼殺手${killer ? `（${killer.name}）` : ''}成功屠場贏 +6 籌碼！其餘全場飲 1 啖！`;
      } else {
        if (killer) {
          next = recordPlayerDrink(next, killer.id, 1, '眨眼殺手當場被捉包', now);
        }
        summary = `🕵️ 市民成功公投捉出眨眼殺手${killer ? `（${killer.name}）` : ''}！殺手自罰 1 杯！`;
      }
      next = {
        ...next,
        activeGame: {
          ...game,
          phase: 'SETTLED',
          summaryText: summary,
          eventLogs: [summary, ...game.eventLogs].slice(0, 12),
        },
      };
      next = emitCue(next, 'fanfare', now);
      next = sayMc(next, summary, 'celebrate', now);
      return next;
    }
  }

  /* ---- SHARED ACTIONS ACROSS CARD PARTY GAMES ---- */
  if (op === 'LOG_CARD_DRINK') {
    const targetId = String(payload.targetId || playerId);
    const cups = Math.max(1, Math.min(3, Math.round(Number(payload.cups) || 1)));
    const reason = String(payload.reason || `${cfg.title}罰飲`);
    const target = state.players[targetId];
    if (!target) return state;
    let next = recordPlayerDrink(state, targetId, cups, reason, now);
    const logLine = `🍻 ${target.avatar} ${target.name} ${reason}（罰飲 ${cups} 杯）`;
    next = {
      ...next,
      activeGame: {
        ...game,
        eventLogs: [logLine, ...game.eventLogs].slice(0, 12),
      },
    };
    next = emitCue(next, 'explosion', now);
    next = sayMc(next, `${target.name} ${reason}！乖乖飲 ${cups} 杯！`, 'warning', now);
    return next;
  }

  if (op === 'AWARD_CARD_WINNER') {
    const winnerId = String(payload.winnerId || '');
    const winner = state.players[winnerId];
    if (!winner) return state;
    let next = state;
    if (winner.teamId) {
      next = awardTeamChips(next, winner.teamId, 6, `${winner.name} 贏出《${cfg.title}》`, now, winner.id);
    }
    const summary = `🏆 ${winner.avatar} ${winner.name} 贏出《${cfg.title}》，幫團隊搶走 +6 籌碼！`;
    next = pushLog(next, summary, 'game', now);
    next = {
      ...next,
      activeGame: {
        ...game,
        phase: 'SETTLED',
        summaryText: summary,
        eventLogs: [summary, ...game.eventLogs].slice(0, 12),
      },
    };
    next = emitCue(next, 'fanfare', now);
    next = sayMc(next, summary, 'celebrate', now);
    return next;
  }

  if (op === 'NEXT_ROUND') {
    return initCardParty(game.gameId, state, now);
  }

  if (op === 'FINISH') {
    return finishGameToSummary(
      state,
      game.gameId,
      game.summaryText ?? `《${cfg.title}》搞笑啤牌局完滿結束！`,
      [],
      now,
    );
  }

  return state;
}

export function tickCardParty(state: RoomState): RoomState {
  return state;
}
