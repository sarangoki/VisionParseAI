/**
 * EntityHighlighter — highlights search terms and entities in text.
 */

export default function EntityHighlighter({ text, searchTerm = '', entities = [] }) {
  if (!text) return null;

  // If there's a search term, highlight it
  if (searchTerm) {
    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);

    return (
      <span>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <mark key={i} className="bg-warning-400/30 text-warning-500 rounded px-0.5 font-semibold">
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  }

  return <span>{text}</span>;
}
