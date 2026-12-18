import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TAIKO_SONGS,
  TaikoBackingTrack,
  generateTaikoChart,
  playLocalTaikoHit,
  unlockTaikoAudio,
} from '../../../lib/taikoAudio';
import type { PlayerAction, RoomState, TaikoDrumGameState, TaikoSongId } from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface TvTaikoProps {
  state: RoomState;
  game: TaikoDrumGameState;
  dispatch: (action: PlayerAction) => void;
}

export function TvTaikoStage({ state, game, dispatch }: TvTaikoProps) {
  const song = TAIKO_SONGS[game.songId];
  const notes = useMemo(() => generateTaikoChart(game.songId), [game.songId]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<TaikoBackingTrack | null>(null);
  const [countdownNum, setCountdownNum] = useState(3);
  const [progressPct, setProgressPct] = useState(0);

  // Manage 3-2-1 countdown display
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

  // Start / Stop synthesized 60-second Taiko festival backing track on TV speakers
  useEffect(() => {
    if (game.phase === 'PLAYING' && game.songStartedAt) {
      const player = new TaikoBackingTrack(game.songId, game.songStartedAt);
      trackRef.current = player;
      player.start();
      return () => {
        player.stop();
        trackRef.current = null;
      };
    }
    trackRef.current?.stop();
    trackRef.current = null;
  }, [game.phase, game.songId, game.songStartedAt]);

  // 60 FPS Canvas scrolling Taiko highway
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const W = 920;
    const H = 220;
    const HIT_X = 148;
    const LANE_Y = 112;
    const beatMs = 60000 / song.bpm;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Japanese festival dark crimson/navy lane background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1e1320');
      bg.addColorStop(0.5, '#131625');
      bg.addColorStop(1, '#1e1320');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Lane rails
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(0, 44, W, 136);
      ctx.strokeStyle = 'rgba(232, 184, 90, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.lineTo(W, 44);
      ctx.moveTo(0, 180);
      ctx.lineTo(W, 180);
      ctx.stroke();

      const elapsedMs =
        game.phase === 'PLAYING' && game.songStartedAt ? Date.now() - game.songStartedAt : 0;

      if (game.phase === 'PLAYING' && game.songStartedAt) {
        setProgressPct(Math.min(100, Math.max(0, Math.round((elapsedMs / (song.durationSec * 1000)) * 100))));
      }

      const pxPerMs = (W - HIT_X) / song.scrollWindowMs;

      // Measure barlines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      const firstBeat = Math.max(0, Math.floor((elapsedMs - 300) / (beatMs * 2)) * 2);
      for (let b = firstBeat; b < firstBeat + 24; b += 2) {
        const bx = HIT_X + (b * beatMs - elapsedMs) * pxPerMs;
        if (bx < HIT_X - 40 || bx > W + 20) continue;
        ctx.beginPath();
        ctx.moveTo(bx, 46);
        ctx.lineTo(bx, 178);
        ctx.stroke();
      }

      // Target Taiko Hit Circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(HIT_X, LANE_Y, 42, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#f8fafc';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(HIT_X, LANE_Y, 31, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(232, 184, 90, 0.7)';
      ctx.stroke();
      ctx.restore();

      // Render notes (back-to-front so earliest note is always on top!)
      const visible = notes.filter((n) => {
        const endT = n.endTimeMs ?? n.timeMs;
        return endT >= elapsedMs - 260 && n.timeMs <= elapsedMs + song.scrollWindowMs + 220;
      });

      for (let i = visible.length - 1; i >= 0; i--) {
        const n = visible[i];
        const x = HIT_X + (n.timeMs - elapsedMs) * pxPerMs;

        if (n.kind === 'roll' && n.endTimeMs) {
          const endX = HIT_X + (n.endTimeMs - elapsedMs) * pxPerMs;
          const barW = Math.max(40, endX - x);
          ctx.save();
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(x, LANE_Y - 30, barW, 60, 30);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#111827';
          ctx.font = '900 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔥 瘋狂連打！', x + barW / 2, LANE_Y);
          ctx.restore();
          continue;
        }

        const isDon = n.kind === 'don';
        const r = 34;

        ctx.save();
        // Outer white rim
        ctx.beginPath();
        ctx.arc(x, LANE_Y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // Inner Red (DON) or Blue (KA) face
        ctx.beginPath();
        ctx.arc(x, LANE_Y, r - 5, 0, Math.PI * 2);
        ctx.fillStyle = isDon ? '#ef4444' : '#0ea5e9';
        ctx.fill();

        // Classic cute Taiko label
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isDon ? '咚' : '咔', x, LANE_Y + 1);
        ctx.restore();
      }

      // Legend on left of hit zone
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('打擊點', HIT_X, 28);
      ctx.fillText('🔴直劈 / 🔵側掃', HIT_X, 204);

      if (game.phase === 'PLAYING') {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [game.phase, game.songStartedAt, notes, song]);

  const ranked = Object.values(game.scores).sort((a, b) => b.score - a.score);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🥁 太鼓之達人・手機鼓棍節拍祭（60 秒）
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {(['matsuri', 'guren', 'oni'] as TaikoSongId[]).map((sid) => {
              const s = TAIKO_SONGS[sid];
              return (
                <button
                  key={sid}
                  className={`cat-pill ${game.songId === sid ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'taiko_drum', op: 'SET_SONG', payload: { songId: sid } })}
                >
                  {s.emoji} {s.title}（{s.difficultyLabel} · {s.bpm} BPM）
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
          {game.phase === 'PLAYING' && (
            <button
              className="btn btn-surface btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'taiko_drum', op: 'FORCE_SETTLE' })}
            >
              🏁 提早結算
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'taiko_drum', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {/* Song info + Start CTA */}
      <div className="surface-inset" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.08rem' }}>
            {song.emoji} 《{song.title}》 — {'★'.repeat(song.stars)}（{song.bpm} BPM · 60 秒 · {notes.length} 粒音符）
          </strong>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
            {song.subtitle} ｜ 🔴 咚＝直劈向下揮手機 ｜ 🔵 咔＝側掃揮動手機 ｜ 🟡 連打＝狂揮！
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => {
              unlockTaikoAudio();
              playLocalTaikoHit('don');
              window.setTimeout(() => playLocalTaikoHit('ka'), 180);
            }}
          >
            🔊 試響太鼓聲
          </button>
          {(game.phase === 'SETUP' || game.phase === 'SETTLED') && (
            <button
              className="btn btn-gold"
              onClick={() => {
                unlockTaikoAudio();
                dispatch({ type: 'GAME_ACTION', gameId: 'taiko_drum', op: 'START_SONG' });
              }}
            >
              🥁 開始 60 秒太鼓祭！
            </button>
          )}
        </div>
      </div>

      {/* 3-2-1 Countdown */}
      {game.phase === 'COUNTDOWN' && (
        <div className="surface-inset" style={{ padding: 36, textAlign: 'center' }}>
          <div style={{ fontSize: '1.15rem', color: 'var(--accent-gold)' }}>
            📱 揸實手機鼓棍！望實下面條太鼓軌道準備揮動！
          </div>
          <div className="blind-clock" style={{ fontSize: '4.8rem', marginTop: 8 }}>{countdownNum}</div>
        </div>
      )}

      {/* 60 FPS Scrolling Taiko Lane */}
      <div className="taiko-canvas-wrap">
        <canvas ref={canvasRef} className="taiko-canvas" />
        {game.phase === 'PLAYING' && (
          <div className="sensor-meter-track" style={{ marginTop: 8, height: 8 }}>
            <div className="sensor-meter-fill" style={{ width: `${progressPct}%`, background: 'var(--accent-gold)' }} />
          </div>
        )}
      </div>

      {game.headline && game.phase === 'SETTLED' && (
        <div className="surface-inset" style={{ padding: 16, textAlign: 'center', fontWeight: 900, fontSize: '1.18rem', color: 'var(--accent-gold-strong)' }}>
          {game.headline}
        </div>
      )}

      {/* Live Multiplayer Scoreboard */}
      <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <strong>🏆 全場鼓手實時積分榜</strong>
        {ranked.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>
            開歌後每位玩家揮動手機鼓棍會即時更新分數、連擊數同「良／可」表現！
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
            {ranked.map((r, idx) => {
              const p = state.players[r.playerId];
              const isChamp = game.phase === 'SETTLED' && idx === 0;
              const isLast = game.phase === 'SETTLED' && idx === ranked.length - 1 && ranked.length >= 2;
              return (
                <div
                  key={r.playerId}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: isChamp
                      ? 'rgba(232,184,90,0.18)'
                      : isLast
                        ? 'rgba(239,68,68,0.16)'
                        : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${isChamp ? 'var(--accent-gold)' : isLast ? 'var(--accent-crimson)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 900 }}>
                      #{idx + 1} {p?.avatar ?? '🥁'} {r.playerName}
                      {r.combo >= 5 && (
                        <span style={{ marginLeft: 8, color: 'var(--accent-gold-strong)', fontSize: '0.84rem' }}>
                          🔥 {r.combo} 連擊
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      良 {r.great} · 可 {r.good} · 不可 {r.miss} · 連打 {r.rolls}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono" style={{ fontWeight: 900, fontSize: '1.15rem', color: 'var(--accent-gold-strong)' }}>
                      {r.score.toLocaleString()}
                    </div>
                    {r.lastJudge && (
                      <div style={{ fontSize: '0.76rem', fontWeight: 800, color: r.lastJudge === 'GREAT' ? '#facc15' : r.lastJudge === 'GOOD' ? '#34d399' : r.lastJudge === 'ROLL' ? '#fb923c' : '#94a3b8' }}>
                        {r.lastJudge === 'GREAT' ? '良！' : r.lastJudge === 'GOOD' ? '可' : r.lastJudge === 'ROLL' ? '連打!' : '不可'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
