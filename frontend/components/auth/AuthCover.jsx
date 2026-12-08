// Flat pastel shapes, exactly like the Gathr design (no photos needed).
function Shape({ className, style, color, title, date, tilt }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center ${color} ${className}`}
      style={style}
    >
      <div className="text-center" style={{ transform: `rotate(${tilt}deg)` }}>
        <p className="font-display text-lg font-extrabold leading-tight">{title}</p>
        <p className="text-xs">{date}</p>
      </div>
    </div>
  );
}

export default function AuthCover() {
  return (
    <div className="flex flex-col bg-sun p-8 text-night lg:p-14">
      {/* hidden SVG that defines the flower shape */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <clipPath id="gathr-flower" clipPathUnits="objectBoundingBox">
            <circle cx="0.5" cy="0.5" r="0.33" />
            <circle cx="0.79" cy="0.5" r="0.2" />
            <circle cx="0.705" cy="0.705" r="0.2" />
            <circle cx="0.5" cy="0.79" r="0.2" />
            <circle cx="0.295" cy="0.705" r="0.2" />
            <circle cx="0.21" cy="0.5" r="0.2" />
            <circle cx="0.295" cy="0.295" r="0.2" />
            <circle cx="0.5" cy="0.21" r="0.2" />
            <circle cx="0.705" cy="0.295" r="0.2" />
          </clipPath>
        </defs>
      </svg>

      <div className="flex items-center gap-3 font-display text-2xl font-bold">
        <span className="text-base">G</span>
        <span>Gathr</span>
      </div>

      <div className="mt-10 lg:mt-16">
        <h1 className="font-display text-8xl font-extrabold leading-none tracking-tight xl:text-[11rem]">
          Gathr
        </h1>
        <p className="mt-6 max-w-xl font-display text-3xl font-bold leading-tight lg:text-4xl">
          Discover and Manage Events Across the City
        </p>
        <p className="mt-5 max-w-sm text-lg">
          Meetups, workshops, concerts and career fairs, all in one place.
        </p>
      </div>

      <div className="mt-auto flex items-end gap-4 pt-14">
        <Shape
          className="h-40 w-40"
          style={{ clipPath: 'url(#gathr-flower)' }}
          color="bg-blush"
          title="Open Mic"
          date="Nov 18"
          tilt={-6}
        />
        <Shape
          className="mb-6 h-36 w-36 rotate-[8deg] rounded-3xl"
          color="bg-lilac"
          title="Hackathon"
          date="Nov 20"
          tilt={-8}
        />
        <Shape
          className="h-40 w-40 rounded-full"
          color="bg-powder"
          title="Concert Night"
          date="Nov 30"
          tilt={-6}
        />
      </div>
    </div>
  );
}
