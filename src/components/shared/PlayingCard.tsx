import type { PlayingCardData } from '../../types/game';

interface PlayingCardProps {
  card: PlayingCardData;
  small?: boolean;
}

export function PlayingCard({ card, small = false }: PlayingCardProps) {
  return (
    <div
      className={`playing-card ${small ? 'playing-card--sm' : ''} ${
        card.color === 'red' ? 'playing-card--red' : ''
      }`}
    >
      <div className="playing-card-corner">
        <span style={{ fontSize: small ? '1rem' : '1.35rem' }}>{card.rank}</span>
        <span style={{ fontSize: small ? '0.9rem' : '1.15rem' }}>{card.suit}</span>
      </div>
      <div className="playing-card-center">{card.suit}</div>
      <div className="playing-card-corner playing-card-corner--bottom">
        <span style={{ fontSize: small ? '1rem' : '1.35rem' }}>{card.rank}</span>
        <span style={{ fontSize: small ? '0.9rem' : '1.15rem' }}>{card.suit}</span>
      </div>
    </div>
  );
}
