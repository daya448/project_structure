import type { WorldId } from '../lib/lessons';

const ink = { stroke: '#2b2f3a', strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** Original, simple illustrations for each world tile. */
export function WorldArt({ world }: { world: WorldId }) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true" className="world-art">
      {world === 'animals' && (
        <>
          <path d="M20 110 Q60 96 100 110 T180 110" fill="none" stroke="#3a8dff" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
          <ellipse cx="88" cy="70" rx="50" ry="32" fill="#ff9a5c" {...ink} />
          <path d="M136 70 L172 44 L172 96 Z" fill="#ff9a5c" {...ink} />
          <path d="M80 40 Q96 18 112 40" fill="#ffc83d" {...ink} />
          <circle cx="62" cy="62" r="6" fill="#2b2f3a" />
          <path d="M48 80 Q56 88 64 80" fill="none" {...ink} />
          <circle cx="30" cy="40" r="6" fill="#fff" {...ink} strokeWidth={3} />
          <circle cx="22" cy="20" r="4" fill="#fff" {...ink} strokeWidth={3} />
        </>
      )}
      {world === 'things-that-go' && (
        <>
          <path d="M20 118 H180" stroke="#3dbe7a" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
          <path d="M100 14 Q126 40 126 84 H74 Q74 40 100 14 Z" fill="#fff" {...ink} />
          <circle cx="100" cy="56" r="11" fill="#3a8dff" {...ink} strokeWidth={4} />
          <path d="M74 70 L56 96 H74 M126 70 L144 96 H126" fill="#e8457c" {...ink} />
          <path d="M86 86 Q92 108 100 104 Q108 108 114 86 Z" fill="#ffc83d" {...ink} strokeWidth={4} />
          <path d="M40 36 l4 8 M44 36 l-4 8 M158 28 l4 8 M162 28 l-4 8" {...ink} strokeWidth={3} />
        </>
      )}
      {world === 'garden' && (
        <>
          <path d="M20 122 H180" stroke="#3dbe7a" strokeWidth="6" strokeLinecap="round" />
          <path d="M100 122 V74" {...ink} />
          <path d="M100 104 Q80 96 76 82 Q94 84 100 100" fill="#3dbe7a" {...ink} strokeWidth={4} />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cx="100"
              cy="38"
              rx="13"
              ry="20"
              fill="#e8457c"
              {...ink}
              strokeWidth={4}
              transform={`rotate(${a} 100 58)`}
            />
          ))}
          <circle cx="100" cy="58" r="14" fill="#ffc83d" {...ink} strokeWidth={4} />
          <circle cx="164" cy="34" r="16" fill="#ffc83d" {...ink} strokeWidth={4} />
        </>
      )}
      {world === 'yummy-food' && (
        <>
          <path d="M100 42 Q60 30 52 74 Q48 118 86 124 Q100 120 114 124 Q152 118 148 74 Q140 30 100 42 Z" fill="#e8457c" {...ink} />
          <path d="M100 42 Q98 26 106 16" fill="none" {...ink} />
          <path d="M108 26 Q128 10 142 22 Q124 36 108 26 Z" fill="#3dbe7a" {...ink} strokeWidth={4} />
          <path d="M70 66 Q74 56 82 52" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
        </>
      )}
    </svg>
  );
}
