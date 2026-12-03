"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { PHONES, planById, type Phone } from "@/lib/data";
import { useStore } from "@/lib/store";
import { PhoneCard } from "./PhoneCard";
import styles from "./phones.module.css";

type Brand = "All" | Phone["brand"];
type Sort = "featured" | "price-asc" | "price-desc";

const BRANDS: Brand[] = ["All", "Apple", "Samsung", "Google", "Motorola"];
const SORTS: { id: Sort; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

const countFor = (b: Brand) => (b === "All" ? PHONES.length : PHONES.filter((p) => p.brand === b).length);

export function PhoneCatalog() {
  const uid = useId();
  const { cart, hydrated } = useStore();
  const [brand, setBrand] = useState<Brand>("All");
  const [sort, setSort] = useState<Sort>("featured");
  // /phones?line=ID comes from checkout’s “Change” link: the chosen phone replaces that line’s device.
  const [lineParam, setLineParam] = useState<string | null>(null);

  useEffect(() => {
    setLineParam(new URLSearchParams(window.location.search).get("line"));
  }, []);

  const lineIndex = hydrated && lineParam ? cart.findIndex((l) => l.id === lineParam) : -1;
  const replacing = lineIndex >= 0 ? cart[lineIndex] : null;

  const shown = useMemo(() => {
    const list = PHONES.map((p, i) => ({ p, no: i + 1 })).filter(({ p }) => brand === "All" || p.brand === brand);
    if (sort === "price-asc") list.sort((a, b) => a.p.price - b.p.price || a.no - b.no);
    if (sort === "price-desc") list.sort((a, b) => b.p.price - a.p.price || a.no - b.no);
    return list;
  }, [brand, sort]);

  return (
    <section className="section--tight" aria-labelledby={`${uid}-title`}>
      <div className="wrap">
        <h2 id={`${uid}-title`} className="sr-only">
          Phone catalog
        </h2>

        {replacing ? (
          <div className={styles.replacing} role="status">
            <span className={styles.replacingDot} aria-hidden="true" />
            <p>
              Choosing a phone for <strong>line {String(lineIndex + 1).padStart(2, "0")}</strong> on{" "}
              {planById(replacing.planId)?.name ?? "your plan"}. Pick one below and it replaces that line’s device.
            </p>
            <Link href="/checkout" className="link small">
              Back to checkout
            </Link>
          </div>
        ) : null}

        <div className={styles.toolbar}>
          <div className={styles.filter}>
            <span id={`${uid}-brand`} className="eyebrow">
              Brand
            </span>
            <div className="seg" role="group" aria-labelledby={`${uid}-brand`}>
              {BRANDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className="seg__btn"
                  aria-pressed={brand === b}
                  onClick={() => setBrand(b)}
                >
                  {b}
                  <span className={styles.segCount} aria-hidden="true">
                    {countFor(b)}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className={styles.sort}>
            <label htmlFor={`${uid}-sort`} className="eyebrow">
              Sort
            </label>
            <select
              id={`${uid}-sort`}
              className={`select ${styles.sortSelect}`}
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <p className={styles.count} aria-live="polite">
            Showing {shown.length} of {PHONES.length}
          </p>
        </div>

        {shown.length ? (
          <ul role="list" className={styles.grid}>
            {shown.map(({ p, no }) => (
              <li key={p.id} className={styles.cell}>
                <PhoneCard phone={p} no={no} replacing={replacing} replacingNo={lineIndex + 1} />
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.none}>
            <p>No phones from that brand right now.</p>
            <button type="button" className="btn btn--quiet btn--sm" onClick={() => setBrand("All")}>
              Show all phones
            </button>
          </div>
        )}

        <div className={styles.fine}>
          <p>
            Device prices are sample pricing for the preview build and apply to every storage option. Taxes may apply.
          </p>
          <p>
            Every phone also needs a plan. You can change the plan per line at checkout.{" "}
            <Link href="/plans" className={styles.inlineLink}>
              Compare plans <Icon name="arrow" size={12} className={styles.inlineArrow} />
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
