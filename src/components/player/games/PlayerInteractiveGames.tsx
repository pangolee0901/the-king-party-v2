import { useEffect, useRef, useState } from 'react';
import { HEADSUP_DECKS } from '../../../data/gameContent';
import type {
  Blind10GameState,
  HeadsUpGameState,
  PlayerAction,
  RoomState,
  SongQuizGameState,
} from '../../../types/game';
import { CountdownBadge } from '../../shared/CountdownBadge';

interface PlayerGameProps<T> {
  state: RoomState;
  game: T;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

export function PlayerHeadsUpControls({ state, game, playerId, sendAction }: PlayerGameProps<HeadsUpGameState>) {
  const isGuesser = game.guesserId === playerId;
  const guesser = game.guesserId ? state.players[game.guesserId] : null;
  const currentWord = game.words[game.wordIndex % Math.max(1, game.words.length)] ?? '準備中';

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🤪 放頭頂估人物</strong>
        <CountdownBadge deadline={game.roundEndsAt} />
      </div>

      {game.status === 'SETUP' && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {HEADSUP_DECKS.map((d) => (
              <button
                key={d.id}
                className={`cat-pill ${game.deckId === d.id ? 'active' : ''}`}
                onClick={() =>
                  void sendAction({ type: 'GAME_ACTION', gameId: 'headsup', op: 'SET_DECK', payload: { deckId: d.id } })
                }
              >
                {d.emoji} {d.name}
              </button>
            ))}
          </div>

          {isGuesser ? (
            <button
              className="btn btn-gold btn-lg btn-block"
              onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'headsup', op: 'START_ROUND' })}
            >
              📱 放上額頭・開始 60 秒！
            </button>
          ) : (
            <div className="surface-inset" style={{ padding: 14, textAlign: 'center' }}>
              猜題手係 <strong>{guesser?.name}</strong>！或者你可以：
              <button
                className="btn btn-surface btn-sm"
                style={{ marginLeft: 8 }}
                onClick={() =>
                  void sendAction({
                    type: 'GAME_ACTION',
                    gameId: 'headsup',
                    op: 'PICK_GUESSER',
                    payload: { guesserId: playerId },
                  })
                }
              >
                🙋 我嚟估！
              </button>
            </div>
          )}
        </>
      )}

      {game.status === 'ACTIVE' && isGuesser && (
        <div className="forehead-card">
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            面向隊友！已答啱 {game.correctWords.length} 題
          </div>
          <div className="forehead-word">{currentWord}</div>
          <div className="forehead-split-btns">
            <button
              className="btn btn-surface"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'headsup',
                  op: 'MARK_WORD',
                  payload: { result: 'pass' },
                })
              }
            >
              ⏭️ PASS
            </button>
            <button
              className="btn btn-emerald"
              onClick={() =>
                void sendAction({
                  type: 'GAME_ACTION',
                  gameId: 'headsup',
                  op: 'MARK_WORD',
                  payload: { result: 'correct' },
                })
              }
            >
              ✅ 答啱！
            </button>
          </div>
        </div>
      )}

      {game.status === 'ACTIVE' && !isGuesser && (
        <div className="surface-inset" style={{ padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>🎭 快啲望住 {guesser?.name} 額頭俾貼士！</div>
          <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>千祈唔好講中題目入面任何一個字！</p>
        </div>
      )}

      {game.status === 'ROUND_END' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'headsup', op: 'NEXT_PLAYER' })}
        >
          ➡️ 輪下一位隊友猜題
        </button>
      )}
    </div>
  );
}

