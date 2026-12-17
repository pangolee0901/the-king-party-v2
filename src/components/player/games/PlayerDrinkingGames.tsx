import { useState } from 'react';
import type {
  BombGameState,
  KingsCupGameState,
  NhieGameState,
  PlayerAction,
  RideTheBusGameState,
  RoomState,
  TabooGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface PlayerGameProps<T> {
  state: RoomState;
  game: T;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

export function PlayerTabooControls({ state, game, playerId, sendAction }: PlayerGameProps<TabooGameState>) {
  const myAssign = game.assignments[playerId];
  const others = Object.values(state.players).filter((p) => p.id !== playerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="surface-card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <strong>🗣️ 傾計禁語地雷</strong>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['trap', 'avoid', 'smuggle'] as const).map((m) => (
              <button
                key={m}
                className={`cat-pill ${game.mode === m ? 'active' : ''}`}
                onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'taboo', op: 'SET_MODE', payload: { mode: m } })}
              >
                {m === 'trap' ? '設局引戰' : m === 'avoid' ? '自覺避雷' : '秘密偷渡'}
              </button>
            ))}
          </div>
        </div>

        {game.mode === 'trap' ? (
          <div className="surface-inset" style={{ padding: 14, textAlign: 'center' }}>
            <div style={{ color: 'var(--accent-gold)', fontWeight: 800 }}>🔒 你嘅禁語已隱藏</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              設局模式下你睇唔到自己嗰個，快啲睇下面名單引其他人講錯嘢！
            </p>
          </div>
        ) : (
          <div className="surface-inset" style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {game.mode === 'avoid' ? '千祈唔好講中呢個字' : '設法自然講出呢個字'}
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-gold-strong)', margin: '6px 0' }}>
              「{myAssign?.word ?? '載入中'}」
            </div>
            {myAssign?.action && (
              <div style={{ fontSize: '0.88rem', color: 'var(--accent-coral)' }}>
                🎭 動作地雷：{myAssign.action}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
          <button
            className="btn btn-crimson btn-sm"
            onClick={() =>
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'taboo',
                op: 'REPORT_HIT',
                payload: { victimId: playerId },
              })
            }
          >
            💥 我自首中招！
          </button>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'taboo', op: 'REFRESH_SELF' })}
          >
            🔄 換我個新詞
          </button>
        </div>
      </div>

      <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>🎯 其他玩家地雷名單</strong>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'taboo', op: 'REFRESH_ALL' })}
          >
            全場換詞
          </button>
        </div>
        {others.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>等待其他玩家加入…</p>
        ) : (
          others.map((p) => {
            const assign = game.assignments[p.id];
            return (
              <div
                key={p.id}
                className="surface-inset"
                style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div>
                  <div style={{ fontWeight: 800 }}>{p.avatar} {p.name}</div>
                  {game.mode === 'smuggle' ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>🔒 偷渡目標保密中</div>
                  ) : (
                    <>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
                        禁語：「{assign?.word ?? '—'}」
                      </div>
                      {assign?.action && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--accent-coral)' }}>
                          動作：{assign.action}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <button
                  className="btn btn-crimson btn-sm"
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: 'taboo',
                      op: 'REPORT_HIT',
                      payload: { victimId: p.id },
                    })
                  }
                >
                  捉中！
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function PlayerKingsCupControls({ state, game, playerId, sendAction }: PlayerGameProps<KingsCupGameState>) {
  const isMyTurn = game.currentTurnPlayerId === playerId && !game.finished;
  const turnPlayer = game.currentTurnPlayerId ? state.players[game.currentTurnPlayerId] : null;
  const others = Object.values(state.players).filter((p) => p.id !== playerId);

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🥂 國王杯 King's Cup</strong>
        <CountdownBadge deadline={game.turnDeadline} />
      </div>

      {game.finished ? (
        <div style={{ textAlign: 'center', padding: 16 }}>
          <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-gold)' }}>
            👑 第 4 張 K 爆杯完成！
          </div>
          <button
            className="btn btn-gold btn-block"
            style={{ marginTop: 12 }}
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'kingscup', op: 'RESHUFFLE' })}
          >
            🔄 重新洗牌再玩
          </button>
        </div>
      ) : isMyTurn ? (
        <button
          className="btn btn-gold btn-lg btn-block"
          style={{ minHeight: 84, fontSize: '1.25rem' }}
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'kingscup', op: 'DRAW_CARD' })}
        >
          🃏 輪到你！撳呢度抽牌！
        </button>
      ) : (
        <div className="surface-inset" style={{ padding: 16, textAlign: 'center' }}>
          等待 <strong>{turnPlayer?.avatar} {turnPlayer?.name}</strong> 抽牌中…
        </div>
      )}

      {game.currentCard && (
        <div className="surface-inset" style={{ padding: 14 }}>
          <div style={{ fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
            最新：{game.currentCard.suit}{game.currentCard.rank} — {game.lastRuleTitle}
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            {game.lastRuleDesc}
          </p>
        </div>
      )}

      {others.length > 0 && (
        <div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>點人飲快捷鍵（2 / Q / 指天用）</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {others.map((p) => (
              <button
                key={p.id}
                className="btn btn-surface btn-sm"
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'kingscup',
                    op: 'ASSIGN_DRINK',
                    payload: { targetId: p.id },
                  })
                }
              >
                🍻 {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PlayerBombControls({ state, game, playerId, sendAction }: PlayerGameProps<BombGameState>) {
  const isHolder = game.holderId === playerId;
  const holder = game.holderId ? state.players[game.holderId] : null;

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>💣 隨機定時炸彈</strong>
        <button
          className="btn btn-surface btn-sm"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'bomb', op: 'NEW_TOPIC' })}
        >
          🔀 換題目
        </button>
      </div>

      <div className="surface-inset" style={{ padding: 14, textAlign: 'center' }}>
        <div style={{ fontSize: '0.82rem', color: 'var(--accent-gold)' }}>題目</div>
        <div style={{ fontSize: '1.25rem', fontWeight: 900 }}>「{game.topic}」</div>
      </div>

      {game.status === 'READY' && (
        <button
          className="btn btn-gold btn-lg btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'bomb', op: 'START_BOMB' })}
        >
          🔥 馬上點火啟動炸彈！
        </button>
      )}

      {game.status === 'TICKING' && (
        <>
          <button
            className={`btn btn-lg btn-block ${isHolder ? 'btn-crimson' : 'btn-surface'}`}
            style={{ minHeight: 110, fontSize: '1.35rem' }}
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'bomb', op: 'PASS_BOMB' })}
          >
            {isHolder ? '💣 炸彈喺你手！答完即撳傳走！' : `替 ${holder?.name ?? '上家'} 傳炸彈俾下家`}
          </button>
        </>
      )}

      {game.status === 'EXPLODED' && (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontWeight: 800, color: '#fca5a5', marginBottom: 10 }}>
            💥 炸中：{game.lastExplodedName}（已記飲 1 杯）
          </p>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'bomb', op: 'NEXT_ROUND' })}
          >
            ➡️ 開下一回合
          </button>
        </div>
      )}
    </div>
  );
}

