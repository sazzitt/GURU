/**
 * Custom metallic SVG Rank Crests (Bronze -> Mythic) and Milestone Badge Medallions.
 * Pure inline SVG — zero external dependencies, matches smoked Liquid Glass aesthetic.
 */

const RANK_PALETTES = {
  Bronze: {
    rimA: '#F2B880',
    rimB: '#9A5B2C',
    coreA: '#6E3C1B',
    coreB: '#2E1709',
    accent: '#FFD3A6',
    glow: 'rgba(220, 140, 74, 0.45)',
  },
  Silver: {
    rimA: '#F4F8FB',
    rimB: '#8C9BA8',
    coreA: '#546472',
    coreB: '#1D2730',
    accent: '#FFFFFF',
    glow: 'rgba(210, 226, 240, 0.42)',
  },
  Gold: {
    rimA: '#FFF0A6',
    rimB: '#C78A18',
    coreA: '#8A5A0A',
    coreB: '#2D1C02',
    accent: '#FFF5C2',
    glow: 'rgba(255, 204, 68, 0.50)',
  },
  Platinum: {
    rimA: '#DDF6FF',
    rimB: '#5DA6CC',
    coreA: '#285A75',
    coreB: '#0D2230',
    accent: '#A8ECFF',
    glow: 'rgba(110, 210, 255, 0.50)',
  },
  Diamond: {
    rimA: '#F3D9FF',
    rimB: '#7E5CE6',
    coreA: '#43258A',
    coreB: '#160B36',
    accent: '#E2C9FF',
    glow: 'rgba(168, 128, 255, 0.55)',
  },
  Mythic: {
    rimA: '#9EFFC2',
    rimB: '#27B866',
    coreA: '#0E5934',
    coreB: '#062115',
    accent: '#FFE58F',
    glow: 'rgba(82, 235, 142, 0.62)',
  },
};

