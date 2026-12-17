import type { McLine } from '../../types/game';

interface McSubtitleBarProps {
  mcLine: McLine;
  voiceEnabled: boolean;
}

const MOOD_ICONS: Record<McLine['mood'], string> = {
  welcome: '🎙️',
  hype: '🔥',
  suspense: '🕵️',
  warning: '🚨',
  celebrate: '👑',
  calm: '🤖',
};

export function McSubtitleBar({ mcLine, voiceEnabled }: McSubtitleBarProps) {
  return (
    <div className="mc-bar-wrap">
      <div className="mc-bar" role="status" aria-live="polite">
        <div className="mc-avatar" aria-hidden="true">
          {MOOD_ICONS[mcLine.mood]}
        </div>
        <div className="mc-copy">
          <div className="mc-label">
            <span>AI 系統司儀廣播</span>
            {voiceEnabled && (
              <span className="voice-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
          </div>
          <p className="mc-text">{mcLine.text}</p>
        </div>
      </div>
    </div>
  );
}
