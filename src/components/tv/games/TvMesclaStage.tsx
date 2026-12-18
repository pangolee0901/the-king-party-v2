import { useEffect, useState } from 'react';
import type { MesclaBoardGameState, MesclaMode, MesclaSlotState, PlayerAction, RoomState } from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface TvMesclaProps {
  state: RoomState;
  game: MesclaBoardGameState;
  dispatch: (action: PlayerAction) => void;
}

const MODE_META: Record<MesclaMode, { label: string; emoji: string; desc: string }> = {
  rush: {
    label: 'Rush 極速搶色',
    emoji: '⚡',
    desc: '所有手機平放枱面！見到自己顏色同圖案喺邊部手機彈出即跨枱狂拍！拍錯人哋顏色等於幫對手加分！',
  },
  hold: {
    label: 'Hold 齊齊長按',
    emoji: '🤝',
    desc: '全場合作模式！按實自己顏色直到圓環填滿，之後多部手機會同時亮燈，手腳交錯合力刷爆團隊總分！',
  },
  echo: {
    label: 'Echo 記憶跳燈',
    emoji: '🎵',
    desc: '輪到你嗰陣，你隻顏色會跨手機跳燈兼播音符！記實次序逐部手機拍返出嚟，每關加長加快，撳錯出局飲 1 杯！',
  },
  duel: {
    label: 'Duel 閃電決鬥',
    emoji: '⚔️',
    desc: '全場屏息等突襲亮燈！突然兩隻顏色喺枱面同時閃出，更快拍中自己顏色嗰位攞 1 分，率先搶 3 分封王！',
  },
};

function MesclaTvHalfTile({
  phoneId,
  half,
  slot,
  mode,
  echoInputReady,
  onTestTap,
}: {
  phoneId: string;
  half: 'top' | 'bottom';
  slot: MesclaSlotState | null;
  mode: MesclaMode;
  echoInputReady: boolean;
  onTestTap: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onTestTap}
      className="mescla-tv-half"
      style={{
        background: slot ? slot.colorHex : 'rgba(255,255,255,0.04)',
        borderColor: slot ? 'rgba(255,255,255,0.55)' : 'var(--border-subtle)',
        cursor: slot || echoInputReady ? 'pointer' : 'default',
      }}
      title={`${phoneId} (${half})`}
    >
      {slot ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <span style={{ fontSize: '1.8rem', lineHeight: 1 }}>{slot.icon}</span>
          <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
            {mode === 'hold' ? '按實！' : mode === 'duel' ? '快拍！' : '拍！'}
          </span>
        </div>
      ) : (
        <span style={{ fontSize: '0.72rem', opacity: 0.28 }}>
          {half === 'top' ? '上半格' : '下半格'}
        </span>
      )}
    </button>
  );
}

