import type { DanmakuItem } from '../../types/game';

interface DanmakuLayerProps {
  items: DanmakuItem[];
}

export function DanmakuLayer({ items }: DanmakuLayerProps) {
  if (items.length === 0) return null;

  return (
    <div className="danmaku-layer" aria-live="polite">
      {items.map((item, idx) => {
        const laneTop = 10 + (idx % 4) * 38;
        return (
          <div
            key={item.id}
            className="danmaku-item"
            style={{ top: `${laneTop}px` }}
          >
            <span>{item.avatar} </span>
            <strong style={{ color: 'var(--accent-gold-strong)' }}>{item.playerName}：</strong>
            <span>{item.text}</span>
          </div>
        );
      })}
    </div>
  );
}
