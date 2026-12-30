const PATHS: Record<string, string> = {
  Electronics: 'M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3M6 6h12v12H6zM10 10h4v4h-4z',
  Computing: 'M4 5h16v11H4zM2 20h20M9 16v4M15 16v4',
  Measurement: 'M3 12h4l2-6 4 12 2-6h6',
  Media: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  Fabrication: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  Networking: 'M12 4v6M5 20v-4h14v4M12 10v6M9 3h6v4H9z',
};
const FALLBACK = 'M10 3h4M11 3v6l-6 10a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-6-10V3';

export default function CategoryIcon({ category, className = 'size-6' }: { category: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={PATHS[category] ?? FALLBACK} />
    </svg>
  );
}
