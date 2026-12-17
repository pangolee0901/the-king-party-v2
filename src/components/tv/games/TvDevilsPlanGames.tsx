import type {
  DpAuctionGameState,
  DpIndianGameState,
  DpRaceGameState,
  DpVirusGameState,
  PlayerAction,
  RoomState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface TvGameProps<T> {
  state: RoomState;
  game: T;
  dispatch: (action: PlayerAction) => void;
}

export function TvDpVirusStage({ state, game, dispatch }: TvGameProps<DpVirusGameState>) {
  const phaseTitles: Record<DpVirusGameState['phase'], string> = {
    ROLE_REVEAL: '🕵️ 秘密睇角色（大電視不公開身分）',
    NIGHT_ACTION: '🌙 黑夜秘密行動中',
    DISCUSS: '☀️ 天光！限時自由討論捉鬼',
    VOTE: '🗳️ 全員匿名處決投票',
    GAME_OVER: '🏁 遊戲揭曉！',
  };

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🦠 病毒恐怖分子・第 {game.round} 回合</h2>
          <span className="status-chip status-chip--local">{phaseTitles[game.phase]}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_virus', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 20 }}>
        <p style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--accent-gold-strong)', marginBottom: 14 }}>
          📢 {game.lastAnnouncement}
        </p>

        <div className="player-tile-grid">
          {Object.values(state.players).map((p) => {
            const alive = game.aliveIds.includes(p.id);
            const infected = game.infectedIds.includes(p.id);
            const role = game.secrets[p.id]?.role;
            const hasActed =
              (game.phase === 'NIGHT_ACTION' && Boolean(game.nightChoices[p.id])) ||
              (game.phase === 'VOTE' && Boolean(game.votes[p.id])) ||
              ((game.phase === 'ROLE_REVEAL' || game.phase === 'DISCUSS') && game.readyIds.includes(p.id));

            return (
              <div
                key={p.id}
                className={`player-tile ${hasActed ? 'player-tile--ready' : ''}`}
                style={{ opacity: alive ? 1 : 0.48 }}
              >
                <div>
                  <div style={{ fontWeight: 800 }}>{p.avatar} {p.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {!alive
                      ? '💀 已淘汰隔離'
                      : game.phase === 'GAME_OVER'
                        ? role === 'terrorist'
                          ? '🦠 恐怖分子'
                          : role === 'scientist'
                            ? '🔬 科學家'
                            : '🙂 市民'
                        : infected
                          ? '🤢 疑似受感染'
                          : '💚 存活中'}
                  </div>
                </div>
                {alive && game.phase !== 'GAME_OVER' && (
                  <span className="status-chip">{hasActed ? '✅ 已確認' : '⏳'}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function TvDpIndianStage({ state, game, dispatch }: TvGameProps<DpIndianGameState>) {
  const turnPlayer = game.turnPlayerId ? state.players[game.turnPlayerId] : null;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🃏 額頭秘密數字（印度啤牌）・第 {game.round} 局</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            彩池：<strong style={{ color: 'var(--accent-gold-strong)' }}>{game.pot} 籌碼</strong> ｜ 當前最高注：{game.currentHighBet}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.turnDeadline} prefix="輪到出招 " />
          {game.phase === 'SHOWDOWN' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'NEXT_ROUND' })}
            >
              ➡️ 下一回合
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_indian', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 20 }}>
        {game.phase === 'BETTING' && (
          <p style={{ marginBottom: 14, color: 'var(--accent-gold)', fontWeight: 800 }}>
            ⏳ 輪到 {turnPlayer?.avatar} {turnPlayer?.name} 睇其他人面色揀：跟注／加注／棄牌！（手機睇到所有人點數，唯獨唔知自己）
          </p>
        )}
        <div className="player-tile-grid">
          {game.activeIds.map((pid) => {
            const p = state.players[pid];
            if (!p) return null;
            const folded = game.foldedIds.includes(pid);
            const isWin = game.winnerIds.includes(pid);
            const isTurn = game.turnPlayerId === pid;
            return (
              <div
                key={pid}
                className="player-tile"
                style={{
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  borderColor: isWin ? 'var(--accent-gold)' : isTurn ? 'var(--accent-cobalt)' : undefined,
                  opacity: folded ? 0.5 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                  <span>{p.avatar} {p.name}</span>
                  <span className="mono">{folded ? '棄牌' : `注 ${game.bets[pid] ?? 1}`}</span>
                </div>
                <div
                  style={{
                    marginTop: 10,
                    padding: '16px 8px',
                    borderRadius: 10,
                    textAlign: 'center',
                    fontSize: '2rem',
                    fontWeight: 900,
                    background: game.phase === 'SHOWDOWN' ? 'rgba(232,184,90,0.16)' : 'rgba(255,255,255,0.05)',
                  }}
                >
                  {game.phase === 'SHOWDOWN' ? `${game.cards[pid]} 點` : '🙈 ?'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function TvDpAuctionStage({ state, game, dispatch }: TvGameProps<DpAuctionGameState>) {
  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🔨 魔鬼暗標拍賣行（第 {game.lotIndex + 1}/{game.totalLots} 件）
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>撞價抵銷規則生效中：同價出價全部作廢，最高獨特出價者得標！</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_auction', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 24, textAlign: 'center' }}>
        <h3 className="display-heading" style={{ fontSize: '1.7rem', color: 'var(--accent-gold-strong)' }}>
          {game.lotTitle}
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>{game.lotDesc}</p>

        {game.phase === 'BIDDING' && (
          <p style={{ marginTop: 18, fontWeight: 800, color: 'var(--accent-cobalt)' }}>
            已暗標出價：{Object.keys(game.bids).length} / {Object.keys(state.players).length} 人
          </p>
        )}

        {(game.phase === 'REVEAL' || game.phase === 'TRANSFER_PICK') && (
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 520, marginInline: 'auto' }}>
            {game.lastBidsSnapshot.map((b) => (
              <div
                key={b.playerId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: b.won
                    ? 'rgba(16,185,129,0.18)'
                    : b.collided
                      ? 'rgba(239,68,68,0.14)'
                      : 'rgba(255,255,255,0.04)',
                }}
              >
                <strong>
                  {b.playerName} {b.won ? '🏆 得標！' : b.collided ? '💥 撞價作廢' : ''}
                </strong>
                <span className="mono">{b.amount} 幣</span>
              </div>
            ))}
            {game.phase === 'REVEAL' && (
              <button
                className="btn btn-gold"
                style={{ marginTop: 8 }}
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_auction', op: 'NEXT_LOT' })}
              >
                ➡️ 拍賣下一件
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function TvDpRaceStage({ state, game, dispatch }: TvGameProps<DpRaceGameState>) {
  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🐎 秘密規則賽馬・第 {game.round}/{game.maxRounds} 回合
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {Object.keys(game.secretRules).length} 條秘密賽道規則潛伏生效中！
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          {game.phase === 'ROUND_RESULT' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_race', op: 'NEXT_ROUND' })}
            >
              ➡️ 下一回合
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_race', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="race-track">
        {game.horses.map((h) => {
          const pct = Math.max(8, Math.min(100, (h.pos / 10) * 100));
          return (
            <div key={h.id} className="race-lane">
              <div className="race-lane-header">
                <span style={{ color: h.color }}>{h.name}</span>
                <span className="mono">{h.pos} / 10 步</span>
              </div>
              <div className="race-bar-bg">
                <div
                  className="race-bar-fill"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${h.color}33, ${h.color})`,
                  }}
                >
                  {h.emoji}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="surface-inset" style={{ padding: 14 }}>
        <div style={{ fontSize: '0.84rem', color: 'var(--accent-gold)', fontWeight: 700, marginBottom: 6 }}>
          {game.phase === 'PLANNING'
            ? `已秘密押注：${Object.keys(game.bets).length} / ${Object.keys(state.players).length} 人`
            : '📢 本回合賽報'}
        </div>
        {game.roundLogs.map((l, idx) => (
          <div key={idx} style={{ fontSize: '0.96rem', fontWeight: 600 }}>{l}</div>
        ))}
      </div>
    </div>
  );
}
