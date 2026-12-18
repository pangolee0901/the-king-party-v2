import { useEffect, useRef, useState } from 'react';
import type { MesclaBoardGameState, MesclaSlotState, PlayerAction, RoomState } from '../../../types/game';

interface PlayerMesclaProps {
  state: RoomState;
  game: MesclaBoardGameState;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

let sharedToneCtx: AudioContext | null = null;
function playMesclaTone(noteIdx: number, durationMs = 220) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedToneCtx) sharedToneCtx = new AudioCtx();
    if (sharedToneCtx.state === 'suspended') void sharedToneCtx.resume();
    const osc = sharedToneCtx.createOscillator();
    const gain = sharedToneCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = PENTATONIC_HZ[noteIdx % PENTATONIC_HZ.length];
    gain.gain.setValueAtTime(0.22, sharedToneCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, sharedToneCtx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(sharedToneCtx.destination);
    osc.start();
    osc.stop(sharedToneCtx.currentTime + durationMs / 1000);
  } catch {
    // ignore audio errors
  }
}

function MesclaPhoneHalf({
  half,
  slot,
  mode,
  echoInputActive,
  ownerName,
  onTap,
  onHoldDone,
}: {
  half: 'top' | 'bottom';
  slot: MesclaSlotState | null;
  mode: MesclaBoardGameState['mode'];
  echoInputActive: boolean;
  ownerName: string;
  onTap: () => void;
  onHoldDone: () => void;
}) {
  const [holdPct, setHoldPct] = useState(0);
  const [burst, setBurst] = useState(false);
  const holdRafRef = useRef<number>(0);
  const holdingTileRef = useRef<string | null>(null);
  const lastSoundTileRef = useRef<string>('');

  // Play musical chime when Echo flashes on this half
  useEffect(() => {
    if (slot && slot.kind === 'echo_flash' && slot.tileId !== lastSoundTileRef.current) {
      lastSoundTileRef.current = slot.tileId;
      playMesclaTone(slot.noteIdx ?? (half === 'top' ? 0 : 3), 280);
    }
  }, [slot, half]);

  const cancelHold = () => {
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = 0;
    }
    holdingTileRef.current = null;
    setHoldPct(0);
  };

  useEffect(() => {
    if (!slot || slot.tileId !== holdingTileRef.current) {
      cancelHold();
    }
  }, [slot]);

  useEffect(() => () => cancelHold(), []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (mode === 'hold') {
      if (!slot) return;
      holdingTileRef.current = slot.tileId;
      const startAt = performance.now();
      const targetMs = slot.holdMs ?? 1350;
      playMesclaTone(2, 120);

      const step = () => {
        if (holdingTileRef.current !== slot.tileId) return;
        const pct = Math.min(100, ((performance.now() - startAt) / targetMs) * 100);
        setHoldPct(pct);
        if (pct >= 100) {
          cancelHold();
          setBurst(true);
          window.setTimeout(() => setBurst(false), 260);
          playMesclaTone(5, 240);
          onHoldDone();
          return;
        }
        holdRafRef.current = requestAnimationFrame(step);
      };
      holdRafRef.current = requestAnimationFrame(step);
      return;
    }

    if (mode === 'echo') {
      if (!echoInputActive) return;
      setBurst(true);
      window.setTimeout(() => setBurst(false), 220);
      playMesclaTone(half === 'top' ? 1 : 4, 180);
      onTap();
      return;
    }

    if (slot) {
      setBurst(true);
      window.setTimeout(() => setBurst(false), 200);
      playMesclaTone(half === 'top' ? 3 : 5, 140);
      onTap();
    }
  };

  const dashOffset = 283 - (283 * holdPct) / 100;

  return (
    <button
      type="button"
      className={`mescla-mobile-half ${burst ? 'mescla-mobile-half--burst' : ''}`}
      style={{
        background: slot ? slot.colorHex : '#0b1120',
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
    >
      {slot ? (
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          {mode === 'hold' && (
            <svg width="150" height="150" viewBox="0 0 100 100" className="mescla-hold-ring">
              <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="7" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#ffffff"
                strokeWidth="7"
                strokeDasharray="283"
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
              />
            </svg>
          )}
          <div className="mescla-mobile-icon">{slot.icon}</div>
          <div className="mescla-mobile-badge">
            {mode === 'hold'
              ? holdPct > 0
                ? `按實唔好放手 ${Math.round(holdPct)}%`
                : `${ownerName} · 長按填滿圓環！`
              : mode === 'duel'
                ? `${ownerName} · 快拍！！`
                : ownerName}
          </div>
        </div>
      ) : (
        <div style={{ opacity: echoInputActive ? 0.45 : 0.18, textAlign: 'center', fontWeight: 800 }}>
          <div style={{ fontSize: '1.1rem' }}>{half === 'top' ? '▲ 上半格' : '▼ 下半格'}</div>
          {echoInputActive && <div style={{ fontSize: '0.82rem', marginTop: 4 }}>撳呢格回覆記憶順序</div>}
        </div>
      )}
    </button>
  );
}

export function PlayerMesclaControls({ state, game, playerId, sendAction }: PlayerMesclaProps) {
  const [minimized, setMinimized] = useState(false);
  const [countdownNum, setCountdownNum] = useState(3);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const myMeta = game.playerMeta[playerId];
  const myBoard = game.boards[playerId] ?? { top: null, bottom: null };

  // Keep phone awake flat on the table via Screen Wake Lock API
  useEffect(() => {
    if (game.phase !== 'COUNTDOWN' && game.phase !== 'PLAYING') return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (nav.wakeLock?.request) {
      void nav.wakeLock
        .request('screen')
        .then((wl) => {
          wakeLock = wl;
        })
        .catch(() => {});
    }
    return () => {
      void wakeLock?.release().catch(() => {});
    };
  }, [game.phase]);

  // Reset minimized state when new round starts
  useEffect(() => {
    if (game.phase === 'COUNTDOWN') {
      setMinimized(false);
    }
  }, [game.phase]);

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

  // Full-screen Countdown overlay
  if (game.phase === 'COUNTDOWN' && !minimized) {
    return (
      <div className="mescla-fullscreen" style={{ alignItems: 'center', justifyContent: 'center', background: myMeta?.colorHex ?? '#0f172a' }}>
        <div style={{ fontSize: '4.5rem' }}>{myMeta?.icon ?? '📱'}</div>
        <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#fff', marginTop: 8 }}>
          你嘅顏色：{myMeta?.colorName ?? '準備中'} · 手機平放枱面！
        </div>
        <div className="blind-clock" style={{ fontSize: '6.5rem', color: '#fff', marginTop: 12 }}>
          {countdownNum}
        </div>
      </div>
    );
  }

  // Full-screen Active Split-Board!
  if (game.phase === 'PLAYING' && !minimized) {
    const topOwner = myBoard.top ? state.players[myBoard.top.ownerId]?.name ?? '目標' : '';
    const bottomOwner = myBoard.bottom ? state.players[myBoard.bottom.ownerId]?.name ?? '目標' : '';
    const echoInputActive = game.mode === 'echo' && game.echoPhase === 'INPUT';

    return (
      <div className="mescla-fullscreen">
        <button
          type="button"
          className="mescla-exit-pill"
          onClick={() => setMinimized(true)}
        >
          ✕ 縮細
        </button>

        <MesclaPhoneHalf
          half="top"
          slot={myBoard.top}
          mode={game.mode}
          echoInputActive={echoInputActive}
          ownerName={topOwner}
          onTap={() => {
            if (game.mode === 'rush' && myBoard.top) {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'TAP_TILE',
                payload: { phoneId: playerId, half: 'top', tileId: myBoard.top.tileId },
              });
            } else if (game.mode === 'echo') {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'ECHO_TAP',
                payload: { phoneId: playerId, half: 'top' },
              });
            } else if (game.mode === 'duel' && myBoard.top) {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'DUEL_TAP',
                payload: { phoneId: playerId, half: 'top' },
              });
            }
          }}
          onHoldDone={() => {
            if (myBoard.top) {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'HOLD_COMPLETE',
                payload: { phoneId: playerId, half: 'top', tileId: myBoard.top.tileId },
              });
            }
          }}
        />

        <div className="mescla-center-divider">
          <span>
            {myMeta ? `${myMeta.icon} ${myMeta.colorName}` : 'MESCLA'}
            {game.mode === 'hold' ? ` ｜ 🤝 ${game.coopScore}分` : ` ｜ ${game.scores[playerId] ?? 0}分`}
          </span>
        </div>

        <MesclaPhoneHalf
          half="bottom"
          slot={myBoard.bottom}
          mode={game.mode}
          echoInputActive={echoInputActive}
          ownerName={bottomOwner}
          onTap={() => {
            if (game.mode === 'rush' && myBoard.bottom) {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'TAP_TILE',
                payload: { phoneId: playerId, half: 'bottom', tileId: myBoard.bottom.tileId },
              });
            } else if (game.mode === 'echo') {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'ECHO_TAP',
                payload: { phoneId: playerId, half: 'bottom' },
              });
            } else if (game.mode === 'duel' && myBoard.bottom) {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'DUEL_TAP',
                payload: { phoneId: playerId, half: 'bottom' },
              });
            }
          }}
          onHoldDone={() => {
            if (myBoard.bottom) {
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'mescla_board',
                op: 'HOLD_COMPLETE',
                payload: { phoneId: playerId, half: 'bottom', tileId: myBoard.bottom.tileId },
              });
            }
          }}
        />
      </div>
    );
  }

  // Standard Lobby / Minimized / Settled Card
  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>📱 桌面合體大棋盤 MESCLA</strong>
        <span className="status-chip">{game.mode.toUpperCase()}</span>
      </div>

      {myMeta && (
        <div
          className="color-snap-banner"
          style={{
            padding: 16,
            background: `linear-gradient(125deg, ${myMeta.colorHex}55 0%, rgba(13,18,30,0.92) 85%)`,
            borderColor: myMeta.colorHex,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="color-snap-swatch color-snap-swatch--sm" style={{ background: myMeta.colorHex }}>
              <span>{myMeta.icon}</span>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>記實你嘅專屬色塊＋圖案</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                {myMeta.colorName} {myMeta.icon}
              </div>
            </div>
          </div>
        </div>
      )}

      {game.phase === 'PLAYING' && minimized && (
        <button type="button" className="btn btn-gold btn-lg btn-block" onClick={() => setMinimized(false)}>
          📱 返回全屏棋盤繼續拍！
        </button>
      )}

      {game.phase === 'SETUP' && (
        <>
          <div className="surface-inset" style={{ padding: 12, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            1. 記實上面你嘅顏色同圖案！<br />
            2. 將大家部手機全部<strong>平放散開喺張枱面</strong>。<br />
            3. 撳開始後每部手機會全屏變身上下兩格大棋盤，見到自己色就跨枱狂拍！
          </div>
          <button
            type="button"
            className={`btn btn-sm btn-block ${audioUnlocked ? 'btn-emerald' : 'btn-surface'}`}
            onClick={() => {
              playMesclaTone(3, 180);
              setAudioUnlocked(true);
            }}
          >
            {audioUnlocked ? '🔊 手機音符音效已解鎖' : '🔊 撳一下解鎖手機音符（建議開！）'}
          </button>
          <button
            type="button"
            className="btn btn-gold btn-lg btn-block"
            onClick={() => {
              playMesclaTone(4, 150);
              setAudioUnlocked(true);
              void sendAction({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'START_MATCH' });
            }}
          >
            ▶️ 擺好晒手機・3 2 1 開拍！
          </button>
        </>
      )}

      {game.phase === 'SETTLED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 14, fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
            {game.headline}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'mescla_board', op: 'START_MATCH' })}
          >
            🔄 再拍一局！
          </button>
        </div>
      )}
    </div>
  );
}
