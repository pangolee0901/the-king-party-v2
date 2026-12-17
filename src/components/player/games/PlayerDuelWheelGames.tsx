import { useState } from 'react';
import { DUEL_DISCIPLINES } from '../../../data/gameContent';
import type {
  DuelGameState,
  PlayerAction,
  RoomState,
  WheelGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface PlayerGameProps<T> {
  state: RoomState;
  game: T;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

export function PlayerDuelControls({ state, game, playerId, sendAction }: PlayerGameProps<DuelGameState>) {
  const [betAmount, setBetAmount] = useState(1);

  const pA = game.challengerAId ? state.players[game.challengerAId] : null;
  const pB = game.challengerBId ? state.players[game.challengerBId] : null;

  const isAuthA =
    game.challengerAId === playerId ||
    state.teams.find((t) => t.id === pA?.teamId)?.captainId === playerId;
  const isAuthB =
    game.challengerBId === playerId ||
    state.teams.find((t) => t.id === pB?.teamId)?.captainId === playerId;
  const isChallenger = game.challengerAId === playerId || game.challengerBId === playerId;
  const myBet = game.bets[playerId];
  const myCrowdVote = game.crowdVotes[playerId];

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>{game.disciplineEmoji} {game.disciplineName}</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      <div className="surface-inset" style={{ padding: 12, textAlign: 'center' }}>
        <strong>{pA?.name ?? 'A方'}</strong> VS <strong>{pB?.name ?? 'B方'}</strong>
      </div>

      {game.phase === 'MATCHUP' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {DUEL_DISCIPLINES.map((d) => (
              <button
                key={d.id}
                className={`cat-pill ${game.disciplineId === d.id ? 'active' : ''}`}
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'duel',
                    op: 'SET_DISCIPLINE',
                    payload: { disciplineId: d.id },
                  })
                }
              >
                {d.emoji} {d.shortName}
              </button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() =>
                void sendAction({ type: 'GAME_ACTION', gameId: 'duel', op: 'VOLUNTEER', payload: { side: 'A' } })
              }
            >
              🙋 我上 A 位
            </button>
            <button
              className="btn btn-crimson btn-sm"
              onClick={() =>
                void sendAction({ type: 'GAME_ACTION', gameId: 'duel', op: 'VOLUNTEER', payload: { side: 'B' } })
              }
            >
              🙋 我上 B 位
            </button>
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'duel', op: 'OPEN_BETTING' })}
          >
            🎰 開盤全場押注
          </button>
        </div>
      )}

      {game.phase === 'BETTING' && (
        isChallenger ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
            <p style={{ fontWeight: 700 }}>你係參賽選手！等觀眾落完注就開打！</p>
            <button
              className="btn btn-gold btn-block"
              onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'duel', op: 'START_FIGHT' })}
            >
              🔥 截止押注・即刻開打！
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3].map((amt) => (
                <button
                  key={amt}
                  className={`cat-pill ${betAmount === amt ? 'active' : ''}`}
                  onClick={() => setBetAmount(amt)}
                >
                  押 {amt} 籌碼
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className={`btn ${myBet?.side === 'A' ? 'btn-cobalt' : 'btn-surface'}`}
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'duel',
                    op: 'PLACE_BET',
                    payload: { side: 'A', amount: betAmount },
                  })
                }
              >
                押 {pA?.name ?? 'A'} 贏
              </button>
              <button
                className={`btn ${myBet?.side === 'B' ? 'btn-crimson' : 'btn-surface'}`}
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'duel',
                    op: 'PLACE_BET',
                    payload: { side: 'B', amount: betAmount },
                  })
                }
              >
                押 {pB?.name ?? 'B'} 贏
              </button>
            </div>
          </div>
        )
      )}

      {game.phase === 'FIGHTING' && (
        (isAuthA || isAuthB) ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, color: 'var(--accent-gold)' }}>
              🤝 打完啦！請你作為參賽者／隊長確認邊個贏（雙方揀一致即自動派分）：
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                className="btn btn-cobalt btn-lg"
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'duel',
                    op: 'CONFIRM_WINNER',
                    payload: { winnerSide: 'A' },
                  })
                }
              >
                🏆 {pA?.name ?? 'A'} 勝出
              </button>
              <button
                className="btn btn-crimson btn-lg"
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'duel',
                    op: 'CONFIRM_WINNER',
                    payload: { winnerSide: 'B' },
                  })
                }
              >
                🏆 {pB?.name ?? 'B'} 勝出
              </button>
            </div>
            {(game.confirmA || game.confirmB) && (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                A方確認：{game.confirmA ?? '未'} ｜ B方確認：{game.confirmB ?? '未'}
              </div>
            )}
          </div>
        ) : (
          <div className="surface-inset" style={{ padding: 14, textAlign: 'center' }}>
            🔥 單挑激戰中！等待雙方選手或隊長手機互認勝負…
          </div>
        )
      )}

      {game.phase === 'CROWD_DISPUTE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong style={{ color: 'var(--accent-coral)' }}>⚠️ 雙方口供唔一致！全場公審投邊個贏：</strong>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              className={`btn btn-lg ${myCrowdVote === 'A' ? 'btn-cobalt' : 'btn-surface'}`}
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'duel',
                  op: 'CROWD_VOTE',
                  payload: { winnerSide: 'A' },
                })
              }
            >
              👍 撐 {pA?.name ?? 'A'} 贏
            </button>
            <button
              className={`btn btn-lg ${myCrowdVote === 'B' ? 'btn-crimson' : 'btn-surface'}`}
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'duel',
                  op: 'CROWD_VOTE',
                  payload: { winnerSide: 'B' },
                })
              }
            >
              👍 撐 {pB?.name ?? 'B'} 贏
            </button>
          </div>
        </div>
      )}

      {game.phase === 'SETTLED' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'duel', op: 'REMATCH' })}
        >
          ⚡ 抽下一對單挑
        </button>
      )}
    </div>
  );
}

