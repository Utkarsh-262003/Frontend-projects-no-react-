export function SignalBars({ value = 0, label, scanning = false }: { value?: number; label?: string; scanning?: boolean }) {
  return (
    <span
      className="bars"
      role="img"
      aria-label={scanning ? "Checking signal" : (label ?? `${value} of 5 bars`)}
      data-scanning={scanning || undefined}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={!scanning && i <= value ? "on" : undefined} />
      ))}
    </span>
  );
}
