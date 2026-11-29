import { Fragment } from 'react';

/**
 * Renders content strings. Text wrapped in {{double braces}} is unconfirmed
 * draft copy and is marked visibly so it cannot ship by accident.
 */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\{\{[^}]+\}\})/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('{{') ? (
          <mark key={i} className="pending" title="Draft, awaiting confirmation">
            {p.slice(2, -2)}
          </mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}
