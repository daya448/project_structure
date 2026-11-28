/**
 * Pip: a short, chunky pencil wearing its pink eraser like a beanie.
 * Original artwork. Poses: "wave" (home), "cheer" (rewards), "look" (thinking / reviewing).
 */
export type PipPose = 'wave' | 'cheer' | 'look' | 'stand';

export function Pip({ pose = 'stand', size = 160, className }: { pose?: PipPose; size?: number; className?: string }) {
  const leftArm =
    pose === 'cheer' ? 'M58 112 Q40 92 34 70' : pose === 'look' ? 'M58 118 Q46 128 54 140' : 'M58 118 Q44 134 42 150';
  const rightArm =
    pose === 'wave' || pose === 'cheer'
      ? 'M122 112 Q140 92 146 70'
      : pose === 'look'
        ? 'M122 116 Q136 108 132 94'
        : 'M122 118 Q136 134 138 150';
  const eyeY = pose === 'look' ? 96 : 100;
  const eyeDX = pose === 'look' ? 4 : 0;

  return (
    <svg
      viewBox="0 0 180 230"
      width={size}
      height={(size * 230) / 180}
      className={className}
      role="img"
      aria-label="Pip the pencil"
    >
      {/* ground shadow */}
      <ellipse cx="90" cy="222" rx="38" ry="6" fill="currentColor" opacity="0.12" />

      {/* arms (behind body) */}
      <g stroke="#2b2f3a" strokeWidth="7" strokeLinecap="round" fill="none">
        <path d={leftArm} />
        <path d={rightArm} />
      </g>
      {(pose === 'wave' || pose === 'cheer') && (
        <g fill="#2b2f3a">
          <circle cx="146" cy="66" r="7" />
          {pose === 'cheer' && <circle cx="34" cy="66" r="7" />}
        </g>
      )}

      {/* wood cone + graphite tip */}
      <path d="M58 168 L122 168 L96 210 Q90 218 84 210 Z" fill="#f4c995" stroke="#2b2f3a" strokeWidth="5" strokeLinejoin="round" />
      <path d="M82 199 L98 199 L94 206 Q90 213 86 206 Z" fill="#2b2f3a" />
      <path d="M58 168 Q66 176 74 168 Q82 176 90 168 Q98 176 106 168 Q114 176 122 168" fill="none" stroke="#2b2f3a" strokeWidth="4" strokeLinejoin="round" />

      {/* chunky yellow body with facets */}
      <rect x="56" y="66" width="68" height="104" rx="10" fill="#ffc83d" stroke="#2b2f3a" strokeWidth="5" />
      <path d="M78 70 V166 M102 70 V166" stroke="#e0a520" strokeWidth="4" />

      {/* metal band */}
      <rect x="52" y="54" width="76" height="18" rx="5" fill="#b8c4d6" stroke="#2b2f3a" strokeWidth="5" />
      <path d="M60 63 H120" stroke="#8a97ab" strokeWidth="3" />

      {/* eraser beanie */}
      <path d="M50 58 Q50 18 90 16 Q130 18 130 58 Z" fill="#e8457c" stroke="#2b2f3a" strokeWidth="5" strokeLinejoin="round" />
      <path d="M48 56 Q90 66 132 56 L132 62 Q90 72 48 62 Z" fill="#c9356a" stroke="#2b2f3a" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="90" cy="14" r="9" fill="#ff8fb4" stroke="#2b2f3a" strokeWidth="4" />
      <path d="M68 36 Q74 28 82 26" stroke="#ff9cbf" strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* face */}
      <circle cx={76 + eyeDX} cy={eyeY} r="6" fill="#2b2f3a" />
      <circle cx={104 + eyeDX} cy={eyeY} r="6" fill="#2b2f3a" />
      <circle cx={78 + eyeDX} cy={eyeY - 2} r="2" fill="#fff" />
      <circle cx={106 + eyeDX} cy={eyeY - 2} r="2" fill="#fff" />
      {pose === 'look' ? (
        <path d="M84 122 Q92 118 100 122" stroke="#2b2f3a" strokeWidth="4" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M78 116 Q90 130 102 116" stroke="#2b2f3a" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      )}
      <circle cx="68" cy="114" r="5" fill="#ff8fb4" opacity="0.7" />
      <circle cx="112" cy="114" r="5" fill="#ff8fb4" opacity="0.7" />
    </svg>
  );
}
