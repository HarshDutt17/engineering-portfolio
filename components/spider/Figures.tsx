/** A corner web: spokes from (0, 0) into the quadrant, with sagging rings. */
export function CornerWeb({ size = 320, spokes = 8, rings = 7 }: { size?: number; spokes?: number; rings?: number }) {
  const r2 = (n: number) => Math.round(n * 10) / 10;
  const angles = Array.from({ length: spokes }, (_, i) => (i / (spokes - 1)) * (Math.PI / 2));
  const lines = angles.map((a) => `M0 0 L${r2(Math.cos(a) * size)} ${r2(Math.sin(a) * size)}`).join(' ');
  const ringPaths = Array.from({ length: rings }, (_, k) => {
    const r = size * ((k + 1) / (rings + 0.6));
    let d = '';
    angles.forEach((a, i) => {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) d += `M${r2(x)} ${r2(y)}`;
      else {
        const m = (a + angles[i - 1]) / 2;
        const sag = r * 0.86;
        d += ` Q${r2(Math.cos(m) * sag)} ${r2(Math.sin(m) * sag)} ${r2(x)} ${r2(y)}`;
      }
    });
    return d;
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="sv-corner-web" aria-hidden="true">
      <path d={lines} />
      {ringPaths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
