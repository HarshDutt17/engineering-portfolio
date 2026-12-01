'use client';

import { useState } from 'react';

export function CopyEmail({ email, className }: { email: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button type="button" onClick={copy} className={className} data-magnetic data-web-target>
      <span aria-live="polite">{copied ? 'Copied to clipboard' : 'Copy address'}</span>
    </button>
  );
}
