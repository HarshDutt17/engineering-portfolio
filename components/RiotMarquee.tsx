import { themesOfWork } from '@/content/portfolio';

/**
 * Rose Riot only: one slow ink band between the introduction and the chapters.
 * Decorative (aria-hidden). Still when motion is paused or reduced.
 */
const RUN = (
  <>
    {themesOfWork.map((p, i) => (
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
