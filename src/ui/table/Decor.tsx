/**
 * Tisch-Szene von oben: Marmortisch im Sonnenlicht mit Spritz-Gläsern und Snacks.
 * Alle Motive sind eigene, generische Zeichnungen ohne Markenlogos.
 */

/** Marmorfläche, füllt den ganzen Hintergrund. */
export function Marble({ calm }: { calm: boolean }) {
  return (
    <svg
      className="marble"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 1200 900"
      aria-hidden="true"
    >
      <defs>
        <filter id="marmor-adern" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.009" numOctaves="5" seed="11" />
          <feColorMatrix type="luminanceToAlpha" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0 0 0 0 0.04 0.6 0.04 0 0 0 0" />
          </feComponentTransfer>
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <filter id="marmor-wolken" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.002" numOctaves="3" seed="4" />
          <feColorMatrix type="luminanceToAlpha" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.35" intercept="-0.1" />
          </feComponentTransfer>
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="sonne" cx="28%" cy="18%" r="95%">
          <stop offset="0" stopColor="#fffaf0" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#fffaf0" stopOpacity="0" />
          <stop offset="1" stopColor="#5a4a3a" stopOpacity="0.28" />
        </radialGradient>
      </defs>
      <rect width="1200" height="900" fill="var(--marble-base)" />
      {!calm && (
        <>
          <rect width="1200" height="900" fill="var(--marble-cloud)" filter="url(#marmor-wolken)" />
          <rect width="1200" height="900" fill="var(--marble-vein)" filter="url(#marmor-adern)" />
        </>
      )}
      <rect width="1200" height="900" fill="url(#sonne)" />
    </svg>
  );
}

function Straw({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <g strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fdfdfd" strokeWidth="7" />
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="#d8333a"
        strokeWidth="7"
        strokeDasharray="7 7"
      />
    </g>
  );
}

/** Weinglas von oben mit Getränk. */
function Glass({
  id,
  liquid,
  liquidDark,
  children,
}: {
  id: string;
  liquid: string;
  liquidDark: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      <defs>
        <radialGradient id={`fl-${id}`} cx="40%" cy="38%" r="70%">
          <stop offset="0" stopColor={liquid} />
          <stop offset="1" stopColor={liquidDark} />
        </radialGradient>
      </defs>
      {/* Glasfuß, leicht versetzt sichtbar */}
      <circle cx="112" cy="112" r="42" fill="#ffffff" opacity="0.25" />
      <circle
        cx="100"
        cy="100"
        r="62"
        fill="#ffffff"
        opacity="0.18"
        stroke="#ffffff"
        strokeOpacity="0.75"
        strokeWidth="3"
      />
      <circle cx="100" cy="100" r="52" fill={`url(#fl-${id})`} opacity="0.92" />
      {[...Array(9)].map((_, i) => (
        <circle
          key={i}
          cx={78 + ((i * 37) % 50)}
          cy={74 + ((i * 23) % 54)}
          r={1.5 + (i % 3)}
          fill="#ffffff"
          opacity="0.45"
        />
      ))}
      {/* Eiswürfel */}
      <rect
        x="70"
        y="80"
        width="26"
        height="24"
        rx="6"
        fill="#ffffff"
        opacity="0.35"
        transform="rotate(14 83 92)"
      />
      <rect
        x="104"
        y="104"
        width="24"
        height="22"
        rx="6"
        fill="#ffffff"
        opacity="0.3"
        transform="rotate(-20 116 115)"
      />
      {children}
      <path
        d="M58 70 A55 55 0 0 1 112 46"
        stroke="#ffffff"
        strokeWidth="5"
        fill="none"
        opacity="0.7"
        strokeLinecap="round"
      />
    </>
  );
}

function OrangeSlice({
  x,
  y,
  r,
  color = '#f39a2c',
  peel = '#e8701a',
}: {
  x: number;
  y: number;
  r: number;
  color?: string;
  peel?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={peel} />
      <circle r={r * 0.86} fill="#fbe3b0" />
      <circle r={r * 0.8} fill={color} />
      {[...Array(8)].map((_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1="0"
            y1="0"
            x2={Math.cos(a) * r * 0.8}
            y2={Math.sin(a) * r * 0.8}
            stroke="#fbe3b0"
            strokeWidth="1.6"
          />
        );
      })}
    </g>
  );
}

function MintLeaf({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 0 Q10 -12 24 0 Q10 12 0 0Z" fill="#3f9a4a" />
      <path d="M2 0 L22 0" stroke="#b9e3b0" strokeWidth="1" />
    </g>
  );
}

export function SpritzOrange() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <Glass id="orange" liquid="#ffa23a" liquidDark="#e5531a">
        <OrangeSlice x={128} y={78} r={20} />
      </Glass>
      <Straw x1={92} y1={96} x2={20} y2={172} />
    </svg>
  );
}