export function PlayerSongQuizControls({ game, playerId, sendAction }: PlayerGameProps<SongQuizGameState>) {
  const fastest = game.buzzes[0];
  const iAmFastest = fastest?.playerId === playerId;
  const myJudgeVote = game.judgeVotes[playerId];

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🎤 Emoji 估歌仔・第 {game.round} 首</strong>
        <CountdownBadge deadline={game.phaseDeadline} />
      </div>

      <div
        className="surface-inset"
        style={{ padding: 16, textAlign: 'center', fontWeight: 800, fontSize: '2rem', letterSpacing: '0.08em' }}
      >
        {game.cluePrompt}
      </div>

      {game.status === 'OPEN_BUZZ' && (
        <button
          className="mega-buzzer-btn"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'songquiz', op: 'BUZZ' })}
        >
          🚨 估到歌名・搶答！
        </button>
      )}

      {game.status === 'JUDGING' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {iAmFastest ? (
            <div className="surface-inset" style={{ padding: 18, textAlign: 'center', borderColor: 'var(--accent-gold)' }}>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-gold-strong)' }}>
                🏆 你最快搶到！快啲大聲講出歌名！
              </div>
              <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>等待全場大家喺手機認證你答啱定答錯…</p>
            </div>
          ) : (
            <>
              <div style={{ textAlign: 'center', fontWeight: 800 }}>
                {fastest?.playerName} 搶到咪！講啱歌名定罰飲？
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  className={`btn btn-lg ${myJudgeVote === 'correct' ? 'btn-emerald' : 'btn-surface'}`}
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: 'songquiz',
                      op: 'JUDGE',
                      payload: { verdict: 'correct' },
                    })
                  }
                >
                  ✅ 答啱 (+3)
                </button>
                <button
                  className={`btn btn-lg ${myJudgeVote === 'wrong' ? 'btn-crimson' : 'btn-surface'}`}
                  onClick={() =>
                    void sendAction({
                      type: 'GAME_ACTION',
                      gameId: 'songquiz',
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="surface-inset" style={{ padding: 12, textAlign: 'center' }}>
            <strong style={{ color: 'var(--accent-gold-strong)', fontSize: '1.08rem' }}>
              唯一正確歌名：{game.answer}
            </strong>
          </div>
          <button
            className="btn btn-gold btn-block"
            onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'songquiz', op: 'NEXT_ROUND' })}
          >
            ➡️ 下一首 Emoji
          </button>
        </div>
      )}
    </div>
  );
}

export function PlayerBlind10Controls({ game, playerId, sendAction }: PlayerGameProps<Blind10GameState>) {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef<number>(0);

  const mySub = game.submissions[playerId];

  useEffect(() => {
    setRunning(false);
    setElapsedMs(0);
  }, [game.round, game.targetMs]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    const step = () => {
      setElapsedMs(performance.now() - startRef.current);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [running]);

  const handleStart = () => {
    startRef.current = performance.now();
    setElapsedMs(0);
    setRunning(true);
  };

  const handleStop = () => {
    const finalMs = Math.round(performance.now() - startRef.current);
    setElapsedMs(finalMs);
    setRunning(false);
    void sendAction({
      type: 'GAME_ACTION',
      gameId: 'blind10',
      op: 'SUBMIT',
      payload: { elapsedMs: finalMs },
    });
  };

  const hidden = running && elapsedMs >= 2000;

  return (
    <div className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>⏱️ 盲數 {(game.targetMs / 1000).toFixed(2)}s</strong>
        <div style={{ display: 'flex', gap: 6 }}>
          {([7770, 10000, 15000] as const).map((ms) => (
            <button
              key={ms}
              className={`cat-pill ${game.targetMs === ms ? 'active' : ''}`}
              onClick={() =>
                void sendAction({ type: 'GAME_ACTION', gameId: 'blind10', op: 'SET_TARGET', payload: { targetMs: ms } })
              }
            >
              {(ms / 1000).toFixed(2)}s
            </button>
          ))}
        </div>
      </div>

      <div className="surface-inset" style={{ padding: 24, textAlign: 'center' }}>
        <div className="blind-clock">
          {mySub
            ? `${(mySub.elapsedMs / 1000).toFixed(2)}s`
            : hidden
              ? '🙈 ??.??s'
              : `${(elapsedMs / 1000).toFixed(2)}s`}
        </div>
        {hidden && (
          <p style={{ color: 'var(--accent-coral)', fontWeight: 700, marginTop: 6 }}>
            數字已隱形！心入面繼續默數！
          </p>
        )}
      </div>

      {game.status === 'RUNNING' && !mySub && (
        !running ? (
          <button className="btn btn-gold btn-lg btn-block" style={{ minHeight: 84 }} onClick={handleStart}>
            ▶️ 撳呢度開始盲數！
          </button>
        ) : (
          <button className="btn btn-crimson btn-lg btn-block" style={{ minHeight: 94 }} onClick={handleStop}>
            ⏹️ 感覺夠鐘・即刻停錶！
          </button>
        )
      )}

      {mySub && game.status === 'RUNNING' && (
        <div style={{ textAlign: 'center', color: 'var(--accent-emerald)', fontWeight: 800 }}>
          ✅ 你已停喺 {(mySub.elapsedMs / 1000).toFixed(2)}s！等待全場完成開獎…
        </div>
      )}

      {game.status === 'REVEALED' && (
        <button
          className="btn btn-gold btn-block"
          onClick={() => void sendAction({ type: 'GAME_ACTION', gameId: 'blind10', op: 'NEXT_ROUND' })}
        >
          ➡️ 玩下一局
        </button>
      )}
    </div>
  );
}
