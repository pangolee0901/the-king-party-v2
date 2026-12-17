import type {
  BombGameState,
  KingsCupGameState,
  NhieGameState,
  PlayerAction,
  RideTheBusGameState,
  RoomState,
  TabooGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';
import { PlayingCard } from '../../shared/PlayingCard';

interface TvGameProps<T> {
  state: RoomState;
  game: T;
  dispatch: (action: PlayerAction) => void;
}

export function TvTabooStage({ state, game, dispatch }: TvGameProps<TabooGameState>) {
  const modeNames = { trap: '設局引戰（唔知自己字）', avoid: '自覺避雷（自己睇自己）', smuggle: '秘密偷渡（講完即贏）' };

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🗣️ 傾計禁語地雷・{modeNames[game.mode]}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            所有禁語與動作地雷已私密派發去玩家手機，大電視絕不劇透！捉到邊個中招即喺手機舉報！
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'taboo', op: 'REFRESH_ALL' })}
          >
            🔄 全場換新詞
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'taboo', op: 'FINISH' })}
          >
            🏁 結算此局
          </button>
        </div>
      </div>

      <div className="game-stage-columns">
        <div className="surface-inset" style={{ padding: 18 }}>
          <h3 style={{ marginBottom: 12, color: 'var(--accent-gold)' }}>👥 玩家禁語狀態（防劇透模式）</h3>
          <div className="player-tile-grid">
            {Object.values(state.players).map((p) => {
              const assign = game.assignments[p.id];
              return (
                <div key={p.id} className="player-tile">
                  <div>
                    <div style={{ fontWeight: 800 }}>{p.avatar} {p.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {assign?.action ? '🎭 含動作地雷' : '💬 純語言地雷'}
                    </div>
                  </div>
                  <span className="status-chip mono">中招 {assign?.hits ?? 0}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-inset" style={{ padding: 18 }}>
          <h3 style={{ marginBottom: 12, color: 'var(--accent-coral)' }}>💥 最近中招戰況</h3>
          {game.recentHits.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>暫時未有人失守，傾計繼續試探大家底線！</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {game.recentHits.map((h) => (
                <div key={h.id} style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.12)' }}>
                  <strong>{h.victimName}</strong> 講中「<span style={{ color: 'var(--accent-gold-strong)' }}>{h.word}</span>」
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>（{h.reporterName} 舉報）</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TvKingsCupStage({ state, game, dispatch }: TvGameProps<KingsCupGameState>) {
  const turnPlayer = game.currentTurnPlayerId ? state.players[game.currentTurnPlayerId] : null;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🥂 國王杯 King's Cup</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            剩餘 {game.deck.length} 張牌 ｜ 已抽國王 K：<strong style={{ color: 'var(--accent-gold-strong)' }}>{game.kingsDrawn} / 4</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.turnDeadline} prefix="輪到抽牌 " />
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'kingscup', op: 'RESHUFFLE' })}
          >
            🔄 重新洗牌
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'kingscup', op: 'FINISH' })}
          >
            🏁 結束國王杯
          </button>
        </div>
      </div>

      <div className="game-stage-columns">
        <div
          className="surface-inset"
          style={{
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            textAlign: 'center',
          }}
        >
          {game.currentCard ? (
            <>
              <PlayingCard card={game.currentCard} />
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                由 {game.lastDrawerName} 抽出
              </div>
              <h3 style={{ fontSize: '1.4rem', color: 'var(--accent-gold-strong)' }}>
                {game.lastRuleTitle}
              </h3>
              <p style={{ fontSize: '1.05rem', maxWidth: '42ch' }}>{game.lastRuleDesc}</p>
            </>
          ) : (
            <div style={{ padding: '42px 16px' }}>
              <div style={{ fontSize: '3rem', marginBottom: 10 }}>🃏</div>
              <p style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                等待 {turnPlayer?.avatar} {turnPlayer?.name ?? '第一位玩家'} 喺手機抽第一張牌！
              </p>
            </div>
          )}
        </div>

        <div className="surface-inset" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ color: 'var(--accent-gold)' }}>👑 國王杯進度</h3>
          <div style={{ display: 'flex', gap: 10 }}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  padding: '12px 8px',
                  borderRadius: 10,
                  textAlign: 'center',
                  background: i < game.kingsDrawn ? 'rgba(232,184,90,0.22)' : 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--border-subtle)',
                  fontWeight: 800,
                }}
              >
                {i < game.kingsDrawn ? '👑 K' : '⬜'}
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {game.kingHolders[i] ?? (i === 3 ? '爆杯!' : '未出')}
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--accent-cobalt)', fontWeight: 700 }}>
              {game.finished ? '本副牌已完結' : '下一棒輪候中'}
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, marginTop: 4 }}>
              {game.finished ? '🎉 第 4 張 K 已出現！' : `${turnPlayer?.avatar ?? ''} ${turnPlayer?.name ?? '準備中'}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TvBombStage({ state, game, dispatch }: TvGameProps<BombGameState>) {
  const holder = game.holderId ? state.players[game.holderId] : null;

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>💣 隨機定時炸彈・第 {game.round} 局</h2>
          <p style={{ color: 'var(--text-secondary)' }}>講出啱題目嘅答案即喺手機傳俾下一個！心跳聲越急代表就嚟爆！</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'bomb', op: 'NEW_TOPIC' })}
          >
            🔀 換題目
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'bomb', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--accent-gold)', fontWeight: 800 }}>題目</div>
        <div className="display-heading" style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.5rem)', fontWeight: 900 }}>
          「{game.topic}」
        </div>

        <div
          className={`bomb-orb ${
            game.status === 'TICKING'
              ? 'bomb-orb--ticking'
              : game.status === 'EXPLODED'
                ? 'bomb-orb--exploded'
                : ''
          }`}
        >
          {game.status === 'EXPLODED' ? '💥' : '💣'}
        </div>

        {game.status === 'READY' && (
          <div>
            <p style={{ fontSize: '1.15rem', marginBottom: 12 }}>
              目前持有者：<strong>{holder?.avatar} {holder?.name}</strong>
            </p>
            <button
              className="btn btn-gold btn-lg"
              onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'bomb', op: 'START_BOMB' })}
            >
              🔥 馬上點火開炸！
            </button>
          </div>
        )}

        {game.status === 'TICKING' && (
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-coral)' }}>
              炸彈持有者：{holder?.avatar} {holder?.name}（已傳 {game.passCount} 手）
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              大聲講出答案後即刻喺手機撳「傳俾下一個」！
            </p>
          </div>
        )}

        {game.status === 'EXPLODED' && (
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#fca5a5' }}>
              💥 BOOM！{game.lastExplodedName} 炸中罰飲 1 杯！
            </div>
            <div style={{ marginTop: 14 }}>
              <button
                className="btn btn-gold btn-lg"
                onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'bomb', op: 'NEXT_ROUND' })}
              >
                ➡️ 開下一回合
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TvNhieStage({ state, game, dispatch }: TvGameProps<NhieGameState>) {
  const players = Object.values(state.players);
  const answeredCount = Object.keys(game.responses).length;
  const didDrinkPlayers = players.filter((p) => game.responses[p.id] === 'did');

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🙊 真心話酒局・第 {game.round} 題</h2>
          <span className="status-chip">{game.category}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.phaseDeadline} />
          <button
            className="btn btn-surface btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'nhie', op: 'NEXT_PROMPT' })}
          >
            ⏭️ 立即開估 / 下一題
          </button>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'nhie', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 30, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <p className="display-heading" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.3rem)', fontWeight: 900 }}>
          「{game.prompt}」
        </p>

        {game.phase === 'VOTING' ? (
          <div style={{ color: 'var(--accent-gold-strong)', fontWeight: 700, fontSize: '1.1rem' }}>
            手機秘密作答中：{answeredCount} / {players.length} 人已提交
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <h3 style={{ color: 'var(--accent-coral)', fontSize: '1.3rem' }}>
              🍻 做過要罰飲：{didDrinkPlayers.length} 人
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              {didDrinkPlayers.length === 0 ? (
                <span className="status-chip">😇 全場一致清白！</span>
              ) : (
                didDrinkPlayers.map((p) => (
                  <span key={p.id} className="status-chip status-chip--local" style={{ fontSize: '1rem', padding: '8px 14px' }}>
                    {p.avatar} {p.name} 🍻
                  </span>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TvRideTheBusStage({ state, game, dispatch }: TvGameProps<RideTheBusGameState>) {
  const rider = game.riderId ? state.players[game.riderId] : null;
  const stageLabels = ['紅定黑？', '大定細？', '中間定外面？', '邊隻花色？'];

  return (
    <div className="surface-card game-stage-panel">
      <div className="game-stage-head">
        <div>
          <h2 className="display-heading" style={{ fontSize: '1.6rem' }}>🚌 搭巴士地獄四關</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            當前乘客：<strong>{rider?.avatar} {rider?.name}</strong> ｜ 第 {game.stage} 關（失誤罰 {game.multiplier} 啖/杯）
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <CountdownBadge deadline={game.stageDeadline} />
          <button
            className="btn btn-gold btn-sm"
            onClick={() => dispatch({ type: 'GAME_ACTION', gameId: 'card_ridethebus', op: 'FINISH' })}
          >
            🏁 結束遊戲
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[0, 1, 2, 3].map((idx) => {
          const card = game.cards[idx];
          const isCurrent = game.status === 'GUESSING' && game.stage - 1 === idx;
          return (
            <div
              key={idx}
              className="surface-inset"
              style={{
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                borderColor: isCurrent ? 'var(--accent-gold)' : undefined,
              }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: isCurrent ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
                第 {idx + 1} 關：{stageLabels[idx]}
              </div>
              {card ? (
                <PlayingCard card={card} small />
              ) : (
                <div
                  style={{
                    width: 84,
                    height: 118,
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px dashed var(--border-strong)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                  }}
                >
                  {isCurrent ? '❓' : '🃏'}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {game.lastResultText && (
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            background: game.status === 'VICTORY' ? 'rgba(16,185,129,0.14)' : 'rgba(232,184,90,0.12)',
            textAlign: 'center',
            fontWeight: 800,
            fontSize: '1.08rem',
          }}
        >
          {game.lastResultText}
        </div>
      )}
    </div>
  );
}
