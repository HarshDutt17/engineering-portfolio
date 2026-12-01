/**
 * Rose Riot only: one slow ink band of what the work is about, between the
 * introduction and the chapters. Decorative (aria-hidden); the same words are
 * in the page. Still when motion is paused or reduced.
 */
const RUN = (
  <>
    <span>Backend engineering</span>
    <span className="riot-marquee__star">✶</span>
    <em>distributed systems</em>
    <span className="riot-marquee__star">✶</span>
    <span>Platform architecture</span>
    <span className="riot-marquee__star">✶</span>
    <em>on call at 3 a.m.</em>
    <span className="riot-marquee__star">✶</span>
  </>
);

export function RiotMarquee() {
  return (
    <div className="riot-only riot-marquee" aria-hidden="true">
      <div className="riot-marquee__track">
        <p className="riot-marquee__run">{RUN}</p>
        <p className="riot-marquee__run">{RUN}</p>
      </div>
    </div>
  );
}
