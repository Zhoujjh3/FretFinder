import './Round.css';
import './GameSummary.css';

interface GameSummaryProps {
  score: number;
  total: number;
  onPlayAgain: () => void;
  onMenu: () => void;
}

export default function GameSummary({ score, total, onPlayAgain, onMenu }: GameSummaryProps) {
  const pct = total === 0 ? 0 : Math.round((score / total) * 100);

  return (
    <div className="summary">
      <h1>Game Over</h1>
      <p className="summary__score">
        {score} / {total}
      </p>
      <p className="summary__pct">{pct}% correct</p>

      <div className="summary__actions">
        <button type="button" className="round__button" onClick={onPlayAgain}>
          Play Again
        </button>
        <button type="button" className="round__button round__button--ghost" onClick={onMenu}>
          Back to Menu
        </button>
      </div>
    </div>
  );
}
