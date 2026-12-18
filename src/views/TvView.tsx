import { useState } from 'react';
import { ConfettiOverlay } from '../components/shared/ConfettiOverlay';
import { CountdownBadge } from '../components/shared/CountdownBadge';
import { DanmakuLayer } from '../components/shared/DanmakuLayer';
import { McSubtitleBar } from '../components/shared/McSubtitleBar';
import { QrCodeCard } from '../components/shared/QrCodeCard';
import { TvActiveGameStage } from '../components/tv/games/TvActiveGameStage';
import { PARTY_TIMELINE_ITEMS } from '../data/gameContent';
import { CATEGORY_LABELS, GAMES_CATALOG, getGameById } from '../data/gamesCatalog';
import { useTvEngine } from '../hooks/useRoomConnection';
import { soundEngine } from '../lib/audio';
import type { GameCategory, RoomPlayMode } from '../types/game';

interface TvViewProps {
  roomCode: string;
  initialPartyTitle: string;
  initialTeamCount: 2 | 3 | 4;
  initialPlayMode?: RoomPlayMode;
  onBackHome: () => void;
}

export function TvView({
  roomCode,
  initialPartyTitle,
  initialTeamCount,
  initialPlayMode = 'vote',
  onBackHome,
}: TvViewProps) {
  const { state, status, onlineCount, transportMode, dispatchHostAction } = useTvEngine(
    roomCode,
    initialPartyTitle,
    initialTeamCount,
    initialPlayMode,
  );
  const isDirectMode = state.playMode === 'direct';

  const [voiceOn, setVoiceOn] = useState(true);
  const [audioUnlocked, setAudioUnlocked] = useState(() => soundEngine.isUnlocked());
  const [showQrModal, setShowQrModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [voteCategory, setVoteCategory] = useState<GameCategory | 'all'>('all');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const playerUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?room=${encodeURIComponent(state.roomCode)}&view=player`
      : `/?room=${state.roomCode}&view=player`;

  const playersList = Object.values(state.players).sort((a, b) => a.joinedAt - b.joinedAt);
  const maxChips = Math.max(0, ...state.teams.map((t) => t.chips));
  const introMeta = getGameById(state.selectedGameId);

  const handleUnlockAudio = () => {
    soundEngine.unlock();
    if (!audioUnlocked) setAudioUnlocked(true);
  };

  const toggleVoice = () => {
    if (!audioUnlocked) {
      soundEngine.testVoice(state.mcLine.text || '廣東話 AI 司儀已經開咪！');
      setAudioUnlocked(true);
      setVoiceOn(true);
      return;
    }
    const next = !voiceOn;
    setVoiceOn(next);
    soundEngine.setVoiceEnabled(next);
    if (next) {
      soundEngine.testVoice('廣東話 AI 司儀已開咪！');
    }
  };

  const handleCopyUrl = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(playerUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleOpenSimPlayer = () => {
    window.open(playerUrl, '_blank', 'noopener');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nightroom-${state.roomCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredGames =
    voteCategory === 'all'
      ? GAMES_CATALOG
      : GAMES_CATALOG.filter((g) => g.category === voteCategory);

  const confettiTrigger =
    state.phase === 'TEAM_DRAFT' || state.phase === 'GAME_SUMMARY'
      ? `${state.phase}_${state.phaseStartedAt}`
      : state.activeGame?.gameId === 'duel' && state.activeGame.phase === 'SETTLED'
        ? `duel_${state.activeGame.settlementSummary}`
        : '';

  return (
    <div className="tv-shell" onClick={handleUnlockAudio}>
      <ConfettiOverlay triggerKey={confettiTrigger} />
      <DanmakuLayer items={state.danmaku} />

      {/* Top Bar */}
      <header className="tv-topbar">
        <div className="tv-brand-cluster">
          <h1 className="tv-brand-title display-heading">
            <span>🎙️</span>
            <span>{state.partyTitle}</span>
          </h1>
          <span className="room-code-badge">房號 {state.roomCode}</span>
          <span className={`status-chip ${transportMode === 'supabase' && status === 'connected' ? 'status-chip--live' : 'status-chip--local'}`}>
            {transportMode === 'supabase'
              ? status === 'connected'
                ? '🟢 Supabase 實時同步'
                : '🟡 連線中…'
              : '🟡 本機實時模式'}
          </span>
          <span className="status-chip">👥 {Math.max(onlineCount, playersList.length)} 人在線</span>
        </div>

        <div className="tv-actions">
          <button
            className={`btn btn-sm ${isDirectMode ? 'btn-cobalt' : 'btn-surface'}`}
            onClick={() =>
              dispatchHostAction({
                type: 'SET_PLAY_MODE',
                playMode: isDirectMode ? 'vote' : 'direct',
              })
            }
            title="切換投票模式或直接開 Game 模式"
          >
            {isDirectMode ? '⚡ 直接開 Game' : '🗳️ 投票模式'}
          </button>
          {state.phase === 'PLAYING' && isDirectMode && (
            <button
              className="btn btn-gold btn-sm"
              onClick={() => dispatchHostAction({ type: 'OPEN_GAME_PICKER' })}
            >
              🎮 換 Game
            </button>
          )}
          <button className="btn btn-surface btn-sm" onClick={() => setShowQrModal(true)}>
            📱 QR 入房
          </button>
          <button className="btn btn-surface btn-sm" onClick={handleOpenSimPlayer}>
            ➕ 開模擬手機分頁
          </button>
          <button className="btn btn-surface btn-sm" onClick={() => setShowTimelineModal(true)}>
            ⏱️ 夜局流程
          </button>
          <button className="btn btn-surface btn-sm" onClick={() => setShowLogModal(true)}>
            📜 戰報 ({state.logs.length})
          </button>
          <button
            className={`btn btn-sm ${!audioUnlocked ? 'btn-gold' : 'btn-surface'}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleVoice();
            }}
          >
            {!audioUnlocked ? '🔊 點一下開司儀聲' : voiceOn ? '🔊 廣東話司儀 ON' : '🔇 靜音'}
          </button>
          <button className="btn btn-surface btn-sm" onClick={onBackHome}>
            🏠 首頁
          </button>
        </div>
      </header>

      {/* Team Scoreboard */}
      <section className="tv-scoreboard" aria-label="團隊積分榜">
        {state.teams.map((team) => {
          const members = playersList.filter((p) => p.teamId === team.id);
          const isLeader = maxChips > 0 && team.chips === maxChips;
          return (
            <div key={team.id} className="team-banner">
              <div className="team-banner-top">
                <div className="team-name-row">
                  <span className="team-color-dot" style={{ backgroundColor: team.color }} />
                  <span>{team.emoji} {team.name}</span>
                  {isLeader && <span className="status-chip status-chip--local">👑 領先</span>}
                </div>
                <div className="team-metrics">
                  <span className="team-chips-val">🪙 {team.chips}</span>
                  <span className="team-drinks-val">🍻 {team.drinks}</span>
                </div>
              </div>
              <div className="team-members-strip">
                {members.length === 0 ? (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>等待系統分隊…</span>
                ) : (
                  members.map((m) => (
                    <span
                      key={m.id}
                      className={`member-pill ${team.captainId === m.id ? 'member-pill--captain' : ''}`}
                    >
                      {m.avatar} {m.name}
                      {team.captainId === m.id ? ' 👑' : ''}
                      {!m.canDrink ? ' 🥤' : ''}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* AI MC Subtitle Strip */}
      <McSubtitleBar mcLine={state.mcLine} voiceEnabled={voiceOn} />

      {/* Active Co-Governance Proposal Banner */}
      {state.coGov && (
        <div className="cogov-tv-banner" role="alert">
          <div>
            <strong>🗳️ 全場手機共治議案：{state.coGov.label}</strong>
            <span style={{ marginLeft: 10, color: 'var(--text-secondary)' }}>
              由 {state.coGov.proposerName} 發起 ｜ 贊成 {state.coGov.yesVotes.length} / {Math.ceil(Math.max(1, playersList.length) / 2)} 票即通過
            </span>
          </div>
          <CountdownBadge deadline={state.coGov.expiresAt} />
        </div>
      )}

      {/* Main Dynamic Stage */}
      <main className="tv-stage">
        {state.phase === 'LOBBY' && (
          <div className="lobby-grid">
            <div className="surface-card qr-panel">
              <h2 className="display-heading" style={{ fontSize: '1.35rem' }}>掃描手機 QR Code 入房</h2>
              <QrCodeCard url={playerUrl} size={220} />
              <div className="room-code-badge" style={{ fontSize: '1.15rem', padding: '7px 18px' }}>
                房號：{state.roomCode}
              </div>
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <button className="btn btn-surface btn-sm" style={{ flex: 1 }} onClick={handleCopyUrl}>
                  {copiedUrl ? '✅ 已複製連結' : '🔗 複製玩家連結'}
                </button>
                <button className="btn btn-cobalt btn-sm" style={{ flex: 1 }} onClick={handleOpenSimPlayer}>
                  📱 模擬新玩家
                </button>
              </div>
            </div>

            <div className="surface-card lobby-roster-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 className="display-heading" style={{ fontSize: '1.5rem' }}>
                    已上線玩家（{playersList.length} 人）
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    滿 2 位以上並全部喺手機撳「我準備好」，AI 司儀就會自動平衡分隊開波！
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-cobalt"
                    onClick={() => {
                      if (!isDirectMode) {
                        dispatchHostAction({ type: 'SET_PLAY_MODE', playMode: 'direct' });
                      }
                      dispatchHostAction({ type: 'OPEN_GAME_PICKER' });
                    }}
                  >
                    ⚡ 直接揀 Game 開波（免投票）
                  </button>
                  {playersList.length >= 1 && (
                    <button
                      className="btn btn-gold"
                      onClick={() => dispatchHostAction({ type: 'START_TEAM_DRAFT' })}
                    >
                      🎲 馬上自動平衡分組
                    </button>
                  )}
                </div>
              </div>

              {playersList.length === 0 ? (
                <div className="surface-inset" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>📱✨</div>
                  仲未有玩家掃描入房，快啲拎起手機掃左邊 QR Code、撳「模擬新玩家」，或者直接撳上面「⚡ 直接揀 Game 開波」！
                </div>
              ) : (
                <div className="player-tile-grid">
                  {playersList.map((p) => (
                    <div key={p.id} className={`player-tile ${p.ready ? 'player-tile--ready' : ''}`}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                          {p.avatar} {p.name}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {p.canDrink ? '🍻 飲酒戰士' : '🥤 無酒精特飲'}
                        </div>
                      </div>
                      <span className={`status-chip ${p.ready ? 'status-chip--live' : ''}`}>
                        {p.ready ? '✅ Ready' : '⏳ 未準備'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {state.phase === 'TEAM_DRAFT' && (
          <div className="surface-card game-stage-panel" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="display-heading" style={{ fontSize: '1.8rem' }}>🎲 AI 司儀平衡分隊完成！</h2>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <CountdownBadge deadline={state.phaseDeadline} prefix="即將入大廳 " />
                <button
                  className="btn btn-gold btn-sm"
                  onClick={() => dispatchHostAction({ type: 'SKIP_INTRO' })}
                >
                  {isDirectMode ? '⚡ 馬上直接揀 Game' : '➡️ 馬上投票揀 Game'}
                </button>
              </div>
            </div>

            <div className="tv-scoreboard" style={{ padding: 0 }}>
              {state.teams.map((t) => {
                const members = playersList.filter((p) => p.teamId === t.id);
                return (
                  <div key={t.id} className="surface-inset" style={{ padding: 20 }}>
                    <h3 style={{ fontSize: '1.35rem', color: t.color, marginBottom: 10 }}>
                      {t.emoji} {t.name}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {members.map((m) => (
                        <div key={m.id} style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                          {m.avatar} {m.name} {t.captainId === m.id ? '👑 隊長' : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {state.phase === 'GAME_VOTE' && (
          <div className="surface-card game-stage-panel">
            <div className="game-stage-head">
              <div>
                <h2 className="display-heading" style={{ fontSize: '1.7rem' }}>
                  {isDirectMode ? '⚡ 自由點玩大廳（免投票・即刻開波）' : '🗳️ 全場手機投票揀下隻 Game'}
                </h2>
                <p style={{ color: 'var(--text-secondary)' }}>
                  {isDirectMode
                    ? '直接喺大電視或者任何一部手機點選想玩嘅 Game，無需投票、即刻開始！'
                    : `已投票：${Object.keys(state.gameVotes).length} / ${playersList.length} 人（投「系統隨機盲盒」或者過半數同款即開波！）`}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                {!isDirectMode && <CountdownBadge deadline={state.phaseDeadline} prefix="投票倒數 " />}
                <button
                  className="btn btn-surface btn-sm"
                  onClick={() =>
                    dispatchHostAction({
                      type: 'SET_PLAY_MODE',
                      playMode: isDirectMode ? 'vote' : 'direct',
                    })
                  }
                >
                  {isDirectMode ? '🗳️ 切返投票模式' : '⚡ 改為直接開 Game'}
                </button>
                <button
                  className="btn btn-gold btn-sm"
                  onClick={() => dispatchHostAction({ type: 'VOTE_GAME', choice: 'RANDOM' })}
                >
                  🎲 {isDirectMode ? '隨機即開一隻' : '系統隨機開一隻'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(Object.keys(CATEGORY_LABELS) as (GameCategory | 'all')[]).map((cat) => (
                <button
                  key={cat}
                  className={`cat-pill ${voteCategory === cat ? 'active' : ''}`}
                  onClick={() => setVoteCategory(cat)}
                >
                  {CATEGORY_LABELS[cat].emoji} {CATEGORY_LABELS[cat].label}
                </button>
              ))}
            </div>

            <div className="vote-stage-grid">
              {filteredGames.map((g) => {
                const count = Object.values(state.gameVotes).filter((v) => v === g.id).length;
                return (
                  <div
                    key={g.id}
                    className={`surface-inset vote-game-card ${count > 0 ? 'vote-game-card--leading' : ''}`}
                    style={isDirectMode ? { cursor: 'pointer' } : undefined}
                    onClick={
                      isDirectMode
                        ? () =>
                            dispatchHostAction({
                              type: 'LAUNCH_GAME_DIRECT',
                              gameId: g.id,
                              skipIntro: true,
                            })
                        : undefined
                    }
                  >
                    {!isDirectMode && count > 0 && <span className="vote-count-pill">{count} 票</span>}
                    <div style={{ fontSize: '1.6rem' }}>{g.emoji}</div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 800 }}>{g.title}</h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{g.tagline}</p>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 'auto' }}>
                      {g.durationLabel} ｜ {'🍻'.repeat(g.drinkingLevel)}
                    </div>
                    {isDirectMode && (
                      <button
                        type="button"
                        className="btn btn-gold btn-sm btn-block"
                        style={{ marginTop: 8 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          dispatchHostAction({
                            type: 'LAUNCH_GAME_DIRECT',
                            gameId: g.id,
                            skipIntro: true,
                          });
                        }}
                      >
                        ▶️ 即刻開波
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {state.phase === 'GAME_INTRO' && introMeta && (
          <div className="surface-card intro-stage-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="status-chip">AI 司儀規則講解中</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <CountdownBadge deadline={state.phaseDeadline} />
                <button
                  className="btn btn-gold btn-sm"
                  onClick={() => dispatchHostAction({ type: 'SKIP_INTRO' })}
                >
                  ⚡ 跳過說明即刻開波 ({state.introSkipVotes.length}/{Math.ceil(Math.max(1, playersList.length) / 2)})
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '3.4rem' }}>{introMeta.emoji}</div>
              <h2 className="display-heading" style={{ fontSize: '2.3rem', marginTop: 6 }}>
                {introMeta.title}
              </h2>
              <p style={{ color: 'var(--accent-gold)', fontWeight: 700, marginTop: 6 }}>{introMeta.tagline}</p>
            </div>

            <div className="intro-steps-list">
              {introMeta.introSteps.map((stepText, idx) => (
                <div key={idx} className={`intro-step-box ${state.introStep === idx ? 'active' : ''}`}>
                  <div style={{ fontWeight: 900, color: 'var(--accent-gold)', marginBottom: 8 }}>
                    STEP {idx + 1}
                  </div>
                  <p style={{ fontSize: '0.98rem' }}>{stepText}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {state.phase === 'PLAYING' && (
          <TvActiveGameStage state={state} dispatch={(a) => dispatchHostAction(a)} />
        )}

        {state.phase === 'GAME_SUMMARY' && state.lastSummary && (
          <div className="surface-card intro-stage-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="status-chip status-chip--live">🏁 回合結算完成</span>
              <CountdownBadge deadline={state.phaseDeadline} prefix="自動返大廳 " />
            </div>
            <div style={{ fontSize: '3.6rem' }}>{state.lastSummary.emoji}</div>
            <h2 className="display-heading" style={{ fontSize: '2.1rem' }}>
              {state.lastSummary.title}
            </h2>
            <p style={{ fontSize: '1.2rem', color: 'var(--accent-gold-strong)', fontWeight: 800 }}>
              {state.lastSummary.headline}
            </p>
            {state.lastSummary.awards.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                {state.lastSummary.awards.map((aw, idx) => (
                  <span key={idx} className="status-chip status-chip--local" style={{ fontSize: '0.95rem', padding: '8px 14px' }}>
                    {aw.label} · {aw.deltaText}
                  </span>
                ))}
              </div>
            )}
            <div>
              <button
                className="btn btn-gold btn-lg"
                onClick={() => dispatchHostAction({ type: 'RETURN_TO_VOTE' })}
              >
                🗳️ 即刻投下一隻 Game
              </button>
            </div>
          </div>
        )}
      </main>

      {/* QR Modal */}
      {showQrModal && (
        <div className="modal-backdrop" onClick={() => setShowQrModal(false)}>
          <div className="surface-card modal-card" style={{ alignItems: 'center', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ width: '100%' }}>
              <h2>📱 掃描加入房間 {state.roomCode}</h2>
              <button className="btn btn-surface btn-sm" onClick={() => setShowQrModal(false)}>✕</button>
            </div>
            <QrCodeCard url={playerUrl} size={240} />
            <p className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
              {playerUrl}
            </p>
            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <button className="btn btn-surface" style={{ flex: 1 }} onClick={handleCopyUrl}>
                {copiedUrl ? '✅ 已複製' : '🔗 複製玩家網址'}
              </button>
              <button className="btn btn-cobalt" style={{ flex: 1 }} onClick={handleOpenSimPlayer}>
                ➕ 開模擬手機分頁
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activity Log Modal */}
      {showLogModal && (
        <div className="modal-backdrop" onClick={() => setShowLogModal(false)}>
          <div className="surface-card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📜 實時派對戰報</h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-surface btn-sm" onClick={handleExportJson}>💾 匯出 JSON</button>
                <button className="btn btn-surface btn-sm" onClick={() => setShowLogModal(false)}>✕</button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {state.logs.map((l) => (
                <div key={l.id} className="surface-inset" style={{ padding: '10px 12px', fontSize: '0.9rem' }}>
                  <span className="mono" style={{ color: 'var(--text-muted)', marginRight: 8 }}>{l.timeLabel}</span>
                  <span>{l.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Timeline Modal */}
      {showTimelineModal && (
        <div className="modal-backdrop" onClick={() => setShowTimelineModal(false)}>
          <div className="surface-card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⏱️ 全晚派對節奏流程</h2>
              <button className="btn btn-surface btn-sm" onClick={() => setShowTimelineModal(false)}>✕</button>
            </div>
            {PARTY_TIMELINE_ITEMS.map((item) => {
              const done = state.timelineDoneIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  className="surface-inset"
                  style={{
                    padding: 14,
                    textAlign: 'left',
                    borderColor: done ? 'var(--accent-emerald)' : undefined,
                    opacity: done ? 0.65 : 1,
                  }}
                  onClick={() => dispatchHostAction({ type: 'TOGGLE_TIMELINE', itemId: item.id })}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                    <span>{done ? '✅' : '⬜'} {item.window} · {item.title}</span>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
