import { SKY_FAR, SKY_NEAR, SKY_WINDOWS } from './skyline';

/**
 * Gotham Noir only: the hero's night. A single, faint sweeping searchlight, two depths of an
 * original gothic skyline along the foot of the hero, drifting fog and a fine
 * rain. Sits behind everything in the hero (z-index -1) and is hidden, and not
 * animated, in every other theme. Decorative.
 */
export function GothamSky() {
  return (
    <div className="gotham-only gotham-sky" aria-hidden="true">
      <div className="gotham-sky__moon" />
      <div className="gotham-sky__beam" />
      <div className="gotham-sky__fog" />
      <div className="gotham-sky__rain" />
      <svg className="gotham-sky__city" viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="gotham-haze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#191d25" />
            <stop offset="1" stopColor="#0d1016" />
          </linearGradient>
        </defs>
        <path d={SKY_FAR} fill="url(#gotham-haze)" opacity="0.85" />
        <path d={SKY_NEAR} fill="#06070b" />
        {SKY_WINDOWS.map(([x, y], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width="2.5"
            height="3.5"
            className="gotham-sky__window"
            style={{ ['--i' as string]: i }}
          />
        ))}
      </svg>
    </div>
  );
}
