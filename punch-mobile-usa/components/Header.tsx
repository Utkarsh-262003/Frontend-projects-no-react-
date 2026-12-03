"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Header.module.css";

export const NAV = [
  { href: "/plans", label: "Plans" },
  { href: "/phones", label: "Phones" },
  { href: "/bring-your-phone", label: "Bring your phone" },
  { href: "/coverage", label: "Coverage" },
  { href: "/activate", label: "Activate" },
  { href: "/refill", label: "Refill" },
];

const UTILITY = [
  { href: "/lifeline", label: "Lifeline" },
  { href: "/agents", label: "Agents" },
  { href: "/support", label: "Support" },
];

export function Header() {
  const pathname = usePathname();
  const { cart, session, hydrated, agentId } = useStore();
  const [open, setOpen] = useState(false);

  // Close the sheet on navigation, and lock scroll while it is open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const count = hydrated ? cart.length : 0;

  return (
    <>
      <div className={`${styles.utility} on-ink`}>
        <div className={`wrap ${styles.utilityInner}`}>
          <p className={styles.preview}>
            <span className={styles.previewTag}>Preview</span>
            <span>Plans, prices and coverage on this build are sample data.</span>
          </p>
          <nav aria-label="Programs and help" className={styles.utilityNav}>
            {hydrated && agentId ? (
              <span className={styles.agentTag} title="Orders from this browser are credited to this agent">
                Agent <b className="mono">{agentId}</b>
              </span>
            ) : null}
            {UTILITY.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <header className={`${styles.header} on-ink`}>
        <div className={`wrap ${styles.inner}`}>
          <Logo />

          <nav aria-label="Main" className={styles.nav}>
            {NAV.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={styles.navLink}
                aria-current={isActive(l.href) ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <span className={styles.hideXs}>
              <ThemeToggle />
            </span>
            <Link
              href="/account"
              className={`${styles.iconLink} ${styles.hideXs}`}
              aria-current={isActive("/account") ? "page" : undefined}
            >
              <Icon name="user" />
              <span className={styles.hideSm}>{hydrated && session ? "Account" : "Sign in"}</span>
            </Link>
            <Link href="/checkout" className={styles.iconLink} aria-label={`Cart, ${count} ${count === 1 ? "line" : "lines"}`}>
              <Icon name="cart" />
              <span className={styles.count} data-empty={count === 0}>
                {count}
              </span>
            </Link>
            <button
              type="button"
              className={styles.menuBtn}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name={open ? "x" : "menu"} />
              <span className="sr-only">Menu</span>
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`${styles.sheet} on-ink`}
        data-open={open}
        hidden={!open}
      >
        <nav aria-label="Mobile" className="wrap">
          <ol role="list" className={styles.sheetList}>
            {[...NAV, { href: "/account", label: "My account" }, ...UTILITY].map((l, i) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={isActive(l.href) ? "page" : undefined}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  {l.label}
                </Link>
              </li>
            ))}
          </ol>
          <div className={styles.sheetTheme}>
            <span className="eyebrow">Theme</span>
            <ThemeToggle />
          </div>
          <Link href="/plans" className="btn btn--primary btn--lg btn--block">
            See plans <Icon name="arrow" className="arrow" />
          </Link>
        </nav>
      </div>
    </>
  );
}
