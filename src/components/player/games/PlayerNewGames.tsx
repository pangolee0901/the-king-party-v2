import { useEffect, useRef, useState } from 'react';
import { CARD_PARTY_CONFIGS, POKER_TEAM_HAND_SCORES, PROP_TEAM_CONFIGS } from '../../../data/gameContent';
import { analyzePhotoForColor } from '../../../lib/colorAnalyze';
import type {
  CardPartyGameState,
  CardSuitKey,
  ColorSnapGameState,
  DpMemoryPokerGameState,
  DrawFriendsGameState,
  IntroSongGameState,
  PlayerAction,
  PropTeamGameState,
  RoomState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';
import { PlayingCard } from '../../shared/PlayingCard';
import { DrawCanvasBoard } from '../../tv/games/TvNewGames';

interface PlayerGameProps<T> {
  state: RoomState;
  game: T;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

const GRID_LABELS = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2', 'D3', 'D4',
];

const DRAW_COLORS = ['#f8fafc', '#facc15', '#ef4444', '#38bdf8', '#34d399', '#c084fc', '#fb923c'];

/* ==================== 1. PLAYER INTRO SONG ==================== */

export function PlayerIntroSongControls({ game, playerId, sendAction }: PlayerGameProps<IntroSongGameState>) {
  const fastest = game.buzzes[0];
  const iAmFastest = fastest?.playerId === playerId;
  const myVote = game.judgeVotes[playerId];

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🎵 3 秒前奏估歌仔・第 {game.round} 首</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      {game.status === 'OPEN_BUZZ' && (
        <>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              className="btn btn-surface btn-sm"
              onClick={() =>
                void sendAction({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'PLAY_CLIP', payload: { clipSec: 3 } })
              }
            >
              🔁 叫大電視重播 3s
            </button>
            <button
              className="btn btn-surface btn-sm"
              onClick={() =>
                void sendAction({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'PLAY_CLIP', payload: { clipSec: 6 } })
              }
            >
              ⏩ 播 6s
            </button>
          </div>
          <div className="surface-inset" style={{ padding: 10, fontSize: '0.88rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            💡 {game.mode === 'itunes_preview' ? game.hint : '聽住現場前奏，諗到即搶！'}
          </div>
          <button
            className="mega-buzzer-btn"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'BUZZ' })}
          >
            🚨 搶咪估歌！
          </button>
        </>
      )}

      {game.status === 'JUDGING' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {iAmFastest ? (
            <div className="surface-inset" style={{ padding: 18, textAlign: 'center', borderColor: 'var(--accent-gold)' }}>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                🏆 你最快搶到咪！快啲大聲講出歌名（唔使唱歌詞）！
              </div>
              <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>等待全場手機幫你認證…</p>
            </div>
          ) : (
            <>
              <div style={{ textAlign: 'center', fontWeight: 800 }}>
                {fastest?.playerName} 搶到咪！答啱定罰飲？
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  className={`btn btn-lg ${myVote === 'correct' ? 'btn-emerald' : 'btn-surface'}`}
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: 'intro_song',
                      op: 'JUDGE',
                      payload: { verdict: 'correct' },
                    })
                  }
                >
                  ✅ 答啱 (+3)
                </button>
                <button
                  className={`btn btn-lg ${myVote === 'wrong' ? 'btn-crimson' : 'btn-surface'}`}
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: 'intro_song',
                      op: 'JUDGE',
                      payload: { verdict: 'wrong' },
                    })
                  }
                >
                  ❌ 答錯 (罰飲)
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {game.status === 'REVEALED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 14 }}>
            <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.1rem' }}>
              🎵 《{game.trackTitle}》— {game.artist}
            </strong>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>{game.lastOutcome}</div>
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'intro_song', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一首 3 秒前奏
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 2. PLAYER DRAW FRIENDS ==================== */

export function PlayerDrawFriendsControls({ state, game, playerId, sendAction }: PlayerGameProps<DrawFriendsGameState>) {
  const isDrawer = game.drawerId === playerId;
  const drawer = game.drawerId ? state.players[game.drawerId] : null;
  const [brushColor, setBrushColor] = useState(DRAW_COLORS[0]);
  const [brushWidth, setBrushWidth] = useState(4);
  const [guessText, setGuessText] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const currentPtsRef = useRef<number[]>([]);
  const lastFlushRef = useRef<number>(0);

  // Redraw canvas for drawer whenever strokes update
  useEffect(() => {
    if (!isDrawer || game.status !== 'DRAWING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 220;
    if (canvas.width !== w * 2 || canvas.height !== h * 2) {
      canvas.width = w * 2;
      canvas.height = h * 2;
    }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#0c111b';
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const s of game.strokes) {
      if (s.pts.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.pts[0], s.pts[1]);
      if (s.pts.length === 2) {
        ctx.lineTo(s.pts[0] + 0.4, s.pts[1] + 0.4);
      } else {
        for (let i = 2; i < s.pts.length; i += 2) {
          ctx.lineTo(s.pts[i], s.pts[i + 1]);
        }
      }
      ctx.stroke();
    }
  }, [isDrawer, game.status, game.strokes]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(320, Math.round(((e.clientX - rect.left) / rect.width) * 320)));
    const y = Math.max(0, Math.min(220, Math.round(((e.clientY - rect.top) / rect.height) * 220)));
    return [x, y];
  };

  const flushStroke = (pts: number[]) => {
    if (pts.length < 2) return;
    void sendAction({
      type: 'GAME_ACTION',
      gameId: 'draw_friends',
      op: 'ADD_STROKE',
      payload: { color: brushColor, width: brushWidth, pts },
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = getLocalPoint(e);
    isDrawingRef.current = true;
    currentPtsRef.current = [x, y];
    lastFlushRef.current = Date.now();

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.4, y + 0.4);
      ctx.stroke();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const [x, y] = getLocalPoint(e);
    const pts = currentPtsRef.current;
    const lastX = pts[pts.length - 2];
    const lastY = pts[pts.length - 1];
    const dist = Math.hypot(x - lastX, y - lastY);
    if (dist < 4) return;

    pts.push(x, y);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    const now = Date.now();
    if (now - lastFlushRef.current >= 420 && pts.length >= 6) {
      flushStroke([...pts]);
      currentPtsRef.current = [x, y];
      lastFlushRef.current = now;
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (currentPtsRef.current.length >= 2) {
      flushStroke([...currentPtsRef.current]);
    }
    currentPtsRef.current = [];
  };

  const otherPlayers = Object.values(state.players).filter((p) => p.id !== game.drawerId);

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🎨 猜猜畫畫・第 {game.round} 局</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      {game.status === 'PICK_PROMPT' && (
        isDrawer ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
              🖌️ 今局到你做畫師！請秘密 3 選 1 題目：
            </div>
            {game.promptOptions.map((opt, idx) => (
              <button
                key={idx}
                className="btn btn-gold btn-lg btn-block"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'draw_friends',
                    op: 'PICK_PROMPT',
                    payload: { index: idx },
                  })
                }
              >
                <span>{idx + 1}. {opt.text}</span>
                <span style={{ fontSize: '0.78rem', opacity: 0.85 }}>{opt.categoryLabel}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="surface-inset" style={{ padding: 18, textAlign: 'center' }}>
            等待靈魂畫師 <strong>{drawer?.avatar} {drawer?.name}</strong> 揀題目…
          </div>
        )
      )}

      {game.status === 'DRAWING' && isDrawer && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="surface-inset" style={{ padding: '8px 12px', textAlign: 'center', borderColor: 'var(--accent-gold)' }}>
            你的秘密題目：<strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.15rem' }}>{game.secretPrompt}</strong>
          </div>

          <canvas
            ref={canvasRef}
            className="draw-canvas-pad"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {DRAW_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBrushColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: c,
                    border: brushColor === c ? '3px solid #fff' : '1px solid rgba(255,255,255,0.25)',
                    transform: brushColor === c ? 'scale(1.15)' : 'scale(1)',
                    cursor: 'pointer',
                  }}
                  aria-label={`顏色 ${c}`}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[3, 6, 11].map((w) => (
                <button
                  key={w}
                  className={`cat-pill ${brushWidth === w ? 'active' : ''}`}
                  onClick={() => setBrushWidth(w)}
                >
                  {w === 3 ? '細' : w === 6 ? '中' : '粗'}
                </button>
              ))}
              <button
                className="btn btn-surface btn-sm"
                onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'UNDO_STROKE' })}
              >
                ↩️
              </button>
              <button
                className="btn btn-crimson btn-sm"
                onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'CLEAR_CANVAS' })}
              >
                🗑️
              </button>
            </div>
          </div>

          {otherPlayers.length > 0 && (
            <div className="surface-inset" style={{ padding: 10 }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                有人現場口頭估啱咗？直接點名判勝：
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {otherPlayers.map((p) => (
                  <button
                    key={p.id}
                    className="btn btn-emerald btn-sm"
                    onClick={() =>
                      void sendAction({
                        type: 'GAME_ACTION',
                        gameId: 'draw_friends',
                        op: 'AWARD_PLAYER',
                        payload: { winnerId: p.id },
                      })
                    }
                  >
                    ✅ {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {game.status === 'DRAWING' && !isDrawer && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <DrawCanvasBoard strokes={game.strokes} height={220} />
          <div style={{ fontSize: '0.84rem', color: 'var(--accent-gold)', textAlign: 'center' }}>
            💡 {game.promptHint}
          </div>

          <form
            style={{ display: 'flex', gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!guessText.trim()) return;
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'draw_friends',
                op: 'SUBMIT_GUESS',
                payload: { text: guessText.trim() },
              });
              setGuessText('');
            }}
          >
            <input
              className="text-input"
              placeholder="輸入你估嘅答案（地點／物件／Meme）…"
              value={guessText}
              onChange={(e) => setGuessText(e.target.value)}
            />
            <button type="submit" className="btn btn-gold">
              搶估
            </button>
          </form>
        </div>
      )}

      {game.status === 'ROUND_END' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 14 }}>
            謎底：<strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.15rem' }}>{game.secretPrompt}</strong>
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'draw_friends', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一位畫師
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 3. PLAYER MEMORY POKER ==================== */

export function PlayerMemoryPokerControls({ game, playerId, sendAction }: PlayerGameProps<DpMemoryPokerGameState>) {
  const [selected, setSelected] = useState<number[]>([]);
  const myLocked = game.picks[playerId];
  const myWins = game.roundWins[playerId] ?? 0;

  useEffect(() => {
    setSelected([]);
  }, [game.round, game.phase]);

  const toggleSlot = (idx: number) => {
    if (game.phase !== 'PICKING' || myLocked) return;
    setSelected((prev) => {
      if (prev.includes(idx)) return prev.filter((x) => x !== idx);
      if (prev.length >= 2) return [prev[1], idx];
      return [...prev, idx];
    });
  };

  const showFaces = game.phase === 'MEMORIZE' || game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER';

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🧠 記憶撲克・第 {game.round} 局（勝 {myWins}/{game.targetWins}）</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      {game.phase !== 'MEMORIZE' && (
        <div className="surface-inset" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--accent-gold-strong)', fontWeight: 800 }}>
            ✨ 3 張公共牌（配你揀嘅 2 張湊最強 5 張牌型）
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {game.communityCards.map((c, idx) => (
              <PlayingCard key={idx} card={c} small />
            ))}
          </div>
        </div>
      )}

      {game.phase === 'MEMORIZE' && (
        <div style={{ textAlign: 'center', fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
          👀 死背下面 16 張牌位置同花色！夠鐘即蓋牌！
        </div>
      )}

      {game.phase === 'PICKING' && (
        <div style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {myLocked
            ? `✅ 你已鎖定 ${GRID_LABELS[myLocked[0]]} ＋ ${GRID_LABELS[myLocked[1]]}，等待開牌…`
            : `憑記憶點選 2 張蓋住嘅牌（已揀 ${selected.length}/2）`}
        </div>
      )}

      <div className="memory-grid-4x4 memory-grid-4x4--mobile">
        {game.gridCards.map((card, idx) => {
          const selOrder = selected.indexOf(idx);
          const lockedOrder = myLocked ? myLocked.indexOf(idx) : -1;
          const isPicked = selOrder >= 0 || lockedOrder >= 0;
          return (
            <button
              key={idx}
              type="button"
              disabled={game.phase !== 'PICKING' || Boolean(myLocked)}
              onClick={() => toggleSlot(idx)}
              className={`memory-grid-cell memory-grid-cell--btn ${isPicked ? 'memory-grid-cell--selected' : ''}`}
            >
              <span className="memory-coord-badge">
                {GRID_LABELS[idx]}
                {isPicked ? ` ★` : ''}
              </span>
              {showFaces ? (
                <div className={`memory-mini-card memory-mini-card--sm ${card.color === 'red' ? 'memory-mini-card--red' : ''}`}>
                  <span className="memory-mini-rank">{card.rank}</span>
                  <span className="memory-mini-suit">{card.suit}</span>
                </div>
              ) : (
                <div className="memory-card-back memory-card-back--sm">
                  <span>{isPicked ? '✓' : GRID_LABELS[idx]}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {game.phase === 'PICKING' && !myLocked && (
        <button
          className="btn btn-gold btn-lg btn-block"
          disabled={selected.length !== 2}
          onClick={() =>
            void sendAction({
              type: 'GAME_ACTION',
              gameId: 'dp_memory_poker',
              op: 'SUBMIT_PICKS',
              payload: { first: selected[0], second: selected[1] },
            })
          }
        >
          🔒 鎖定呢 2 張暗牌（{selected.map((i) => GRID_LABELS[i]).join(' + ') || '未揀齊'}）
        </button>
      )}

      {(game.phase === 'SHOWDOWN' || game.phase === 'MATCH_OVER') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {game.lastRoundHeadline && (
            <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: 'var(--accent-gold-strong)', textAlign: 'center' }}>
              {game.lastRoundHeadline}
            </div>
          )}
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'dp_memory_poker', op: 'NEXT_ROUND' })}
          >
            {game.phase === 'MATCH_OVER' ? '🔄 開新一場五局三勝' : '➡️ 發下一副牌'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 4. PLAYER PROP TEAM-BUILDING CONTROLS ==================== */

export function PlayerPropTeamControls({ state, game, playerId, sendAction }: PlayerGameProps<PropTeamGameState>) {
  const cfg = PROP_TEAM_CONFIGS[game.gameId];
  const players = Object.values(state.players);
  const myVote = game.votes[playerId];
  const myTeamId = state.players[playerId]?.teamId ?? state.teams[0]?.id ?? '';

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>{cfg.emoji} {cfg.title}</strong>
        <CountdownBadge deadline={game.timerDeadline} />
      </div>

      <div className="surface-inset" style={{ padding: 10, fontSize: '0.84rem', color: 'var(--accent-gold)' }}>
        🧰 道具：{cfg.propsText}
      </div>

      {game.phase === 'SETTLED' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="surface-inset" style={{ padding: 14, fontWeight: 800, color: 'var(--accent-gold-strong)' }}>
            {game.settlementSummary}
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: game.gameId, op: 'RESET_MATCH' })}
          >
            🔄 再打一局
          </button>
        </div>
      ) : (
        <>
          {cfg.archetype === 'relay_stopwatch' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {game.phase === 'RUNNING' ? (
                <>
                  <button
                    className="btn btn-emerald btn-lg btn-block"
                    onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: game.gameId, op: 'STOP_TIMER' })}
                  >
                    🏁 完成！立即停錶
                  </button>
                  <button
                    className="btn btn-crimson btn-block"
                    onClick={() =>
                      void sendAction({
                        type: 'GAME_ACTION',
                        gameId: game.gameId,
                        op: 'LOG_FOUL',
                        payload: { targetPlayerId: playerId },
                      })
                    }
                  >
                    💥 我犯規（{cfg.foulLabel}・記飲 1 杯）
                  </button>
                </>
              ) : (
                <button
                  className="btn btn-gold btn-lg btn-block"
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: game.gameId,
                      op: 'START_TIMER',
                      payload: { teamId: game.activeTeamId || myTeamId },
                    })
                  }
                >
                  ▶️ 開始計時！
                </button>
              )}
            </div>
          )}

          {cfg.archetype === 'tower_blow' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {game.phase === 'READY' && (
                <button
                  className="btn btn-gold btn-lg btn-block"
                  onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: game.gameId, op: 'START_TIMER' })}
                >
                  ▶️ 開始 3 分鐘起樓！
                </button>
              )}
              {game.phase === 'RUNNING' && (
                <button
                  className="btn btn-crimson btn-block"
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: game.gameId,
                      op: 'LOG_FOUL',
                      payload: { targetPlayerId: playerId },
                    })
                  }
                >
                  💥 我手震整冧樓（自罰飲 1 杯）
                </button>
              )}
              {game.phase === 'SCORING' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontWeight: 800, textAlign: 'center' }}>🗳️ 投選最高最穩陣啤牌大樓：</div>
                  {state.teams.map((t) => (
                    <button
                      key={t.id}
                      className={`btn btn-block ${myVote === t.id ? 'btn-emerald' : 'btn-surface'}`}
                      onClick={() =>
                        void sendAction({
                          type: 'GAME_ACTION',
                          gameId: game.gameId,
                          op: 'VOTE_TEAM',
                          payload: { teamId: t.id },
                        })
                      }
                    >
                      {t.emoji} {t.name} ({Object.values(game.votes).filter((v) => v === t.id).length} 票)
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {cfg.archetype === 'spoons_rounds' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 800, textAlign: 'center', color: 'var(--accent-gold-strong)' }}>
                🥄 第 {game.round} / {game.maxRounds} 局
              </div>
              {game.phase === 'READY' ? (
                <button
                  className="btn btn-gold btn-lg btn-block"
                  onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: game.gameId, op: 'START_TIMER' })}
                >
                  🔥 開第 {game.round} 局傳牌！
                </button>
              ) : (
                <>
                  <div style={{ fontSize: '0.88rem', textAlign: 'center' }}>邊個今局搶唔到膠杯？</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {players.map((p) => (
                      <button
                        key={p.id}
                        className="btn btn-crimson btn-sm"
                        onClick={() =>
                          void sendAction({
                            type: 'GAME_ACTION',
                            gameId: game.gameId,
                            op: 'RECORD_SPOONS_MISS',
                            payload: { loserId: p.id },
                          })
                        }
                      >
                        🍻 {p.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {cfg.archetype === 'poker_diplomacy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {game.phase === 'READY' && (
                <button
                  className="btn btn-gold btn-lg btn-block"
                  onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: game.gameId, op: 'START_TIMER' })}
                >
                  ▶️ 開始 3 分鐘談判換牌！
                </button>
              )}
              {game.phase === 'SCORING' && myTeamId && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontWeight: 800 }}>
                    🃏 幫你嗰隊登記湊出嘅 Poker 牌型（現有 {game.teamPoints[myTeamId] ?? 0} 分）：
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {POKER_TEAM_HAND_SCORES.map((h) => (
                      <button
                        key={h.label}
                        className="btn btn-surface btn-sm"
                        onClick={() =>
                          void sendAction({
                            type: 'GAME_ACTION',
                            gameId: game.gameId,
                            op: 'ADD_POKER_HAND',
                            payload: { teamId: myTeamId, label: h.label, pts: h.pts },
                          })
                        }
                      >
                        +{h.label.split(' ')[0]} ({h.pts})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ==================== 5. PLAYER COLOR SNAP PHOTO CONTROLS ==================== */

export function PlayerColorSnapControls({ game, playerId, sendAction }: PlayerGameProps<ColorSnapGameState>) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const mySub = game.submissions[playerId];
  const isBest = game.bestPlayerId === playerId;
  const isWorst = game.worstPlayerId === playerId && !isBest;

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setAnalyzing(true);
    try {
      const analyzed = await analyzePhotoForColor(file, game.targetColorRgb);
      await sendAction({
        type: 'GAME_ACTION',
        gameId: 'color_snap',
        op: 'SUBMIT_PHOTO',
        payload: {
          imageDataUrl: analyzed.imageDataUrl,
          matchScore: analyzed.matchScore,
          coveragePct: analyzed.coveragePct,
          detectedHex: analyzed.detectedHex,
          detectedColorName: analyzed.detectedColorName,
        },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '相片分析失敗，請再影多次！');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>📸 限時搵色影相・第 {game.round} 局</strong>
        <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
      </div>

      {/* Target color card */}
      <div
        className="color-snap-banner"
        style={{
          padding: '14px 16px',
          background: `linear-gradient(125deg, ${game.targetColorHex}38 0%, rgba(13,18,30,0.92) 70%)`,
          borderColor: `${game.targetColorHex}88`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="color-snap-swatch color-snap-swatch--sm" style={{ background: game.targetColorHex }}>
            <span>{game.targetColorEmoji}</span>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>目標顏色</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>{game.targetColorName}</div>
          </div>
        </div>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={(e) => void handleFilePicked(e)}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => void handleFilePicked(e)}
      />

      {game.phase === 'HUNTING' && (
        <>
          {mySub && (
            <div className="surface-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <img
                src={mySub.imageDataUrl}
                alt="你嘅相片"
                style={{ width: '100%', maxWidth: 260, borderRadius: 10, aspectRatio: '4 / 3', objectFit: 'cover' }}
              />
              <div style={{ color: 'var(--accent-emerald)', fontWeight: 800, fontSize: '0.92rem' }}>
                ✅ 已成功交相！等待大電視公開評審（未夠鐘前可重影）
              </div>
            </div>
          )}

          {errorMsg && (
            <div style={{ color: '#fca5a5', fontSize: '0.86rem', textAlign: 'center' }}>{errorMsg}</div>
          )}

          <button
            type="button"
            disabled={analyzing}
            className="btn btn-gold btn-lg btn-block"
            style={{ minHeight: 74, fontSize: '1.08rem' }}
            onClick={() => cameraInputRef.current?.click()}
          >
            {analyzing
              ? '🎨 AI 分析顏色準確度中…'
              : mySub
                ? `📸 重影「${game.targetColorName}」`
                : `📸 開相機即影「${game.targetColorName}」！`}
          </button>

          <button
            type="button"
            disabled={analyzing}
            className="btn btn-surface btn-sm btn-block"
            onClick={() => galleryInputRef.current?.click()}
          >
            🖼️ 從手機相簿揀相上載
          </button>
        </>
      )}

      {game.phase === 'JUDGED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {game.verdictHeadline && (
            <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: 'var(--accent-gold-strong)', fontSize: '0.94rem' }}>
              {game.verdictHeadline}
            </div>
          )}

          {mySub ? (
            <div
              className={`color-snap-photo-card ${
                isBest ? 'color-snap-photo-card--best' : isWorst ? 'color-snap-photo-card--worst' : ''
              }`}
            >
              <img className="color-snap-photo-img" src={mySub.imageDataUrl} alt="我嘅提交" />
              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>你嘅評分</strong>
                  <span className="status-chip">{mySub.matchScore} 分（覆蓋 {mySub.coveragePct}%）</span>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <span className="color-snap-mini-dot" style={{ background: mySub.detectedHex }} />
                  系統睇落似：<strong>{mySub.detectedColorName}</strong>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{mySub.roast}</div>
              </div>
            </div>
          ) : (
            <div className="surface-inset" style={{ padding: 14, textAlign: 'center', color: '#fca5a5', fontWeight: 800 }}>
              💀 你今局超時交白卷（0 分）！乖乖罰飲 1 杯！
            </div>
          )}

          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'color_snap', op: 'NEXT_ROUND' })}
          >
            ➡️ 抽下一種顏色
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 6. PLAYER CARD PARTY CONTROLS ==================== */

