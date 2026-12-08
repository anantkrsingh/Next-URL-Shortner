// Decorative Indian-culture line doodles scattered behind the hero.
// Positions are fixed (not Math.random) so server and client render the same markup.

const icons: Record<string, React.ReactNode> = {
  diya: (
    <>
      <path d="M8 36h48c-2 10-12 16-24 16S10 46 8 36z" />
      <path d="M32 30c-5-6-4-12 0-20 4 8 5 14 0 20z" />
      <path d="M32 26c-1.5-2-1.5-4 0-7 1.5 3 1.5 5 0 7z" />
      <path d="M24 56h16" />
    </>
  ),
  lotus: (
    <>
      <path d="M32 50C24 40 24 26 32 14c8 12 8 26 0 36z" />
      <path d="M32 50C22 48 12 40 10 28c10 0 18 8 22 22z" />
      <path d="M32 50c10-2 20-10 22-22-10 0-18 8-22 22z" />
      <path d="M12 56c6-3 10 3 16 0s10 3 16 0 6-1 8 0" />
    </>
  ),
  kite: (
    <>
      <path d="M32 6l20 22-20 22-20-22z" />
      <path d="M32 6v44M12 28h40" />
      <path d="M32 50c-5 4 5 6 0 10" />
      <path d="M28 54l4 2 4-2" />
    </>
  ),
  chai: (
    <>
      <path d="M16 24h32" />
      <path d="M18 24l4 28h20l4-28" />
      <path d="M22 34h20" />
      <path d="M26 18c-3-3 3-5 0-9M33 18c-3-3 3-5 0-9M40 18c-3-3 3-5 0-9" />
    </>
  ),
  paisley: (
    <>
      <path d="M22 56C10 50 8 34 15 23 22 11 38 8 46 18c7 9 2 20-7 21-6 1-9-5-5-9" />
      <path d="M24 48c-7-4-8-14-4-21 4-6 12-8 17-4" />
      <circle cx="44" cy="10" r="1.5" />
      <circle cx="52" cy="16" r="1.5" />
      <circle cx="54" cy="26" r="1.5" />
    </>
  ),
  rangoli: (
    <>
      <circle cx="32" cy="32" r="5" />
      <circle cx="32" cy="32" r="13" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <path key={deg} d="M32 4c5 6 5 10 0 15-5-5-5-9 0-15z" transform={`rotate(${deg} 32 32)`} />
      ))}
    </>
  ),
  arch: (
    <>
      <path d="M14 54V32c0-10 8-15 18-23 10 8 18 13 18 23v22" />
      <path d="M32 9V3" />
      <circle cx="32" cy="3" r="1" />
      <path d="M26 54V43c0-4 3-6 6-8 3 2 6 4 6 8v11" />
      <path d="M8 54h48" />
    </>
  ),
  rickshaw: (
    <>
      <path d="M8 42V24c0-6 4-10 10-10h22c5 0 9 3 11 8l4 10v10h-3" />
      <path d="M30 14v28" />
      <path d="M40 14c4 6 4 12 0 18h15" />
      <path d="M8 42h4M26 42h18" />
      <circle cx="19" cy="44" r="6" />
      <circle cx="49" cy="45" r="4.5" />
    </>
  ),
  feather: (
    <>
      <path d="M32 62c-2-20 2-36 0-52" />
      <ellipse cx="32" cy="20" rx="9" ry="12" />
      <ellipse cx="32" cy="21" rx="5" ry="7" />
      <circle cx="32" cy="22" r="2.5" />
      <path d="M32 38l-10-6M32 38l10-6M32 48l-10-6M32 48l10-6" />
    </>
  ),
  toran: (
    <>
      <path d="M4 12q28 22 56 0" />
      {[
        [11, 17],
        [20, 21],
        [32, 23],
        [44, 21],
        [53, 17],
      ].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}v10`} />
          <circle cx={x} cy={y + 13} r="3" />
        </g>
      ))}
    </>
  ),
};

// [icon, left %, top %, size px, rotation deg, color, float delay s]
const placements: [keyof typeof icons, number, number, number, number, string, number][] = [
  ["diya", 6, 18, 60, -8, "text-orange-300", 0],
  ["kite", 18, 34, 56, 14, "text-blue-300", 1.5],
  ["lotus", 4, 58, 68, 6, "text-emerald-300", 3],
  ["rickshaw", 16, 78, 64, -4, "text-neutral-300", 0.8],
  ["paisley", 28, 14, 48, 20, "text-orange-200", 2.2],
  ["toran", 42, 86, 70, 0, "text-orange-300", 4],
  ["rangoli", 86, 16, 64, 0, "text-blue-300", 1],
  ["chai", 76, 32, 52, -10, "text-orange-300", 2.6],
  ["feather", 92, 46, 64, 18, "text-emerald-300", 0.4],
  ["arch", 80, 70, 66, 0, "text-neutral-300", 3.4],
  ["paisley", 93, 84, 46, -150, "text-blue-200", 1.8],
  ["diya", 66, 88, 46, 6, "text-orange-200", 2.9],
  ["lotus", 70, 12, 40, -6, "text-emerald-200", 3.8],
  ["kite", 30, 64, 40, -18, "text-orange-200", 4.4],
];

export default function HeroDoodles() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
      {placements.map(([icon, left, top, size, rotate, color, delay], i) => (
        <svg
          key={i}
          viewBox="0 0 64 64"
          width={size}
          height={size}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`doodle-float absolute ${color}`}
          style={{
            left: `${left}%`,
            top: `${top}%`,
            "--r": `${rotate}deg`,
            animationDelay: `${delay}s`,
          } as React.CSSProperties}
        >
          {icons[icon]}
        </svg>
      ))}
    </div>
  );
}
