import { HEADSUP_DECKS } from '../../../data/gameContent';
import type {
  Blind10GameState,
  HeadsUpGameState,
  PlayerAction,
  RoomState,
  SongQuizGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface TvGameProps<T> {
  state: RoomState;
  game: T;
  dispatch: (action: PlayerAction) => void;
}

export function TvHeadsUpStage({ state, game, dispatch }: TvGameProps<HeadsUpGameState>) {
  const guesser = game.guesserId ? state.players[game.guesserId] : null;
  const deck = HEADSUP_DECKS.find((d) => d.id === game.deckId) ?? HEADSUP_DECKS[0];

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🤪 港版 Heads Up! 放頭頂估人物</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            題庫：{deck.emoji} {deck.name} ｜ 猜題手：<strong>{guesser?.avatar} {guesser?.name}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.roundEndsAt} prefix="剩餘 " />
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'headsup', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {game.status === 'SETUP' && (
          <>
            <div style={{ fontSize: '2.8rem' }}>📱🙆‍♂️</div>
            <h3 style={{ fontSize: '1.35rem' }}>
              請 {guesser?.name} 喺手機揀好主題放上額頭，再撳「開始 60 秒」！
            </h3>
            <p style={{ color: 'var(--text-muted)' }}>大電視唔會顯示當前題目字眼，防止偷睇！</p>
          </>
        )}

        {game.status === 'ACTIVE' && (
          <>
            <div style={{ fontSize: '1.1rem', color: 'var(--accent-gold)' }}>🙈 猜題進行中（大電視保密當前字卡）</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 28 }}>
              <div>
                <div style={{ fontSize: '2.8rem', fontWeight: 900, color: 'var(--accent-emerald)' }}>
                  {game.correctWords.length}
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>已答啱 ✅</div>
              </div>
              <div>
                <div style={{ fontSize: '2.8rem', fontWeight: 900, color: 'var(--accent-coral)' }}>
                  {game.passedWords.length}
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>已跳過 ⏭️</div>
              </div>
            </div>
          </>
        )}

        {game.status === 'ROUND_END' && (
          <>
            <h3 style={{ fontSize: '1.5rem', color: 'var(--accent-gold-strong)' }}>
              ⏱️ 夠鐘！{guesser?.name} 估啱 {game.correctWords.length} 題！
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {game.correctWords.map((w, idx) => (
                <span key={idx} className="status-chip status-chip--live">✅ {w}</span>
              ))}
              {game.passedWords.map((w, idx) => (
                <span key={idx} className="status-chip">⏭️ {w}</span>
              ))}
            </div>
            <div>
              <button
                className="btn btn-gold"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'headsup', op: 'NEXT_PLAYER' })}
              >
                ➡️ 輪下一位隊友
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function TvSongQuizStage({ state, game, dispatch }: TvGameProps<SongQuizGameState>) {
  const fastest = game.buzzes[0];
  const votes = Object.values(game.judgeVotes);
  const yes = votes.filter((v) => v === 'correct').length;
  const no = votes.filter((v) => v === 'wrong').length;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🎤 Emoji 估歌仔・第 {game.round} 首</h2>
          <span className="status-chip">{game.clueTitle}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'songquiz', op: 'NEXT_ROUND' })}
          >
            ⏭️ 下一首
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'songquiz', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="display-heading" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', fontWeight: 900, letterSpacing: '0.08em' }}>
          {game.cluePrompt}
        </div>

        {game.hintStage >= 1 && (
          <div style={{ color: 'var(--accent-cobalt)', fontWeight: 700 }}>💡 貼士 1：{game.hint1}</div>
        )}
        {game.hintStage >= 2 && (
          <div style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>🔥 貼士 2：{game.hint2}</div>
        )}

        {game.status === 'OPEN_BUZZ' && (
          <div style={{ fontSize: '1.2rem', color: 'var(--accent-emerald)', fontWeight: 800 }}>
            🟢 搶答閘口開放中！睇 Emoji 估出唯一歌名即刻搶咪！
          </div>
        )}

        {game.status === 'JUDGING' && fastest && (
          <div style={{ padding: 18, borderRadius: 14, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.35)' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 900 }}>
              🚨 #1 最快搶到：{fastest.playerName}！
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              請大聲講出唯一正確歌名！全場其他手機公投：✅ 答啱 ({yes}) vs ❌ 答錯 ({no})
            </p>
            {game.buzzes.length > 1 && (
              <div style={{ marginTop: 8, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                手速榜：{game.buzzes.map((b, idx) => `#${idx + 1} ${b.playerName}`).join(' → ')}
              </div>
            )}
          </div>
        )}

        {game.status === 'REVEALED' && (
          <div style={{ padding: 18, borderRadius: 14, background: 'rgba(16,185,129,0.12)' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 900 }}>{game.lastOutcome}</div>
            <div style={{ color: 'var(--accent-gold-strong)', marginTop: 6, fontWeight: 800, fontSize: '1.2rem' }}>
              唯一正確歌名：{game.answer}
            </div>
          </div>
        )}
      </div>

      {Object.keys(state.players).length > 0 && game.status === 'OPEN_BUZZ' && (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          共 {Object.keys(state.players).length} 位玩家準備搶答中…
        </div>
      )}
    </div>
  );
}

export function TvBlind10Stage({ state, game, dispatch }: TvGameProps<Blind10GameState>) {
  const players = Object.values(state.players);
  const subCount = Object.keys(game.submissions).length;
  const ranked = Object.entries(game.submissions)
    .map(([pid, s]) => ({ player: state.players[pid], ...s }))
    .filter((x) => Boolean(x.player))
    .sort((a, b) => a.diffMs - b.diffMs);

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>
            ⏱️ 盲數 {(game.targetMs / 1000).toFixed(2)} 秒心戰大賽・第 {game.round} 局
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>手機按開始後 2 秒數字隱形！最準 +4 籌碼，包尾飲 1 杯！</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.roundDeadline} />
          {game.status === 'RUNNING' && (
            <button
              className="btn btn-surface btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'blind10', op: 'FORCE_REVEAL' })}
            >
              📣 立即開獎
            </button>
          )}
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'blind10', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      {game.status === 'RUNNING' ? (
        <div className="surface-inset" style={{ padding: 32, textAlign: 'center' }}>
          <div className="blind-clock">{(game.targetMs / 1000).toFixed(2)}s</div>
          <p style={{ color: 'var(--accent-gold)', fontWeight: 700, marginTop: 10 }}>
            已鎖定成績：{subCount} / {players.length} 人
          </p>
          <div className="player-tile-grid" style={{ marginTop: 18 }}>
            {players.map((p) => {
              const done = Boolean(game.submissions[p.id]);
              return (
                <div key={p.id} className={`player-tile ${done ? 'player-tile--ready' : ''}`}>
                  <span>{p.avatar} {p.name}</span>
                  <span>{done ? '✅ 已停錶' : '⏱️ 默數中'}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="surface-inset" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3>🏆 誤差龍虎榜</h3>
            <button
              className="btn btn-gold btn-sm"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'blind10', op: 'NEXT_ROUND' })}
            >
              ➡️ 開下一局
            </button>
          </div>
          {ranked.map((r, idx) => (
            <div
              key={r.player.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 10,
                background: idx === 0 ? 'rgba(232,184,90,0.16)' : 'rgba(255,255,255,0.04)',
              }}
            >
              <strong>
                #{idx + 1} {r.player.avatar} {r.player.name}
                {idx === 0 ? ' 👑 神人 (+4 籌碼)' : idx === ranked.length - 1 && ranked.length >= 2 ? ' 🍻 包尾罰飲' : ''}
              </strong>
              <span className="mono">
                {(r.elapsedMs / 1000).toFixed(2)}s（誤差 {(r.diffMs / 1000).toFixed(2)}s）
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
