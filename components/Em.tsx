import { Fragment } from 'react';

/** Renders a content string in which *asterisks* mark emphasis. */
export function Em({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((p, i) =>
        p.startsWith('*') ? (
          <em key={i} className={className}>
            {p.slice(1, -1)}
          </em>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}
