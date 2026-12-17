import { useState } from 'react';
import { INITIAL_RACE_HORSES } from '../../../data/gameContent';
import type {
  DpAuctionGameState,
  DpIndianGameState,
  DpRaceGameState,
  DpVirusGameState,
  PlayerAction,
  RaceHorse,
  RoomState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface PlayerGameProps<T> {
  state: RoomState;
  game: T;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

/* ==================== 9. VIRUS TERRORIST ==================== */

export function PlayerDpVirusControls({ state, game, playerId, sendAction }: PlayerGameProps<DpVirusGameState>) {
  const [revealRole, setRevealRole] = useState(false);
  const mySecret = game.secrets[playerId];
  const amAlive = game.aliveIds.includes(playerId);
  const fellowTerrorists =
    mySecret?.role === 'terrorist'
      ? Object.entries(game.secrets)
          .filter(([pid, s]) => pid !== playerId && s.role === 'terrorist')
          .map(([pid]) => state.players[pid]?.name)
          .filter(Boolean)
      : [];

  const roleLabels = {
    terrorist: { title: '🦠 恐怖分子', desc: '每晚揀 1 人感染病毒，隱藏身分並淘汰市民！' },
    scientist: { title: '🔬 秘密科學家', desc: '每晚秘密查驗 1 人係咪恐怖分子，引導大家捉鬼！' },
    citizen: { title: '😇 正義市民', desc: '留意大家發言同感染線索，公投處決所有恐怖分子！' },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Hold / Toggle Private Role Card */}
      {mySecret && (
        <div
          className="secret-reveal-box"
          onPointerDown={() => setRevealRole(true)}
          onPointerUp={() => setRevealRole(false)}
          onPointerLeave={() => setRevealRole(false)}
          onClick={() => setRevealRole((v) => !v)}
        >
          {revealRole ? (
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                {roleLabels[mySecret.role].title}
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                {roleLabels[mySecret.role].desc}
              </p>
              {fellowTerrorists.length > 0 && (
                <div style={{ marginTop: 8, color: '#fca5a5', fontWeight: 800 }}>
                  同夥恐怖分子：{fellowTerrorists.join('、')}
                </div>
              )}
              {mySecret.inspectedResults.length > 0 && (
                <div style={{ marginTop: 8, textAlign: 'left', fontSize: '0.85rem' }}>
                  <strong>🔬 你的查驗紀錄：</strong>
                  {mySecret.inspectedResults.map((r, idx) => (
                    <div key={idx}>{r.targetName} → {r.roleLabel}</div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>（放手或再撳一下隱藏）</div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>🙈 秘密身分卡已鎖上</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', marginTop: 4 }}>
                長按或輕觸偷睇你的角色（睇完記得遮住！）
              </div>
            </div>
          )}
        </div>
      )}

      <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>🦠 病毒行動面板</strong>
          <CountdownBadge deadline={game.phaseDeadline} />
        </div>

        {!amAlive && game.phase !== 'GAME_OVER' && (
          <div className="surface-inset" style={{ padding: 14, textAlign: 'center', color: 'var(--text-muted)' }}>
            💀 你已被處決隔離，安靜睇大電視食花生！
          </div>
        )}

        {game.phase === 'ROLE_REVEAL' && (
          <button
            className={`btn btn-block ${game.readyIds.includes(playerId) ? 'btn-emerald' : 'btn-gold'}`}
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_virus', op: 'READY_NEXT' })}
          >
            {game.readyIds.includes(playerId) ? '✅ 已睇身分，等其他人…' : '👁️ 我睇清楚身分啦・繼續'}
          </button>
        )}

        {game.phase === 'NIGHT_ACTION' && amAlive && (
          game.nightChoices[playerId] ? (
            <div style={{ textAlign: 'center', color: 'var(--accent-emerald)', fontWeight: 800 }}>
              ✅ 黑夜行動已鎖定，等待天光…
            </div>
          ) : mySecret?.role === 'citizen' ? (
            <button
              className="btn btn-cobalt btn-block"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'dp_virus',
                  op: 'NIGHT_ACTION',
                  payload: { targetId: 'pass' },
                })
              }
            >
              🛌 扮瞓偽裝行動（防被人睇穿）
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 800, color: 'var(--accent-gold)' }}>
                {mySecret?.role === 'terrorist' ? '🦠 揀 1 個活人感染病毒：' : '🔬 揀 1 個人秘密查驗身分：'}
              </div>
              {game.aliveIds
                .filter((id) => id !== playerId)
                .map((id) => (
                  <button
                    key={id}
                    className="btn btn-surface"
                    onClick={() =>
                      void sendAction({
                        type: 'GAME_ACTION',
                        gameId: 'dp_virus',
                        op: 'NIGHT_ACTION',
                        payload: { targetId: id },
                      })
                    }
                  >
                    {state.players[id]?.avatar} {state.players[id]?.name}
                  </button>
                ))}
            </div>
          )
        )}

        {game.phase === 'DISCUSS' && amAlive && (
          <button
            className={`btn btn-block ${game.readyIds.includes(playerId) ? 'btn-emerald' : 'btn-gold'}`}
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_virus', op: 'READY_NEXT' })}
          >
            {game.readyIds.includes(playerId) ? '✅ 準備好投票…' : '🗣️ 傾完啦！即刻開始投票'}
          </button>
        )}

        {game.phase === 'VOTE' && amAlive && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontWeight: 800, color: 'var(--accent-coral)' }}>🗳️ 匿名投選要隔離處決嘅嫌疑人：</div>
            {game.aliveIds.map((id) => (
              <button
                key={id}
                className={`btn ${game.votes[playerId] === id ? 'btn-crimson' : 'btn-surface'}`}
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'dp_virus',
                    op: 'CAST_VOTE',
                    payload: { targetId: id },
                  })
                }
              >
                {state.players[id]?.avatar} {state.players[id]?.name} {id === playerId ? '(自己)' : ''}
              </button>
            ))}
            <button
              className={`btn ${game.votes[playerId] === 'skip' ? 'btn-gold' : 'btn-surface'}`}
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'dp_virus',
                  op: 'CAST_VOTE',
                  payload: { targetId: 'skip' },
                })
              }
            >
              🏳️ 今輪棄權唔處決
            </button>
          </div>
        )}

        {game.phase === 'GAME_OVER' && (
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_virus', op: 'FINISH' })}
          >
            🏁 結束病毒局並結算
          </button>
        )}
      </div>
    </div>
  );
}