const PLAYER_CARD_SUITS: CardSuitKey[] = ['♠', '♥', '♣', '♦'];
const PLAYER_SLAP_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PLAYER_PYRAMID_TIERS: { tier: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { tier: 1, label: '1層·1啖' },
  { tier: 2, label: '2層·2啖' },
  { tier: 3, label: '3層·3啖' },
  { tier: 4, label: '4層·半杯' },
  { tier: 5, label: '5層·1杯' },
];

export function PlayerCardPartyControls({ state, game, playerId, sendAction }: PlayerGameProps<CardPartyGameState>) {
  const cfg = CARD_PARTY_CONFIGS[game.gameId];
  const players = Object.values(state.players);
  const [horseSuit, setHorseSuit] = useState<CardSuitKey>('♠');
  const [horseCups, setHorseCups] = useState<number>(2);

  const myHorseBet = game.horseBets[playerId];
  const iAmDead = game.deadPlayerIds.includes(playerId);
  const myKillerVote = game.killerVotes[playerId];

  return (
    <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>{cfg.emoji} {cfg.title}</strong>
        <span className="status-chip">🃏 啤牌局</span>
      </div>

      <div className="surface-inset" style={{ padding: 10, fontSize: '0.84rem', color: 'var(--accent-gold)' }}>
        🧰 {cfg.propsText}
      </div>

      {game.summaryText && game.phase === 'SETTLED' && (
        <div className="surface-inset" style={{ padding: 12, fontWeight: 800, color: 'var(--accent-gold-strong)', textAlign: 'center' }}>
          {game.summaryText}
        </div>
      )}

      {/* 1. CARD HORSE */}
      {game.gameId === 'card_horse' && (
        game.phase === 'BETTING' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800 }}>🏇 揀你要押嘅花色 A：</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              {PLAYER_CARD_SUITS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`btn ${horseSuit === s ? 'btn-gold' : 'btn-surface'}`}
                  style={{ fontSize: '1.15rem', color: horseSuit === s ? undefined : s === '♥' || s === '♦' ? '#f87171' : undefined }}
                  onClick={() => setHorseSuit(s)}
                >
                  A{s}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.88rem' }}>下注酒票（啖）：</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {[1, 2, 3, 4, 5].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`cat-pill ${horseCups === c ? 'active' : ''}`}
                    onClick={() => setHorseCups(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="btn btn-gold btn-lg btn-block"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'card_horse',
                  op: 'PLACE_HORSE_BET',
                  payload: { suit: horseSuit, cups: horseCups },
                })
              }
            >
              🎟️ {myHorseBet ? `改押 A${horseSuit}（${horseCups} 啖）` : `鎖定落注 A${horseSuit}（${horseCups} 啖）`}
            </button>
            {myHorseBet && (
              <div style={{ textAlign: 'center', fontSize: '0.86rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                ✅ 你已買 A{myHorseBet.suit}（{myHorseBet.cups} 啖）
              </div>
            )}
            <button
              className="btn btn-cobalt btn-block"
              onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_horse', op: 'START_RACE' })}
            >
              🏁 齊人開跑！
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {PLAYER_CARD_SUITS.map((s) => (
                <div
                  key={s}
                  className="surface-inset"
                  style={{
                    padding: 10,
                    textAlign: 'center',
                    borderColor: myHorseBet?.suit === s ? 'var(--accent-gold)' : undefined,
                  }}
                >
                  <div style={{ fontWeight: 900, color: s === '♥' || s === '♦' ? '#f87171' : '#f8fafc' }}>
                    A{s} {myHorseBet?.suit === s ? '⭐' : ''}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    第 {game.horsePositions[s]} / 6 格
                  </div>
                </div>
              ))}
            </div>
            {game.phase === 'ACTIVE' ? (
              <button
                className="btn btn-gold btn-lg btn-block"
                onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_horse', op: 'FLIP_HORSE_CARD' })}
              >
                🎲 翻下一張牌！
              </button>
            ) : (
              <button
                className="btn btn-gold btn-block"
                onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_horse', op: 'NEXT_ROUND' })}
              >
                🔄 再跑下一場
              </button>
            )}
          </div>
        )
      )}

      {/* 2. CARD SLAP */}
      {game.gameId === 'card_slap' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }}>
          <div className="card-party-rank-badge" style={{ width: 92, height: 92, fontSize: '2.6rem' }}>
            {PLAYER_SLAP_RANKS[game.slapCountIdx]}
          </div>
          <button
            className="btn btn-gold btn-lg btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'card_slap', op: 'SLAP_NEXT_COUNT' })}
          >
            ➡️ 數下一個字（{PLAYER_SLAP_RANKS[(game.slapCountIdx + 1) % 13]}）
          </button>
          <button
            className="btn btn-crimson btn-block"
            onClick={() =>
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'card_slap',
                op: 'LOG_CARD_DRINK',
                payload: { targetId: playerId, cups: 1, reason: '心臟病最慢／詐糊' },
              })
            }
          >
            💥 我最慢／詐糊（自罰 1 杯）
          </button>
        </div>
      )}

      {/* 3. CARD PYRAMID */}
      {game.gameId === 'card_pyramid' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {PLAYER_PYRAMID_TIERS.map((t) => (
              <button
                key={t.tier}
                className={`cat-pill ${game.pyramidTier === t.tier ? 'active' : ''}`}
                onClick={() =>
                  void sendAction({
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
          <button
            className="btn btn-surface btn-lg btn-block"
            onClick={() =>
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'card_pyramid',
                op: 'LOG_CARD_DRINK',
                payload: { targetId: playerId, cups: 1, reason: `金字塔第 ${game.pyramidTier} 層被派酒` },
              })
            }
          >
            🍻 我被派酒（記飲 1 杯）
          </button>
          <button
            className="btn btn-crimson btn-block"
            onClick={() =>
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'card_pyramid',
                op: 'LOG_CARD_DRINK',
                payload: { targetId: playerId, cups: 2, reason: '金字塔吹水被捉雙倍罰飲' },
              })
            }
          >
            💥 我吹水被捉包（雙倍飲 2 杯）
          </button>
        </div>
      )}

      {/* 4. CARD LIAR */}
      {game.gameId === 'card_liar' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            className="btn btn-crimson btn-lg btn-block"
            onClick={() =>
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'card_liar',
                op: 'LOG_CARD_DRINK',
                payload: { targetId: playerId, cups: 1, reason: '大話啤牌食晒成疊牌' },
              })
            }
          >
            💥 我食晒成疊牌（罰飲 1 杯）
          </button>
          <button
            className="btn btn-emerald btn-lg btn-block"
            onClick={() =>
              void sendAction({
                type: 'GAME_ACTION',
                gameId: 'card_liar',
                op: 'AWARD_CARD_WINNER',
                payload: { winnerId: playerId },
              })
            }
          >
            🏆 我清晒手牌贏咗！（+6 籌碼）
          </button>
        </div>
      )}

      {/* 5. CARD KILLER */}
      {game.gameId === 'card_killer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {iAmDead ? (
            <div className="surface-inset" style={{ padding: 14, textAlign: 'center', color: '#fca5a5', fontWeight: 800 }}>
              💀 你已經中咗眨眼倒地出局！千祈唔好劇透邊個係殺手！
            </div>
          ) : (
            <button
              className="btn btn-crimson btn-lg btn-block"
              style={{ minHeight: 68 }}
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'card_killer',
                  op: 'REPORT_WINK_DEATH',
                  payload: { victimId: playerId },
                })
              }
            >
              💀 我中咗殺手眨眼死咗！（飲 1 啖）
            </button>
          )}

          <div className="surface-inset" style={{ padding: 10 }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 8 }}>
              🕵️ 匿名投票：你懷疑邊個係眨眼殺手？
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {players.map((p) => (
                <button
                  key={p.id}
                  className={`btn btn-sm ${myKillerVote === p.id ? 'btn-gold' : 'btn-surface'}`}
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: 'card_killer',
                      op: 'VOTE_KILLER',
                      payload: { suspectId: p.id },
                    })
                  }
                >
                  {p.avatar} {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

