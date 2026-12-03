"use client";

import { useEffect, useId, useState, type MouseEvent } from "react";
import { THEME_KEY, type Theme } from "@/lib/theme";
import styles from "./ThemeToggle.module.css";

type VT = { ready: Promise<void> };
type DocWithVT = Document & { startViewTransition?: (cb: () => void) => VT };

/**
 * Sun ↔ moon toggle. The icon morphs (rays retract, a shadow slides across the sun),
 * and the page switches theme with a circle that grows out of the button.
 */
export function ThemeToggle() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme === "dark" ? "dark" : "light");
    read();
    setReady(true);
    // Keep every toggle on the page (header + mobile menu) in step.
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  function toggle(e: MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* private mode — theme still applies for this visit */
      }
      setTheme(next);
    };

    const doc = document as DocWithVT;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce) {
      apply();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const t = doc.startViewTransition(apply);
    t.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  }

  const dark = theme === "dark";

  return (
    <button
      type="button"
      className={styles.toggle}
      data-theme={theme}
      data-ready={ready}
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <mask id={`m-${uid}`}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle className={styles.shadow} cx="12" cy="12" r="8" fill="black" />
        </mask>
        <circle className={styles.body} cx="12" cy="12" r="8" fill="currentColor" mask={`url(#m-${uid})`} />
        <g className={styles.rays} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1="12" y1="1.6" x2="12" y2="3.6" transform={`rotate(${i * 45} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  );
}
