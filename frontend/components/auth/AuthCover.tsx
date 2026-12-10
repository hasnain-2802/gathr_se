// Left / top cover panel on the login and signup pages.
// Three event shapes with an illustration each. They stay in place and gently tilt.
// Illustrations are inline SVG, so there are no image files to copy or break.
// To use real photos instead, replace <Illustration ... /> with an <img src="..." />.

type Kind = 'mic' | 'laptop' | 'music';

type Shape = {
  title: string;
  date: string;
  kind: Kind;
  bg: string;
  shape: 'flower' | 'square' | 'circle';
  tilt: string; // how far it sways, in degrees
  duration: string;
  delay: string;
  base: string; // resting rotation, in degrees
};

const SHAPES: Shape[] = [
  { title: 'Open Mic', date: 'Nov 18', kind: 'mic', bg: 'bg-blush', shape: 'flower', tilt: '7deg', duration: '4.2s', delay: '0s', base: '-6deg' },
  { title: 'Hackathon', date: 'Nov 20', kind: 'laptop', bg: 'bg-lilac', shape: 'square', tilt: '8deg', duration: '5s', delay: '-1.2s', base: '8deg' },
  { title: 'Concert Night', date: 'Nov 30', kind: 'music', bg: 'bg-powder', shape: 'circle', tilt: '6deg', duration: '4.6s', delay: '-2.4s', base: '-5deg' },
];

function Illustration({ kind }: { kind: Kind }) {
  const common = { viewBox: '0 0 200 200', fill: 'none', className: 'relative h-[calc(var(--s)*0.32)] w-[calc(var(--s)*0.32)]', 'aria-hidden': true } as const;
  if (kind === 'mic') {
    return (
      <svg {...common}>
        <rect x="72" y="22" width="56" height="86" rx="28" fill="#fbf1de" stroke="#16151a" strokeWidth="6" />
        <path d="M72 50h56M72 66h56M72 82h56" stroke="#16151a" strokeWidth="4" strokeLinecap="round" />
        <path d="M52 92c0 30 21 48 48 48s48-18 48-48" stroke="#16151a" strokeWidth="6" strokeLinecap="round" />
        <path d="M100 140v32M70 176h60" stroke="#16151a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="156" cy="40" r="5" fill="#f6d64a" stroke="#16151a" strokeWidth="3" />
        <circle cx="40" cy="56" r="4" fill="#c9b8f5" stroke="#16151a" strokeWidth="3" />
      </svg>
    );
  }
  if (kind === 'laptop') {
    return (
      <svg {...common}>
        <rect x="38" y="46" width="124" height="82" rx="10" fill="#16151a" />
        <rect x="46" y="54" width="108" height="66" rx="4" fill="#fbf1de" />
        <path d="M84 74l-18 13 18 13M116 74l18 13-18 13" stroke="#16151a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M106 70l-12 34" stroke="#f4917f" strokeWidth="6" strokeLinecap="round" />
        <path d="M24 140h152l-10 16H34z" fill="#16151a" />
        <circle cx="164" cy="38" r="6" fill="#f6d64a" stroke="#16151a" strokeWidth="3" />
        <circle cx="34" cy="34" r="4" fill="#bce8c6" stroke="#16151a" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M78 150V54l78-16v96" stroke="#16151a" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M78 78l78-16" stroke="#16151a" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="60" cy="152" rx="22" ry="17" fill="#f5a8cf" stroke="#16151a" strokeWidth="6" />
      <ellipse cx="138" cy="136" rx="22" ry="17" fill="#f6d64a" stroke="#16151a" strokeWidth="6" />
      <path d="M30 40c-8 10-8 22 0 32M18 32c-13 16-13 36 0 52" stroke="#16151a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

// Flower blob drawn as overlapping circles so it keeps the scalloped edge
function Flower() {
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return { cx: 50 + 30 * Math.cos(a), cy: 50 + 30 * Math.sin(a) };
  });
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-blush" aria-hidden="true">
      <g fill="currentColor">
        {petals.map((p, i) => (
          <circle key={i} cx={p.cx} cy={p.cy} r="20" />
        ))}
        <circle cx="50" cy="50" r="34" />
      </g>
    </svg>
  );
}

export default function AuthCover() {
  return (
    <section className="relative flex flex-col justify-between gap-8 overflow-hidden bg-sun px-8 py-[clamp(1.5rem,5vh,3rem)] sm:px-14 lg:sticky lg:top-0 lg:h-screen lg:self-start">
      <div>
        {/* Big wordmark: change the clamp(min, vh, max) values to resize */}
        <p className="anim-slide font-display text-[clamp(3rem,9vh,4.5rem)] font-extrabold leading-none tracking-tight">Gathr</p>

        <h1 className="anim-title mt-[clamp(1rem,5vh,3.5rem)] max-w-md font-display text-[clamp(2.25rem,7vh,3.75rem)] font-extrabold leading-[1.05] tracking-tight">
          Events
          <br />
          Across the City
        </h1>
        <p className="anim-fade-up mt-[2vh] max-w-md text-[clamp(0.95rem,2.3vh,1.125rem)] leading-relaxed" style={{ animationDelay: '0.2s' }}>
          Meetups, workshops, concerts and career fairs, all in one place.
        </p>
      </div>

      {/* Shapes are up to 235px (original size) and shrink on short screens so the page fits */}
      <div className="flex items-center gap-[clamp(0.5rem,1.5vh,1rem)] [--s:min(235px,28vh,28vw)] lg:[--s:min(235px,28vh,14vw)]">
        {SHAPES.map((s, i) => (
          <div key={s.title} className="anim-pop shrink-0" style={{ animationDelay: `${0.3 + i * 0.15}s` }}>
            <div
              className={`tilt-sway relative flex h-[var(--s)] w-[var(--s)] flex-col items-center justify-center text-center ${
                s.shape === 'circle' ? 'rounded-full' : s.shape === 'square' ? 'rounded-[2rem]' : ''
              } ${s.shape === 'flower' ? '' : s.bg}`}
              style={
                {
                  '--tilt': s.tilt,
                  '--base': s.base,
                  '--dur': s.duration,
                  '--delay': s.delay,
                } as React.CSSProperties
              }
            >
              {s.shape === 'flower' && <Flower />}
              <Illustration kind={s.kind} />
              <p className="relative mt-1 font-display text-[calc(var(--s)*0.105)] font-extrabold leading-tight">{s.title}</p>
              <p className="relative text-[calc(var(--s)*0.065)]">{s.date}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
