/** Gezeichnetes Porträt einer fiktiven Person (eigene SVG-Illustration). */
import type { AvatarLook } from '../personas';

export function Avatar({
  look,
  size = 56,
  label,
}: {
  look: AvatarLook;
  size?: number;
  label: string;
}) {
  const { skin, hair, hairStyle, shirt, background } = look;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label}>
      <defs>
        <clipPath id="avatar-clip">
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>
      <g clipPath="url(#avatar-clip)">
        <rect width="100" height="100" fill={background} />
        {hairStyle === 'lang' && (
          <path d="M24 46 Q22 92 34 100 L66 100 Q78 92 76 46Z" fill={hair} />
        )}
        {hairStyle === 'zopf' && <path d="M68 44 Q84 60 74 86 Q70 74 66 60Z" fill={hair} />}
        {/* Oberkörper */}
        <path d="M16 100 Q18 74 50 72 Q82 74 84 100Z" fill={shirt} />
        <path
          d="M42 73 L50 82 L58 73"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="2"
        />
        {/* Hals und Kopf */}
        <rect x="44" y="60" width="12" height="14" rx="5" fill={skin} />
        <ellipse cx="50" cy="45" rx="19" ry="22" fill={skin} />
        {/* Haare */}
        {hairStyle === 'kurz' && (
          <path d="M31 42 Q30 20 50 21 Q70 20 69 42 Q64 30 50 30 Q38 30 31 42Z" fill={hair} />
        )}
        {(hairStyle === 'lang' || hairStyle === 'zopf') && (
          <path d="M30 48 Q27 20 50 20 Q73 20 70 48 Q66 30 50 31 Q36 30 30 48Z" fill={hair} />
        )}
        {hairStyle === 'dutt' && (
          <>
            <circle cx="50" cy="17" r="9" fill={hair} />
            <path d="M31 44 Q30 22 50 23 Q70 22 69 44 Q63 31 50 31 Q37 31 31 44Z" fill={hair} />
          </>
        )}
        {hairStyle === 'locken' &&
          [30, 38, 46, 54, 62, 70].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 26 : 30} r="8" fill={hair} />
          ))}
        {hairStyle === 'glatze' && (
          <>
            <path
              d="M31 46 Q30 38 33 34"
              stroke={hair}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M69 46 Q70 38 67 34"
              stroke={hair}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
        {/* Gesicht */}
        <circle cx="43" cy="46" r="2" fill="#2a211c" />
        <circle cx="57" cy="46" r="2" fill="#2a211c" />
        <path
          d="M44 56 Q50 61 56 56"
          stroke="#8a3f33"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="39" cy="53" r="3" fill="#e88a7a" opacity="0.35" />
        <circle cx="61" cy="53" r="3" fill="#e88a7a" opacity="0.35" />
        {look.beard && (
          <path d="M34 52 Q36 70 50 70 Q64 70 66 52 Q60 62 50 62 Q40 62 34 52Z" fill={hair} />
        )}
        {look.glasses && (
          <g fill="none" stroke="#2a211c" strokeWidth="1.8">
            <circle cx="43" cy="46" r="6" />
            <circle cx="57" cy="46" r="6" />
            <path d="M49 46 L51 46" />
          </g>
        )}
        {look.sunhat && (
          <>
            <ellipse cx="50" cy="27" rx="32" ry="7" fill="#e9d6a8" />
            <path d="M36 27 Q37 10 50 10 Q63 10 64 27Z" fill="#e9d6a8" />
            <path d="M36 24 Q50 28 64 24" stroke="#b5532a" strokeWidth="3" fill="none" />
          </>
        )}
      </g>
      <circle cx="50" cy="50" r="48" fill="none" stroke="#ffffff" strokeWidth="3" />
    </svg>
  );
}
