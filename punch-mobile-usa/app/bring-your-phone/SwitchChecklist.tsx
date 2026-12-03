"use client";

import Link from "next/link";
import { useState } from "react";
import s from "./byop.module.css";

const ITEMS = [
  {
    id: "unlock",
    title: "Make sure the phone is unlocked",
    detail:
      "A phone locked to another carrier won’t accept a Punch SIM. If the check says it needs an unlock, ask your current carrier to unlock it first.",
  },
  {
    id: "backup",
    title: "Back it up",
    detail:
      "iCloud, Google or a computer. Changing SIMs doesn’t erase your phone, but it’s the right moment to have a copy.",
  },
  {
    id: "pin",
    title: "Get your account number and transfer PIN",
    detail:
      "Both come from your current carrier, usually in their app or on your account page. Some call it a port-out PIN or number transfer PIN.",
  },
  {
    id: "keep",
    title: "Don’t cancel your old service",
    detail:
      "Cancelling first can release your number. The transfer closes your old line for you once the number moves.",
  },
];

/** Tick-off list. Local state only — it’s a reading aid, not a form. */
export function SwitchChecklist() {
  const [done, setDone] = useState<string[]>([]);
  const n = done.length;
  const all = n === ITEMS.length;

  function toggle(id: string, on: boolean) {
    setDone((d) => (on ? [...d, id] : d.filter((x) => x !== id)));
  }

  return (
    <div className={`panel ${s.checklist}`}>
      <div className={s.checkHead}>
        <p className="eyebrow" id="switch-list-title">
          Your switch checklist
        </p>
        <p className={s.count} aria-live="polite">
          <span className="mono">
            {n}/{ITEMS.length}
          </span>{" "}
          ready
        </p>
      </div>
      <div className="meter" aria-hidden="true">
        <span className={s.fill} style={{ transform: `scaleX(${n / ITEMS.length})` }} />
      </div>

      <ol role="list" className={s.items} aria-labelledby="switch-list-title">
        {ITEMS.map((it, i) => (
          <li key={it.id}>
            <label className={`check ${s.item}`}>
              <input type="checkbox" checked={done.includes(it.id)} onChange={(e) => toggle(it.id, e.target.checked)} />
              <span className={s.itemBody}>
                <span className={s.itemNo}>{String(i + 1).padStart(2, "0")}</span>
                <span className={s.itemTitle}>{it.title}</span>
                <span className={s.itemDetail}>{it.detail}</span>
              </span>
            </label>
          </li>
        ))}
      </ol>

      <p className={s.checkFoot} data-all={all || undefined}>
        {all ? (
          <>
            All set. Next, choose a plan —{" "}
            <Link href="/plans" className="link">
              see plans
            </Link>
          </>
        ) : (
          <>Tick each item once it’s done.</>
        )}
      </p>
    </div>
  );
}
