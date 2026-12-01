/**
 * Rose Riot only: one slow ink band between the introduction and the chapters.
 * Decorative (aria-hidden). Still when motion is paused or reduced.
 */
const PHRASES = [
  'Built for complexity',
  'Designed for reliability',
  'Engineered to scale',
  'Systems thinking',
  'Backend engineering',
  'Distributed architecture',
  'Production reliability',
];

const RUN = (
  <>
    {PHRASES.map((p, i) => (
      <span key={p} className="riot-marquee__item">
        {i % 2 ? <em>{p}</em> : <span>{p}</span>}
        <span className="riot-marquee__star">✳</span>
      </span>
    ))}
  </>
);

export function RiotMarquee() {
  return (
    <div className="riot-only riot-marquee-clip" aria-hidden="true">
      <div className="riot-marquee">
        <div className="riot-marquee__track">
          <p className="riot-marquee__run">{RUN}</p>
          <p className="riot-marquee__run">{RUN}</p>
        </div>
      </div>
    </div>
  );
}
