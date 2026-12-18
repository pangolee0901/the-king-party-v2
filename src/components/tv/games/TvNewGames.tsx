import { useCallback, useEffect, useRef, useState } from 'react';
import { CARD_PARTY_CONFIGS, POKER_TEAM_HAND_SCORES, PROP_TEAM_CONFIGS } from '../../../data/gameContent';
import { soundEngine } from '../../../lib/audio';
import type {
  CardPartyGameState,
  CardSuitKey,
  ColorSnapGameState,
  DpMemoryPokerGameState,
  DrawFriendsGameState,
  DrawStroke,
  IntroSongGameState,
  PlayerAction,
  PropTeamGameState,
  RoomState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';
import { PlayingCard } from '../../shared/PlayingCard';

interface TvGameProps<T> {
  state: RoomState;
  game: T;
  dispatch: (action: PlayerAction) => void;
}

const GRID_LABELS = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2', 'D3', 'D4',
];

const POKER_RANK_GUIDE = [
  '1. 同花大順 (10-J-Q-K-A 同花)',
  '2. 同花順 (5 張連號同花)',
  '3. 鐵支 (4 張同點)',
  '4. 葫蘆 (3 條＋1 對)',
  '5. 同花 (5 張同花色)',
  '6. 順子 (5 張連號，A-2-3-4-5 最小)',
  '7. 三條 (3 張同點)',
  '8. 兩對 (2 組對子)',
  '9. 一對 (2 張同點)',
  '10. 高牌 (比最大單牌)',
];

/* ==================== SHARED CANVAS VIEWER ==================== */

export function DrawCanvasBoard({ strokes, height = 340 }: { strokes: DrawStroke[]; height?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 640;
    const h = 440;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0c111b';
    ctx.fillRect(0, 0, w, h);

    // Subtle dot grid
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let x = 20; x < w; x += 32) {
      for (let y = 20; y < h; y += 32) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const s of strokes) {
      if (s.pts.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * 2;
      ctx.beginPath();
      ctx.moveTo(s.pts[0] * 2, s.pts[1] * 2);
      if (s.pts.length === 2) {
        ctx.lineTo(s.pts[0] * 2 + 0.5, s.pts[1] * 2 + 0.5);
      } else {
        for (let i = 2; i < s.pts.length; i += 2) {
          ctx.lineTo(s.pts[i] * 2, s.pts[i + 1] * 2);
        }
      }
      ctx.stroke();
    }
  }, [strokes]);

  return (
    <canvas
      ref={canvasRef}
      className="draw-canvas-viewer"
      style={{ maxHeight: height }}
    />
  );
}

/* ==================== 1. 3-SECOND INTRO SONG QUIZ ==================== */

interface CachedPreview {
  previewUrl: string | null;
  artworkUrl: string | null;
}

const itunesCache = new Map<string, CachedPreview>();

