import type {
  DuelGameState,
  PlayerAction,
  RoomState,
  WheelGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';
import { SpinWheelCanvas } from '../../shared/SpinWheelCanvas';

interface TvGameProps<T> {
  state: RoomState;
  game: T;
  dispatch: (action: PlayerAction) => void;
}

export function TvDuelStage({ state, game, dispatch }: TvGameProps<DuelGameState>) {
  const pA = game.challengerAId ? state.players[game.challengerAId] : null;
  const pB = game.challengerBId ? state.players[game.challengerBId] : null;
  const betList = Object.entries(game.bets);
  const aBets = betList.filter(([, b]) => b.side === 'A').reduce((sum, [, b]) => sum + b.amount, 0);
  const bBets = betList.filter(([, b]) => b.side === 'B').reduce((sum, [, b]) => sum + b.amount, 0);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            {game.disciplineEmoji} 單挑擂台：{game.disciplineName}
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>{game.disciplineRule}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'duel', op: 'FINISH' })}
          >
            🏁 結束單挑
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 16, alignItems: 'center' }}>
        <div
          className="surface-inset"
          style={{
            padding: 24,
            textAlign: 'center',
            borderColor: game.winnerSide === 'A' ? 'var(--accent-gold)' : undefined,
          }}
        >
          <div style={{ fontSize: '0.82rem', color: 'var(--accent-cobalt)', fontWeight: 800 }}>挑戰方 A</div>
          <div style={{ fontSize: '2.4rem', margin: '6px 0' }}>{pA?.avatar ?? '🥊'}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>{pA?.name ?? '待定'}</div>
          <div style={{ marginTop: 8, color: 'var(--accent-gold)' }} className="mono">
            觀眾押注：{aBets} 籌碼
          </div>
          {game.confirmA && (
            <div style={{ marginTop: 8 }} className="status-chip status-chip--live">
              已確認：{game.confirmA} 勝
            </div>
          )}
        </div>

        <div className="display-heading" style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--accent-gold)' }}>
          VS
        </div>

        <div
          className="surface-inset"
          style={{
            padding: 24,
            textAlign: 'center',
            borderColor: game.winnerSide === 'B' ? 'var(--accent-gold)' : undefined,
          }}
        >
          <div style={{ fontSize: '0.82rem', color: 'var(--accent-coral)', fontWeight: 800 }}>挑戰方 B</div>
          <div style={{ fontSize: '2.4rem', margin: '6px 0' }}>{pB?.avatar ?? '🥊'}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>{pB?.name ?? '待定'}</div>
          <div style={{ marginTop: 8, color: 'var(--accent-gold)' }} className="mono">
            觀眾押注：{bBets} 籌碼
          </div>
          {game.confirmB && (
            <div style={{ marginTop: 8 }} className="status-chip status-chip--live">
              已確認：{game.confirmB} 勝
            </div>
          )}
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 16, textAlign: 'center' }}>
        {game.phase === 'MATCHUP' && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              className="btn btn-surface"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'duel', op: 'SHUFFLE_MATCHUP' })}
            >
              🎲 重新抽兩人
            </button>
            <button
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'duel', op: 'OPEN_BETTING' })}
            >
              🎰 開盤全場押注
            </button>
          </div>
        )}

        {game.phase === 'BETTING' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <strong>🎰 觀眾請喺手機揀選心水押注（20 秒）！</strong>
            <button
              className="btn btn-gold btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'duel', op: 'START_FIGHT' })}
            >
              🔔 截止押注・即刻開打
            </button>
          </div>
        )}

        {game.phase === 'FIGHTING' && (
          <div>
            <strong style={{ fontSize: '1.15rem', color: 'var(--accent-gold-strong)' }}>
              🔥 單挑激戰中！打完由 {pA?.name}（或隊長）同 {pB?.name}（或隊長）喺手機互認贏家！
            </strong>
          </div>
        )}

        {game.phase === 'CROWD_DISPUTE' && (
          <div>
            <strong style={{ fontSize: '1.2rem', color: 'var(--accent-coral)' }}>
              ⚠️ 雙方口供唔一致！全場觀眾請喺 15 秒內喺手機公投誰勝誰負！
            </strong>
          </div>
        )}

        {game.phase === 'SETTLED' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <strong style={{ fontSize: '1.18rem', color: 'var(--accent-emerald)' }}>
              {game.settlementSummary}
            </strong>
            <button
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'duel', op: 'REMATCH' })}
            >
              ⚡ 抽下一對再單挑
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function TvWheelStage({ state, game, dispatch }: TvGameProps<WheelGameState>) {
  const target = game.targetPlayerId ? state.players[game.targetPlayerId] : null;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🎡 酒局懲罰大輪盤</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            目前受罰目標：<strong>{target?.avatar} {target?.name ?? '待抽'}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'wheel', op: 'PICK_TARGET' })}
          >
            🎯 隨機抽目標
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'wheel', op: 'FINISH' })}
          >
            🏁 結束輪盤
          </button>
        </div>
      </div>

      <div className="game-stage-columns">
        <div className="surface-inset" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <SpinWheelCanvas
            slices={game.slices}
            rotationDeg={game.rotationDeg}
            spinning={game.spinning}
            onSpinEnd={() => dispatch({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SPIN_COMPLETE' })}
          />
          <button
            className="btn btn-gold btn-lg"
            disabled={game.spinning}
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SPIN' })}
          >
            {game.spinning ? '🌀 旋轉中…' : '🎡 幫佢轉輪盤！'}
          </button>
        </div>

        <div className="surface-inset" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3>🎯 懲罰結果揭曉</h3>
          {game.lastResult ? (
            <div style={{ padding: 18, borderRadius: 12, background: 'rgba(232,184,90,0.16)', border: '1px solid var(--border-gold)' }}>
              <div style={{ fontSize: '0.88rem', color: 'var(--accent-gold)' }}>受罰者：{game.lastTargetName}</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: 6 }}>{game.lastResult}</div>
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>撳一下開轉，或者俾任何玩家喺手機遙控轉盤！</p>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`btn btn-sm ${game.preset === 'mild' ? 'btn-gold' : 'btn-surface'}`}
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SET_PRESET', payload: { preset: 'mild' } })}
            >
              微醺搞笑版
            </button>
            <button
              className={`btn btn-sm ${game.preset === 'wild' ? 'btn-gold' : 'btn-surface'}`}
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'wheel', op: 'SET_PRESET', payload: { preset: 'wild' } })}
            >
              🍻 劈酒刺激版
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
