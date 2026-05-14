/**
 * ConfidenceBar — visual indicator of OCR confidence score.
 */

export default function ConfidenceBar({ score = 0 }) {
  const getColor = (s) => {
    if (s >= 80) return '#10b981'; // green (high confidence)
    if (s >= 60) return '#f59e0b'; // yellow (medium)
    return '#ef4444'; // red (low)
  };

  return (
    <div className="confidence-bar">
      <div
        className="confidence-fill"
        style={{
          width: `${Math.min(score, 100)}%`,
          background: `linear-gradient(90deg, ${getColor(score)}88, ${getColor(score)})`,
        }}
      />
    </div>
  );
}