async function fetchItunesPreview(trackId: string, searchQuery: string): Promise<CachedPreview> {
  const existing = itunesCache.get(trackId);
  if (existing) return existing;
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(searchQuery)}&country=HK&media=music&limit=3`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('iTunes fetch failed');
    const json = (await res.json()) as {
      results?: { previewUrl?: string; artworkUrl100?: string }[];
    };
    const hit = json.results?.find((r) => Boolean(r.previewUrl));
    const result: CachedPreview = {
      previewUrl: hit?.previewUrl ?? null,
      artworkUrl: hit?.artworkUrl100 ? hit.artworkUrl100.replace('100x100bb', '300x300bb') : null,
    };
    itunesCache.set(trackId, result);
    return result;
  } catch {
    return { previewUrl: null, artworkUrl: null };
  }
}

export function TvIntroSongStage({ game, dispatch }: TvGameProps<IntroSongGameState>) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopTimerRef = useRef<number | null>(null);
  const progressRafRef = useRef<number>(0);

  const [audioStatus, setAudioStatus] = useState<'idle' | 'loading' | 'playing' | 'blocked' | 'unavailable'>('idle');
  const [playProgress, setPlayProgress] = useState(0);
  const [activeClipSec, setActiveClipSec] = useState<number>(3);
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);

  const stopAudio = useCallback(() => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (progressRafRef.current) {
      cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = 0;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, []);

  const playTrackSnippet = useCallback(
    async (sec: number) => {
      if (game.mode !== 'itunes_preview') return;
      stopAudio();
      soundEngine.cancelSpeech();
      setActiveClipSec(sec);
      setPlayProgress(0);
      setAudioStatus('loading');

      const preview = await fetchItunesPreview(game.trackId, game.searchQuery);
      setArtworkUrl(preview.artworkUrl);

      if (!preview.previewUrl) {
        setAudioStatus('unavailable');
        return;
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.crossOrigin = 'anonymous';
      }

      const audio = audioRef.current;
      audio.src = preview.previewUrl;
      audio.currentTime = 0;
      audio.volume = 0.92;

      try {
        await audio.play();
        setAudioStatus('playing');
        const startedAt = performance.now();
        const durationMs = sec * 1000;

        const tick = () => {
          const pct = Math.min(1, (performance.now() - startedAt) / durationMs);
          setPlayProgress(pct);
          if (pct < 1) {
            progressRafRef.current = requestAnimationFrame(tick);
          }
        };
        progressRafRef.current = requestAnimationFrame(tick);

        stopTimerRef.current = window.setTimeout(() => {
          audio.pause();
          setPlayProgress(1);
          setAudioStatus('idle');
          if (progressRafRef.current) {
            cancelAnimationFrame(progressRafRef.current);
            progressRafRef.current = 0;
          }
        }, durationMs);
      } catch {
        setAudioStatus('blocked');
      }
    },
    [game.mode, game.trackId, game.searchQuery, stopAudio],
  );

  // Trigger snippet playback whenever playNonce changes in OPEN_BUZZ
  useEffect(() => {
    if (game.mode === 'itunes_preview' && game.status === 'OPEN_BUZZ') {
      void playTrackSnippet(game.clipSec);
    } else if (game.status === 'JUDGING') {
      stopAudio();
      setAudioStatus('idle');
    }
  }, [game.playNonce, game.status, game.mode, game.clipSec, playTrackSnippet, stopAudio]);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  const fastest = game.buzzes[0];
  const votes = Object.values(game.judgeVotes);
  const yes = votes.filter((v) => v === 'correct').length;
  const no = votes.filter((v) => v === 'wrong').length;

  const playlists: { id: IntroSongGameState['playlist']; label: string }[] = [
    { id: 'all', label: '🔥 全場精選' },
    { id: 'cantopop', label: '🇭🇰 經典廣東歌' },
    { id: 'new_hk', label: '✨ 新世代港樂' },
    { id: 'mandarin_anime', label: '🎌 國語／動漫' },
  ];

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🎵 3 秒前奏估歌仔・第 {game.round} 首
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {playlists.map((pl) => (
              <button
                key={pl.id}
                className={`cat-pill ${game.playlist === pl.id ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'SET_PLAYLIST', payload: { playlist: pl.id } })
                }
              >
                {pl.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'TOGGLE_MODE' })}
          >
            {game.mode === 'itunes_preview' ? '🎧 轉外播 Spotify/YT' : '🎵 轉內置原聲前奏'}
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 26, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {game.mode === 'itunes_preview' ? (
          <>
            <div className="intro-eq-stage">
              <div className={`intro-eq-bars ${audioStatus === 'playing' ? 'playing' : ''}`}>
                <span /><span /><span /><span /><span /><span /><span />
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.15rem', marginTop: 10 }}>
                {audioStatus === 'loading' && '⏳ 載入原聲前奏中…'}
                {audioStatus === 'playing' && `🔊 播緊 ${activeClipSec} 秒前奏！（${(playProgress * activeClipSec).toFixed(1)}s / ${activeClipSec}.0s）`}
                {audioStatus === 'blocked' && '🔇 瀏覽器攔截自動播放，請撳下面重播開聲！'}
                {audioStatus === 'unavailable' && '⚠️ 此曲暫無線上預覽，請撳下一首或轉外播模式！'}
                {audioStatus === 'idle' && (game.status === 'OPEN_BUZZ' ? '🎧 前奏播完！未估到可撳重播或加長秒數！' : '⏸️ 音樂已暫停')}
              </div>
              <div className="intro-progress-track">
                <div className="intro-progress-fill" style={{ width: `${Math.round(playProgress * 100)}%` }} />
              </div>
            </div>

            {game.status !== 'REVEALED' && (
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-gold"
                  onClick={() => void playTrackSnippet(3)}
                >
                  ▶️ 重播 3 秒前奏
                </button>
                <button
                  className="btn btn-cobalt"
                  onClick={() => void playTrackSnippet(6)}
                >
                  ⏩ 加長播 6 秒
                </button>
                <button
                  className="btn btn-surface"
                  onClick={() => void playTrackSnippet(10)}
                >
                  🔊 放水播 10 秒
                </button>
                <button
                  className="btn btn-surface"
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'REVEAL_NOW' })}
                >
                  👁️ 直接開估
                </button>
              </div>
            )}

            {game.status === 'OPEN_BUZZ' && (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.96rem' }}>
                💡 貼士：{game.hint}（{game.year} 年）
              </div>
            )}
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>
              🎧 外播音樂極速搶咪模式
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>
              用 Spotify / YouTube 播 3 秒前奏，全員用手機鬥快搶第一名講出歌名（唔使唱歌詞）！
            </p>
            <a
              className="btn btn-cobalt btn-sm"
              href="https://www.youtube.com/results?search_query=%E5%BB%A3%E6%9D%B1%E6%AD%8C+%E4%BC%B0%E6%AD%8C%E4%BB%94+3%E7%A7%92"
              target="_blank"
              rel="noreferrer"
            >
              🎵 開 YouTube 搵 3 秒估歌片 ↗
            </a>
          </div>
        )}

        {game.status === 'JUDGING' && fastest && (
          <div style={{ padding: 18, borderRadius: 14, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.35)' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 900 }}>
              🚨 #1 最快搶到：{fastest.playerName}！
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              請大聲講出歌名（唔使唱歌詞）！全場手機投票：✅ 答啱 ({yes}) vs ❌ 答錯 ({no})
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
              <button
                className="btn btn-emerald btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'JUDGE', payload: { verdict: 'correct' } })}
              >
                ✅ 直接判啱 (+3)
              </button>
              <button
                className="btn btn-crimson btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'JUDGE', payload: { verdict: 'wrong' } })}
              >
                ❌ 判錯 (罰飲)
              </button>
              <button
                className="btn btn-surface btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'REOPEN_BUZZ' })}
              >
                🔄 重開搶答
              </button>
            </div>
          </div>
        )}

        {game.status === 'REVEALED' && (
          <div style={{ padding: 20, borderRadius: 14, background: 'rgba(16,185,129,0.12)', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            {artworkUrl && (
              <img
                src={artworkUrl}
                alt={game.trackTitle}
                style={{ width: 96, height: 96, borderRadius: 12, boxShadow: 'var(--shadow-md)' }}
              />
            )}
            <div style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
              🎵 歌名：《{game.trackTitle}》— {game.artist}（{game.year}）
            </div>
            {game.lastOutcome && <div style={{ fontWeight: 800 }}>{game.lastOutcome}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              {game.mode === 'itunes_preview' && (
                <button className="btn btn-cobalt" onClick={() => void playTrackSnippet(15)}>
                  🔊 播 15 秒原曲
                </button>
              )}
              <button
                className="btn btn-gold"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'NEXT_ROUND' })}
              >
                ➡️ 下一首前奏
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 2. DRAW & GUESS (猜猜畫畫) ==================== */

export function TvDrawFriendsStage({ state, game, dispatch }: TvGameProps<DrawFriendsGameState>) {
  const drawer = game.drawerId ? state.players[game.drawerId] : null;
  const winner = game.winnerId ? state.players[game.winnerId] : null;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🎨 猜猜畫畫・第 {game.round} 局
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            靈魂畫師：<strong>{drawer?.avatar} {drawer?.name}</strong> ｜ 提示：
            <span style={{ color: 'var(--accent-gold-strong)', fontWeight: 700 }}>{game.promptHint}</span>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'NEXT_ROUND' })}
          >
            ⏭️ 換下位畫師
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {game.status === 'PICK_PROMPT' && (
        <div className="surface-inset" style={{ padding: 30, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: '2.8rem' }}>🎨🤫</div>
          <h3 style={{ fontSize: '1.4rem' }}>
            {drawer?.name ?? '畫師'} 正在手機秘密 3 選 1 題目（大電視保密！）
          </h3>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            {([
              { id: 'all', label: '🎲 全場大雜燴' },
              { id: 'places', label: '🗺️ 地點＆旅遊' },
              { id: 'objects', label: '📦 物件＆美食' },
              { id: 'memes', label: '🤡 港式 Meme' },
            ] as const).map((m) => (
              <button
                key={m.id}
                className={`cat-pill ${game.promptMode === m.id ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'SET_PROMPT_MODE', payload: { mode: m.id } })
                }
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {game.status !== 'PICK_PROMPT' && (
        <div className="game-stage-columns">
          <div className="surface-inset" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <DrawCanvasBoard strokes={game.strokes} height={380} />
            {game.status === 'ROUND_END' && (
              <div style={{ padding: 14, borderRadius: 12, background: 'rgba(232,184,90,0.15)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                  謎底揭曉：「{game.secretPrompt}」
                </div>
                <div style={{ marginTop: 4, fontWeight: 700 }}>
                  {winner
                    ? `🏆 ${winner.avatar} ${winner.name} 估中贏 +3 籌碼，畫師 +2 籌碼！`
                    : `🍻 全場無人估中！靈魂畫師 ${drawer?.name ?? ''} 自罰 1 杯！`}
                </div>
                <button
                  className="btn btn-gold btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'NEXT_ROUND' })}
                >
                  ➡️ 下一位靈魂畫師
                </button>
              </div>
            )}
          </div>

          <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>💬 即時搶估紀錄</strong>
              {game.status === 'DRAWING' && (
                <button
                  className="btn btn-surface btn-sm"
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'GIVE_UP' })}
                >
                  🏳️ 直接開估
                </button>
              )}
            </div>
            {game.guesses.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', padding: '24px 0', textAlign: 'center' }}>
                等待大家喺手機輸入答案搶估（地點／物件／Meme）…
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 310, overflowY: 'auto' }}>
                {game.guesses.map((g) => (
                  <div
                    key={g.id}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: g.correct ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.04)',
                      border: g.correct ? '1px solid rgba(16,185,129,0.5)' : '1px solid var(--border-subtle)',
                      fontWeight: g.correct ? 800 : 500,
                    }}
                  >
                    <strong>{g.playerName}：</strong>
                    <span>{g.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 3. DEVIL'S PLAN 3: MEMORY POKER ==================== */

export function TvMemoryPokerStage({ state, game, dispatch }: TvGameProps<DpMemoryPokerGameState>) {
  const [showGuide, setShowGuide] = useState(false);
  const players = Object.values(state.players);
  const lockedCount = Object.keys(game.picks).length;
  const showGridFaces = game.phase === 'MEMORIZE' || game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER';

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🧠 魔鬼的計謀 3・記憶撲克（第 {game.round} 局 · 五局三勝）
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, alignItems: 'center' }}>
            <span className="status-chip status-chip--local">
              {game.phase === 'MEMORIZE' && `👀 16 張牌亮牌記憶中 (${game.memorizeSec}s)`}
              {game.phase === 'PICKING' && `🔒 蓋牌盲揀 2 張 (${lockedCount}/${players.length} 已鎖定)`}
              {game.phase === 'SHOWDOWN' && '🃏 齊齊翻牌開估！'}
              {game.phase === 'MATCH_OVER' && '👑 記憶撲克總冠軍誕生！'}
            </span>
            {([15, 20, 30] as const).map((sec) => (
              <button
                key={sec}
                className={`cat-pill ${game.memorizeSec === sec ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'dp_memory_poker', op: 'SET_MEMORIZE_SEC', payload: { sec } })
                }
              >
                記牌 {sec}s
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button className="btn btn-surface btn-sm" onClick={() => setShowGuide((v) => !v)}>
            📖 牌型表
          </button>
          {game.phase === 'MEMORIZE' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_memory_poker', op: 'SKIP_MEMORIZE' })}
            >
              🙈 馬上蓋牌
            </button>
          )}
          {game.phase === 'PICKING' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_memory_poker', op: 'FORCE_SHOWDOWN' })}
            >
              🃏 立即開牌
            </button>
          )}
          {(game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER') && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_memory_poker', op: 'NEXT_ROUND' })}
            >
              {game.phase === 'MATCH_OVER' ? '🔄 開新一場五局三勝' : '➡️ 發下一副牌'}
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dp_memory_poker', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="surface-inset" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.84rem' }}>
          {POKER_RANK_GUIDE.map((item) => (
            <span key={item} className="status-chip">{item}</span>
          ))}
        </div>
      )}

      {/* Community Cards Strip */}
      <div className="surface-inset" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.05rem' }}>
            ✨ 3 張公共牌（Community Cards）
          </strong>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            {game.phase === 'MEMORIZE'
              ? '記牌時間結束後先會翻開 3 張公牌！'
              : '3 張公牌 ＋ 你憑記憶揀嘅 2 張暗牌 ＝ 最強 5 張德州撲克牌型！'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {game.communityCards.map((c, idx) =>
            game.phase === 'MEMORIZE' ? (
              <div key={idx} className="memory-card-back memory-card-back--comm">
                <span>?</span>
              </div>
            ) : (
              <PlayingCard key={idx} card={c} small />
            ),
          )}
        </div>
      </div>

      <div className="game-stage-columns">
        {/* 4x4 Grid */}
        <div className="surface-inset" style={{ padding: 16 }}>
          <div className="memory-grid-4x4">
            {game.gridCards.map((card, idx) => (
              <div key={idx} className="memory-grid-cell">
                <span className="memory-coord-badge">{GRID_LABELS[idx]}</span>
                {showGridFaces ? (
                  <div className={`memory-mini-card ${card.color === 'red' ? 'memory-mini-card--red' : ''}`}>
                    <span className="memory-mini-rank">{card.rank}</span>
                    <span className="memory-mini-suit">{card.suit}</span>
                  </div>
                ) : (
                  <div className="memory-card-back">
                    <span>{GRID_LABELS[idx]}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Scoreboard / Showdown Results */}
        <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ fontSize: '1.1rem' }}>🏆 五局三勝戰績表</h3>
          {game.lastRoundHeadline && (game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER') && (
            <div style={{ padding: 12, borderRadius: 10, background: 'rgba(232,184,90,0.16)', fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
              {game.lastRoundHeadline}
            </div>
          )}

          {(game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER') ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {game.lastRoundResults.map((res, idx) => {
                const wins = game.roundWins[res.playerId] ?? 0;
                return (
                  <div
                    key={res.playerId}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: res.isWinner ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.04)',
                      border: res.isWinner ? '1px solid rgba(16,185,129,0.5)' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800 }}>
                        #{idx + 1} {res.playerName} {res.isWinner ? '👑' : ''}
                        <span style={{ marginLeft: 8, color: 'var(--accent-gold)', fontSize: '0.82rem' }}>
                          ({wins}/{game.targetWins} 勝)
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {res.pickedIndices
                          ? `揀咗 ${GRID_LABELS[res.pickedIndices[0]]}(${res.pickedCards[0]?.suit}${res.pickedCards[0]?.rank}) ＋ ${GRID_LABELS[res.pickedIndices[1]]}(${res.pickedCards[1]?.suit}${res.pickedCards[1]?.rank})`
                          : '超時未揀牌'}
                      </div>
                    </div>
                    <strong style={{ color: res.isWinner ? 'var(--accent-emerald)' : 'var(--text-primary)', fontSize: '0.9rem' }}>
                      {res.hand?.name ?? '棄權'}
                    </strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="player-tile-grid">
              {players.map((p) => {
                const locked = Boolean(game.picks[p.id]);
                const wins = game.roundWins[p.id] ?? 0;
                return (
                  <div key={p.id} className={`player-tile ${locked ? 'player-tile--ready' : ''}`}>
                    <div>
                      <div style={{ fontWeight: 800 }}>{p.avatar} {p.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent-gold)' }}>
                        勝局：{wins} / {game.targetWins}
                      </div>
                    </div>
                    <span className="status-chip">
                      {game.phase === 'MEMORIZE' ? '👀 記緊牌' : locked ? '✅ 已鎖 2 張' : '🤔 思考中'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 4. V1 PROP TEAM-BUILDING STAGE ==================== */

function LiveElapsedClock({ startedAt }: { startedAt: number }) {
  const [ms, setMs] = useState(() => Math.max(0, Date.now() - startedAt));
  useEffect(() => {
    const id = window.setInterval(() => setMs(Math.max(0, Date.now() - startedAt)), 70);
    return () => window.clearInterval(id);
  }, [startedAt]);
  return <div className="blind-clock">{(ms / 1000).toFixed(2)}s</div>;
}

export function TvPropTeamStage({ state, game, dispatch }: TvGameProps<PropTeamGameState>) {
  const cfg = PROP_TEAM_CONFIGS[game.gameId];
  const players = Object.values(state.players);
  const activeTeam = state.teams.find((t) => t.id === game.activeTeamId) ?? state.teams[0];

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            {cfg.emoji} {cfg.title}
          </h2>
          <p style={{ color: 'var(--accent-gold)', fontWeight: 700, marginTop: 2 }}>
            🧰 準備小道具：{cfg.propsText}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.timerDeadline} prefix="倒數 " />
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'RESET_MATCH' })}
          >
            🔄 重開本局
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {/* Rules strip */}
      <div className="surface-inset" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.9rem' }}>
        {cfg.steps.map((s, idx) => (
          <div key={idx}>
            <strong style={{ color: 'var(--accent-gold)' }}>Step {idx + 1}：</strong>
            <span>{s}</span>
          </div>
        ))}
        <div style={{ color: 'var(--accent-coral)', fontWeight: 700, marginTop: 4 }}>{cfg.drinkRule}</div>
      </div>

      {game.phase === 'SETTLED' && game.settlementSummary ? (
        <div className="surface-inset" style={{ padding: 28, textAlign: 'center', background: 'rgba(232,184,90,0.14)' }}>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
            {game.settlementSummary}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}>
            <button
              className="btn btn-cobalt"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'RESET_MATCH' })}
            >
              🔄 再打一局
            </button>
            <button
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'FINISH' })}
            >
              🏁 返大廳投下隻 Game
            </button>
          </div>
        </div>
      ) : (
        <div className="game-stage-columns">
          {/* Left: Active Timer / Controls */}
          <div className="surface-inset" style={{ padding: 22, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {cfg.archetype === 'relay_stopwatch' && (
              <>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {state.teams.map((t) => (
                    <button
                      key={t.id}
                      className={`cat-pill ${activeTeam?.id === t.id ? 'active' : ''}`}
                      onClick={() =>
                        dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'SELECT_TEAM', payload: { teamId: t.id } })
                      }
                    >
                      {t.emoji} {t.name}
                    </button>
                  ))}
                </div>

                {game.phase === 'RUNNING' && game.timerStartedAt ? (
                  <>
                    <div style={{ fontWeight: 800, color: activeTeam?.color }}>
                      🏃 {activeTeam?.emoji} {activeTeam?.name} 挑戰進行中！
                    </div>
                    <LiveElapsedClock startedAt={game.timerStartedAt} />
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-emerald btn-lg"
                        onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'STOP_TIMER' })}
                      >
                        🏁 完成停錶！
                      </button>
                      <button
                        className="btn btn-crimson"
                        onClick={() =>
                          dispatch({
                            type: 'GAME_ACTION',
                            gameId: game.gameId,
                            op: 'LOG_FOUL',
                            payload: { teamId: activeTeam?.id },
                          })
                        }
                      >
                        💥 {cfg.foulLabel} (+1 犯規)
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="blind-clock">
                      {activeTeam && game.teamTimesMs[activeTeam.id]
                        ? `${(game.teamTimesMs[activeTeam.id] / 1000).toFixed(2)}s`
                        : '0.00s'}
                    </div>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-gold btn-lg"
                        onClick={() =>
                          dispatch({
                            type: 'GAME_ACTION',
                            gameId: game.gameId,
                            op: 'START_TIMER',
                            payload: { teamId: activeTeam?.id },
                          })
                        }
                      >
                        ▶️ {activeTeam?.emoji} {activeTeam?.name} 開始計時！
                      </button>
                      {Object.keys(game.teamTimesMs).length > 0 && (
                        <button
                          className="btn btn-emerald"
                          onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'SETTLE_WINNER' })}
                        >
                          🏆 結算最快隊伍 (+{cfg.rewardChips})
                        </button>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {(cfg.archetype === 'tower_blow' || cfg.archetype === 'poker_diplomacy') && (
              <>
                <div style={{ fontSize: '1.25rem', fontWeight: 900 }}>
                  {game.phase === 'READY' && (cfg.archetype === 'tower_blow' ? '🏗️ 準備起樓！揀好時間開倒數' : '🤝 準備派牌！每組開 3 分鐘談判')}
                  {game.phase === 'RUNNING' && (cfg.archetype === 'tower_blow' ? '⏳ 起樓倒數進行中！嚴禁膠紙！' : '⏳ 隊內夾牌 ＋ 敵隊盲換牌倒數中！')}
                  {game.phase === 'BLOW_TEST' && '💨 敵隊吹風測試（10 秒）！睇邊座頂得住！'}
                  {game.phase === 'SCORING' && (cfg.archetype === 'tower_blow' ? '🗳️ 全員手機公投最高穩陣大樓！' : '🃏 開牌登記各隊 Poker 牌型計總分！')}
                </div>

                {game.phase === 'READY' && (
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                    {[120, 180, 300].map((sec) => (
                      <button
                        key={sec}
                        className={`cat-pill ${game.durationSec === sec ? 'active' : ''}`}
                        onClick={() =>
                          dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'SET_DURATION', payload: { sec } })
                        }
                      >
                        {sec / 60} 分鐘
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {game.phase === 'READY' && (
                    <button
                      className="btn btn-gold btn-lg"
                      onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'START_TIMER' })}
                    >
                      ▶️ 開始 {Math.round(game.durationSec / 60)} 分鐘倒數
                    </button>
                  )}
                  {game.phase === 'RUNNING' && cfg.archetype === 'tower_blow' && (
                    <button
                      className="btn btn-cobalt"
                      onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'START_BLOW_TEST' })}
                    >
                      💨 直接進入 10 秒吹風測試
                    </button>
                  )}
                  {(game.phase === 'RUNNING' || game.phase === 'BLOW_TEST') && (
                    <button
                      className="btn btn-emerald"
                      onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'OPEN_SCORING' })}
                    >
                      📣 進入計分／公投階段
                    </button>
                  )}
                  {game.phase === 'SCORING' && (
                    <button
                      className="btn btn-gold btn-lg"
                      onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'SETTLE_WINNER' })}
                    >
                      🏆 結算冠軍隊伍 (+{cfg.rewardChips} 籌碼)
                    </button>
                  )}
                </div>

                {cfg.archetype === 'poker_diplomacy' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8, textAlign: 'left' }}>
                    {state.teams.map((t) => (
                      <div key={t.id} style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <strong style={{ color: t.color }}>
                            {t.emoji} {t.name}：{game.teamPoints[t.id] ?? 0} 分
                          </strong>
                          {(game.pokerHands[t.id]?.length ?? 0) > 0 && (
                            <button
                              className="btn btn-surface btn-sm"
                              onClick={() =>
                                dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'UNDO_POKER_HAND', payload: { teamId: t.id } })
                              }
                            >
                              ↩️ 撤銷
                            </button>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {POKER_TEAM_HAND_SCORES.map((h) => (
                            <button
                              key={h.label}
                              className="btn btn-surface btn-sm"
                              onClick={() =>
                                dispatch({
                                  type: 'GAME_ACTION',
                                  gameId: game.gameId,
                                  op: 'ADD_POKER_HAND',
                                  payload: { teamId: t.id, label: h.label, pts: h.pts },
                                })
                              }
                            >
                              +{h.label.split(' ')[0]} ({h.pts})
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {cfg.archetype === 'spoons_rounds' && (
              <>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                  🥄 第 {Math.min(game.round, game.maxRounds)} / {game.maxRounds} 局
                </div>
                <p style={{ color: 'var(--text-secondary)' }}>
                  枱中間放 <strong>{Math.max(1, players.length - 1)} 隻膠杯／籌碼</strong>！邊個儲齊 4 條即刻暗搶！
                </p>
                {game.phase === 'READY' ? (
                  <button
                    className="btn btn-gold btn-lg"
                    onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'START_TIMER' })}
                  >
                    🔥 開始第 {game.round} 局傳牌混戰！
                  </button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontWeight: 800, color: 'var(--accent-coral)' }}>
                      🚨 點名今局唯一搶唔到膠杯嗰位（自動罰飲 1 杯）：
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                      {players.map((p) => (
                        <button
                          key={p.id}
                          className="btn btn-crimson btn-sm"
                          onClick={() =>
                            dispatch({
                              type: 'GAME_ACTION',
                              gameId: game.gameId,
                              op: 'RECORD_SPOONS_MISS',
                              payload: { loserId: p.id },
                            })
                          }
                        >
                          🍻 {p.avatar} {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Team Standings & Direct Winner Override */}
          <div className="surface-inset" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3>📊 各隊即時戰況</h3>
            {state.teams.map((t) => {
              const timeMs = game.teamTimesMs[t.id];
              const fouls = game.teamFouls[t.id] ?? 0;
              const pts = game.teamPoints[t.id] ?? 0;
              const voteCount = Object.values(game.votes).filter((v) => v === t.id).length;
              return (
                <div
                  key={t.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: `1px solid ${activeTeam?.id === t.id ? t.color : 'var(--border-subtle)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: t.color }}>
                      {t.emoji} {t.name}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {cfg.archetype === 'relay_stopwatch' && (
                        <>成績：{timeMs ? `${(timeMs / 1000).toFixed(2)}s` : '未出戰'} ｜ {cfg.foulLabel}：{fouls} 次</>
                      )}
                      {cfg.archetype === 'tower_blow' && (
                        <>公投票數：{voteCount} 票 ｜ {cfg.foulLabel}：{fouls} 次</>
                      )}
                      {cfg.archetype === 'spoons_rounds' && (
                        <>生存分：{pts} 分 ｜ 失手：{fouls} 次</>
                      )}
                      {cfg.archetype === 'poker_diplomacy' && (
                        <>總牌型分：{pts} 分（{game.pokerHands[t.id]?.length ?? 0} 手牌）</>
                      )}
                    </div>
                  </div>
                  <button
                    className="btn btn-surface btn-sm"
                    onClick={() =>
                      dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'SETTLE_WINNER', payload: { teamId: t.id } })
                    }
                  >
                    🏆 判勝
                  </button>
                </div>
              );
            })}

            {game.roundLogs.length > 0 && (
              <div style={{ marginTop: 6, fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <strong>📜 每局紀錄：</strong>
                {game.roundLogs.map((l, idx) => (
                  <div key={idx}>{l}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 5. COLOR SNAP PHOTO GAME (限時搵色影相大賽) ==================== */

export function TvColorSnapStage({ state, game, dispatch }: TvGameProps<ColorSnapGameState>) {
  const players = Object.values(state.players);
  const submittedList = Object.values(game.submissions).sort((a, b) => b.matchScore - a.matchScore);
  const missingPlayers = players.filter((p) => !game.submissions[p.id]);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            📸 限時搵色影相大賽・第 {game.round} 局
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, alignItems: 'center' }}>
            {([30, 45, 60] as const).map((sec) => (
              <button
                key={sec}
                className={`cat-pill ${game.durationSec === sec ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'color_snap', op: 'SET_DURATION', payload: { sec } })
                }
              >
                限時 {sec}s
              </button>
            ))}
            <span className="status-chip">
              已交相：{submittedList.length} / {players.length} 人
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
          {game.phase === 'HUNTING' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'color_snap', op: 'FORCE_JUDGE' })}
            >
              📣 立即評審
            </button>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'color_snap', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一種顏色
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'color_snap', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {/* Giant Target Color Banner */}
      <div
        className="color-snap-banner"
        style={{
          background: `linear-gradient(125deg, ${game.targetColorHex}38 0%, rgba(13,18,30,0.92) 55%, ${game.targetColorHex}24 100%)`,
          borderColor: `${game.targetColorHex}88`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div className="color-snap-swatch" style={{ background: game.targetColorHex }}>
            <span>{game.targetColorEmoji}</span>
          </div>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
              今局指定目標顏色（{game.targetColorHex.toUpperCase()}）
            </div>
            <div className="display-heading" style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.5rem)', marginTop: 2 }}>
              {game.targetColorName}
            </div>
            <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              全場即刻跑勻屋企影一樣最似「{game.targetColorName}」嘅物件，系統點評邊個影得最差！
            </div>
          </div>
        </div>
      </div>

      {game.phase === 'HUNTING' ? (
        <div className="surface-inset" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>🏃 全屋尋色進行中（夠鐘／全員交齊相自動大電視公開評審）</strong>
          </div>
          {players.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>
              等待玩家用手機加入並影相上載…
            </div>
          ) : (
            <div className="player-tile-grid">
              {players.map((p) => {
                const done = Boolean(game.submissions[p.id]);
                return (
                  <div key={p.id} className={`player-tile ${done ? 'player-tile--ready' : ''}`}>
                    <span>{p.avatar} {p.name}</span>
                    <span className="status-chip">{done ? '✅ 已交相' : '🏃 周圍搵緊色…'}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="surface-inset" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {game.verdictHeadline && (
            <div
              style={{
                padding: '14px 18px',
                borderRadius: 14,
                background: 'rgba(232,184,90,0.16)',
                border: '1px solid rgba(232,184,90,0.45)',
                fontSize: '1.12rem',
                fontWeight: 900,
                color: 'var(--accent-gold-strong)',
              }}
            >
              {game.verdictHeadline}
            </div>
          )}

          <div className="color-snap-gallery">
            {submittedList.map((sub, idx) => {
              const p = state.players[sub.playerId];
              const isBest = sub.playerId === game.bestPlayerId;
              const isWorst = sub.playerId === game.worstPlayerId && !isBest;
              return (
                <div
                  key={sub.playerId}
                  className={`color-snap-photo-card ${
                    isBest ? 'color-snap-photo-card--best' : isWorst ? 'color-snap-photo-card--worst' : ''
                  }`}
                >
                  <img className="color-snap-photo-img" src={sub.imageDataUrl} alt={sub.playerName} />
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong>
                        #{idx + 1} {p?.avatar ?? '📸'} {sub.playerName}
                      </strong>
                      <span
                        className="status-chip"
                        style={{
                          background: isBest ? 'rgba(232,184,90,0.24)' : isWorst ? 'rgba(239,68,68,0.24)' : undefined,
                          color: isBest ? 'var(--accent-gold-strong)' : isWorst ? '#fca5a5' : undefined,
                        }}
                      >
                        {sub.matchScore} 分
                      </span>
                    </div>
                    {isBest && (
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
                        👑 最準冠軍（+4 籌碼）
                      </div>
                    )}
                    {isWorst && (
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#fca5a5' }}>
                        💀 影得最差（罰飲 1 杯！）
                      </div>
                    )}
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <span className="color-snap-mini-dot" style={{ background: sub.detectedHex }} />
                      系統睇落似：<strong>{sub.detectedColorName}</strong> ｜ 覆蓋 {sub.coveragePct}%
                    </div>
                    <div style={{ fontSize: '0.84rem', lineHeight: 1.45, color: 'var(--text-primary)' }}>
                      {sub.roast}
                    </div>
                  </div>
                </div>
              );
            })}

            {missingPlayers.map((p) => {
              const isWorst = p.id === game.worstPlayerId;
              return (
                <div
                  key={p.id}
                  className={`color-snap-photo-card ${isWorst ? 'color-snap-photo-card--worst' : ''}`}
                >
                  <div
                    className="color-snap-photo-img"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.4rem', color: 'var(--text-muted)' }}
                  >
                    🚫📷
                  </div>
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{p.avatar} {p.name}</strong>
                      <span className="status-chip" style={{ color: '#fca5a5' }}>0 分</span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#fca5a5', fontWeight: 700 }}>
                      💀 超時交白卷！連相都影唔切，直接罰飲 1 杯！
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', marginTop: 4 }}>
            <button
              className="btn btn-gold btn-lg"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'color_snap', op: 'NEXT_ROUND' })}
            >
              ➡️ 抽下一種顏色繼續影！
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 6. HILARIOUS PLAYING CARD PARTY GAMES ==================== */

const CARD_SUITS: CardSuitKey[] = ['♠', '♥', '♣', '♦'];
const SLAP_RANK_LIST = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PYRAMID_TIERS: { tier: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { tier: 1, label: '第 1 層 · 1 啖' },
  { tier: 2, label: '第 2 層 · 2 啖' },
  { tier: 3, label: '第 3 層 · 3 啖' },
  { tier: 4, label: '第 4 層 · 半杯' },
  { tier: 5, label: '第 5 層 · 1 整杯' },
];

export function TvCardPartyStage({ state, game, dispatch }: TvGameProps<CardPartyGameState>) {
  const cfg = CARD_PARTY_CONFIGS[game.gameId];
  const players = Object.values(state.players);
  const [selectedKillerId, setSelectedKillerId] = useState<string>('');

  const voteCounts: Record<string, number> = {};
  Object.values(game.killerVotes).forEach((suspectId) => {
    voteCounts[suspectId] = (voteCounts[suspectId] ?? 0) + 1;
  });

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            {cfg.emoji} {cfg.title}
          </h2>
          <p style={{ color: 'var(--accent-gold)', fontWeight: 700, marginTop: 2 }}>
            🃏 實體啤牌：{cfg.propsText}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'NEXT_ROUND' })}
          >
            🔄 重開新一局
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: game.gameId, op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {/* Rules */}
      <div className="surface-inset" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.9rem' }}>
        {cfg.steps.map((s, idx) => (
          <div key={idx}>
            <strong style={{ color: 'var(--accent-gold)' }}>Step {idx + 1}：</strong>
            <span>{s}</span>
          </div>
        ))}
        <div style={{ color: 'var(--accent-coral)', fontWeight: 700, marginTop: 4 }}>{cfg.drinkRule}</div>
      </div>

      {game.summaryText && game.phase === 'SETTLED' && (
        <div
          style={{
            padding: '14px 18px',
            borderRadius: 14,
            background: 'rgba(232,184,90,0.16)',
            border: '1px solid rgba(232,184,90,0.45)',
            fontSize: '1.15rem',
            fontWeight: 900,
            color: 'var(--accent-gold-strong)',
            textAlign: 'center',
          }}
        >
          {game.summaryText}
        </div>
      )}

      <div className="game-stage-columns">
        {/* Left/Center Main Interactive Board */}
        <div className="surface-inset" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {game.gameId === 'card_horse' && (
            <>
              {game.phase === 'BETTING' ? (
                <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <h3 style={{ fontSize: '1.25rem' }}>🏇 賽前下注：請大家喺手機揀心水花色！</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                    {CARD_SUITS.map((suit) => {
                      const bettors = Object.entries(game.horseBets)
                        .filter(([, b]) => b.suit === suit)
                        .map(([pid, b]) => `${state.players[pid]?.name ?? '玩家'}(${b.cups}啖)`);
                      return (
                        <div
                          key={suit}
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: suit === '♥' || suit === '♦' ? '#f87171' : '#f8fafc' }}>
                            A{suit}
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                            {bettors.length > 0 ? bettors.join('、') : '暫無人買'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    className="btn btn-gold btn-lg"
                    onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'card_horse', op: 'START_RACE' })}
                  >
                    🏁 買定離手・正式開跑！
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <strong>🏇 4 隻 Ace 實時賽道（率先到第 6 格勝）</strong>
                    {game.lastFlippedCard && (
                      <span className="status-chip status-chip--live">
                        剛翻出：{game.lastFlippedCard.suit}{game.lastFlippedCard.rank}
                      </span>
                    )}
                  </div>

                  <div className="card-horse-track">
                    {CARD_SUITS.map((suit) => {
                      const pos = game.horsePositions[suit];
                      const isRed = suit === '♥' || suit === '♦';
                      return (
                        <div key={suit} className="card-horse-lane">
                          <div style={{ fontWeight: 900, fontSize: '1rem', color: isRed ? '#f87171' : '#f8fafc' }}>
                            A{suit} ({pos}/6)
                          </div>
                          {[0, 1, 2, 3, 4, 5, 6].map((cell) => (
                            <div
                              key={cell}
                              className={`card-horse-cell ${cell === 6 ? 'card-horse-cell--finish' : ''}`}
                            >
                              {pos === cell ? (
                                <div className={`card-horse-token ${isRed ? 'card-horse-token--red' : ''}`}>
                                  A{suit}
                                </div>
                              ) : cell === 6 ? (
                                '🏁'
                              ) : (
                                <span style={{ opacity: 0.25, fontSize: '0.75rem' }}>{cell}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>🚧 6 張障礙牌：</span>
                    {game.horseObstacles.map((obs, idx) => (
                      <span key={idx} className="status-chip">
                        #{idx + 1} {obs.flipped ? `💥 ${obs.suit}退1` : '❓ 暗牌'}
                      </span>
                    ))}
                  </div>

                  {game.phase === 'ACTIVE' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <button
                        className="btn btn-gold btn-lg"
                        onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'card_horse', op: 'FLIP_HORSE_CARD' })}
                      >
                        🎲 系統代翻下一張牌！
                      </button>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', alignSelf: 'center' }}>
                          或同步實體啤牌花色：
                        </span>
                        {CARD_SUITS.map((suit) => (
                          <button
                            key={suit}
                            className="btn btn-surface btn-sm"
                            onClick={() =>
                              dispatch({
                                type: 'GAME_ACTION',
                                gameId: 'card_horse',
                                op: 'FLIP_HORSE_CARD',
                                payload: { suit },
                              })
                            }
                          >
                            {suit} 前進
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      className="btn btn-gold"
                      onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'card_horse', op: 'NEXT_ROUND' })}
                    >
                      🔄 再跑下一場賽馬！
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {game.gameId === 'card_slap' && (
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                依家輪到口數呢個數字——翻出相同點數就即刻拍落疊牌！
              </div>
              <div className="card-party-rank-badge">{SLAP_RANK_LIST[game.slapCountIdx]}</div>
              <div>
                <button
                  className="btn btn-gold btn-lg"
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'card_slap', op: 'SLAP_NEXT_COUNT' })}
                >
                  ➡️ 數下一個字（{SLAP_RANK_LIST[(game.slapCountIdx + 1) % 13]}）
                </button>
              </div>
              <div style={{ textAlign: 'left', marginTop: 6 }}>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  🖐️ 邊個最慢拍／詐糊？一撳登記罰飲 1 杯：
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {players.map((p) => (
                    <button
                      key={p.id}
                      className="btn btn-crimson btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'card_slap',
                          op: 'LOG_CARD_DRINK',
                          payload: { targetId: p.id, cups: 1, reason: '心臟病最慢／詐糊' },
                        })
                      }
                    >
                      🍻 {p.avatar} {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {game.gameId === 'card_pyramid' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <strong>🔺 切換目前翻緊嘅金字塔層數：</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {PYRAMID_TIERS.map((t) => (
                  <button
                    key={t.tier}
                    className={`cat-pill ${game.pyramidTier === t.tier ? 'active' : ''}`}
                    onClick={() =>
                      dispatch({
                        type: 'GAME_ACTION',
                        gameId: 'card_pyramid',
                        op: 'SET_PYRAMID_TIER',
                        payload: { tier: t.tier },
                      })
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                一撳幫被派酒／吹水被捉嘅玩家記錄飲酒：
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {players.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.04)',
                    }}
                  >
                    <strong>{p.avatar} {p.name}</strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-surface btn-sm"
                        onClick={() =>
                          dispatch({
                            type: 'GAME_ACTION',
                            gameId: 'card_pyramid',
                            op: 'LOG_CARD_DRINK',
                            payload: { targetId: p.id, cups: 1, reason: `金字塔第 ${game.pyramidTier} 層被派酒` },
                          })
                        }
                      >
                        🍻 飲 1 杯
                      </button>
                      <button
                        className="btn btn-crimson btn-sm"
                        onClick={() =>
                          dispatch({
                            type: 'GAME_ACTION',
                            gameId: 'card_pyramid',
                            op: 'LOG_CARD_DRINK',
                            payload: { targetId: p.id, cups: 2, reason: '金字塔吹水被捉雙倍罰飲' },
                          })
                        }
                      >
                        💥 捉包飲 2 杯
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {game.gameId === 'card_liar' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>🤥 大話啤牌即時計分＆罰飲：</strong>
              {players.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <strong>{p.avatar} {p.name}</strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-crimson btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'card_liar',
                          op: 'LOG_CARD_DRINK',
                          payload: { targetId: p.id, cups: 1, reason: '大話啤牌食晒成疊牌' },
                        })
                      }
                    >
                      💥 食疊牌罰飲
                    </button>
                    <button
                      className="btn btn-emerald btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'card_liar',
                          op: 'AWARD_CARD_WINNER',
                          payload: { winnerId: p.id },
                        })
                      }
                    >
                      🏆 清晒手牌 (+6)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {game.gameId === 'card_killer' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <strong>😉 現場生存名單＆匿名嫌疑投票：</strong>
              <div className="player-tile-grid">
                {players.map((p) => {
                  const isDead = game.deadPlayerIds.includes(p.id);
                  const votes = voteCounts[p.id] ?? 0;
                  return (
                    <div
                      key={p.id}
                      className={`player-tile ${isDead ? '' : 'player-tile--ready'}`}
                      style={{ opacity: isDead ? 0.55 : 1, flexDirection: 'column', alignItems: 'stretch', gap: 6 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{p.avatar} {p.name}</strong>
                        <span className="status-chip">{isDead ? '💀 已倒地' : '💚 存活'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                        <span style={{ color: 'var(--accent-gold)' }}>🕵️ 嫌疑票：{votes}</span>
                        {!isDead && game.phase === 'ACTIVE' && (
                          <button
                            className="btn btn-crimson btn-sm"
                            onClick={() =>
                              dispatch({
                                type: 'GAME_ACTION',
                                gameId: 'card_killer',
                                op: 'REPORT_WINK_DEATH',
                                payload: { victimId: p.id },
                              })
                            }
                          >
                            💀 中眨眼倒地
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {game.phase === 'ACTIVE' && (
                <div className="surface-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>🎭 攤牌結算（先揀誰係真正殺手）：</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {players.map((p) => (
                      <button
                        key={p.id}
                        className={`cat-pill ${selectedKillerId === p.id ? 'active' : ''}`}
                        onClick={() => setSelectedKillerId(p.id)}
                      >
                        {p.avatar} {p.name}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    <button
                      className="btn btn-emerald btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'card_killer',
                          op: 'REVEAL_KILLER',
                          payload: { outcome: 'citizens', killerId: selectedKillerId },
                        })
                      }
                    >
                      🕵️ 市民成功捉中殺手！
                    </button>
                    <button
                      className="btn btn-crimson btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'card_killer',
                          op: 'REVEAL_KILLER',
                          payload: { outcome: 'killer', killerId: selectedKillerId },
                        })
                      }
                    >
                      😈 殺手屠場獲勝 (+6 籌碼)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Live Event Log */}
        <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong>📜 啤牌局即時戰報</strong>
          {game.eventLogs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', padding: '20px 0', textAlign: 'center' }}>
              開牌後會喺呢度即時記錄爆笑戰況！
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
              {game.eventLogs.map((line, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    fontSize: '0.88rem',
                  }}
                >
                  {line}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

