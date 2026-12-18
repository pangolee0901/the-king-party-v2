import { useState } from 'react';
import { CATEGORY_LABELS, GAMES_CATALOG, type GameCatalogItem } from '../data/gamesCatalog';
import { generateRoomCode, isSupabaseConfigured, listRecentLocalRooms, sanitizeRoomCode } from '../lib/sync';
import type { GameCategory, RoomPlayMode } from '../types/game';

interface LandingViewProps {
  onEnterRoom: (
    roomCode: string,
    view: 'tv' | 'player',
    partyTitle?: string,
    teamCount?: 2 | 3 | 4,
    playMode?: RoomPlayMode,
  ) => void;
}

const DRINK_LEVEL_LABELS: Record<1 | 2 | 3, string> = {
  1: '🍺 輕微微醺',
  2: '🍺🍺 中度炒熱',
  3: '🍺🍺🍺 劈酒重災',
};

export function LandingView({ onEnterRoom }: LandingViewProps) {
  const [activeTab, setActiveTab] = useState<'start' | 'games'>('start');
  const [partyTitle, setPartyTitle] = useState('今夜無醉不歸派對局');
  const [tvRoomCode, setTvRoomCode] = useState(() => generateRoomCode());
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(2);
  const [playMode, setPlayMode] = useState<RoomPlayMode>('vote');
  const [joinCode, setJoinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Games guide tab state
  const [selectedCategory, setSelectedCategory] = useState<GameCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGameId, setExpandedGameId] = useState<string | null>(null);

  const recentRooms = listRecentLocalRooms();
  const hasSupabase = isSupabaseConfigured();

  const handleStartTv = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeRoomCode(tvRoomCode) || generateRoomCode();
    onEnterRoom(clean, 'tv', partyTitle.trim() || '今夜無醉不歸派對局', teamCount, playMode);
  };

  const handleJoinPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeRoomCode(joinCode);
    if (!clean) {
      setErrorMsg('請輸入 3 至 12 位英數房號（例如 NP4K）');
      return;
    }
    setErrorMsg('');
    onEnterRoom(clean, 'player');
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredGames: GameCatalogItem[] = GAMES_CATALOG.filter((g) => {
    if (selectedCategory !== 'all' && g.category !== selectedCategory) return false;
    if (!normalizedQuery) return true;
    const haystack = `${g.title} ${g.shortTitle} ${g.tagline} ${g.needsProps} ${g.introSteps.join(' ')}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const categoryCounts: Record<GameCategory | 'all', number> = {
    all: GAMES_CATALOG.length,
    camera_mic: GAMES_CATALOG.filter((g) => g.category === 'camera_mic').length,
    drinking: GAMES_CATALOG.filter((g) => g.category === 'drinking').length,
    interactive: GAMES_CATALOG.filter((g) => g.category === 'interactive').length,
    teambuilding: GAMES_CATALOG.filter((g) => g.category === 'teambuilding').length,
    devils_plan: GAMES_CATALOG.filter((g) => g.category === 'devils_plan').length,
    duel_wheel: GAMES_CATALOG.filter((g) => g.category === 'duel_wheel').length,
  };

  return (
    <main className="landing-shell">
      <header className="landing-hero">
        <div className="landing-kicker">NIGHTROOM AI · SYSTEM-HOSTED PARTY PORTAL</div>
        <h1 className="landing-title display-heading">夜局 AI 司儀廳 🎙️🍻</h1>
        <p className="landing-sub">
          唔使再搵朋友犠牲自己做主持人！大電視直接變身<strong>全自動廣東話 AI 司儀</strong>負責分隊、讀規則、計時同派籌碼；
          每位玩家用手機掃描 QR Code 投票揀 Game、收秘密身分卡、互認單挑勝負同發彈幕！
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <span className={`status-chip ${hasSupabase ? 'status-chip--live' : 'status-chip--local'}`}>
            {hasSupabase ? '🟢 Supabase 雲端實時同步已連接' : '🟡 本機同瀏覽器即時測試模式（免設定直接開玩）'}
          </span>
          <button
            type="button"
            className="status-chip status-chip--clickable"
            onClick={() => setActiveTab('games')}
          >
            🎯 精選 {GAMES_CATALOG.length} 款系統全自動主持派對遊戲（按此預覽 ↗）
          </button>
        </div>
      </header>

      {/* Top-Level Landing Tabs */}
      <nav className="landing-tabs" role="tablist" aria-label="首頁分頁">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'start'}
          className={`landing-tab-btn ${activeTab === 'start' ? 'active' : ''}`}
          onClick={() => setActiveTab('start')}
        >
          <span>🚀</span>
          <span>開房 ／ 手機入房</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'games'}
          className={`landing-tab-btn ${activeTab === 'games' ? 'active' : ''}`}
          onClick={() => setActiveTab('games')}
        >
          <span>📖</span>
          <span>全部 {GAMES_CATALOG.length} 款遊戲介紹</span>
        </button>
      </nav>

      {activeTab === 'start' ? (
        <>
          <section className="landing-grid">
            {/* Create TV Auto-MC Room */}
            <form className="surface-card landing-panel" onSubmit={handleStartTv}>
              <div className="landing-panel-title">
                <span>📺</span>
                <span>開設大電視司儀廳</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                喺大電視或電腦螢幕打開，系統自動做 MC、讀規則、計時兼管理全場積分。
              </p>

              <div>
                <label className="field-label" htmlFor="party-title-input">派對主題名稱</label>
                <input
                  id="party-title-input"
                  className="text-input"
                  value={partyTitle}
                  maxLength={28}
                  onChange={(e) => setPartyTitle(e.target.value)}
                  placeholder="例如：觀塘 Friday Night 酒局"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="tv-room-code-input">房間編號（自動生成／可自訂）</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="tv-room-code-input"
                    className="text-input mono"
                    value={tvRoomCode}
                    maxLength={12}
                    onChange={(e) => setTvRoomCode(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    className="btn btn-surface btn-sm"
                    onClick={() => setTvRoomCode(generateRoomCode())}
                  >
                    🎲 換房號
                  </button>
                </div>
              </div>

              <div>
                <span className="field-label">預設自動平衡分隊數</span>
                <div className="segmented-group">
                  {([2, 3, 4] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      className={`segmented-btn ${teamCount === cnt ? 'active' : ''}`}
                      onClick={() => setTeamCount(cnt)}
                    >
                      {cnt} 隊對戰
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="field-label">開局模式（開房後可隨時切換）</span>
                <div className="segmented-group" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <button
                    type="button"
                    className={`segmented-btn ${playMode === 'vote' ? 'active' : ''}`}
                    onClick={() => setPlayMode('vote')}
                  >
                    🗳️ 每局投票揀 Game
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${playMode === 'direct' ? 'active' : ''}`}
                    onClick={() => setPlayMode('direct')}
                  >
                    ⚡ 直接開 Game（免投票）
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-gold btn-lg btn-block">
                🚀 開啟 AI 司儀大電視
              </button>

              {recentRooms.length > 0 && (
                <div>
                  <span className="field-label">恢復最近本機房間</span>
                  <div className="recent-rooms-row">
                    {recentRooms.map((r) => (
                      <button
                        key={r.roomCode}
                        type="button"
                        className="btn btn-surface btn-sm"
                        onClick={() => onEnterRoom(r.roomCode, 'tv', r.partyTitle)}
                      >
                        📺 {r.roomCode} ({r.playerCount}人)
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {/* Join via Phone */}
            <form className="surface-card landing-panel" onSubmit={handleJoinPlayer}>
              <div className="landing-panel-title">
                <span>📱</span>
                <span>玩家手機入房</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                如果大電視已經開咗房，直接掃描螢幕上嘅 QR Code 或者喺呢度輸入房號就可以上線。
              </p>

              <div>
                <label className="field-label" htmlFor="join-room-input">輸入房間編號</label>
                <input
                  id="join-room-input"
                  className="text-input mono"
                  value={joinCode}
                  maxLength={12}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="輸入大電視房號（例如 NP4K）"
                />
                {errorMsg && (
                  <p style={{ color: 'var(--accent-crimson)', fontSize: '0.85rem', marginTop: 6 }}>{errorMsg}</p>
                )}
              </div>

              <button type="submit" className="btn btn-cobalt btn-lg btn-block" style={{ marginTop: 'auto' }}>
                🎮 以玩家手機版加入房間
              </button>

              <div className="surface-inset" style={{ padding: 14, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                💡 小貼士：想開始前先睇清楚今晚有咩遊戲玩同要準備咩小道具？撳上面「📖 全部 {GAMES_CATALOG.length} 款遊戲介紹」就可以一覽全場遊戲！
              </div>
            </form>
          </section>

          <section className="landing-features">
            <article className="surface-card feature-tile">
              <h3>🎙️ 廣東話 AI 司儀</h3>
              <p>系統自動播報 3 步玩法規則、心跳倒數音效、點名罰飲同宣佈冠軍，氣氛完全唔冷場。</p>
            </article>
            <article className="surface-card feature-tile">
              <h3>🗳️ 手機共治揀 Game</h3>
              <p>全場投票決定下一隻 Game 或抽隨機盲盒；過半贊成隨時跳過回合、重分隊或撤銷誤記。</p>
            </article>
            <article className="surface-card feature-tile">
              <h3>🕵️ 私密派角心戰</h3>
              <p>《記憶撲克》、《病毒恐怖分子》、《額頭數字》、《秘密賽馬》直接派牌同規則去手機。</p>
            </article>
            <article className="surface-card feature-tile">
              <h3>🥤 小道具團建＆單挑</h3>
              <p>內置 6 款啤牌／膠杯團建賽＋飛鏢桌球 1v1 押注，雙方手機互認勝負秒派籌碼！</p>
            </article>
          </section>
        </>
      ) : (
        <section className="surface-card catalog-panel" aria-label="全部遊戲介紹">
          <div className="catalog-header">
            <div>
              <h2 className="display-heading" style={{ fontSize: '1.55rem' }}>
                📖 派對遊戲大全（共 {GAMES_CATALOG.length} 款）
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 4 }}>
                開始前先睇清楚每隻 Game 玩法、人數、飲酒強度同所需小道具（啤牌／膠杯等），開房後全員用手機投票即玩！
              </p>
            </div>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => setActiveTab('start')}
            >
              🚀 睇完啦・即刻開房！
            </button>
          </div>

          <div className="catalog-toolbar">
            <div className="catalog-filter-row">
              {(Object.keys(CATEGORY_LABELS) as (GameCategory | 'all')[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cat-pill ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {CATEGORY_LABELS[cat].emoji}{' '}
                  {cat === 'all' ? `全部 (${categoryCounts.all})` : `${CATEGORY_LABELS[cat].label} (${categoryCounts[cat]})`}
                </button>
              ))}
            </div>
            <input
              className="text-input catalog-search-input"
              placeholder="🔍 搜尋遊戲名、道具（如：膠杯、啤牌、歌、魔鬼…）"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {filteredGames.length === 0 ? (
            <div className="surface-inset" style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
              搵唔到符合「{searchQuery}」嘅遊戲，試下清走關鍵字或者切換分類！
            </div>
          ) : (
            <div className="catalog-grid">
              {filteredGames.map((g) => {
                const isExpanded = expandedGameId === g.id;
                const catMeta = CATEGORY_LABELS[g.category];
                return (
                  <article key={g.id} className="surface-inset catalog-card">
                    <div className="catalog-card-top">
                      <div className="catalog-card-title-row">
                        <span className="catalog-card-emoji">{g.emoji}</span>
                        <div>
                          <h3 className="catalog-card-title">{g.title}</h3>
                          <span className="catalog-cat-tag">
                            {catMeta.emoji} {catMeta.label}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="catalog-card-tagline">{g.tagline}</p>

                    <div className="catalog-meta-row">
                      <span className="catalog-meta-chip">👥 {g.minPlayers}+ 人</span>
                      <span className="catalog-meta-chip">⏱️ {g.durationLabel}</span>
                      <span className="catalog-meta-chip">{DRINK_LEVEL_LABELS[g.drinkingLevel]}</span>
                    </div>

                    <div className="catalog-props-line">
                      <strong>🧰 道具：</strong>
                      <span>{g.needsProps}</span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-surface btn-sm btn-block"
                      style={{ marginTop: 'auto' }}
                      onClick={() => setExpandedGameId(isExpanded ? null : g.id)}
                    >
                      {isExpanded ? '▲ 收起玩法步驟' : '▼ 睇 3 步詳細玩法'}
                    </button>

                    {isExpanded && (
                      <ol className="catalog-steps-list">
                        {g.introSteps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
