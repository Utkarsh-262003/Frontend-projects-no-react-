"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeviceSwatch } from "@/components/commerce/DeviceSwatch";
import { Icon } from "@/components/Icon";
import { MULTI_LINE, PLANS, type Phone, type PlanId } from "@/lib/data";
import { useStore, type CartLine } from "@/lib/store";
import styles from "./phones.module.css";

const FEATURED = PLANS.find((p) => p.featured) ?? PLANS[0];

export function PhoneCard({
  phone,
  no,
  replacing,
  replacingNo,
}: {
  phone: Phone;
  /** Catalogue position, printed on the stage. */
  no: number;
  /** When set, the button swaps this cart line’s device instead of adding a line. */
  replacing: CartLine | null;
  replacingNo: number;
}) {
  const router = useRouter();
  const { cart, hydrated, addLine, updateLine } = useStore();
  const [color, setColor] = useState(phone.colors[0].name);
  const [storage, setStorage] = useState(phone.storage[0]);
  const [planChoice, setPlanChoice] = useState<PlanId | null>(null);
  const [busy, setBusy] = useState(false);

  const base = `ph-${phone.id}`;
  const planId = planChoice ?? replacing?.planId ?? FEATURED.id;
  const hex = phone.colors.find((c) => c.name === color)?.hex ?? phone.colors[0].hex;
  const full = hydrated && !replacing && cart.length >= MULTI_LINE.maxLines;
  const lineLabel = String(replacingNo).padStart(2, "0");

  function add() {
    if (full || busy) return;
    setBusy(true);
    const device = { kind: "phone" as const, phoneId: phone.id, color, storage };
    if (replacing) {
      updateLine(replacing.id, {
        planId,
        device,
        sim: replacing.sim === "esim" && !phone.esim ? "psim" : replacing.sim,
      });
    } else {
      addLine(planId, device);
    }
    router.push("/checkout");
  }

  return (
    <article className={styles.card} aria-labelledby={`${base}-name`}>
      <div className={styles.stage}>
        <span className={styles.stageNo} aria-hidden="true">
          {String(no).padStart(2, "0")}
        </span>
        <DeviceSwatch
          brand={phone.brand}
          hex={hex}
          label={`${phone.model} in ${color}`}
          className={styles.device}
        />
        <span className={styles.stageColor} aria-hidden="true">
          <span className={styles.stageChip} style={{ background: hex }} />
          {color}
        </span>
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <div className={styles.titleText}>
            <p className="eyebrow">{phone.brand}</p>
            <h3 id={`${base}-name`} className={styles.model}>
              {phone.model}
            </h3>
          </div>
          <p className={styles.price}>
            <span className={styles.dollar}>$</span>
            <span className="num">{phone.price}</span>
          </p>
        </div>
        <p className={styles.priceNote}>
          One-time price · or{" "}
          <Link href="/bring-your-phone" className={styles.inlineLink}>
            bring your own
          </Link>
        </p>

        <fieldset className={styles.group}>
          <legend className={styles.legend}>
            <span className="eyebrow">Color</span>
            <span className={styles.chosen} aria-hidden="true">
              {color}
            </span>
          </legend>
          <div className={styles.swatches}>
            {phone.colors.map((c) => (
              <label key={c.name} className={styles.swatch} title={c.name}>
                <input
                  type="radio"
                  name={`${base}-color`}
                  value={c.name}
                  checked={color === c.name}
                  onChange={() => setColor(c.name)}
                  aria-label={c.name}
                />
                <span className={styles.chip} style={{ background: c.hex }} aria-hidden="true" />
              </label>
            ))}
          </div>
        </fieldset>

        {phone.storage.length > 1 ? (
          <fieldset className={styles.group}>
            <legend className={styles.legend}>
              <span className="eyebrow">Storage</span>
            </legend>
            <div className={styles.options}>
              {phone.storage.map((s) => (
                <label key={s} className={styles.option}>
                  <input
                    type="radio"
                    name={`${base}-storage`}
                    value={s}
                    checked={storage === s}
                    onChange={() => setStorage(s)}
                  />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <dl className={styles.specs}>
          <div>
            <dt>Screen</dt>
            <dd>{phone.screen}</dd>
          </div>
          <div>
            <dt>5G</dt>
            <dd>{phone.fiveG ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>eSIM</dt>
            <dd>{phone.esim ? "Yes" : "Physical SIM"}</dd>
          </div>
          {phone.storage.length === 1 ? (
            <div>
              <dt>Storage</dt>
              <dd>{phone.storage[0]}</dd>
            </div>
          ) : null}
        </dl>

        <div className={`field ${styles.planField}`}>
          <label htmlFor={`${base}-plan`} className="field__label">
            Plan for this phone
          </label>
          <select
            id={`${base}-plan`}
            className="select"
            value={planId}
            onChange={(e) => setPlanChoice(e.target.value as PlanId)}
          >
            {PLANS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ${p.price}/mo · {p.data}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className={`btn btn--solid btn--block ${styles.cta}`}
          onClick={add}
          disabled={full || busy}
          aria-busy={busy || undefined}
        >
          {full ? (
            "Cart is full (5 lines)"
          ) : replacing ? (
            <>
              Use for line {lineLabel} <Icon name="arrow" className="arrow" />
            </>
          ) : (
            <>
              Add to cart <Icon name="arrow" className="arrow" />
            </>
          )}
        </button>
        {full ? (
          <p className={styles.fullNote}>
            Remove a line at{" "}
            <Link href="/checkout" className={styles.inlineLink}>
              checkout
            </Link>{" "}
            to make room.
          </p>
        ) : null}
      </div>
    </article>
  );
}