export function Hugo() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <Glass id="hugo" liquid="#f2f5cf" liquidDark="#cfdc95">
        <OrangeSlice x={120} y={120} r={16} color="#b6d65a" peel="#5f9a2b" />
        <MintLeaf x={74} y={86} rot={-30} />
        <MintLeaf x={84} y={110} rot={40} />
        <MintLeaf x={98} y={78} rot={10} />
      </Glass>
      <Straw x1={100} y1={100} x2={186} y2={28} />
    </svg>
  );
}

export function SpritzRose() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <Glass id="rose" liquid="#ffc1cc" liquidDark="#e9798f">
        {[
          [80, 120],
          [92, 132],
          [124, 86],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="8" fill="#c2203f" />
            <circle r="2" cx="-2" cy="-2" fill="#ffffff" opacity="0.5" />
          </g>
        ))}
      </Glass>
    </svg>
  );
}

export function OliveBowl() {
  const olives: [number, number, number][] = [
    [80, 82, 20],
    [104, 76, -15],
    [122, 96, 40],
    [90, 106, 70],
    [112, 118, -30],
    [70, 104, 10],
    [100, 96, 0],
    [128, 72, 60],
  ];
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="108" cy="108" r="66" fill="#000000" opacity="0.08" />
      <circle cx="100" cy="100" r="66" fill="#fbfaf6" stroke="#e2ddd2" strokeWidth="2" />
      <circle cx="100" cy="100" r="50" fill="#f1eee6" />
      {olives.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse rx="13" ry="9" fill={i % 3 ? '#6f7f2a' : '#55621c'} />
          <ellipse rx="4" ry="2.5" cx="-4" cy="-3" fill="#ffffff" opacity="0.35" />
        </g>
      ))}
      <line
        x1="118"
        y1="80"
        x2="160"
        y2="40"
        stroke="#d9c08a"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChipsBowl() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="108" cy="108" r="64" fill="#000000" opacity="0.08" />
      <circle cx="100" cy="100" r="64" fill="#2f6f5b" />
      <circle cx="100" cy="100" r="54" fill="#285f4e" />
      {[...Array(14)].map((_, i) => {
        const a = (i * 2.4) % (Math.PI * 2);
        const d = 12 + ((i * 7) % 34);
        return (
          <ellipse
            key={i}
            cx={100 + Math.cos(a) * d}
            cy={100 + Math.sin(a) * d}
            rx="15"
            ry="10"
            fill={i % 2 ? '#f0c35a' : '#e9b448'}
            stroke="#d39a2f"
            strokeWidth="1"
            transform={`rotate(${i * 37} ${100 + Math.cos(a) * d} ${100 + Math.sin(a) * d})`}
          />
        );
      })}
    </svg>
  );
}

export function Sunglasses() {
  return (
    <svg viewBox="0 0 220 120" aria-hidden="true">
      <defs>
        <linearGradient id="schildpatt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c58a4a" />
          <stop offset="0.5" stopColor="#7a4a22" />
          <stop offset="1" stopColor="#b47a3c" />
        </linearGradient>
      </defs>
      <g transform="translate(6 10)">
        <rect x="10" y="20" width="84" height="66" rx="26" fill="url(#schildpatt)" opacity="0.9" />
        <rect x="114" y="20" width="84" height="66" rx="26" fill="url(#schildpatt)" opacity="0.9" />
        <rect x="18" y="28" width="68" height="50" rx="20" fill="#3a2a1c" opacity="0.55" />
        <rect x="122" y="28" width="68" height="50" rx="20" fill="#3a2a1c" opacity="0.55" />
        <path d="M94 40 Q104 32 114 40" stroke="#7a4a22" strokeWidth="6" fill="none" />
        <path
          d="M14 30 L34 8 M194 30 L174 8"
          stroke="#7a4a22"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M30 36 Q40 30 52 34"
          stroke="#ffffff"
          strokeOpacity="0.4"
          strokeWidth="3"
          fill="none"
        />
      </g>
    </svg>
  );
}

export function Grissini() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <rect
        x="40"
        y="50"
        width="120"
        height="110"
        rx="6"
        fill="#fdfbf5"
        transform="rotate(-8 100 105)"
      />
      {[0, 1, 2, 3].map((i) => (
        <line
          key={i}
          x1={30 + i * 10}
          y1={60 + i * 18}
          x2={175 - i * 4}
          y2={120 + i * 8}
          stroke="#e2bd7c"
          strokeWidth="7"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** Alle Deko-Elemente an den Rändern. */
export function DecorLayer() {
  return (
    <div className="decor" aria-hidden="true">
      <div className="decor-item d-hugo">
        <Hugo />
      </div>
      <div className="decor-item d-orange">
        <SpritzOrange />
      </div>
      <div className="decor-item d-rose">
        <SpritzRose />
      </div>
      <div className="decor-item d-olives">
        <OliveBowl />
      </div>
      <div className="decor-item d-chips">
        <ChipsBowl />
      </div>
      <div className="decor-item d-glasses">
        <Sunglasses />
      </div>
      <div className="decor-item d-grissini">
        <Grissini />
      </div>
    </div>
  );
}