/* ==================== 10. INDIAN POKER ==================== */

export function PlayerDpIndianControls({ state, game, playerId, sendAction }: PlayerGameProps<DpIndianGameState>) {
  const isMyTurn = game.phase === 'BETTING' && game.turnPlayerId === playerId;
  const others = game.activeIds.filter((id) => id !== playerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="surface-card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <strong>🃏 額頭秘密數字・第 {game.round} 局</strong>
          <CountdownBadge deadline={game.turnDeadline} />
        </div>

        <div className="surface-inset" style={{ padding: 14, textAlign: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>你額頭貼住嘅牌（睇唔到自己）</div>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--accent-gold)' }}>
            {game.phase === 'SHOWDOWN' ? `${game.cards[playerId]} 點` : '🙈 秘密數字'}
          </div>
        </div>

        <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--accent-cobalt)', marginBottom: 8 }}>
          👀 其他所有人額頭點數（1–10 點）：
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {others.map((pid) => {
            const p = state.players[pid];
            if (!p) return null;
            return (
              <div key={pid} className="surface-inset" style={{ padding: 10, textAlign: 'center' }}>
                <div style={{ fontSize: '0.85rem' }}>{p.avatar} {p.name}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                  {game.cards[pid]} 點
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {game.foldedIds.includes(pid) ? '已棄牌' : `注 ${game.bets[pid] ?? 1}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isMyTurn && (
        <div className="surface-card" style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            className="btn btn-cobalt"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'ACTION', payload: { move: 'call' } })}
          >
            📞 跟注 ({game.currentHighBet})
          </button>
          <button
            className="btn btn-gold"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'ACTION', payload: { move: 'raise1' } })}
          >
            ⬆️ 加注 +1
          </button>
          <button
            className="btn btn-emerald"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'ACTION', payload: { move: 'raise2' } })}
          >
            🔥 晒冷加 +2
          </button>
          <button
            className="btn btn-crimson"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'ACTION', payload: { move: 'fold' } })}
          >
            🏳️ 棄牌 (飲 1 杯)
          </button>
        </div>
      )}

      {game.phase === 'SHOWDOWN' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'NEXT_ROUND' })}
        >
          ➡️ 派新一輪數字
        </button>
      )}
    </div>
  );
}

/* ==================== 11. BLIND AUCTION ==================== */

export function PlayerDpAuctionControls({ state, game, playerId, sendAction }: PlayerGameProps<DpAuctionGameState>) {
  const myCoins = game.coins[playerId] ?? 0;
  const [bid, setBid] = useState(15);
  const mySubmittedBid = game.bids[playerId];
  const others = Object.values(state.players).filter((p) => p.id !== playerId);

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🔨 魔鬼暗標拍賣</strong>
        <span className="status-chip status-chip--local mono">💰 {myCoins} 幣</span>
      </div>

      <div className="surface-inset" style={{ padding: 14 }}>
        <div style={{ fontWeight: 900, color: 'var(--accent-gold-strong)' }}>{game.lotTitle}</div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>{game.lotDesc}</p>
      </div>

      {game.phase === 'BIDDING' && (
        mySubmittedBid !== undefined ? (
          <div style={{ textAlign: 'center', color: 'var(--accent-emerald)', fontWeight: 800 }}>
            ✅ 你已暗標出價 {mySubmittedBid} 幣！等待其他人…
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label className="field-label">暗標出價（撞同價會抵銷！）：{Math.min(bid, myCoins)} 幣</label>
            <input
              type="range"
              min={0}
              max={myCoins}
              value={Math.min(bid, myCoins)}
              onChange={(e) => setBid(Number(e.target.value))}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              {[0, 10, 25, 40].map((preset) => (
                <button
                  key={preset}
                  className="btn btn-surface btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => setBid(Math.min(preset, myCoins))}
                >
                  {preset}
                </button>
              ))}
            </div>
            <button
              className="btn btn-gold btn-lg btn-block"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'dp_auction',
                  op: 'SUBMIT_BID',
                  payload: { amount: Math.min(bid, myCoins) },
                })
              }
            >
              🔨 鎖定暗標 ({Math.min(bid, myCoins)} 幣)
            </button>
          </div>
        )
      )}

      {game.phase === 'TRANSFER_PICK' && game.pendingTransferFromId === playerId && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ color: 'var(--accent-coral)' }}>🍻 你奪得轉嫁券！揀 1 人代飲 2 杯：</strong>
          {others.map((p) => (
            <button
              key={p.id}
              className="btn btn-crimson"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'dp_auction',
                  op: 'PICK_DRINK_TARGET',
                  payload: { targetId: p.id },
                })
              }
            >
              🍻 指定 {p.avatar} {p.name} 飲 2 杯！
            </button>
          ))}
        </div>
      )}

      {game.phase === 'REVEAL' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_auction', op: 'NEXT_LOT' })}
        >
          ➡️ 拍賣下一件
        </button>
      )}
    </div>
  );
}

/* ==================== 12. SECRET RULE HORSE RACE ==================== */

export function PlayerDpRaceControls({ game, playerId, sendAction }: PlayerGameProps<DpRaceGameState>) {
  const [revealRule, setRevealRule] = useState(false);
  const [selectedHorse, setSelectedHorse] = useState<RaceHorse['id']>('red');
  const [boostType, setBoostType] = useState<'none' | 'boost' | 'trip'>('none');

  const myRule = game.secretRules[playerId];
  const alreadyBet = game.bets[playerId];
  const usedBoost = game.usedBoostIds.includes(playerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {myRule && (
        <div className="secret-reveal-box" onClick={() => setRevealRule((v) => !v)}>
          {revealRule ? (
            <div>
              <div style={{ fontWeight: 900, color: 'var(--accent-gold-strong)' }}>🕵️ {myRule.title}</div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>{myRule.desc}</p>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>（輕觸隱藏規則）</div>
            </div>
          ) : (
            <div>
              <div style={{ fontWeight: 800 }}>📜 你的專屬秘密賽道規則</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--accent-gold)', marginTop: 4 }}>輕觸偷睇，再去同人交換情報！</div>
            </div>
          )}
        </div>
      )}

      <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>🐎 秘密賽馬・第 {game.round}/{game.maxRounds} 回合</strong>
          <CountdownBadge deadline={game.phaseDeadline} />
        </div>

        {game.phase === 'PLANNING' ? (
          alreadyBet ? (
            <div style={{ textAlign: 'center', color: 'var(--accent-emerald)', fontWeight: 800 }}>
              ✅ 已押注 {INITIAL_RACE_HORSES.find((h) => h.id === alreadyBet)?.name}！等大電視跑馬…
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {INITIAL_RACE_HORSES.map((h) => (
                  <button
                    key={h.id}
                    className={`btn ${selectedHorse === h.id ? 'btn-gold' : 'btn-surface'}`}
                    onClick={() => setSelectedHorse(h.id)}
                  >
                    {h.emoji} {h.name}
                  </button>
                ))}
              </div>

              {!usedBoost && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className={`cat-pill ${boostType === 'none' ? 'active' : ''}`}
                    onClick={() => setBoostType('none')}
                  >
                    唔用道具
                  </button>
                  <button
                    className={`cat-pill ${boostType === 'boost' ? 'active' : ''}`}
                    onClick={() => setBoostType('boost')}
                  >
                    🚀 加速 (+2步)
                  </button>
                  <button
                    className={`cat-pill ${boostType === 'trip' ? 'active' : ''}`}
                    onClick={() => setBoostType('trip')}
                  >
                    ⚓ 絆腳 (-1步)
                  </button>
                </div>
              )}

              <button
                className="btn btn-gold btn-block"
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'dp_race',
                    op: 'SUBMIT_BET',
                    payload: {
                      horseId: selectedHorse,
                      boostType: boostType === 'none' ? undefined : boostType,
                      boostHorseId: selectedHorse,
                    },
                  })
                }
              >
                🐎 鎖定押注呢隻馬！
              </button>
            </>
          )
        ) : game.phase === 'ROUND_RESULT' ? (
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_race', op: 'NEXT_ROUND' })}
          >
            ➡️ 進入下一回合
          </button>
        ) : (
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_race', op: 'FINISH' })}
          >
            🏁 結束賽馬領獎
          </button>
        )}
      </div>
    </div>
  );
}
