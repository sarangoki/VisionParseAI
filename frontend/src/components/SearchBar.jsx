/**
 * SearchBar — search within extracted text.
 */

import { HiOutlineSearch, HiOutlineX } from 'react-icons/hi';

export default function SearchBar({ value, onChange }) {
  return (
    <div className="relative">
      <HiOutlineSearch
        size={16}
        className="absolute left-3 top-1/2 -translate-y-1/2"
        style={{ color: 'var(--text-muted)' }}
      />
      <input
        type="text"
        placeholder="Search within text..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 pr-8 py-2 rounded-lg text-sm outline-none transition-all"
        style={{
          background: 'var(--bg-tertiary)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-color)',
        }}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
        >
          <HiOutlineX size={14} />
        </button>
      )}
    </div>
  );
}
