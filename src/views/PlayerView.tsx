import { useEffect, useState } from 'react';
import { PlayerActiveGameControls } from '../components/player/games/PlayerActiveGameControls';
import { CountdownBadge } from '../components/shared/CountdownBadge';
import { AVATAR_OPTIONS, DANMAKU_PRESETS } from '../data/gameContent';
import { CATEGORY_LABELS, GAMES_CATALOG, getGameById } from '../data/gamesCatalog';
import { usePlayerClient } from '../hooks/useRoomConnection';
import type { CoGovActionType, GameCategory } from '../types/game';

interface PlayerViewProps {
  roomCode: string;
  onBackHome: () => void;
}

export function PlayerView({ roomCode, onBackHome }: PlayerViewProps) {
  const { playerId, state, status, transportMode, sendAction } = usePlayerClient(roomCode);

  const profileKey = `nightroom_profile_${roomCode}`;
  const [name, setName] = useState(() => {
    try {
      const saved = sessionStorage.getItem(profileKey);
      return saved ? (JSON.parse(saved) as { name?: string }).name ?? '' : '';
    } catch {
      return '';
    }
  });
  const [avatar, setAvatar] = useState(() => {
    try {
      const saved = sessionStorage.getItem(profileKey);
      return saved ? (JSON.parse(saved) as { avatar?: string }).avatar ?? '🍻' : '🍻';
    } catch {
      return '🍻';
    }
  });
  const [canDrink, setCanDrink] = useState(true);

  const [voteCategory, setVoteCategory] = useState<GameCategory | 'all'>('all');
  const [activeSheet, setActiveSheet] = useState<'none' | 'danmaku' | 'cogov' | 'logs'>('none');
  const [danmakuText, setDanmakuText] = useState('');

  const me = state?.players[playerId];
  const myTeam = me?.teamId ? state?.teams.find((t) => t.id === me.teamId) : null;
  const playersList = state ? Object.values(state.players).sort((a, b) => a.joinedAt - b.joinedAt) : [];

  useEffect(() => {
    if (me) {
      try {
        sessionStorage.setItem(profileKey, JSON.stringify({ name: me.name, avatar: me.avatar }));
      } catch {
        // ignore
      }
    }
  }, [me, profileKey]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    try {
      sessionStorage.setItem(profileKey, JSON.stringify({ name: clean, avatar }));
    } catch {
      // ignore
    }
    void sendAction({ type: 'JOIN', name: clean, avatar, canDrink });
  };

  if (!state) {
    return (
      <div className="player-shell">
        <header className="player-topbar">
          <strong>📱 房間 {roomCode}</strong>
          <button className="btn btn-surface btn-sm" onClick={onBackHome}>🏠 首頁</button>
        </header>
        <main className="player-main">
          <div className="surface-card player-join-card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.4rem' }}>📡</div>
            <h2>連接緊大電視房間 {roomCode}…</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {transportMode === 'local'
                ? '請確保同一個瀏覽器有另一個分頁開緊呢個房號嘅「大電視司儀廳」！'
                : `同步狀態：${status}`}
            </p>
            <button className="btn btn-surface btn-sm" onClick={onBackHome}>返回首頁</button>
          </div>
        </main>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="player-shell">
        <header className="player-topbar">
          <strong>🎙️ {state.partyTitle}</strong>
          <span className="room-code-badge">{state.roomCode}</span>
        </header>
        <main className="player-main">
          <form className="surface-card player-join-card" onSubmit={handleJoin}>
            <h1 className="display-heading" style={{ fontSize: '1.5rem' }}>歡迎入局！設定你嘅玩家身分</h1>
            <div>
              <label className="field-label" htmlFor="player-name-input">你嘅稱呼 / 暱稱</label>
              <input
                id="player-name-input"
                className="text-input"
                value={name}
                maxLength={14}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：阿明 / 尖沙咀酒神"
                required
              />
            </div>

            <div>
              <span className="field-label">揀一個代表頭像</span>
              <div className="avatar-picker-grid">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    className={`avatar-choice ${avatar === av ? 'selected' : ''}`}
                    onClick={() => setAvatar(av)}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className={`btn ${canDrink ? 'btn-gold' : 'btn-surface'}`}
                onClick={() => setCanDrink(true)}
              >
                🍻 今日會飲酒
              </button>
              <button
                type="button"
                className={`btn ${!canDrink ? 'btn-cobalt' : 'btn-surface'}`}
                onClick={() => setCanDrink(false)}
              >
                🥤 飲無酒精特飲
              </button>
            </div>

            <button type="submit" className="btn btn-gold btn-lg btn-block">
              🚀 加入實時房間
            </button>
          </form>
        </main>
      </div>
    );
  }

  const introMeta = getGameById(state.selectedGameId);
  const filteredGames =
    voteCategory === 'all'
      ? GAMES_CATALOG
      : GAMES_CATALOG.filter((g) => g.category === voteCategory);
  const myVote = state.gameVotes[playerId];

  return (
    <div className="player-shell">
      {/* Sticky Player Header */}
      <header className="player-topbar">
        <div className="player-id-badge">
          <div className="player-avatar-circle">{me.avatar}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.96rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {me.name} {myTeam?.captainId === playerId ? '👑' : ''}
            </div>
            <div style={{ fontSize: '0.76rem', color: myTeam ? myTeam.color : 'var(--text-muted)' }}>
              {myTeam ? `${myTeam.emoji} ${myTeam.name} · 🪙${myTeam.chips}` : '未分隊'} ｜ 🍻 {me.drinks} 杯
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span className="room-code-badge" style={{ fontSize: '0.78rem', padding: '4px 9px' }}>
            {state.roomCode}
          </span>
          <button className="btn btn-surface btn-sm" onClick={onBackHome} aria-label="返回首頁">
            🏠
          </button>
        </div>
      </header>

      <main className="player-main">
        {/* Compact AI MC Line */}
        <div className="surface-inset" style={{ padding: '10px 12px', fontSize: '0.85rem', borderColor: 'var(--border-gold)' }}>
          <strong style={{ color: 'var(--accent-gold)' }}>🎙️ AI 司儀：</strong>
          <span>{state.mcLine.text}</span>
        </div>

        {/* Active Co-Governance Proposal */}
        {state.coGov && (
          <div className="cogov-mobile-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🗳️ {state.coGov.proposerName} 提議：</strong>
              <CountdownBadge deadline={state.coGov.expiresAt} />
            </div>
            <div style={{ fontWeight: 800 }}>{state.coGov.label}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className={`btn btn-sm ${state.coGov.yesVotes.includes(playerId) ? 'btn-emerald' : 'btn-surface'}`}
                onClick={() => void sendAction({ type: 'VOTE_COGOV', support: true })}
              >
                👍 贊成 ({state.coGov.yesVotes.length})
              </button>
              <button
                className={`btn btn-sm ${state.coGov.noVotes.includes(playerId) ? 'btn-crimson' : 'btn-surface'}`}
                onClick={() => void sendAction({ type: 'VOTE_COGOV', support: false })}
              >
                👎 反對 ({state.coGov.noVotes.length})
              </button>
            </div>
          </div>
        )}

        {/* Phase 1: LOBBY */}
        {state.phase === 'LOBBY' && (
          <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="display-heading" style={{ fontSize: '1.3rem' }}>大廳等緊齊人開波</h2>
            <button
              className={`btn btn-lg btn-block ${me.ready ? 'btn-emerald' : 'btn-gold'}`}
              onClick={() => void sendAction({ type: 'SET_READY', ready: !me.ready })}
            >
              {me.ready ? '✅ 已準備好！（再撳可取消）' : '🙋 我準備好啦！'}
            </button>

            <div className="surface-inset" style={{ padding: 12 }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                在線玩家 ({playersList.length} 人)：
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {playersList.map((p) => (
                  <span key={p.id} className={`status-chip ${p.ready ? 'status-chip--live' : ''}`}>
                    {p.avatar} {p.name} {p.ready ? '✅' : ''}
                  </span>
                ))}
              </div>
            </div>

            {playersList.length >= 2 && (
              <button
                className="btn btn-surface btn-sm"
                onClick={() => void sendAction({ type: 'START_TEAM_DRAFT' })}
              >
                🎲 齊人啦！直接請系統分組
              </button>
            )}
          </div>
        )}

        {/* Phase 2: TEAM_DRAFT */}
        {state.phase === 'TEAM_DRAFT' && (
          <div className="surface-card" style={{ padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: '2.8rem' }}>{myTeam?.emoji ?? '🎲'}</div>
            <h2 className="display-heading" style={{ fontSize: '1.5rem', color: myTeam?.color }}>
              你被分去：{myTeam?.name ?? '分隊中'}
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              {myTeam?.captainId === playerId ? '👑 你係今隊隊長！單挑時可以幫隊友確認勝負。' : '準備投票揀第一隻 Game！'}
            </p>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
              {state.teams.map((t) => (
                <button
                  key={t.id}
                  className={`cat-pill ${t.id === myTeam?.id ? 'active' : ''}`}
                  onClick={() => void sendAction({ type: 'SWITCH_TEAM', targetTeamId: t.id })}
                >
                  轉去 {t.emoji} {t.name}
                </button>
              ))}
            </div>
            <button
              className="btn btn-gold btn-block"
              onClick={() => void sendAction({ type: 'SKIP_INTRO' })}
            >
              ➡️ 去投票揀 Game
            </button>
          </div>
        )}

        {/* Phase 3: GAME_VOTE / DIRECT PICKER */}
        {state.phase === 'GAME_VOTE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>
                {state.playMode === 'direct' ? '⚡ 直接開 Game（點邊隻即開）' : '🗳️ 投票揀下一隻 Game'}
              </strong>
              {state.playMode !== 'direct' && <CountdownBadge deadline={state.phaseDeadline} />}
            </div>

            <button
              className={`btn btn-block ${myVote === 'RANDOM' ? 'btn-gold' : 'btn-cobalt'}`}
              onClick={() => void sendAction({ type: 'VOTE_GAME', choice: 'RANDOM' })}
            >
              🎲{' '}
              {state.playMode === 'direct'
                ? '懶得揀？隨機即開一隻 Game！'
                : myVote === 'RANDOM'
                  ? '已投：系統隨機盲盒！'
                  : '懶得揀？投「系統隨機盲盒」'}
            </button>

            <div className="mobile-cat-tabs">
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

            {filteredGames.map((g) => {
              const count = Object.values(state.gameVotes).filter((v) => v === g.id).length;
              const picked = myVote === g.id;
              return (
                <div
                  key={g.id}
                  className={`surface-card mobile-vote-card ${picked ? 'mobile-vote-card--picked' : ''}`}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800 }}>{g.emoji} {g.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{g.tagline}</div>
                  </div>
                  <button
                    className={`btn btn-sm ${state.playMode === 'direct' || picked ? 'btn-gold' : 'btn-surface'}`}
                    style={{ flexShrink: 0 }}
                    onClick={() =>
                      state.playMode === 'direct'
                        ? void sendAction({ type: 'LAUNCH_GAME_DIRECT', gameId: g.id, skipIntro: true })
                        : void sendAction({ type: 'VOTE_GAME', choice: g.id })
                    }
                  >
                    {state.playMode === 'direct' ? '▶️ 開波' : picked ? `✅ 已投 (${count})` : `投佢 (${count})`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Phase 4: GAME_INTRO */}
        {state.phase === 'GAME_INTRO' && introMeta && (
          <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{introMeta.emoji} {introMeta.title}</strong>
              <CountdownBadge deadline={state.phaseDeadline} />
            </div>
            <div className="surface-inset" style={{ padding: 14 }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 800 }}>
                AI 司儀解說第 {state.introStep + 1}/3 步
              </div>
              <p style={{ marginTop: 6 }}>{introMeta.introSteps[state.introStep]}</p>
            </div>
            <button
              className={`btn btn-lg btn-block ${state.introSkipVotes.includes(playerId) ? 'btn-emerald' : 'btn-gold'}`}
              onClick={() => void sendAction({ type: 'SKIP_INTRO' })}
            >
              {state.introSkipVotes.includes(playerId)
                ? `✅ 已投票跳過 (${state.introSkipVotes.length} 票)`
                : '⚡ 識玩啦！跳過規則即刻開波'}
            </button>
          </div>
        )}

        {/* Phase 5: PLAYING */}
        {state.phase === 'PLAYING' && (
          <PlayerActiveGameControls state={state} playerId={playerId} sendAction={sendAction} />
        )}

        {/* Phase 6: GAME_SUMMARY */}
        {state.phase === 'GAME_SUMMARY' && state.lastSummary && (
          <div className="surface-card" style={{ padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: '2.6rem' }}>{state.lastSummary.emoji}</div>
            <h2 className="display-heading" style={{ fontSize: '1.4rem' }}>{state.lastSummary.title}</h2>
            <p style={{ color: 'var(--accent-gold-strong)', fontWeight: 700 }}>{state.lastSummary.headline}</p>
            <button
              className="btn btn-gold btn-block"
              onClick={() => void sendAction({ type: 'SKIP_INTRO' })}
            >
              🗳️ 馬上投下一隻 Game
            </button>
          </div>
        )}
      </main>

      {/* Mobile Persistent Bottom Dock */}
      <nav className="player-dock" aria-label="快捷工具列">
        <button className="dock-btn" onClick={() => setActiveSheet('danmaku')}>
          <span>🍻</span>
          <span>射彈幕</span>
        </button>
        <button className="dock-btn" onClick={() => void sendAction({ type: 'RECORD_SELF_DRINK', cups: 1 })}>
          <span>🥃</span>
          <span>自報 +1 杯</span>
        </button>
        <button className="dock-btn" onClick={() => setActiveSheet('cogov')}>
          <span>⚙️</span>
          <span>全場共治</span>
        </button>
        <button className="dock-btn" onClick={() => setActiveSheet('logs')}>
          <span>📜</span>
          <span>積分戰報</span>
        </button>
      </nav>

      {/* Danmaku Modal */}
      {activeSheet === 'danmaku' && (
        <div className="modal-backdrop" onClick={() => setActiveSheet('none')}>
          <div className="surface-card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🍻 射上大電視彈幕</h2>
              <button className="btn btn-surface btn-sm" onClick={() => setActiveSheet('none')}>✕</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {DANMAKU_PRESETS.map((preset) => (
                <button
                  key={preset}
                  className="btn btn-surface btn-sm"
                  onClick={() => {
                    void sendAction({ type: 'SEND_DANMAKU', text: preset });
                    setActiveSheet('none');
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!danmakuText.trim()) return;
                void sendAction({ type: 'SEND_DANMAKU', text: danmakuText });
                setDanmakuText('');
                setActiveSheet('none');
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                className="text-input"
                style={{ flex: 1, minWidth: 0 }}
                placeholder="自訂彈幕（最多 40 字）"
                maxLength={40}
                value={danmakuText}
                onChange={(e) => setDanmakuText(e.target.value)}
              />
              <button className="btn btn-gold" style={{ flexShrink: 0, whiteSpace: 'nowrap' }} type="submit">
                發射
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Co-Governance Modal */}
      {activeSheet === 'cogov' && (
        <div className="modal-backdrop" onClick={() => setActiveSheet('none')}>
          <div className="surface-card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚙️ 玩家共治議案（過半即生效）</h2>
              <button className="btn btn-surface btn-sm" onClick={() => setActiveSheet('none')}>✕</button>
            </div>
            {(
              [
                { type: 'END_GAME', label: '🚪 結束當前遊戲，返大廳揀新 Game' },
                { type: 'SKIP_ROUND', label: '⏭️ 跳過當前回合／題目' },
                { type: 'REBALANCE_TEAMS', label: '⚖️ 重新隨機平衡分組' },
                { type: 'UNDO_LAST', label: '↩️ 撤銷上一筆誤記籌碼／罰飲' },
              ] as { type: CoGovActionType; label: string }[]
            ).map((opt) => (
              <button
                key={opt.type}
                className="btn btn-surface"
                onClick={() => {
                  void sendAction({ type: 'PROPOSE_COGOV', proposalType: opt.type });
                  setActiveSheet('none');
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Scoreboard & Logs Modal */}
      {activeSheet === 'logs' && (
        <div className="modal-backdrop" onClick={() => setActiveSheet('none')}>
          <div className="surface-card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🏆 實時積分與戰報</h2>
              <button className="btn btn-surface btn-sm" onClick={() => setActiveSheet('none')}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {state.teams.map((t) => (
                <div key={t.id} className="surface-inset" style={{ padding: 12, display: 'flex', justifyContent: 'space-between' }}>
                  <strong style={{ color: t.color }}>{t.emoji} {t.name}</strong>
                  <span className="mono">🪙 {t.chips} ｜ 🍻 {t.drinks}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {state.logs.slice(0, 12).map((l) => (
                <div key={l.id} style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <span className="mono" style={{ color: 'var(--text-muted)', marginRight: 6 }}>{l.timeLabel}</span>
                  {l.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
