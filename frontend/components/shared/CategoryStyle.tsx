const CARD_BG: Record<string, string> = {
  tech: 'bg-lilac',
  social: 'bg-sun',
  workshop: 'bg-blush',
  music: 'bg-coral',
  career: 'bg-mint',
  movie: 'bg-peach',
  concert: 'bg-blush',
  food: 'bg-powder',
};

const FALLBACK_BG = ['bg-lilac', 'bg-sun', 'bg-powder', 'bg-blush', 'bg-coral', 'bg-mint', 'bg-peach'];

export const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Known categories get their design color; anything else gets a stable color from its name
export function categoryBg(category: string) {
  const key = category.toLowerCase();
  if (CARD_BG[key]) return CARD_BG[key];
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK_BG[hash % FALLBACK_BG.length];
}

export function CategoryIcon({ category, size = 22 }: { category: string; size?: number }) {
  const c = category.toLowerCase();
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  if (c === 'tech')
    return (
      <svg {...props}>
        <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" />
      </svg>
    );
  if (c === 'social')
    return (
      <svg {...props}>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0014 0M12 18v3" />
      </svg>
    );
  if (c === 'workshop')
    return (
      <svg {...props}>
        <rect x="3" y="4" width="8" height="16" rx="2" />
        <rect x="13" y="4" width="8" height="7" rx="2" />
        <rect x="13" y="14" width="8" height="6" rx="2" />
      </svg>
    );
  if (c === 'music')
    return (
      <svg {...props}>
        <path d="M5 18v-6M9 18V6M13 18v-8M17 18V8M21 18v-4" />
      </svg>
    );
  if (c === 'career')
    return (
      <svg {...props}>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2" />
      </svg>
    );
  if (c === 'movie')
    return (
      <svg {...props}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M10 9l5 3-5 3z" fill="currentColor" />
      </svg>
    );
  // concert and any other category: star
  return (
    <svg {...props}>
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" />
    </svg>
  );
}