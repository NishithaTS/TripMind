import React from 'react';

export const BrandMark: React.FC = () => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="16" cy="16" r="14.5" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M16 5.5L19.5 16L16 26.5L12.5 16L16 5.5Z" fill="#1D4ED8" />
        <circle cx="16" cy="16" r="2.2" fill="#FBF9F5" />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight text-[#1C1917]">
        TripMind
      </span>
    </span>
  );
};
