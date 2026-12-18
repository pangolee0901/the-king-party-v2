import { useEffect, useRef, useState } from 'react';
import { HOLE_WALL_SHAPES } from '../../../data/gameContent';
import {
  decodeBlobToForwardAndReversedWav,
  startMicDbMeter,
  type MicDbHandle,
} from '../../../lib/audioTools';
import { compressPhotoFileToDataUrl } from '../../../lib/photoTools';
import { analyzeHoleWallCapture, loadImageFromFile } from '../../../lib/poseAnalyze';
import type {
  DecibelSniperGameState,
  DontLaughGameState,
  FaceMimicGameState,
  HoleWallGameState,
  LongNoteGameState,
  PlayerAction,
  ReverseVoiceGameState,
  RoomState,
  SteadyHandGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';
import { HoleWallSvgFrame } from '../../tv/games/TvSensorGames';

interface PlayerGameProps<T> {
  state: RoomState;
  game: T;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

/* ==================== 1. PLAYER HOLE IN THE WALL (AR 透明洞口鏡頭) ==================== */

export function PlayerHoleWallControls({ state, game, playerId, sendAction }: PlayerGameProps<HoleWallGameState>) {
  const shape = HOLE_WALL_SHAPES.find((w) => w.id === game.wallId) ?? HOLE_WALL_SHAPES[0];
  const isPoser = game.poserIds.includes(playerId);
  const poserNames = game.poserIds.map((id) => state.players[id]?.name ?? '隊員').join(' ＋ ');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (game.phase !== 'POSE') {
      stopCamera();
    }
  }, [game.phase]);

  const openLiveCamera = async (mode: 'environment' | 'user') => {
    setErrorMsg('');
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('呢個瀏覽器唔支援實時鏡頭，請用下方「直接影相上載」按鈕！');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(mode);
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setErrorMsg('未能開啟實時鏡頭（可能未授權），可以直接撳下方「影相上載」一樣有 AI 評分！');
    }
  };

  const handleLiveShutter = async () => {
    if (!videoRef.current || analyzing) return;
    setAnalyzing(true);
    setErrorMsg('');
    try {
      const analyzed = await analyzeHoleWallCapture(videoRef.current, shape, facingMode === 'user');
      stopCamera();
      await sendAction({
        type: 'GAME_ACTION',
        gameId: 'hole_wall',
        op: 'SUBMIT_CAPTURE',
        payload: { ...analyzed },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '分析失敗，請再影多次！');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAnalyzing(true);
    setErrorMsg('');
    try {
      const img = await loadImageFromFile(file);
      const analyzed = await analyzeHoleWallCapture(img, shape, false);
      await sendAction({
        type: 'GAME_ACTION',
        gameId: 'hole_wall',
        op: 'SUBMIT_CAPTURE',
        payload: { ...analyzed },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '相片分析失敗，請重試！');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🧱 穿牆 Pose・第 {game.round} 關</strong>
        <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          className={`cat-pill ${game.mode === 'solo' ? 'active' : ''}`}
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'SET_MODE', payload: { mode: 'solo' } })}
        >
          🧍 單人
        </button>
        <button
          className={`cat-pill ${game.mode === 'duo' ? 'active' : ''}`}
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'SET_MODE', payload: { mode: 'duo' } })}
        >
          👯 雙人合體
        </button>
        <span className="status-chip">{game.wallEmoji} {game.wallTitle}</span>
      </div>

      {game.phase === 'POSE' && (
        <>
          <div className="surface-inset" style={{ padding: 10, fontSize: '0.86rem', textAlign: 'center' }}>
            {isPoser ? (
              <strong style={{ color: 'var(--accent-gold-strong)' }}>
                🎭 今關輪到你擺 Pose！快啲企去空地做「{game.wallTitle}」：{game.wallHint}
              </strong>
            ) : (
              <span>
                📸 主角係 <strong>{poserNames || '隊員'}</strong>！開下面 AR 透明洞口鏡頭幫佢對位影相！
              </span>
            )}
          </div>

          {/* Live AR Camera + Translucent Foam Wall Overlay */}
          <div className="hole-ar-box">
            {cameraActive ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="hole-ar-video"
                style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : undefined }}
              />
            ) : (
              <div className="hole-ar-placeholder">
                <span>點擊下方按鈕開啟 AR 透明洞口鏡頭</span>
              </div>
            )}
            <HoleWallSvgFrame shape={shape} translucent={cameraActive} className="hole-ar-overlay" />
          </div>

          {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

          {!cameraActive ? (
            <button
              type="button"
              disabled={analyzing}
              className="btn btn-gold btn-lg btn-block"
              style={{ minHeight: 64 }}
              onClick={() => void openLiveCamera('environment')}
            >
              📷 開啟實時 AR 透明洞口鏡頭！
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                disabled={analyzing}
                className="btn btn-emerald btn-lg btn-block"
                style={{ minHeight: 68, fontSize: '1.08rem' }}
                onClick={() => void handleLiveShutter()}
              >
                {analyzing ? '🤖 AI 人體骨架判分中…' : '📸 影相！AI 即時判過關定落水！'}
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-surface btn-sm"
                  onClick={() => void openLiveCamera(facingMode === 'environment' ? 'user' : 'environment')}
                >
                  🔄 切換前後鏡頭
                </button>
                <button type="button" className="btn btn-surface btn-sm" onClick={stopCamera}>
                  ⏹️ 關閉鏡頭
                </button>
              </div>
            </div>
          )}

          <input
            ref={fallbackInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={(e) => void handleFallbackFile(e)}
          />
          <button
            type="button"
            disabled={analyzing}
            className="btn btn-surface btn-sm btn-block"
            onClick={() => fallbackInputRef.current?.click()}
          >
            {analyzing ? '🤖 AI 分析中…' : '🖼️ 或用原生相機／相簿上載'}
          </button>
        </>
      )}

      {game.phase === 'RESULT' && game.result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {game.result.imageDataUrl && (
            <img
              src={game.result.imageDataUrl}
              alt="穿牆結果"
              style={{ width: '100%', borderRadius: 12, border: '1px solid var(--border-subtle)' }}
            />
          )}
          <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: game.result.passed ? 'var(--accent-emerald)' : '#fca5a5' }}>
            {game.result.passed ? '✅ 穿牆過關！' : '💦 撞牆落水！'}（{game.result.score} 分）— {game.result.roast}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'NEXT_ROUND' })}
          >
            ➡️ 推下一塊牆！
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 2. PLAYER FACE MIMIC CONTROLS ==================== */

