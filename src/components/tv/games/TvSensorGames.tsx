import { HOLE_WALL_SHAPES, type HoleWallShapeDef } from '../../../data/gameContent';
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

interface TvGameProps<T> {
  state: RoomState;
  game: T;
  dispatch: (action: PlayerAction) => void;
}

/* ==================== SHARED FOAM-WALL CUTOUT SVG ==================== */

export function HoleWallSvgFrame({
  shape,
  translucent = false,
  className = '',
}: {
  shape: HoleWallShapeDef;
  translucent?: boolean;
  className?: string;
}) {
  const outerAndHole = `M 0 0 H 320 V 240 H 0 Z ${shape.holePathD}`;
  return (
    <svg
      viewBox="0 0 320 240"
      className={`hole-wall-svg ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={`foamGrid-${shape.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        </pattern>
      </defs>
      {/* Solid or translucent foam wall with cutout hole */}
      <path
        d={outerAndHole}
        fillRule="evenodd"
        fill={translucent ? 'rgba(12, 92, 128, 0.54)' : '#0f5c7e'}
      />
      <path d={outerAndHole} fillRule="evenodd" fill={`url(#foamGrid-${shape.id})`} />
      {/* Glowing rim around the cutout */}
      <path
        d={shape.holePathD}
        fill={translucent ? 'none' : 'rgba(6, 10, 20, 0.72)'}
        stroke="#38bdf8"
        strokeWidth="3.2"
      />
      {/* Helper anchor dots so players understand where limbs should reach */}
      {shape.targetAnchors.map((pt, idx) => (
        <circle
          key={idx}
          cx={pt.x * 320}
          cy={pt.y * 240}
          r={translucent ? 4 : 5}
          fill="rgba(232, 184, 90, 0.82)"
        />
      ))}
    </svg>
  );
}

/* ==================== 1. HOLE IN THE WALL (獎門人穿牆 Pose) ==================== */

export function TvHoleWallStage({ state, game, dispatch }: TvGameProps<HoleWallGameState>) {
  const shape = HOLE_WALL_SHAPES.find((w) => w.id === game.wallId) ?? HOLE_WALL_SHAPES[0];
  const poserNames = game.poserIds.map((id) => {
    const p = state.players[id];
    return p ? `${p.avatar} ${p.name}` : '隊員';
  });
  const photographer = game.photographerId ? state.players[game.photographerId] : null;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🧱 獎門人穿牆 Pose・第 {game.round} 關
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, alignItems: 'center' }}>
            {([
              { id: 'solo', label: '🧍 單人穿牆' },
              { id: 'duo', label: '👯 雙人合體' },
            ] as const).map((m) => (
              <button
                key={m.id}
                className={`cat-pill ${game.mode === m.id ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'SET_MODE', payload: { mode: m.id } })
                }
              >
                {m.label}
              </button>
            ))}
            {([20, 30, 45] as const).map((sec) => (
              <button
                key={sec}
                className={`cat-pill ${game.durationSec === sec ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'SET_DURATION', payload: { sec } })
                }
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="推牆倒數 " />
          {game.phase === 'POSE' && (
            <button
              className="btn btn-surface btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'SHUFFLE_CAST' })}
            >
              🔀 換上場隊員
            </button>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一塊牆
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {game.phase === 'POSE' ? (
        <div className="game-stage-columns">
          <div className="surface-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '1.25rem', color: 'var(--accent-gold-strong)' }}>
                {game.wallEmoji} {game.wallTitle}
              </strong>
              <span className="status-chip">
                {'⭐'.repeat(game.difficulty)} {game.mode === 'duo' ? '雙人合體' : '單人關卡'}
              </span>
            </div>
            <div className="hole-wall-stage-box">
              <HoleWallSvgFrame shape={shape} />
            </div>
            <div style={{ textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
              💡 姿勢攻略：{game.wallHint}
            </div>
          </div>

          <div className="surface-inset" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'center' }}>
            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(232,184,90,0.12)', border: '1px solid rgba(232,184,90,0.35)' }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>🎭 今關擺 Pose 主角</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: 4 }}>
                {poserNames.length > 0 ? poserNames.join(' ＋ ') : '現場任意派員上場！'}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.35)' }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>📸 指定攝影師（全場任何手機都可影）</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 900, marginTop: 4 }}>
                {photographer ? `${photographer.avatar} ${photographer.name}` : '用手機開 AR 洞口鏡頭影相！'}
              </div>
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              📱 攝影師喺手機開<strong>實時 AR 透明洞口鏡頭</strong>，對準主角並一邊指揮微調手腳，擺好即㩒快門！AI 人體骨架會即刻出紅圈檢查邊隻手腳撞牆！
            </div>
          </div>
        </div>
      ) : (
        <div className="surface-inset" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {game.result && (
            <>
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 14,
                  background: game.result.passed ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                  border: `2px solid ${game.result.passed ? 'rgba(16,185,129,0.55)' : 'rgba(239,68,68,0.55)'}`,
                  fontSize: '1.2rem',
                  fontWeight: 900,
                  textAlign: 'center',
                }}
              >
                {game.result.passed ? '✅ 穿牆過關！(+4 籌碼)' : '💦 撞牆落水！(罰飲 1 杯)'} — {game.result.score} 分
              </div>

              <div className="game-stage-columns">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {game.result.imageDataUrl ? (
                    <img
                      src={game.result.imageDataUrl}
                      alt="穿牆處刑疊圖"
                      style={{ width: '100%', borderRadius: 14, border: '2px solid var(--border-subtle)' }}
                    />
                  ) : (
                    <div className="hole-wall-stage-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' }}>
                      ⏱️💦 超時落水
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
                  <div style={{ fontSize: '1.08rem', fontWeight: 800, lineHeight: 1.5 }}>{game.result.roast}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="status-chip">貼合度：{game.result.insidePct}%</span>
                    <span className="status-chip">
                      {game.result.usedAi ? '🤖 AI 人體骨架偵測' : '📐 輪廓疊圖比對'}
                    </span>
                    <span className="status-chip">攝影師：{game.result.submittedBy}</span>
                  </div>
                  {game.result.hitParts.length > 0 && (
                    <div style={{ padding: 10, borderRadius: 10, background: 'rgba(239,68,68,0.14)', color: '#fca5a5', fontWeight: 700 }}>
                      ❌ 紅圈撞牆部位：{game.result.hitParts.join('、')}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    <button
                      className="btn btn-gold"
                      onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'hole_wall', op: 'NEXT_ROUND' })}
                    >
                      ➡️ 推下一塊牆出嚟！
                    </button>
                    <button
                      className="btn btn-surface btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'hole_wall',
                          op: 'OVERRIDE_VERDICT',
                          payload: { verdict: 'pass' },
                        })
                      }
                    >
                      ⚖️ 現場改判過關
                    </button>
                    <button
                      className="btn btn-surface btn-sm"
                      onClick={() =>
                        dispatch({
                          type: 'GAME_ACTION',
                          gameId: 'hole_wall',
                          op: 'OVERRIDE_VERDICT',
                          payload: { verdict: 'fail' },
                        })
                      }
                    >
                      💦 改判落水
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== 2. FACE MIMIC (表情包影帝大賽) ==================== */

export function TvFaceMimicStage({ state, game, dispatch }: TvGameProps<FaceMimicGameState>) {
  const players = Object.values(state.players);
  const subs = Object.values(game.submissions);

  const bestCount: Record<string, number> = {};
  const worstCount: Record<string, number> = {};
  Object.values(game.bestVotes).forEach((id) => {
    bestCount[id] = (bestCount[id] ?? 0) + 1;
  });
  Object.values(game.worstVotes).forEach((id) => {
    worstCount[id] = (worstCount[id] ?? 0) + 1;
  });

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            😜 表情包影帝大賽・第 {game.round} 局
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {([25, 40, 60] as const).map((sec) => (
              <button
                key={sec}
                className={`cat-pill ${game.durationSec === sec ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'SET_DURATION', payload: { sec } })
                }
              >
                自拍 {sec}s
              </button>
            ))}
            <span className="status-chip">已交戲：{subs.length} / {players.length} 人</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="剩餘 " />
          {game.phase === 'SHOOTING' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'FORCE_VOTING' })}
            >
              🖼️ 立即開畫廊投票
            </button>
          )}
          {game.phase === 'VOTING' && (
            <button
              className="btn btn-emerald btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'SETTLE_VOTES' })}
            >
              🏆 揭曉影帝＆罰飲
            </button>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一題
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 20, textAlign: 'center' }}>
        <div style={{ fontSize: '2.8rem' }}>{game.promptEmoji}</div>
        <div className="display-heading" style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.3rem)', marginTop: 4, color: 'var(--accent-gold-strong)' }}>
          《{game.promptTitle}》
        </div>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{game.promptDesc}</p>
      </div>

      {game.phase === 'SHOOTING' ? (
        <div className="surface-inset" style={{ padding: 18 }}>
          <div style={{ fontWeight: 800, marginBottom: 10 }}>📸 全員自拍交戲中（夠鐘一齊公開表情包！）</div>
          <div className="player-tile-grid">
            {players.map((p) => {
              const done = Boolean(game.submissions[p.id]);
              return (
                <div key={p.id} className={`player-tile ${done ? 'player-tile--ready' : ''}`}>
                  <span>{p.avatar} {p.name}</span>
                  <span className="status-chip">{done ? '✅ 已交戲' : '🤳 擺緊鬼臉…'}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="surface-inset" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {game.headline && (
            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(232,184,90,0.16)', fontWeight: 900, fontSize: '1.12rem', color: 'var(--accent-gold-strong)', textAlign: 'center' }}>
              {game.headline}
            </div>
          )}
          <div className="color-snap-gallery">
            {subs.map((sub) => {
              const p = state.players[sub.playerId];
              const isBest = game.phase === 'SETTLED' && sub.playerId === game.bestPlayerId;
              const isWorst = game.phase === 'SETTLED' && sub.playerId === game.worstPlayerId && !isBest;
              return (
                <div
                  key={sub.playerId}
                  className={`color-snap-photo-card ${
                    isBest ? 'color-snap-photo-card--best' : isWorst ? 'color-snap-photo-card--worst' : ''
                  }`}
                >
                  <img className="color-snap-photo-img" src={sub.imageDataUrl} alt={sub.playerName} />
                  <div style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{p?.avatar} {sub.playerName}</strong>
                    <div style={{ display: 'flex', gap: 6, fontSize: '0.82rem' }}>
                      <span className="status-chip">🏆 {bestCount[sub.playerId] ?? 0}</span>
                      <span className="status-chip">💀 {worstCount[sub.playerId] ?? 0}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {game.phase === 'SETTLED' && (
            <div style={{ textAlign: 'center' }}>
              <button
                className="btn btn-gold"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'face_mimic', op: 'NEXT_ROUND' })}
              >
                ➡️ 開下一題表情包！
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== 3. REVERSE VOICE (倒帶廣東話傳聲筒) ==================== */

export function TvReverseVoiceStage({ state, game, dispatch }: TvGameProps<ReverseVoiceGameState>) {
  const speaker = game.speakerId ? state.players[game.speakerId] : null;
  const mimicker = game.mimickerId ? state.players[game.mimickerId] : null;
  const yes = Object.values(game.votes).filter((v) => v === 'pass').length;
  const no = Object.values(game.votes).filter((v) => v === 'fail').length;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            ⏪ 倒帶廣東話傳聲筒・第 {game.round} 局
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            出題錄音：<strong>{speaker?.avatar} {speaker?.name ?? '玩家 A'}</strong> → 模仿外星文：
            <strong>{mimicker?.avatar} {mimicker?.name ?? '玩家 B'}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {game.phase === 'RECORD_ORIGINAL' && (
            <>
              <button
                className="btn btn-surface btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'SHUFFLE_PAIR' })}
              >
                🔀 換拍檔
              </button>
              <button
                className="btn btn-surface btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'NEXT_PROMPT' })}
              >
                🎲 換題目
              </button>
            </>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一局
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 26, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        {game.phase === 'RECORD_ORIGINAL' && (
          <>
            <div style={{ fontSize: '3rem' }}>🎙️🤫</div>
            <h3 style={{ fontSize: '1.45rem' }}>
              請 <strong>{speaker?.name ?? '玩家 A'}</strong> 喺手機秘密錄一句廣東話！
            </h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              （大電視暫時保密原句，等錄完即刻倒轉變外星文考 {mimicker?.name ?? '下家'}！）
            </p>
          </>
        )}

        {game.phase === 'RECORD_MIMIC' && (
          <>
            <div style={{ fontSize: '3rem' }}>👽⏪</div>
            <h3 style={{ fontSize: '1.4rem', color: 'var(--accent-gold-strong)' }}>
              外星文倒帶音已生成！請 {mimicker?.name ?? '玩家 B'} 細聽並照學錄音！
            </h3>
            {game.reversedAudioUrl && (
              <div style={{ width: '100%', maxWidth: 420 }}>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  🔊 倒帶外星文（大電視可無限重播）：
                </div>
                <audio controls src={game.reversedAudioUrl} style={{ width: '100%' }} />
              </div>
            )}
          </>
        )}

        {(game.phase === 'JUDGE' || game.phase === 'SETTLED') && (
          <>
            <div className="status-chip">{game.promptCategory}</div>
            <div className="display-heading" style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.5rem)', color: 'var(--accent-gold-strong)' }}>
              原句：「{game.promptText}」
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, width: '100%', maxWidth: 740 }}>
              {game.restoredAudioUrl && (
                <div className="surface-card" style={{ padding: 14 }}>
                  <div style={{ fontWeight: 800, color: 'var(--accent-emerald)', marginBottom: 8 }}>
                    ✨ {mimicker?.name ?? '下家'} 模仿後倒轉返正：
                  </div>
                  <audio controls src={game.restoredAudioUrl} style={{ width: '100%' }} />
                </div>
              )}
              {game.originalAudioUrl && (
                <div className="surface-card" style={{ padding: 14 }}>
                  <div style={{ fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 8 }}>
                    🎙️ {speaker?.name ?? '上家'} 原本錄音：
                  </div>
                  <audio controls src={game.originalAudioUrl} style={{ width: '100%' }} />
                </div>
              )}
            </div>

            {game.phase === 'JUDGE' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                <div style={{ fontWeight: 800 }}>
                  全場手機公投：✅ 聽得出神還原 ({yes}) vs 💀 變咗鬼話罰飲 ({no})
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-emerald"
                    onClick={() =>
                      dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'SETTLE_JUDGE', payload: { verdict: 'pass' } })
                    }
                  >
                    ✅ 直接判神還原 (+4 籌碼)
                  </button>
                  <button
                    className="btn btn-crimson"
                    onClick={() =>
                      dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'SETTLE_JUDGE', payload: { verdict: 'fail' } })
                    }
                  >
                    💀 變咗外星文 (罰飲 1 杯)
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                <div style={{ fontWeight: 900, fontSize: '1.15rem', color: 'var(--accent-gold-strong)' }}>
                  {game.outcomeText}
                </div>
                <button
                  className="btn btn-gold"
                  onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'reverse_voice', op: 'NEXT_ROUND' })}
                >
                  ➡️ 下一組拍檔挑機！
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ==================== 4. LONG NOTE (丹田拉長音大賽) ==================== */

export function TvLongNoteStage({ state, game, dispatch }: TvGameProps<LongNoteGameState>) {
  const players = Object.values(state.players);
  const ranked = Object.values(game.submissions).sort((a, b) => b.durationMs - a.durationMs);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🫁 丹田拉長音大賽・第 {game.round} 局
          </h2>
          <p style={{ color: 'var(--accent-gold-strong)', fontWeight: 800 }}>今局口號：{game.chantPrompt}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          {game.phase === 'RECORDING' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'long_note', op: 'FORCE_REVEAL' })}
            >
              📣 立即開獎
            </button>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'long_note', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一局
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'long_note', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {game.headline && (
        <div className="surface-inset" style={{ padding: 14, textAlign: 'center', fontWeight: 900, fontSize: '1.12rem', color: 'var(--accent-gold-strong)' }}>
          {game.headline}
        </div>
      )}

      <div className="surface-inset" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <strong>🏆 肺活量實時龍虎榜（已交：{ranked.length} / {players.length} 人）</strong>
        {ranked.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 28 }}>
            等待各位玩家喺手機對住咪高峰一口氣拉長音…
          </div>
        ) : (
          ranked.map((r, idx) => {
            const p = state.players[r.playerId];
            const isBest = game.phase === 'REVEALED' && idx === 0;
            const isWorst = game.phase === 'REVEALED' && idx === ranked.length - 1 && ranked.length >= 2;
            const pct = Math.min(100, Math.round((r.durationMs / Math.max(5000, ranked[0].durationMs)) * 100));
            return (
              <div
                key={r.playerId}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: isBest ? 'rgba(232,184,90,0.16)' : isWorst ? 'rgba(239,68,68,0.16)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${isBest ? 'var(--accent-gold)' : isWorst ? 'var(--accent-crimson)' : 'var(--border-subtle)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>
                    #{idx + 1} {p?.avatar} {r.playerName}
                    {isBest ? ' 👑 長氣王 (+4 籌碼)' : isWorst ? ' 💀 最短氣 (罰飲 1 杯)' : ''}
                  </strong>
                  <span className="mono" style={{ fontWeight: 900, fontSize: '1.1rem' }}>
                    {(r.durationMs / 1000).toFixed(2)} 秒
                  </span>
                </div>
                <div className="sensor-meter-track">
                  <div className="sensor-meter-fill" style={{ width: `${pct}%`, background: isWorst ? 'var(--accent-crimson)' : 'var(--accent-emerald)' }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ==================== 5. DECIBEL SNIPER (分貝神射手) ==================== */

export function TvDecibelSniperStage({ state, game, dispatch }: TvGameProps<DecibelSniperGameState>) {
  const players = Object.values(state.players);
  const ranked = Object.values(game.submissions).sort((a, b) => a.diffDb - b.diffDb);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🔊 分貝神射手・第 {game.round} 局
          </h2>
          <span className="status-chip">{game.vibe}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          {game.phase === 'SHOOTING' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'decibel_sniper', op: 'FORCE_REVEAL' })}
            >
              📣 立即開獎
            </button>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'decibel_sniper', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一題
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'decibel_sniper', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>今局精準目標分貝</div>
        <div className="blind-clock">{game.targetDb} dB</div>
        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>{game.phrase}</div>
        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          頭 0.8 秒睇到音量幫你校準，之後數值隱形！最接近 {game.targetDb} dB 贏 +4 籌碼！
        </div>
      </div>

      {game.phase === 'SHOOTING' ? (
        <div className="surface-inset" style={{ padding: 18 }}>
          <div style={{ fontWeight: 800, marginBottom: 10 }}>
            🎙️ 盲測收音進行中（已交：{ranked.length} / {players.length} 人）
          </div>
          <div className="player-tile-grid">
            {players.map((p) => {
              const done = Boolean(game.submissions[p.id]);
              return (
                <div key={p.id} className={`player-tile ${done ? 'player-tile--ready' : ''}`}>
                  <span>{p.avatar} {p.name}</span>
                  <span className="status-chip">{done ? '✅ 已鎖分貝' : '🎤 準備收音…'}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="surface-inset" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {game.headline && (
            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(232,184,90,0.16)', fontWeight: 900, color: 'var(--accent-gold-strong)', textAlign: 'center' }}>
              {game.headline}
            </div>
          )}
          {ranked.map((r, idx) => {
            const p = state.players[r.playerId];
            return (
              <div
                key={r.playerId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: 10,
                  background: idx === 0 ? 'rgba(232,184,90,0.18)' : idx === ranked.length - 1 && ranked.length >= 2 ? 'rgba(239,68,68,0.18)' : 'rgba(255,255,255,0.04)',
                }}
              >
                <strong>
                  #{idx + 1} {p?.avatar} {r.playerName}
                  {idx === 0 ? ' 🎯 神射手 (+4)' : idx === ranked.length - 1 && ranked.length >= 2 ? ' 💀 包尾飲 1 杯' : ''}
                </strong>
                <span className="mono">
                  {r.measuredDb} dB（誤差 {r.diffDb} dB）
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ==================== 6. DON'T LAUGH (忍笑特工) ==================== */

export function TvDontLaughStage({ state, game, dispatch }: TvGameProps<DontLaughGameState>) {
  const players = Object.values(state.players);
  const thresholdLabel = game.sensitivity === 'strict' ? '64 dB（極嚴格）' : game.sensitivity === 'chill' ? '80 dB（寬鬆）' : '72 dB（標準）';

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            🤫 忍笑特工（笑出聲警報）・第 {game.round} 局
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {([
              { id: 'strict', label: '🔥 嚴格 64dB' },
              { id: 'normal', label: '⚡ 標準 72dB' },
              { id: 'chill', label: '😌 寬鬆 80dB' },
            ] as const).map((s) => (
              <button
                key={s.id}
                className={`cat-pill ${game.sensitivity === s.id ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'SET_SENSITIVITY', payload: { sensitivity: s.id } })
                }
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} prefix="忍笑剩餘 " />
          {game.phase === 'READY' && (
            <button
              className="btn btn-emerald btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'START_MONITORING' })}
            >
              ▶️ 啟動笑聲雷達！
            </button>
          )}
          {game.phase === 'MONITORING' && (
            <>
              <button
                className="btn btn-cobalt btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'NEXT_GAG' })}
              >
                🃏 換下個爛 Gag／動作
              </button>
              <button
                className="btn btn-surface btn-sm"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'FORCE_SETTLE' })}
              >
                🏁 提早結算
              </button>
            </>
          )}
          {game.phase === 'SETTLED' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'NEXT_ROUND' })}
            >
              🔄 再開一局
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'dont_laugh', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {/* Gag Prompt Card */}
      <div className="surface-inset" style={{ padding: 22, textAlign: 'center', borderColor: 'rgba(232,184,90,0.4)' }}>
        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          🎭 現場挑釁指令（警報門檻：{thresholdLabel}）
        </div>
        <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: 8, color: 'var(--accent-gold-strong)', lineHeight: 1.45 }}>
          {game.currentGag}
        </div>
      </div>

      {game.headline && (
        <div className="surface-inset" style={{ padding: 14, textAlign: 'center', fontWeight: 900, fontSize: '1.1rem', color: 'var(--accent-gold-strong)' }}>
          {game.headline}
        </div>
      )}

      <div className="surface-inset" style={{ padding: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>📡 特工靜音雷達狀態</div>
        <div className="player-tile-grid">
          {players.map((p) => {
            const bust = game.busted[p.id];
            return (
              <div
                key={p.id}
                className={`player-tile ${bust ? '' : 'player-tile--ready'}`}
                style={{
                  borderColor: bust ? 'var(--accent-crimson)' : undefined,
                  background: bust ? 'rgba(239,68,68,0.16)' : undefined,
                }}
              >
                <span>{p.avatar} {p.name}</span>
                <span className="status-chip" style={{ color: bust ? '#fca5a5' : undefined }}>
                  {bust ? `🚨 爆笑出局 (${bust.peakDb} dB)` : game.phase === 'MONITORING' ? '🤫 死忍中…' : '🛡️ 待命'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==================== 7. STEADY HAND (手震拆彈專家) ==================== */

export function TvSteadyHandStage({ state, game, dispatch }: TvGameProps<SteadyHandGameState>) {
  const players = Object.values(state.players);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            💣 手震拆彈專家・第 {game.round} 關
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {([
              { id: 'strict', label: '🔥 地獄防震' },
              { id: 'normal', label: '⚡ 標準靈敏' },
              { id: 'chill', label: '😌 醉漢寬鬆' },
            ] as const).map((s) => (
              <button
                key={s.id}
                className={`cat-pill ${game.sensitivity === s.id ? 'active' : ''}`}
                onClick={() =>
                  dispatch({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'SET_SENSITIVITY', payload: { sensitivity: s.id } })
                }
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          {game.phase === 'READY' && (
            <button
              className="btn btn-emerald btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'START_MISSION' })}
            >
              ▶️ 全員開始拆彈！
            </button>
          )}
          {game.phase === 'ACTIVE' && (
            <button
              className="btn btn-cobalt btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'FORCE_SETTLE' })}
            >
              🏁 立即結算
            </button>
          )}
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一關
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'steady_hand', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: '3rem' }}>{game.missionEmoji}</div>
        <div className="display-heading" style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.3rem)', color: 'var(--accent-gold-strong)' }}>
          《{game.missionTitle}》（撐足 {game.durationSec} 秒）
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>{game.missionDesc}</p>
      </div>

      {game.headline && (
        <div className="surface-inset" style={{ padding: 14, textAlign: 'center', fontWeight: 900, fontSize: '1.12rem', color: 'var(--accent-gold-strong)' }}>
          {game.headline}
        </div>
      )}

      <div className="surface-inset" style={{ padding: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>💣 拆彈專家實時戰況</div>
        <div className="player-tile-grid">
          {players.map((p) => {
            const res = game.results[p.id];
            const exploded = res?.status === 'exploded';
            const survived = res?.status === 'survived';
            return (
              <div
                key={p.id}
                className={`player-tile ${survived ? 'player-tile--ready' : ''}`}
                style={{
                  borderColor: exploded ? 'var(--accent-crimson)' : undefined,
                  background: exploded ? 'rgba(239,68,68,0.16)' : undefined,
                }}
              >
                <span>{p.avatar} {p.name}</span>
                <span className="status-chip" style={{ color: exploded ? '#fca5a5' : undefined }}>
                  {exploded
                    ? `💥 爆彈飲 1 杯 (${(res.survivedMs / 1000).toFixed(1)}s)`
                    : survived
                      ? `✅ 成功拆彈 (震幅 ${res.peakShake}%)`
                      : game.phase === 'ACTIVE'
                        ? '😰 死頂拆彈中…'
                        : '🛡️ 擺緊姿勢'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
