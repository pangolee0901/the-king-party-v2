import { useEffect, useState } from 'react';

interface CountdownBadgeProps {
  deadline: number | null;
  prefix?: string;
}

export function CountdownBadge({ deadline, prefix = '⏱️ ' }: CountdownBadgeProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!deadline) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [deadline]);

  if (!deadline) return null;
  const secs = Math.max(0, Math.ceil((deadline - now) / 1000));
  return (
    <span className={`status-chip mono ${secs <= 5 ? 'status-chip--local' : ''}`}>
      {prefix}
      {secs}s
    </span>
  );
}