export function PlayerFaceMimicControls({ state, game, playerId, sendAction }: PlayerGameProps<FaceMimicGameState>) {
  const selfieInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const mySub = game.submissions[playerId];
  const myBestVote = game.bestVotes[playerId];
  const myWorstVote = game.worstVotes[playerId];
  const subs = Object.values(game.submissions);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressPhotoFileToDataUrl(file, 240, 180, 0.58);
      await sendAction({
        type: 'GAME_ACTION',
        gameId: 'face_mimic',
        op: 'SUBMIT_SELFIE',
        payload: { imageDataUrl: dataUrl },
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>😜 表情包影帝・第 {game.round} 局</strong>
        <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
      </div>

      <div className="surface-inset" style={{ padding: 12, textAlign: 'center' }}>
        <div style={{ fontSize: '2rem' }}>{game.promptEmoji}</div>
        <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.1rem' }}>《{game.promptTitle}》</strong>
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>{game.promptDesc}</div>
      </div>

      <input ref={selfieInputRef} type="file" accept="image/*" capture="user" style={{ display: 'none' }} onChange={(e) => void handleFile(e)} />
      <input ref={galleryInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => void handleFile(e)} />

      {game.phase === 'SHOOTING' && (
        <>
          {mySub && (
            <div className="surface-inset" style={{ padding: 10, textAlign: 'center' }}>
              <img src={mySub.imageDataUrl} alt="我的表情包" style={{ width: '100%', maxWidth: 220, borderRadius: 10 }} />
              <div style={{ color: 'var(--accent-emerald)', fontWeight: 800, marginTop: 6 }}>✅ 已交戲！（未夠鐘前可重影）</div>
            </div>
          )}
          <button
            type="button"
            disabled={uploading}
            className="btn btn-gold btn-lg btn-block"
            style={{ minHeight: 68 }}
            onClick={() => selfieInputRef.current?.click()}
          >
            {uploading ? '📤 上載表情包中…' : mySub ? '🤳 重影交戲自拍' : '🤳 開前置鏡頭即影表情包！'}
          </button>
          <button
            type="button"
            disabled={uploading}
            className="btn btn-surface btn-sm btn-block"
            onClick={() => galleryInputRef.current?.click()}
          >
            🖼️ 從相簿揀相
          </button>
        </>
      )}

      {game.phase === 'VOTING' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 800, textAlign: 'center' }}>🗳️ 投選「🏆 最佳影帝」同「💀 最敷衍罰飲」！</div>
          {subs.map((sub) => {
            const p = state.players[sub.playerId];
            return (
              <div key={sub.playerId} className="surface-inset" style={{ padding: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={sub.imageDataUrl} alt={sub.playerName} style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <strong>{p?.avatar} {sub.playerName}</strong>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <button
                      className={`btn btn-sm ${myBestVote === sub.playerId ? 'btn-gold' : 'btn-surface'}`}
                      onClick={() =>
                        void sendAction({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'VOTE_BEST', payload: { targetId: sub.playerId } })
                      }
                    >
                      🏆 影帝
                    </button>
                    <button
                      className={`btn btn-sm ${myWorstVote === sub.playerId ? 'btn-crimson' : 'btn-surface'}`}
                      onClick={() =>
                        void sendAction({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'VOTE_WORST', payload: { targetId: sub.playerId } })
                      }
                    >
                      💀 敷衍
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {game.phase === 'SETTLED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
            {game.headline}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一題表情包
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 3. PLAYER REVERSE VOICE CONTROLS ==================== */

export function PlayerReverseVoiceControls({ state, game, playerId, sendAction }: PlayerGameProps<ReverseVoiceGameState>) {
  const isSpeaker = game.speakerId === playerId || !game.speakerId;
  const isMimicker = game.mimickerId === playerId || !game.mimickerId;
  const speaker = game.speakerId ? state.players[game.speakerId] : null;
  const mimicker = game.mimickerId ? state.players[game.mimickerId] : null;
  const myVote = game.votes[playerId];

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopTimerRef = useRef<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async (targetPhase: 'original' | 'mimic') => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('此瀏覽器唔支援錄音，請用 Chrome 或 Safari 開啟！');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      chunksRef.current = [];

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setProcessing(true);
        try {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
          const { originalUrl, reversedUrl } = await decodeBlobToForwardAndReversedWav(blob);
          if (targetPhase === 'original') {
            await sendAction({
              type: 'GAME_ACTION',
              gameId: 'reverse_voice',
              op: 'SUBMIT_ORIGINAL',
              payload: { originalAudioUrl: originalUrl, reversedAudioUrl: reversedUrl },
            });
          } else {
            await sendAction({
              type: 'GAME_ACTION',
              gameId: 'reverse_voice',
              op: 'SUBMIT_MIMIC',
              payload: { restoredAudioUrl: reversedUrl },
            });
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : '倒帶轉檔失敗，請再錄一次！');
        } finally {
          setProcessing(false);
        }
      };

      rec.start();
      setRecording(true);
      stopTimerRef.current = window.setTimeout(() => {
        if (rec.state === 'recording') rec.stop();
      }, 3600);
    } catch {
      setErrorMsg('未能存取咪高峰，請允許瀏覽器使用咪高峰權限！');
    }
  };

  const stopRecording = () => {
    if (stopTimerRef.current) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>⏪ 倒帶廣東話・第 {game.round} 局</strong>
        <span className="status-chip">{game.promptCategory}</span>
      </div>

      {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

      {game.phase === 'RECORD_ORIGINAL' && (
        isSpeaker ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
            <div className="surface-inset" style={{ padding: 14, borderColor: 'var(--accent-gold)' }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>🤫 秘密原句（唔好俾下家聽到！）：</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-gold-strong)', marginTop: 4 }}>
                「{game.promptText}」
              </div>
            </div>
            {!recording ? (
              <button
                type="button"
                disabled={processing}
                className="btn btn-gold btn-lg btn-block"
                style={{ minHeight: 72 }}
                onClick={() => void startRecording('original')}
              >
                {processing ? '⏪ 正在倒帶變外星文…' : '🎙️ 撳呢度錄呢句（最多 3.5 秒）'}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-crimson btn-lg btn-block"
                style={{ minHeight: 72 }}
                onClick={stopRecording}
              >
                ⏹️ 錄完！即刻倒轉變外星文！
              </button>
            )}
          </div>
        ) : (
          <div className="surface-inset" style={{ padding: 18, textAlign: 'center' }}>
            等待 <strong>{speaker?.avatar} {speaker?.name}</strong> 秘密錄緊原句…
          </div>
        )
      )}

      {game.phase === 'RECORD_MIMIC' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          {game.reversedAudioUrl && (
            <div className="surface-inset" style={{ padding: 12 }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--accent-gold)', marginBottom: 6 }}>
                👽 先狂聽呢段倒帶外星文：
              </div>
              <audio controls src={game.reversedAudioUrl} style={{ width: '100%' }} />
            </div>
          )}
          {isMimicker ? (
            !recording ? (
              <button
                type="button"
                disabled={processing}
                className="btn btn-gold btn-lg btn-block"
                style={{ minHeight: 72 }}
                onClick={() => void startRecording('mimic')}
              >
                {processing ? '✨ 正在倒轉返正…' : '🎙️ 學佢把外星文錄一次！'}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-crimson btn-lg btn-block"
                style={{ minHeight: 72 }}
                onClick={stopRecording}
              >
                ⏹️ 錄完！即刻倒轉播返正！
              </button>
            )
          ) : (
            <div className="surface-inset" style={{ padding: 14 }}>
              輪到 <strong>{mimicker?.avatar} {mimicker?.name}</strong> 模仿外星文錄音！
            </div>
          )}
        </div>
      )}

      {game.phase === 'JUDGE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 12 }}>
            原句：<strong style={{ color: 'var(--accent-gold-strong)' }}>「{game.promptText}」</strong>
            {game.restoredAudioUrl && (
              <audio controls src={game.restoredAudioUrl} style={{ width: '100%', marginTop: 8 }} />
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              className={`btn btn-lg ${myVote === 'pass' ? 'btn-emerald' : 'btn-surface'}`}
              onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'VOTE_VERDICT', payload: { verdict: 'pass' } })}
            >
              ✅ 聽得出！(+4)
            </button>
            <button
              className={`btn btn-lg ${myVote === 'fail' ? 'btn-crimson' : 'btn-surface'}`}
              onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'VOTE_VERDICT', payload: { verdict: 'fail' } })}
            >
              💀 變鬼話 (飲)
            </button>
          </div>
        </div>
      )}

      {game.phase === 'SETTLED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
            {game.outcomeText}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一局
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 4. PLAYER LONG NOTE CONTROLS ==================== */

export function PlayerLongNoteControls({ game, playerId, sendAction }: PlayerGameProps<LongNoteGameState>) {
  const mySub = game.submissions[playerId];
  const [phaseLocal, setPhaseLocal] = useState<'idle' | 'waiting_voice' | 'holding'>('idle');
  const [liveDb, setLiveDb] = useState(40);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const meterRef = useRef<MicDbHandle | null>(null);
  const startAtRef = useRef<number>(0);
  const dropSinceRef = useRef<number | null>(null);
  const dbSumRef = useRef<number>(0);
  const dbCountRef = useRef<number>(0);
  const holdingRef = useRef(false);

  const stopMeter = () => {
    meterRef.current?.stop();
    meterRef.current = null;
  };

  useEffect(() => {
    return () => stopMeter();
  }, []);

  const finishHold = () => {
    stopMeter();
    const finalMs = Math.max(200, Math.round(performance.now() - startAtRef.current));
    const avgDb = dbCountRef.current > 0 ? Math.round(dbSumRef.current / dbCountRef.current) : 68;
    holdingRef.current = false;
    setPhaseLocal('idle');
    setElapsedMs(finalMs);
    void sendAction({
      type: 'GAME_ACTION',
      gameId: 'long_note',
      op: 'SUBMIT_NOTE',
      payload: { durationMs: finalMs, avgDb },
    });
  };

  const beginListening = async () => {
    setErrorMsg('');
    holdingRef.current = false;
    dropSinceRef.current = null;
    dbSumRef.current = 0;
    dbCountRef.current = 0;
    setElapsedMs(0);
    setPhaseLocal('waiting_voice');

    try {
      meterRef.current = await startMicDbMeter((db) => {
        setLiveDb(db);
        const now = performance.now();
        if (!holdingRef.current) {
          if (db >= 54) {
            holdingRef.current = true;
            startAtRef.current = now;
            setPhaseLocal('holding');
          }
          return;
        }
        setElapsedMs(Math.round(now - startAtRef.current));
        dbSumRef.current += db;
        dbCountRef.current += 1;

        if (db < 49) {
          if (dropSinceRef.current === null) dropSinceRef.current = now;
          else if (now - dropSinceRef.current >= 420) {
            finishHold();
          }
        } else {
          dropSinceRef.current = null;
        }
      });
    } catch {
      setPhaseLocal('idle');
      setErrorMsg('未能存取咪高峰，請先允許麥克風權限！');
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🫁 丹田拉長音・第 {game.round} 局</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      <div className="surface-inset" style={{ padding: 12, textAlign: 'center', fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
        {game.chantPrompt}
      </div>

      <div className="surface-inset" style={{ padding: 16, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="blind-clock" style={{ fontSize: '2.6rem' }}>
          {mySub ? `${(mySub.durationMs / 1000).toFixed(2)}s` : `${(elapsedMs / 1000).toFixed(2)}s`}
        </div>
        <div className="sensor-meter-track">
          <div
            className="sensor-meter-fill"
            style={{
              width: `${Math.max(0, Math.min(100, ((liveDb - 35) / 65) * 100))}%`,
              background: liveDb >= 54 ? 'var(--accent-emerald)' : 'var(--accent-coral)',
            }}
          />
        </div>
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          {phaseLocal === 'waiting_voice'
            ? '🎤 深呼吸！一出聲超過綠線即自動開始計時！'
            : phaseLocal === 'holding'
              ? `🔥 撐住唔好斷氣！（實時 ${liveDb} dB）`
              : mySub
                ? '✅ 已鎖定你的肺活量成績！'
                : '撳下面按鈕開咪準備'}
        </div>
      </div>

      {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

      {game.phase === 'RECORDING' && !mySub && (
        phaseLocal === 'idle' ? (
          <button type="button" className="btn btn-gold btn-lg btn-block" style={{ minHeight: 72 }} onClick={() => void beginListening()}>
            🎙️ 吸飽氣・開始拉長音！
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-crimson btn-lg btn-block"
            onClick={() => {
              if (holdingRef.current) finishHold();
              else {
                stopMeter();
                setPhaseLocal('idle');
              }
            }}
          >
            ⏹️ 手動斷氣停錶
          </button>
        )
      )}

      {game.phase === 'REVEALED' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'long_note', op: 'NEXT_ROUND' })}
        >
          ➡️ 玩下一局
        </button>
      )}
    </div>
  );
}

/* ==================== 5. PLAYER DECIBEL SNIPER CONTROLS ==================== */

export function PlayerDecibelSniperControls({ game, playerId, sendAction }: PlayerGameProps<DecibelSniperGameState>) {
  const mySub = game.submissions[playerId];
  const [shooting, setShooting] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [liveDb, setLiveDb] = useState(40);
  const [errorMsg, setErrorMsg] = useState('');

  const meterRef = useRef<MicDbHandle | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopAll = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    meterRef.current?.stop();
    meterRef.current = null;
    setShooting(false);
    setHidden(false);
  };

  useEffect(() => {
    return () => stopAll();
  }, []);

  const startShot = async () => {
    setErrorMsg('');
    const samples: number[] = [];
    const startedAt = performance.now();
    setShooting(true);
    setHidden(false);

    try {
      meterRef.current = await startMicDbMeter((db) => {
        setLiveDb(db);
        const elapsed = performance.now() - startedAt;
        if (elapsed >= 800) {
          setHidden(true);
          samples.push(db);
        }
      });

      timerRef.current = window.setTimeout(() => {
        stopAll();
        // Use top-50% loudest samples during the blind speaking window so pauses between words don't drag it down
        const sorted = [...samples].sort((a, b) => b - a);
        const topHalf = sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.45)));
        const avg = topHalf.reduce((acc, v) => acc + v, 0) / topHalf.length;
        const measuredDb = Math.round(avg * 10) / 10;
        void sendAction({
          type: 'GAME_ACTION',
          gameId: 'decibel_sniper',
          op: 'SUBMIT_DB',
          payload: { measuredDb },
        });
      }, 3100);
    } catch {
      stopAll();
      setErrorMsg('未能開啟咪高峰，請允許瀏覽器使用麥克風！');
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🔊 分貝神射手・第 {game.round} 局</strong>
        <span className="status-chip">目標 {game.targetDb} dB</span>
      </div>

      <div className="surface-inset" style={{ padding: 16, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>講出呢句台詞並精準命中目標音量：</div>
        <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.15rem' }}>{game.phrase}</strong>
        <div className="blind-clock" style={{ fontSize: '2.5rem', marginTop: 6 }}>
          {mySub ? `${mySub.measuredDb} dB` : hidden ? '🙈 ??.? dB' : shooting ? `${liveDb} dB` : `${game.targetDb} dB`}
        </div>
        {hidden && <div style={{ color: 'var(--accent-coral)', fontWeight: 700 }}>盲測收音中… 保持目標聲量講完句台詞！</div>}
        {mySub && (
          <div style={{ color: 'var(--accent-emerald)', fontWeight: 800 }}>
            ✅ 已鎖定 {mySub.measuredDb} dB（誤差 {mySub.diffDb} dB）
          </div>
        )}
      </div>

      {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

      {game.phase === 'SHOOTING' && !mySub && (
        <button
          type="button"
          disabled={shooting}
          className="btn btn-gold btn-lg btn-block"
          style={{ minHeight: 72 }}
          onClick={() => void startShot()}
        >
          {shooting ? '🎙️ 3 秒盲測收音中…' : `🎙️ 撳呢度對準 ${game.targetDb} dB 開講！`}
        </button>
      )}

      {game.phase === 'REVEALED' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'decibel_sniper', op: 'NEXT_ROUND' })}
        >
          ➡️ 下一題
        </button>
      )}
    </div>
  );
}

/* ==================== 6. PLAYER DON'T LAUGH CONTROLS ==================== */

export function PlayerDontLaughControls({ game, playerId, sendAction }: PlayerGameProps<DontLaughGameState>) {
  const myBust = game.busted[playerId];
  const threshold = game.sensitivity === 'strict' ? 64 : game.sensitivity === 'chill' ? 80 : 72;

  const [armed, setArmed] = useState(false);
  const [liveDb, setLiveDb] = useState(40);
  const [errorMsg, setErrorMsg] = useState('');

  const meterRef = useRef<MicDbHandle | null>(null);
  const phaseRef = useRef(game.phase);
  const thresholdRef = useRef(threshold);
  const bustedRef = useRef(Boolean(myBust));
  const spikeSinceRef = useRef<number | null>(null);

  useEffect(() => {
    phaseRef.current = game.phase;
    thresholdRef.current = threshold;
    bustedRef.current = Boolean(myBust);
    if (game.phase === 'SETTLED' && meterRef.current) {
      meterRef.current.stop();
      meterRef.current = null;
      setArmed(false);
    }
  }, [game.phase, threshold, myBust]);

  useEffect(() => {
    return () => {
      meterRef.current?.stop();
      meterRef.current = null;
    };
  }, []);

  const toggleRadar = async () => {
    if (armed) {
      meterRef.current?.stop();
      meterRef.current = null;
      setArmed(false);
      return;
    }
    setErrorMsg('');
    try {
      meterRef.current = await startMicDbMeter((db) => {
        setLiveDb(db);
        if (phaseRef.current !== 'MONITORING' || bustedRef.current) return;
        const now = performance.now();
        if (db >= thresholdRef.current) {
          if (spikeSinceRef.current === null) spikeSinceRef.current = now;
          else if (now - spikeSinceRef.current >= 200) {
            bustedRef.current = true;
            void sendAction({
              type: 'GAME_ACTION',
              gameId: 'dont_laugh',
              op: 'REPORT_BUSTED',
              payload: { peakDb: Math.round(db) },
            });
          }
        } else {
          spikeSinceRef.current = null;
        }
      });
      setArmed(true);
    } catch {
      setErrorMsg('未能存取咪高峰，請允許瀏覽器使用麥克風！');
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🤫 忍笑特工・第 {game.round} 局</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      <div className="surface-inset" style={{ padding: 12, fontSize: '0.9rem', color: 'var(--accent-gold-strong)', textAlign: 'center' }}>
        {game.currentGag}
      </div>

      {myBust ? (
        <div className="surface-inset" style={{ padding: 18, textAlign: 'center', borderColor: 'var(--accent-crimson)', background: 'rgba(239,68,68,0.16)' }}>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#fca5a5' }}>
            🚨 爆笑破功！（{myBust.peakDb} dB）
          </div>
          <p style={{ marginTop: 6 }}>即刻罰飲 1 杯！依家你可以放肆去引其他人笑！</p>
        </div>
      ) : (
        <>
          <div className="surface-inset" style={{ padding: 14, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              警報線：{threshold} dB ｜ 當前：{armed ? `${liveDb} dB` : '未啟動'}
            </div>
            <div className="sensor-meter-track">
              <div
                className="sensor-meter-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, ((liveDb - 35) / Math.max(15, threshold - 35)) * 100))}%`,
                  background: liveDb >= threshold - 6 ? 'var(--accent-crimson)' : 'var(--accent-emerald)',
                }}
              />
            </div>
          </div>

          {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

          <button
            type="button"
            className={`btn btn-lg btn-block ${armed ? 'btn-emerald' : 'btn-gold'}`}
            onClick={() => void toggleRadar()}
          >
            {armed ? '📡 笑聲雷達監測中（千祈唔好笑！）' : '📡 啟動手機笑聲監測雷達'}
          </button>

          {game.phase === 'MONITORING' && (
            <button
              type="button"
              className="btn btn-crimson btn-sm btn-block"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'dont_laugh',
                  op: 'REPORT_BUSTED',
                  payload: { peakDb: threshold + 5 },
                })
              }
            >
              😂 我自首笑咗出聲（自罰 1 杯）
            </button>
          )}
        </>
      )}

      {game.phase === 'SETTLED' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'NEXT_ROUND' })}
        >
          🔄 再玩一局
        </button>
      )}
    </div>
  );
}

