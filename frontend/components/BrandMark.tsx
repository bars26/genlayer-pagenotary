/** PageNotary mark: a page with a round notary stamp on it. */
export function BrandMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} role="img" aria-label="PageNotary">
      <rect width="32" height="32" rx="7" fill="#23211D" />
      <path d="M8 6h11l5 5v15H8z" fill="#F4F0E6" />
      <path d="M19 6v5h5" fill="#D6CEBC" />
      <path d="M11 13h8M11 16.5h6" stroke="#8C8578" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="21" cy="22" r="6" fill="#2B4C7E" stroke="#23211D" strokeWidth="1.5" />
      <path d="M18.4 22.1l1.8 1.8 3.4-3.6" fill="none" stroke="#F4F0E6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