export function PlayerWheelControls({ state, game, sendAction }: PlayerGameProps<WheelGameState>) {
  const [customSlice, setCustomSlice] = useState('');
  const target = game.targetPlayerId ? state.players[game.targetPlayerId] : null;

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🎡 酒局懲罰大輪盤</strong>
        <button
          className="btn btn-surface btn-sm"
          disabled={game.spinning}
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'wheel', op: 'PICK_TARGET' })}
        >
          🎯 換人受罰
        </button>
      </div>

      <div className="surface-inset" style={{ padding: 14, textAlign: 'center' }}>
        <div>目標：<strong>{target?.avatar} {target?.name ?? '待定'}</strong></div>
        {game.lastResult && (
          <div style={{ color: 'var(--accent-gold-strong)', fontWeight: 800, marginTop: 6 }}>
            上次中咗：{game.lastResult}
          </div>
        )}
      </div>

      <button
        className="btn btn-gold btn-lg btn-block"
        disabled={game.spinning}
        onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SPIN' })}
      >
        {game.spinning ? '🌀 大電視旋轉中…' : '🎡 一撳開轉輪盤！'}
      </button>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          className={`cat-pill ${game.preset === 'mild' ? 'active' : ''}`}
          onClick={() =>
            void sendAction({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SET_PRESET', payload: { preset: 'mild' } })
          }
        >
          微醺搞笑版
        </button>
        <button
          className={`cat-pill ${game.preset === 'wild' ? 'active' : ''}`}
          onClick={() =>
            void sendAction({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SET_PRESET', payload: { preset: 'wild' } })
          }
        >
          🍻 劈酒刺激版
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!customSlice.trim()) return;
          void sendAction({ type: 'GAME_ACTION', gameId: 'wheel', op: 'ADD_SLICE', payload: { text: customSlice } });
          setCustomSlice('');
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          className="text-input"
          style={{ flex: 1, minWidth: 0 }}
          placeholder="自訂懲罰加落輪盤（例：跳 10 秒舞）"
          value={customSlice}
          onChange={(e) => setCustomSlice(e.target.value)}
        />
        <button className="btn btn-surface btn-sm" style={{ flexShrink: 0, whiteSpace: 'nowrap' }} type="submit">
          加入
        </button>
      </form>
    </div>
  );
}