export function TvMesclaStage({ state, game, dispatch }: TvMesclaProps) {
  const [countdownNum, setCountdownNum] = useState(3);

  useEffect(() => {
    if (game.phase !== 'COUNTDOWN' || !game.countdownEndAt) return;
    const tick = () => {
      const left = Math.max(1, Math.ceil(((game.countdownEndAt ?? 0) - Date.now()) / 1000));
      setCountdownNum(left);
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [game.phase, game.countdownEndAt]);

  const phoneIds = Object.keys(game.boards);
  const rankedScores = Object.entries(game.scores)
    .map(([pid, score]) => ({
      pid,
      score,
      player: state.players[pid],
      meta: game.playerMeta[pid],
    }))
    .sort((a, b) => b.score - a.score);

  const handleTvTileClick = (phoneId: string, half: 'top' | 'bottom', slot: MesclaSlotState | null) => {
    if (game.phase !== 'PLAYING') return;
    if (game.mode === 'rush' && slot) {
      dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'TAP_TILE', payload: { phoneId, half, tileId: slot.tileId } });
    } else if (game.mode === 'hold' && slot) {
      dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'HOLD_COMPLETE', payload: { phoneId, half, tileId: slot.tileId } });
    } else if (game.mode === 'echo' && game.echoPhase === 'INPUT') {
      dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'ECHO_TAP', payload: { phoneId, half } });
    } else if (game.mode === 'duel' && game.duelState === 'FLASH' && slot) {
      dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'DUEL_TAP', payload: { phoneId, half } });
    }
  };

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            📱 桌面合體大棋盤（仿 MESCLA）
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {(['rush', 'hold', 'echo', 'duel'] as MesclaMode[]).map((m) => (
              <button
                key={m}
                className={`cat-pill ${game.mode === m ? 'active' : ''}`}
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'SET_MODE', payload: { mode: m } })}
              >
                {MODE_META[m].emoji} {MODE_META[m].label}
              </button>
            ))}
            {(game.mode === 'rush' || game.mode === 'hold') &&
              ([45, 60, 90] as const).map((sec) => (
                <button
                  key={sec}
                  className={`cat-pill ${game.durationSec === sec ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'SET_DURATION', payload: { sec } })}
                >
                  {sec}s
                </button>
              ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
          {game.phase === 'PLAYING' && (
            <button
              className="btn btn-surface btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'FORCE_END' })}
            >
              🏁 提早結算
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {/* Mode Explanation */}
      <div className="surface-inset" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ fontSize: '0.94rem' }}>
          <strong style={{ color: 'var(--accent-gold-strong)' }}>
            {MODE_META[game.mode].emoji} {MODE_META[game.mode].label}：
          </strong>
          <span>{MODE_META[game.mode].desc}</span>
        </div>
        {(game.phase === 'SETUP' || game.phase === 'SETTLED') && (
          <button
            className="btn btn-gold"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'START_MATCH' })}
          >
            ▶️ 全部手機放枱面・3 2 1 開拍！
          </button>
        )}
      </div>

      {/* Player Color & Icon Legend */}
      {Object.keys(game.playerMeta).length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {Object.entries(game.playerMeta).map(([pid, meta]) => {
            const p = state.players[pid];
            if (!p) return null;
            return (
              <span
                key={pid}
                className="status-chip"
                style={{
                  background: `${meta.colorHex}28`,
                  borderColor: `${meta.colorHex}99`,
                  color: '#fff',
                  fontWeight: 800,
                }}
              >
                <span className="color-snap-mini-dot" style={{ background: meta.colorHex }} />
                {meta.icon} {p.name}（{meta.colorName}）
              </span>
            );
          })}
        </div>
      )}

      {game.phase === 'COUNTDOWN' && (
        <div className="surface-inset" style={{ padding: 48, textAlign: 'center' }}>
          <div style={{ fontSize: '1.2rem', color: 'var(--accent-gold)' }}>📱 將全部手機平放喺張枱面，記實自己顏色同圖案！</div>
          <div className="blind-clock" style={{ fontSize: '5rem', marginTop: 10 }}>{countdownNum}</div>
        </div>
      )}

      {game.headline && game.phase === 'SETTLED' && (
        <div className="surface-inset" style={{ padding: 18, textAlign: 'center', fontWeight: 900, fontSize: '1.2rem', color: 'var(--accent-gold-strong)' }}>
          {game.headline}
        </div>
      )}

      {game.phase !== 'COUNTDOWN' && (
        <div className="game-stage-columns">
          {/* Left: Live Tabletop Multi-Phone Mirror */}
          <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong>🗺️ 枱面多機棋盤即時投影（共 {phoneIds.length} 部機）</strong>
              {game.lastEventText && <span className="status-chip status-chip--live">{game.lastEventText}</span>}
            </div>

            {game.mode === 'duel' && game.duelRoundMsg && game.phase === 'PLAYING' && (
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(232,184,90,0.14)', textAlign: 'center', fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
                {game.duelRoundMsg}
              </div>
            )}

            <div className="mescla-tv-grid">
              {phoneIds.map((pid, idx) => {
                const board = game.boards[pid] ?? { top: null, bottom: null };
                const owner = state.players[pid];
                const label = owner ? `${owner.avatar} ${owner.name} 手機` : `模擬棋盤 #${idx + 1}`;
                return (
                  <div key={pid} className="mescla-tv-phone">
                    <div className="mescla-tv-phone-label">{label}</div>
                    <MesclaTvHalfTile
                      phoneId={pid}
                      half="top"
                      slot={board.top}
                      mode={game.mode}
                      echoInputReady={game.mode === 'echo' && game.echoPhase === 'INPUT'}
                      onTestTap={() => handleTvTileClick(pid, 'top', board.top)}
                    />
                    <MesclaTvHalfTile
                      phoneId={pid}
                      half="bottom"
                      slot={board.bottom}
                      mode={game.mode}
                      echoInputReady={game.mode === 'echo' && game.echoPhase === 'INPUT'}
                      onTestTap={() => handleTvTileClick(pid, 'bottom', board.bottom)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Live Scoreboard */}
          <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {game.mode === 'hold' ? (
              <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3>🤝 全場合作總分</h3>
                <div className="blind-clock" style={{ fontSize: '3.6rem' }}>{game.coopScore}</div>
                <div style={{ fontSize: '1.6rem' }}>
                  {'❤️'.repeat(game.coopLives)}
                  {'🖤'.repeat(Math.max(0, 3 - game.coopLives))}
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                  每條紅心代表 1 次失誤機會！大家一齊跨手機按住亮燈圓環直到填滿！
                </p>
              </div>
            ) : (
              <>
                <h3>🏆 實時積分龍虎榜</h3>
                {rankedScores.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
                    等待玩家加入並開拍！
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {rankedScores.map((r, idx) => (
                      <div
                        key={r.pid}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: idx === 0 && r.score > 0 ? 'rgba(232,184,90,0.16)' : 'rgba(255,255,255,0.04)',
                          borderLeft: `5px solid ${r.meta?.colorHex ?? '#64748b'}`,
                        }}
                      >
                        <strong>
                          #{idx + 1} {r.meta?.icon ?? ''} {r.player?.name ?? r.pid}
                        </strong>
                        <span className="mono" style={{ fontWeight: 900, fontSize: '1.1rem' }}>
                          {r.score} 分
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
