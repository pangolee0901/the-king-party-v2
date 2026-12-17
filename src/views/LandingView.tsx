import { useState } from 'react';
import { generateRoomCode, isSupabaseConfigured, listRecentLocalRooms, sanitizeRoomCode } from '../lib/sync';

interface LandingViewProps {
  onEnterRoom: (roomCode: string, view: 'tv' | 'player', partyTitle?: string, teamCount?: 2 | 3 | 4) => void;
}

export function LandingView({ onEnterRoom }: LandingViewProps) {
  const [partyTitle, setPartyTitle] = useState('今夜無醉不歸派對局');
  const [tvRoomCode, setTvRoomCode] = useState(() => generateRoomCode());
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(2);
  const [joinCode, setJoinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const recentRooms = listRecentLocalRooms();
  const hasSupabase = isSupabaseConfigured();

  const handleStartTv = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeRoomCode(tvRoomCode) || generateRoomCode();
    onEnterRoom(clean, 'tv', partyTitle.trim() || '今夜無醉不歸派對局', teamCount);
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
          <span className="status-chip">🎯 精選 23 款系統全自動主持派對遊戲</span>
        </div>
      </header>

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
            💡 小貼士：想自己一部機試玩？先開左邊「大電視司儀廳」，之後喺頂部撳「開模擬手機分頁」即可多開玩家測試！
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
          <p>《病毒恐怖分子》、《額頭數字》、《秘密賽馬》直接派身分同隱藏規則去手機，告別手寫紙仔。</p>
        </article>
        <article className="surface-card feature-tile">
          <h3>🤝 單挑雙方互認</h3>
          <p>飛鏢、桌球、翻杯等實體單挑由雙方手機互認贏家即秒派分，有拗撬即開 15 秒全場公審！</p>
        </article>
      </section>
    </main>
  );
}