export function PlayerNhieControls({ game, playerId, sendAction }: PlayerGameProps<NhieGameState>) {
  const [customText, setCustomText] = useState('');
  const myChoice = game.responses[playerId];

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🙊 真心話酒局・第 {game.round} 題</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      <div className="surface-inset" style={{ padding: 16, textAlign: 'center' }}>
        <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>「{game.prompt}」</div>
      </div>

      {game.phase === 'VOTING' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            className={`btn btn-lg ${myChoice === 'did' ? 'btn-crimson' : 'btn-surface'}`}
            onClick={() =>
              void sendAction({ type: 'GAME_ACTION', gameId: 'nhie', op: 'RESPOND', payload: { choice: 'did' } })
            }
          >
            🍻 我做過
          </button>
          <button
            className={`btn btn-lg ${myChoice === 'never' ? 'btn-emerald' : 'btn-surface'}`}
            onClick={() =>
              void sendAction({ type: 'GAME_ACTION', gameId: 'nhie', op: 'RESPOND', payload: { choice: 'never' } })
            }
          >
            😇 冇做過
          </button>
        </div>
      ) : (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'nhie', op: 'NEXT_PROMPT' })}
        >
          ➡️ 下一題
        </button>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!customText.trim()) return;
          void sendAction({ type: 'GAME_ACTION', gameId: 'nhie', op: 'ADD_CUSTOM', payload: { text: customText } });
          setCustomText('');
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          className="text-input"
          style={{ flex: 1, minWidth: 0 }}
          placeholder="匿名投稿下一題（例：公司廁所瞓著）"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
        />
        <button className="btn btn-surface btn-sm" style={{ flexShrink: 0, whiteSpace: 'nowrap' }} type="submit">
          投稿
        </button>
      </form>
    </div>
  );
}

export function PlayerRideTheBusControls({ state, game, playerId, sendAction }: PlayerGameProps<RideTheBusGameState>) {
  const isRider = game.riderId === playerId;
  const rider = game.riderId ? state.players[game.riderId] : null;

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🚌 搭巴士地獄四關</strong>
        <CountdownBadge deadline={game.stageDeadline} />
      </div>

      {game.status !== 'GUESSING' ? (
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontWeight: 800, color: game.status === 'VICTORY' ? 'var(--accent-emerald)' : 'var(--accent-coral)' }}>
            {game.lastResultText}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'NEXT_RIDER' })}
          >
            ➡️ 換下一位乘客上車
          </button>
        </div>
      ) : !isRider ? (
        <div className="surface-inset" style={{ padding: 16, textAlign: 'center' }}>
          乘客 <strong>{rider?.avatar} {rider?.name}</strong> 正在挑戰第 {game.stage} 關！一齊睇大電視花生！
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 800, color: 'var(--accent-gold)' }}>
            🎯 輪到你搭巴士！第 {game.stage} 關（罰飲 {game.multiplier} 啖/杯）
          </div>

          {game.stage === 1 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn btn-crimson btn-lg" onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: 'red' } })}>
                ♥️ 紅色
              </button>
              <button className="btn btn-surface btn-lg" onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: 'black' } })}>
                ♠️ 黑色
              </button>
            </div>
          )}

          {game.stage === 2 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn btn-emerald btn-lg" onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: 'higher' } })}>
                📈 比 {game.cards[0]?.rank} 大
              </button>
              <button className="btn btn-cobalt btn-lg" onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: 'lower' } })}>
                📉 比 {game.cards[0]?.rank} 細
              </button>
            </div>
          )}

          {game.stage === 3 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn btn-gold btn-lg" onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: 'inside' } })}>
                ↔️ 兩張中間
              </button>
              <button className="btn btn-surface btn-lg" onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: 'outside' } })}>
                ↕️ 兩張之外
              </button>
            </div>
          )}

          {game.stage === 4 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {(['♠', '♥', '♣', '♦'] as const).map((suit) => (
                <button
                  key={suit}
                  className="btn btn-surface btn-lg"
                  style={{ fontSize: '1.5rem', color: suit === '♥' || suit === '♦' ? '#f87171' : '#f8fafc' }}
                  onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'GUESS', payload: { guess: suit } })}
                >
                  {suit}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
