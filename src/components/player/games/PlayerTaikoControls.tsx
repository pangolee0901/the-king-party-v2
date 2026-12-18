import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TAIKO_SONGS,
  generateTaikoChart,
  playLocalTaikoHit,
  unlockTaikoAudio,
} from '../../../lib/taikoAudio';
import type { PlayerAction, RoomState, TaikoDrumGameState } from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface PlayerTaikoProps {
  state: RoomState;
  game: TaikoDrumGameState;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

type SwingSensitivity = 'light' | 'normal' | 'hard';

const SENS_THRESHOLDS: Record<SwingSensitivity, { acc: number; rot: number; label: string }> = {
  light: { acc: 6.2, rot: 170, label: '🪶 輕揮易中' },
  normal: { acc: 9.8, rot: 250, label: '🥁 標準鼓棍' },
  hard: { acc: 14.5, rot: 360, label: '💪 狂揮猛打' },
};

export function PlayerTaikoControls({ game, playerId, sendAction }: PlayerTaikoProps) {
  const song = TAIKO_SONGS[game.songId];
  const notes = useMemo(() => generateTaikoChart(game.songId), [game.songId]);

  const [gyroReady, setGyroReady] = useState(false);
  const [anyColorMode, setAnyColorMode] = useState(false);
  const [sensitivity, setSensitivity] = useState<SwingSensitivity>('normal');
  const [errorMsg, setErrorMsg] = useState('');

  // Local instant HUD state
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judgeBanner, setJudgeBanner] = useState<{ text: string; tone: string; nonce: number } | null>(null);
  const [lastSwingFlash, setLastSwingFlash] = useState<'don' | 'ka' | 'roll' | null>(null);
  const [upcomingNote, setUpcomingNote] = useState<'don' | 'ka' | 'roll' | null>(null);

  // Refs for zero-lag rhythm engine
  const localPlayStartRef = useRef<number>(0);
  const hitIdsRef = useRef<Set<number>>(new Set());
  const missedIdsRef = useRef<Set<number>>(new Set());
  const statsRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    great: 0,
    good: 0,
    miss: 0,
    rolls: 0,
    lastHitKind: undefined as 'don' | 'ka' | 'roll' | undefined,
    lastJudge: undefined as 'GREAT' | 'GOOD' | 'MISS' | 'ROLL' | undefined,
    dirty: false,
  });

  const lastSwingAtRef = useRef<number>(0);
  const prevGravityRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const anyColorRef = useRef(anyColorMode);
  const sensitivityRef = useRef(sensitivity);
  const phaseRef = useRef(game.phase);

  useEffect(() => {
    anyColorRef.current = anyColorMode;
  }, [anyColorMode]);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    phaseRef.current = game.phase;
  }, [game.phase]);

  // Reset local run whenever a new PLAYING session begins
  useEffect(() => {
    if (game.phase === 'PLAYING') {
      localPlayStartRef.current = performance.now();
      hitIdsRef.current.clear();
      missedIdsRef.current.clear();
      statsRef.current = {
        score: 0,
        combo: 0,
        maxCombo: 0,
        great: 0,
        good: 0,
        miss: 0,
        rolls: 0,
        lastHitKind: undefined,
        lastJudge: undefined,
        dirty: true,
      };
      setScore(0);
      setCombo(0);
      setJudgeBanner(null);
    }
  }, [game.phase, game.songStartedAt, game.round]);

  // Keep phone awake while playing
  useEffect(() => {
    if (game.phase !== 'COUNTDOWN' && game.phase !== 'PLAYING') return;
    let wl: { release: () => Promise<void> } | null = null;
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (nav.wakeLock?.request) {
      void nav.wakeLock.request('screen').then((lock) => { wl = lock; }).catch(() => {});
    }
    return () => { void wl?.release().catch(() => {}); };
  }, [game.phase]);

  const syncNow = useCallback(() => {
    const s = statsRef.current;
    s.dirty = false;
    void sendAction({
      type: 'GAME_ACTION',
      gameId: 'taiko_drum',
      op: 'SYNC_SCORE',
      payload: {
        score: s.score,
        combo: s.combo,
        maxCombo: s.maxCombo,
        great: s.great,
        good: s.good,
        miss: s.miss,
        rolls: s.rolls,
        lastHitKind: s.lastHitKind,
        lastJudge: s.lastJudge,
      },
    });
  }, [sendAction]);

  // Periodic sync to TV every 850ms during PLAYING + miss sweeper + next-note preview
  useEffect(() => {
    if (game.phase !== 'PLAYING') return;

    const sweepInterval = window.setInterval(() => {
      const elapsed = performance.now() - localPlayStartRef.current;

      // Update upcoming note hint on phone
      const next = notes.find((n) => {
        if (n.kind === 'roll' && n.endTimeMs) {
          return elapsed >= n.timeMs - 550 && elapsed <= n.endTimeMs;
        }
        return !hitIdsRef.current.has(n.id) && n.timeMs >= elapsed - 120 && n.timeMs <= elapsed + 750;
      });
      setUpcomingNote(next ? next.kind : null);

      // Count missed notes that passed beyond +250ms
      for (const n of notes) {
        if (n.kind === 'roll') continue;
        if (n.timeMs < elapsed - 250 && !hitIdsRef.current.has(n.id) && !missedIdsRef.current.has(n.id)) {
          missedIdsRef.current.add(n.id);
          statsRef.current.miss += 1;
          statsRef.current.combo = 0;
          statsRef.current.lastJudge = 'MISS';
          statsRef.current.dirty = true;
          setCombo(0);
        }
      }
    }, 80);

    const syncInterval = window.setInterval(() => {
      if (statsRef.current.dirty) syncNow();
    }, 850);

    return () => {
      window.clearInterval(sweepInterval);
      window.clearInterval(syncInterval);
      if (statsRef.current.score > 0 || statsRef.current.miss > 0) {
        syncNow();
      }
    };
  }, [game.phase, notes, syncNow]);

  const registerDrumHit = useCallback(
    (kind: 'don' | 'ka') => {
      const nowPerf = performance.now();
      playLocalTaikoHit(kind);
      if (navigator.vibrate) {
        navigator.vibrate(kind === 'don' ? 28 : 16);
      }

      setLastSwingFlash(kind);
      window.setTimeout(() => setLastSwingFlash(null), 150);

      // Practice swing feedback during SETUP
      if (phaseRef.current !== 'PLAYING') {
        setJudgeBanner({
          text: kind === 'don' ? '🔴 咚！（直劈感應 OK）' : '🔵 咔！（側掃感應 OK）',
          tone: kind === 'don' ? '#f87171' : '#38bdf8',
          nonce: nowPerf,
        });
        return;
      }

      const elapsed = nowPerf - localPlayStartRef.current;

      // 1. Check active Golden Drumroll window
      const activeRoll = notes.find(
        (n) => n.kind === 'roll' && n.endTimeMs && elapsed >= n.timeMs - 140 && elapsed <= n.endTimeMs + 140,
      );
      if (activeRoll) {
        const s = statsRef.current;
        s.rolls += 1;
        s.score += 120;
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.lastHitKind = 'roll';
        s.lastJudge = 'ROLL';
        s.dirty = true;
        setScore(s.score);
        setCombo(s.combo);
        setLastSwingFlash('roll');
        setJudgeBanner({ text: `🔥 連打 +120！（${s.rolls} 連擊）`, tone: '#facc15', nonce: nowPerf });
        return;
      }

      // 2. Find closest unhit regular note within ±250ms
      let bestNote = null as (typeof notes)[number] | null;
      let bestAbs = Infinity;
      for (const n of notes) {
        if (n.kind === 'roll' || hitIdsRef.current.has(n.id)) continue;
        const diff = Math.abs(n.timeMs - elapsed);
        if (diff <= 250 && diff < bestAbs) {
          bestAbs = diff;
          bestNote = n;
        }
      }

      if (!bestNote) return;

      hitIdsRef.current.add(bestNote.id);
      const s = statsRef.current;
      const colorOk = anyColorRef.current || bestNote.kind === kind;

      if (!colorOk) {
        s.miss += 1;
        s.combo = 0;
        s.lastHitKind = kind;
        s.lastJudge = 'MISS';
        s.dirty = true;
        setCombo(0);
        setJudgeBanner({
          text: bestNote.kind === 'don' ? '❌ 揮錯色（應該直劈 🔴 咚）' : '❌ 揮錯色（應該側掃 🔵 咔）',
          tone: '#94a3b8',
          nonce: nowPerf,
        });
        return;
      }

      if (bestAbs <= 125) {
        s.great += 1;
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.score += 300 + Math.min(300, s.combo * 15);
        s.lastHitKind = bestNote.kind;
        s.lastJudge = 'GREAT';
        s.dirty = true;
        setScore(s.score);
        setCombo(s.combo);
        setJudgeBanner({ text: `✨ 良！+${300 + Math.min(300, s.combo * 15)}`, tone: '#facc15', nonce: nowPerf });
      } else {
        s.good += 1;
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.score += 150 + Math.min(150, s.combo * 8);
        s.lastHitKind = bestNote.kind;
        s.lastJudge = 'GOOD';
        s.dirty = true;
        setScore(s.score);
        setCombo(s.combo);
        setJudgeBanner({ text: `👍 可！+${150 + Math.min(150, s.combo * 8)}`, tone: '#34d399', nonce: nowPerf });
      }
    },
    [notes],
  );

  // Gyroscope + Accelerometer Drumstick Swing Listener
  useEffect(() => {
    if (!gyroReady) return;

    const handleMotion = (e: DeviceMotionEvent) => {
      const nowPerf = performance.now();
      const cooldown = upcomingNote === 'roll' ? 85 : 135;
      if (nowPerf - lastSwingAtRef.current < cooldown) return;

      const th = SENS_THRESHOLDS[sensitivityRef.current];

      // 1. Extract linear acceleration (prefer e.acceleration, else delta of accelerationIncludingGravity)
      let ax = 0;
      let ay = 0;
      let az = 0;
      const acc = e.acceleration;
      if (acc && (acc.x !== null || acc.y !== null || acc.z !== null)) {
        ax = acc.x ?? 0;
        ay = acc.y ?? 0;
        az = acc.z ?? 0;
      } else if (e.accelerationIncludingGravity) {
        const g = e.accelerationIncludingGravity;
        const cx = g.x ?? 0;
        const cy = g.y ?? 0;
        const cz = g.z ?? 0;
        if (prevGravityRef.current) {
          ax = cx - prevGravityRef.current.x;
          ay = cy - prevGravityRef.current.y;
          az = cz - prevGravityRef.current.z;
        }
        prevGravityRef.current = { x: cx, y: cy, z: cz };
      }

      // 2. Extract gyro rotationRate (beta = downward wrist flick, alpha/gamma = sideways rim flick)
      const rr = e.rotationRate;
      const rBeta = Math.abs(rr?.beta ?? 0);
      const rSide = Math.max(Math.abs(rr?.alpha ?? 0), Math.abs(rr?.gamma ?? 0));

      const verticalForce = Math.hypot(ay, az);
      const horizontalForce = Math.abs(ax);
      const totalAcc = Math.hypot(ax, ay, az);
      const maxRot = Math.max(rBeta, rSide);

      if (totalAcc < th.acc && maxRot < th.rot) return;

      lastSwingAtRef.current = nowPerf;

      // Classify downward vertical drumstick chop (DON) vs sideways sweep (KA)
      const isSideways = horizontalForce > verticalForce * 1.15 || (rSide > rBeta * 1.25 && rSide >= th.rot);
      registerDrumHit(isSideways ? 'ka' : 'don');
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [gyroReady, registerDrumHit, upcomingNote]);

  const unlockGyroAndAudio = async () => {
    setErrorMsg('');
    unlockTaikoAudio();
    try {
      const dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof dm?.requestPermission === 'function') {
        const res = await dm.requestPermission();
        if (res !== 'granted') {
          setErrorMsg('請喺彈出視窗撳「允許」先可以用手機做陀螺儀鼓棍（亦可以直接撳下面紅藍鼓面玩）！');
          return;
        }
      }
      setGyroReady(true);
      playLocalTaikoHit('don');
    } catch {
      setGyroReady(true);
      playLocalTaikoHit('don');
    }
  };

  const myServerScore = game.scores[playerId];

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🥁 太鼓鼓棍・《{song.title}》</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      {/* Mode & Sensitivity Controls */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`cat-pill ${!anyColorMode ? 'active' : ''}`}
          onClick={() => setAnyColorMode(false)}
        >
          🎯 分紅藍（直劈咚／側掃咔）
        </button>
        <button
          type="button"
          className={`cat-pill ${anyColorMode ? 'active' : ''}`}
          onClick={() => setAnyColorMode(true)}
        >
          🥳 歡樂純節拍（點揮都中）
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(['light', 'normal', 'hard'] as SwingSensitivity[]).map((s) => (
          <button
            key={s}
            type="button"
            className={`cat-pill ${sensitivity === s ? 'active' : ''}`}
            onClick={() => setSensitivity(s)}
          >
            {SENS_THRESHOLDS[s].label}
          </button>
        ))}
      </div>

      {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

      {/* Unlock Gyro Drumstick CTA */}
      {!gyroReady ? (
        <button
          type="button"
          className="btn btn-gold btn-lg btn-block"
          style={{ minHeight: 68 }}
          onClick={() => void unlockGyroAndAudio()}
        >
          🥁 撳呢度解鎖陀螺儀鼓棍（＋鼓聲）！
        </button>
      ) : (
        <div
          className="surface-inset"
          style={{
            padding: 12,
            textAlign: 'center',
            borderColor:
              lastSwingFlash === 'don'
                ? '#ef4444'
                : lastSwingFlash === 'ka'
                  ? '#0ea5e9'
                  : lastSwingFlash === 'roll'
                    ? '#facc15'
                    : 'rgba(16,185,129,0.45)',
            transition: 'border-color 0.1s ease',
          }}
        >
          <div style={{ fontSize: '0.84rem', color: 'var(--accent-emerald)', fontWeight: 800 }}>
            ✅ 陀螺儀鼓棍已就緒！揸實部手機跟住大電視揮動！
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', marginTop: 8 }}>
            <div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>你的分數</div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                {score.toLocaleString()}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>連擊 COMBO</div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 900, color: combo >= 10 ? '#facc15' : '#f8fafc' }}>
                {combo}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>即將到達</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                {upcomingNote === 'don'
                  ? '🔴 咚'
                  : upcomingNote === 'ka'
                    ? '🔵 咔'
                    : upcomingNote === 'roll'
                      ? '🟡 連打'
                      : '—'}
              </div>
            </div>
          </div>
          {judgeBanner && (
            <div
              key={judgeBanner.nonce}
              style={{ marginTop: 8, fontSize: '1.1rem', fontWeight: 900, color: judgeBanner.tone }}
            >
              {judgeBanner.text}
            </div>
          )}
        </div>
      )}

      {/* Backup / Hybrid Touch Drum Pads (works even without gyro or for rapid rolls!) */}
      <div className="taiko-pads-grid">
        <button
          type="button"
          className={`taiko-pad taiko-pad--don ${lastSwingFlash === 'don' ? 'taiko-pad--active' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            unlockTaikoAudio();
            registerDrumHit('don');
          }}
        >
          <span className="taiko-pad-kanji">咚</span>
          <span className="taiko-pad-sub">直劈揮手機 / 拍紅面</span>
        </button>
        <button
          type="button"
          className={`taiko-pad taiko-pad--ka ${lastSwingFlash === 'ka' ? 'taiko-pad--active' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            unlockTaikoAudio();
            registerDrumHit('ka');
          }}
        >
          <span className="taiko-pad-kanji">咔</span>
          <span className="taiko-pad-sub">側掃揮手機 / 拍藍邊</span>
        </button>
      </div>

      {game.phase === 'SETUP' && (
        <button
          type="button"
          className="btn btn-gold btn-block"
          onClick={() => {
            unlockTaikoAudio();
            void sendAction({ type: 'GAME_ACTION', gameId: 'taiko_drum', op: 'START_SONG' });
          }}
        >
          ▶️ 開始 60 秒《{song.title}》！
        </button>
      )}

      {game.phase === 'SETTLED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
            {game.headline}
            {myServerScore && (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                你的成績：{myServerScore.score.toLocaleString()} 分（良 {myServerScore.great} / 可 {myServerScore.good} / 最高 {myServerScore.maxCombo} 連擊）
              </div>
            )}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'taiko_drum', op: 'START_SONG' })}
          >
            🔄 再打一首！
          </button>
        </div>
      )}
    </div>
  );
}
