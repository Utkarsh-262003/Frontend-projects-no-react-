import Link from "next/link";
import type { ReactNode } from "react";

const RADII = [90, 170, 250, 330];

/** The logo's signal arcs, scaled up and broadcasting from the band's corner. */
function Broadcast() {
  return (
    <svg className="pagehead__arcs" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      {RADII.map((r, i) => {
        const d = `M${400 - r} 400 A${r} ${r} 0 0 1 400 ${400 - r}`;
        return (
          <g key={r}>
            <path d={d} className="pagehead__arc" />
            <path
              d={d}
              pathLength={100}
              className="pagehead__pulse"
              style={{ animationDelay: `${i * 0.45}s`, animationDuration: `${3.2 + i * 0.5}s` }}
            />
          </g>
        );
      })}
      <circle cx="400" cy="400" r="22" className="pagehead__src" />
    </svg>
  );
}

/**
 * Standard page header: ink band, mono breadcrumb, expanded display title.
 * Put a compact widget, stat or action group in `aside` (right column on desktop).
 */
export function PageHead({
  crumb,
  title,
  lede,
  aside,
  children,
}: {
  /** Breadcrumb label for the current page, e.g. "Plans". */
  crumb: string;
  title: ReactNode;
  lede?: ReactNode;
  aside?: ReactNode;
  /** Extra content under the lede (buttons, notices). */
  children?: ReactNode;
}) {
  return (
    <section className="pagehead on-ink">
      <Broadcast />
      <div className="wrap">
        <nav aria-label="Breadcrumb" className="pagehead__crumbs eyebrow">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{crumb}</span>
        </nav>
        <div className="pagehead__grid">
          <div>
            <h1 className="h1">{title}</h1>
            {lede ? <p className="lede">{lede}</p> : null}
            {children ? <div style={{ marginTop: "var(--s-6)" }}>{children}</div> : null}
          </div>
          {aside ? <div>{aside}</div> : null}
        </div>
      </div>
    </section>
  );
}
