"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Logo } from "./Logo";
import styles from "./Footer.module.css";

const GROUPS = [
  {
    title: "Shop",
    links: [
      { href: "/plans", label: "Plans" },
      { href: "/phones", label: "Phones" },
      { href: "/bring-your-phone", label: "Bring your phone" },
      { href: "/coverage", label: "Coverage map" },
    ],
  },
  {
    title: "Get going",
    links: [
      { href: "/activate", label: "Activate a SIM" },
      { href: "/refill", label: "Refill & pay" },
      { href: "/account", label: "My account" },
      { href: "/checkout", label: "Cart & checkout" },
    ],
  },
  {
    title: "Programs & help",
    links: [
      { href: "/support", label: "Support & FAQ" },
      { href: "/lifeline", label: "Lifeline" },
      { href: "/agents", label: "Become an agent" },
      { href: "/agents/portal", label: "Agent portal" },
    ],
  },
];

export function Footer() {
  const { resetDemo } = useStore();
  const [cleared, setCleared] = useState(false);

  return (
    <footer className={`${styles.footer} on-ink`}>
      <div className="wrap">
        <div className={styles.top}>
          <div className={styles.brand}>
            <Logo />
            <p className="muted small">
              Prepaid wireless on a nationwide 5G network. Month to month, no contracts, no credit checks.
            </p>
          </div>
          {GROUPS.map((g) => (
            <nav key={g.title} aria-label={g.title} className={styles.group}>
              <h2 className="eyebrow">{g.title}</h2>
              <ul role="list">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className={styles.wordmark} aria-hidden="true">
          Punch
        </p>

        <div className={styles.bottom}>
          <p>© {new Date().getFullYear()} Punch Mobile USA</p>
          <p>Preview build. Plans, prices, coverage and account data shown are samples.</p>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => {
              resetDemo();
              setCleared(true);
              window.setTimeout(() => setCleared(false), 2400);
            }}
          >
            {cleared ? "Demo data cleared" : "Reset demo data"}
          </button>
        </div>
      </div>
    </footer>
  );
}
