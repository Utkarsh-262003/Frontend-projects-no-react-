import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { PLANS, type Plan, type PlanId } from "@/lib/data";
import s from "./SelfService.module.css";

/** ARIA wiring for an input: ties it to its hint and inline error. */
export function fieldProps(id: string, error?: string, hasHint = false) {
  const describedBy = [hasHint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ");
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": describedBy || undefined,
  };
}

/** Label + control + hint + inline error, using the global `.field` classes. */
export function Field({
  id,
  label,
  hint,
  error,
  optional,
  action,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  /** Small control on the label row, e.g. a “Use test number” button. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className ? `field ${className}` : "field"}>
      <div className={s.labelRow}>
        <label htmlFor={id} className="field__label">
          {label}
          {optional ? <span className={s.optional}>Optional</span> : null}
        </label>
        {action}
      </div>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className="field__error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Inline text-style button for helpers such as “Use test card”. */
export function TextButton({
  onClick,
  children,
  disabled,
}: {
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button type="button" className={s.textBtn} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

/** Moves focus to the first field with an error, in the order given. */
export function focusFirstError(order: string[], errors: Record<string, string | undefined>, idFor: (k: string) => string) {
  const first = order.find((k) => errors[k]);
  if (!first) return;
  window.requestAnimationFrame(() => document.getElementById(idFor(first))?.focus());
}

/** A borderless fieldset with a visible legend and an optional error tied to the group. */
export function Fieldset({
  legend,
  hint,
  error,
  errorId,
  children,
}: {
  legend: ReactNode;
  hint?: ReactNode;
  error?: string;
  /** id for the error message, so focus can land on the group. */
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={s.fieldset} aria-describedby={error && errorId ? errorId : undefined}>
      <legend className={s.legend}>{legend}</legend>
      {hint ? <p className={`field__hint ${s.legendHint}`}>{hint}</p> : null}
      <div className={s.fieldsetBody}>{children}</div>
      {error ? (
        <p id={errorId} className={`field__error ${s.groupError}`} tabIndex={-1}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Two-up grid for ChoiceCards (stacks on small screens). */
export function ChoiceRow({ children }: { children: ReactNode }) {
  return <div className={s.choiceRow}>{children}</div>;
}

/** One radio card (global `.choice`) with the punched-hole mark. */
export function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  title,
  meta,
  icon,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: ReactNode;
  meta?: ReactNode;
  icon?: IconName;
}) {
  return (
    <label className={`choice ${s.marked} ${s.choiceCard}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} />
      <span className={s.hole} aria-hidden="true" />
      {icon ? <Icon name={icon} size={24} className={s.choiceIcon} /> : null}
      <span className="choice__title">{title}</span>
      {meta ? <span className="choice__meta">{meta}</span> : null}
    </label>
  );
}

/** Radio cards for the plan catalogue. Each card gets a hole that punches through when chosen. */
export function PlanChoices({
  name,
  legend,
  value,
  onChange,
  plans = PLANS,
  tag,
  error,
  errorId,
}: {
  name: string;
  legend: ReactNode;
  value: PlanId | null;
  onChange: (id: PlanId) => void;
  plans?: Plan[];
  /** Extra badge per plan, e.g. “Current plan”. */
  tag?: (plan: Plan) => ReactNode;
  error?: string;
  errorId?: string;
}) {
  return (
    <Fieldset legend={legend} error={error} errorId={errorId}>
      <div className={s.planGrid}>
        {plans.map((p) => (
          <label key={p.id} className={`choice ${s.marked} ${s.planChoice}`}>
            <input
              type="radio"
              name={name}
              value={p.id}
              checked={value === p.id}
              onChange={() => onChange(p.id)}
            />
            <span className={s.hole} aria-hidden="true" />
            <span className={s.planTop}>
              <span className="eyebrow">No. {p.no}</span>
              {p.featured ? <span className="badge badge--punch">Our pick</span> : null}
              {tag?.(p)}
            </span>
            <span className={`choice__title ${s.planName}`}>{p.name}</span>
            <span className={s.planPrice}>
              <span className="num">${p.price}</span>
              <span className={s.per}>/mo</span>
            </span>
            <span className="choice__meta">
              {p.data} high-speed data · {p.hotspot}
            </span>
          </label>
        ))}
      </div>
    </Fieldset>
  );
}