export function RankEmblem({ rank = 'Bronze', size = 56, locked = false }) {
  const p = RANK_PALETTES[rank] || RANK_PALETTES.Bronze;
  const uid = `rank-${rank.toLowerCase()}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label={`${rank} rank crest`}
      className={`shrink-0 transition-transform duration-200 ${locked ? 'opacity-45 grayscale' : ''}`}
      style={locked ? undefined : { filter: `drop-shadow(0 4px 12px ${p.glow})` }}
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.rimA} />
          <stop offset="100%" stopColor={p.rimB} />
        </linearGradient>
        <linearGradient id={`${uid}-core`} x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.coreA} />
          <stop offset="100%" stopColor={p.coreB} />
        </linearGradient>
      </defs>

      {rank === 'Mythic' && (
        <circle cx="32" cy="32" r="29" stroke={`url(#${uid}-rim)`} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
      )}

      {/* Shield / Crest Outer Silhouette */}
      {rank === 'Diamond' ? (
        <>
          <polygon points="32,4 58,24 32,60 6,24" fill={`url(#${uid}-rim)`} />
          <polygon points="32,9 52,25 32,54 12,25" fill={`url(#${uid}-core)`} />
          <polygon points="32,9 42,25 32,54 22,25" fill={p.accent} opacity="0.16" />
          <polygon points="12,25 52,25 32,19" fill={p.accent} opacity="0.28" />
        </>
      ) : rank === 'Gold' || rank === 'Mythic' ? (
        <>
          <polygon
            points="32,5 55,18 55,46 32,59 9,46 9,18"
            fill={`url(#${uid}-rim)`}
          />
          <polygon
            points="32,9.5 51,20.5 51,43.5 32,54.5 13,43.5 13,20.5"
            fill={`url(#${uid}-core)`}
          />
          <polygon
            points="32,9.5 51,20.5 32,32 13,20.5"
            fill={p.accent}
            opacity="0.14"
          />
        </>
      ) : (
        <>
          <path
            d="M32 5 L54 13 V31 C54 45 43.5 54.5 32 59 C20.5 54.5 10 45 10 31 V13 L32 5 Z"
            fill={`url(#${uid}-rim)`}
          />
          <path
            d="M32 9.5 L49.5 16 V30.5 C49.5 42 41 50 32 54 C23 50 14.5 42 14.5 30.5 V16 L32 9.5 Z"
            fill={`url(#${uid}-core)`}
          />
          <path
            d="M32 9.5 L49.5 16 V24 L32 32 L14.5 24 V16 Z"
            fill={p.accent}
            opacity="0.14"
          />
        </>
      )}

      {/* Center Emblem per Rank */}
      {rank === 'Bronze' && (
        <path d="M22 30 L32 38 L42 30" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {rank === 'Silver' && (
        <>
          <path d="M21 25 L32 33 L43 25" stroke={p.accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 34 L32 42 L43 34" stroke={p.accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {rank === 'Gold' && (
        <polygon
          points="32,19 35.5,27 44,27.5 37.5,33 39.5,41.5 32,37 24.5,41.5 26.5,33 20,27.5 28.5,27"
          fill={p.accent}
        />
      )}
      {rank === 'Platinum' && (
        <>
          <path d="M20 22 L32 30 L44 22" stroke={p.accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 30 L32 38 L44 30" stroke={p.accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="32,40 36,44 32,48 28,44" fill={p.accent} />
        </>
      )}
      {rank === 'Diamond' && (
        <polygon points="32,20 40,28 32,41 24,28" fill={p.accent} />
      )}
      {rank === 'Mythic' && (
        <>
          {/* Crown */}
          <path
            d="M21 25 L24 16 L29 22 L32 14 L35 22 L40 16 L43 25 Z"
            fill={p.accent}
          />
          {/* Core Star */}
          <polygon
            points="32,27 35,34 42,35 36.5,39.5 38,46 32,42.5 26,46 27.5,39.5 22,35 29,34"
            fill="#8CF5B2"
          />
        </>
      )}

      {/* Subtle top specular gleam */}
      <ellipse cx="32" cy="14" rx="10" ry="2.2" fill="#FFFFFF" opacity="0.28" />
    </svg>
  );
}

const TIER_RING_PALETTES = {
  Starter: { rimA: '#E8F0EC', rimB: '#86998E', coreA: '#2D4237', coreB: '#121D17', accent: '#B8F5CE', glow: 'rgba(140,245,178,0.32)' },
  Bronze: { rimA: '#F5C18A', rimB: '#9E5C2A', coreA: '#5A3317', coreB: '#211207', accent: '#FFD4A3', glow: 'rgba(220,140,74,0.44)' },
  Silver: { rimA: '#E6F4FF', rimB: '#5B9BD5', coreA: '#1F4B70', coreB: '#0C1E2E', accent: '#A8DCFF', glow: 'rgba(108,184,255,0.46)' },
  Gold: { rimA: '#FFF1A8', rimB: '#C98A16', coreA: '#6E4609', coreB: '#261703', accent: '#FFF3B0', glow: 'rgba(255,208,74,0.52)' },
};

export function BadgeMedallion({ code, tier = 'Starter', unlocked = false, size = 64 }) {
  const p = TIER_RING_PALETTES[tier] || TIER_RING_PALETTES.Starter;
  const uid = `badge-${code}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      aria-label={`${code} ${tier} badge`}
      className={`shrink-0 transition-transform duration-200 ${unlocked ? '' : 'opacity-45 grayscale'}`}
      style={unlocked ? { filter: `drop-shadow(0 6px 14px ${p.glow})` } : undefined}
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="10" y1="8" x2="62" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.rimA} />
          <stop offset="100%" stopColor={p.rimB} />
        </linearGradient>
        <linearGradient id={`${uid}-core`} x1="16" y1="14" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.coreA} />
          <stop offset="100%" stopColor={p.coreB} />
        </linearGradient>
      </defs>

      {/* Outer scalloped/metallic coin rim */}
      <circle cx="36" cy="36" r="32" fill={`url(#${uid}-rim)`} />
      <circle cx="36" cy="36" r="27" fill={`url(#${uid}-core)`} />
      <circle cx="36" cy="36" r="24" stroke={p.rimA} strokeWidth="1" strokeDasharray="2 3" opacity="0.55" />

      {/* Top sheen arc */}
      <path d="M18 22 A22 22 0 0 1 54 22" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.28" />

      {/* Unique Icon Emblem per Milestone */}
      {code === 'FIRST_STEP' && (
        <polygon
          points="36,18 40.5,29 52,30 43.2,37.8 45.8,49.5 36,43.2 26.2,49.5 28.8,37.8 20,30 31.5,29"
          fill={p.accent}
        />
      )}

      {code === 'WARRIOR_7' && (
        <>
          <path d="M39 17 L25 38 H35 L32 55 L47 33 H37 Z" fill={p.accent} opacity="0.92" />
          <circle cx="51" cy="21" r="8" fill={p.coreB} stroke={p.rimA} strokeWidth="1.5" />
          <text x="51" y="25" textAnchor="middle" fill={p.accent} fontSize="10" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            7
          </text>
        </>
      )}

      {code === 'CONSISTENT_30' && (
        <>
          <path d="M20 45 C18 33 23 23 30 19 M52 45 C54 33 49 23 42 19" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M26 23 L31 18 L36 22 L41 18 L46 23 L44 27 H28 Z" fill={p.accent} />
          <text x="36" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            30
          </text>
        </>
      )}

      {code === 'FITNESS_STARTER' && (
        <>
          <rect x="24" y="33.5" width="24" height="5" rx="2" fill={p.accent} />
          <rect x="19" y="25" width="6" height="22" rx="2.5" fill={p.accent} />
          <rect x="47" y="25" width="6" height="22" rx="2.5" fill={p.accent} />
          <rect x="14" y="29" width="4" height="14" rx="1.8" fill={p.rimA} />
          <rect x="54" y="29" width="4" height="14" rx="1.8" fill={p.rimA} />
        </>
      )}

      {code === 'CODE_EXPLORER' && (
        <>
          <path d="M28 27 L19 36 L28 45" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M44 27 L53 36 L44 45" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M39 24 L33 48" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {code === 'ACADEMIC_CHAMPION' && (
        <>
          <polygon points="36,20 55,30 36,40 17,30" fill={p.accent} />
          <path d="M24 35 V44 C24 47 29.5 50 36 50 C42.5 50 48 47 48 44 V35 L36 41 Z" fill={p.rimA} opacity="0.88" />
          <path d="M55 30 V43" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="55" cy="45" r="2.6" fill={p.accent} />
        </>
      )}
    </svg>
  );
}
