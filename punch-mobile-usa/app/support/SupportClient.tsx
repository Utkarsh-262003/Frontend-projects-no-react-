"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/programs/EmptyState";
import { FaqList, faqId, matchesFaq, searchTerms } from "@/components/programs/FaqList";
import { RuledList, type RuledItem } from "@/components/programs/RuledList";
import { Kicker } from "@/components/programs/Split";
import { FAQS, type Faq } from "@/lib/data";
import styles from "./support.module.css";

type Topic = "All" | Faq["topic"];
const TOPICS: Topic[] = ["All", "Plans", "Switching", "Phones", "Account", "Programs"];

const KEEP_NUMBER = faqId("Can I keep my phone number?");

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function SupportClient() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic>("All");
  const [reveal, setReveal] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const terms = useMemo(() => searchTerms(query), [query]);
  const matched = useMemo(() => FAQS.filter((f) => matchesFaq(f, terms)), [terms]);
  const shown = topic === "All" ? matched : matched.filter((f) => f.topic === topic);
  const countFor = (t: Topic) => (t === "All" ? matched.length : matched.filter((f) => f.topic === t).length);

  // Open (and scroll to) a FAQ once the list has re-rendered with filters cleared.
  useEffect(() => {
    if (!reveal) return;
    const el = document.getElementById(reveal);
    if (el instanceof HTMLDetailsElement) {
      el.open = true;
      el.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
      el.querySelector("summary")?.focus({ preventScroll: true });
    }
    setReveal(null);
  }, [reveal, shown]);

  // /support#faq-… deep links open the matching answer.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id.startsWith("faq-")) {
        setQuery("");
        setTopic("All");
        setReveal(id);
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  function openFaq(id: string) {
    setQuery("");
    setTopic("All");
    setReveal(id);
    window.history.replaceState(null, "", `#${id}`);
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    resultsRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
  }

  const guides: RuledItem[] = [
    { title: "Activate a SIM", detail: "SIM number, plan, number — and you’re online.", href: "/activate" },
    { title: "Refill or add data", detail: "Pay for next month with just your number.", href: "/refill" },
    { title: "Check your phone", detail: "IMEI check for 5G, VoLTE and eSIM.", href: "/bring-your-phone" },
    { title: "Coverage", detail: "Put a ZIP on the map.", href: "/coverage" },
    {
      title: "Keep your number",
      detail: "What you need from your current carrier.",
      href: `#${KEEP_NUMBER}`,
      onClick: (e) => {
        e.preventDefault();
        openFaq(KEEP_NUMBER);
      },
    },
    { title: "Lifeline", detail: "See if your household may qualify.", href: "/lifeline" },
    { title: "Become an agent", detail: "Sell Punch and get credited for it.", href: "/agents" },
  ];

  const q = query.trim();
  const countText = terms.length
    ? `${matched.length} ${matched.length === 1 ? "answer" : "answers"} for “${q}”`
    : `${FAQS.length} answers across ${TOPICS.length - 1} topics`;

  return (
    <>
      <PageHead
        crumb="Support"
        title="Get it sorted."
        lede="Search common questions, follow a quick guide, or send the team a message. For instant answers, open Ask Punch at the bottom right."
        aside={
          <form role="search" className={styles.search} onSubmit={onSearch} aria-label="Search help">
            <label htmlFor="help-q" className="field__label">
              Search help
            </label>
            <div className={styles.searchBox}>
              <input
                ref={inputRef}
                id="help-q"
                type="search"
                className={`input input--xl ${styles.searchInput}`}
                placeholder="e.g. keep my number"
                autoComplete="off"
                spellCheck={false}
                value={query}
                aria-describedby="help-count"
                aria-controls="faq-results"
                onChange={(e) => setQuery(e.target.value)}
              />
              {query ? (
                <button
                  type="button"
                  className={styles.clear}
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                >
                  <Icon name="x" size={18} />
                  <span className="sr-only">Clear search</span>
                </button>
              ) : null}
            </div>
            <p id="help-count" className={styles.count} aria-live="polite">
              {countText}
            </p>
          </form>
        }
      />

      <section className="section" aria-label="Answers and guides">
        <div className={`wrap ${styles.layout}`}>
          <div id="faq-results" ref={resultsRef} className={styles.answers}>
            <div className={styles.answersHead}>
              <Kicker index="01" label="Answers" />
              <h2 className="h2">Common questions</h2>
            </div>
            <div className={styles.filterRow}>
              <div className="seg" role="group" aria-label="Filter by topic">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="seg__btn"
                    aria-pressed={topic === t}
                    onClick={() => setTopic(t)}
                  >
                    {t} <span className={`mono ${styles.segCount}`}>{countFor(t)}</span>
                  </button>
                ))}
              </div>
            </div>

            {shown.length ? (
              <FaqList items={shown} terms={terms} showTopic={topic === "All"} />
            ) : matched.length === 0 ? (
              <div className={styles.emptyWrap}>
                <EmptyState
                  title={<>No answers match “{q}”.</>}
                  actions={
                    <>
                      <button
                        type="button"
                        className="btn btn--quiet btn--sm"
                        onClick={() => {
                          setQuery("");
                          inputRef.current?.focus();
                        }}
                      >
                        Clear search
                      </button>
                      <a href="#contact" className="link small">
                        Message the team
                      </a>
                    </>
                  }
                >
                  Try fewer or different words, or ask the Ask Punch assistant — it can also check a ZIP or an IMEI.
                </EmptyState>
              </div>
            ) : (
              <div className={styles.emptyWrap}>
                <EmptyState
                  title={
                    <>
                      No {topic} answers match “{q}”.
                    </>
                  }
                  actions={
                    <button type="button" className="btn btn--quiet btn--sm" onClick={() => setTopic("All")}>
                      Show all {matched.length} {matched.length === 1 ? "match" : "matches"}
                    </button>
                  }
                />
              </div>
            )}
          </div>

          <aside className={styles.guides} aria-labelledby="guides-h">
            <Kicker index="02" label="Quick guides" />
            <h2 id="guides-h" className={`h3 ${styles.guidesTitle}`}>
              Do it yourself
            </h2>
            <RuledList items={guides} label="Quick guides" />
          </aside>
        </div>
      </section>
    </>
  );
}