/* ==================== 7. PLAYER STEADY HAND CONTROLS ==================== */

export function PlayerSteadyHandControls({ game, playerId, sendAction }: PlayerGameProps<SteadyHandGameState>) {
  const myRes = game.results[playerId];
  const limitMag = game.sensitivity === 'strict' ? 1.8 : game.sensitivity === 'chill' ? 4.2 : 2.8;

  const [sensorReady, setSensorReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [shakePct, setShakePct] = useState(0);
  const [remainSec, setRemainSec] = useState(game.durationSec);
  const [errorMsg, setErrorMsg] = useState('');

  const peakShakeRef = useRef(0);
  const startedAtRef = useRef(0);
  const finishedRef = useRef(false);
  const prevAccRef = useRef<{ x: number; y: number; z: number } | null>(null);

  useEffect(() => {
    setRunning(false);
    setShakePct(0);
    setRemainSec(game.durationSec);
    finishedRef.current = false;
  }, [game.round, game.durationSec]);

  useEffect(() => {
    if (!running || myRes) return;
    finishedRef.current = false;
    peakShakeRef.current = 0;
    startedAtRef.current = performance.now();
    prevAccRef.current = null;

    const handleMotion = (e: DeviceMotionEvent) => {
      if (finishedRef.current) return;
      const acc = e.acceleration;
      let mag = 0;
      if (acc && acc.x !== null && acc.y !== null && acc.z !== null) {
        mag = Math.hypot(acc.x, acc.y, acc.z);
      } else if (e.accelerationIncludingGravity) {
        const g = e.accelerationIncludingGravity;
        const cx = g.x ?? 0;
        const cy = g.y ?? 0;
        const cz = g.z ?? 0;
        if (prevAccRef.current) {
          mag = Math.hypot(cx - prevAccRef.current.x, cy - prevAccRef.current.y, cz - prevAccRef.current.z);
        }
        prevAccRef.current = { x: cx, y: cy, z: cz };
      }

      const pct = Math.min(120, Math.round((mag / limitMag) * 100));
      setShakePct((prev) => Math.max(pct, Math.round(prev * 0.72)));
      if (pct > peakShakeRef.current) peakShakeRef.current = pct;

      if (pct >= 100) {
        finishedRef.current = true;
        setRunning(false);
        void sendAction({
          type: 'GAME_ACTION',
          gameId: 'steady_hand',
          op: 'REPORT_RESULT',
          payload: {
            status: 'exploded',
            peakShake: peakShakeRef.current,
            survivedMs: Math.round(performance.now() - startedAtRef.current),
          },
        });
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;
      const elapsedSec = (performance.now() - startedAtRef.current) / 1000;
      const left = Math.max(0, game.durationSec - elapsedSec);
      setRemainSec(Math.ceil(left));
      if (left <= 0) {
        finishedRef.current = true;
        setRunning(false);
        void sendAction({
          type: 'GAME_ACTION',
          gameId: 'steady_hand',
          op: 'REPORT_RESULT',
          payload: {
            status: 'survived',
            peakShake: peakShakeRef.current,
            survivedMs: game.durationSec * 1000,
          },
        });
      }
    }, 100);

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearInterval(interval);
    };
  }, [running, myRes, limitMag, game.durationSec, sendAction]);

  const unlockAndStart = async () => {
    setErrorMsg('');
    try {
      const dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof dm?.requestPermission === 'function') {
        const res = await dm.requestPermission();
        if (res !== 'granted') {
          setErrorMsg('請喺彈出視窗按「允許」開啟動作與方向感應器！');
          return;
        }
      }
      setSensorReady(true);
      if (game.phase === 'ACTIVE') {
        setRunning(true);
      }
    } catch {
      setSensorReady(true);
      if (game.phase === 'ACTIVE') setRunning(true);
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>💣 手震拆彈・第 {game.round} 關</strong>
        <span className="status-chip">{game.durationSec} 秒挑戰</span>
      </div>

      <div className="surface-inset" style={{ padding: 12, textAlign: 'center' }}>
        <div style={{ fontSize: '2rem' }}>{game.missionEmoji}</div>
        <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.1rem' }}>《{game.missionTitle}》</strong>
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>{game.missionDesc}</div>
      </div>

      {myRes ? (
        <div
          className="surface-inset"
          style={{
            padding: 18,
            textAlign: 'center',
            borderColor: myRes.status === 'survived' ? 'var(--accent-emerald)' : 'var(--accent-crimson)',
          }}
        >
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: myRes.status === 'survived' ? 'var(--accent-emerald)' : '#fca5a5' }}>
            {myRes.status === 'survived'
              ? `✅ 拆彈成功！（最高震幅 ${myRes.peakShake}%）`
              : `💥 手震爆彈！撐咗 ${(myRes.survivedMs / 1000).toFixed(1)}s，罰飲 1 杯！`}
          </div>
        </div>
      ) : (
        <>
          <div className="surface-inset" style={{ padding: 16, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="blind-clock" style={{ fontSize: '2.4rem' }}>
              {running ? `${remainSec}s` : `${game.durationSec}s`}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              震動危險錶：{shakePct}% / 100%（爆錶即炸！）
            </div>
            <div className="sensor-meter-track">
              <div
                className="sensor-meter-fill"
                style={{
                  width: `${Math.min(100, shakePct)}%`,
                  background: shakePct >= 75 ? 'var(--accent-crimson)' : shakePct >= 45 ? 'var(--accent-gold)' : 'var(--accent-emerald)',
                }}
              />
            </div>
          </div>

          {errorMsg && <div style={{ color: '#fca5a5', fontSize: '0.84rem', textAlign: 'center' }}>{errorMsg}</div>}

          {game.phase === 'READY' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button type="button" className="btn btn-cobalt btn-block" onClick={() => void unlockAndStart()}>
                {sensorReady ? '✅ 陀螺儀已就緒' : '📱 先按此解鎖手機陀螺儀'}
              </button>
              <button
                type="button"
                className="btn btn-gold btn-lg btn-block"
                onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'START_MISSION' })}
              >
                ▶️ 擺好姿勢・全員開始拆彈！
              </button>
            </div>
          )}

          {game.phase === 'ACTIVE' && !running && (
            <button
              type="button"
              className="btn btn-gold btn-lg btn-block"
              style={{ minHeight: 72 }}
              onClick={() => void unlockAndStart()}
            >
              💣 按此啟動拆彈計時（唔好郁！）
            </button>
          )}

          {game.phase === 'ACTIVE' && running && (
            <button
              type="button"
              className="btn btn-crimson btn-sm btn-block"
              onClick={() => {
                finishedRef.current = true;
                setRunning(false);
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'steady_hand',
                  op: 'REPORT_RESULT',
                  payload: {
                    status: 'exploded',
                    peakShake: 100,
                    survivedMs: Math.round(performance.now() - startedAtRef.current),
                  },
                });
              }}
            >
              💥 我失手跌機／手震自爆
            </button>
          )}
        </>
      )}

      {game.phase === 'SETTLED' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'NEXT_ROUND' })}
        >
          ➡️ 下一關拆彈
        </button>
      )}
    </div>
  );
}
