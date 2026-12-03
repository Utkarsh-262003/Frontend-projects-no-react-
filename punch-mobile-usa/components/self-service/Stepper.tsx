import type { ReactNode } from "react";
import s from "./SelfService.module.css";

export type StepDef = { label: string; /** Shown under a finished step in the vertical layout. */ value?: ReactNode };

/**
 * The global `.steps` stepper. Finished steps are buttons back to that step.
 * `vertical` turns it into a side rail on wide screens, where each finished
 * step also shows what was chosen — the rail doubles as the running summary.
 */
export function Stepper({
  steps,
  current,
  onJump,
  vertical = false,
  label = "Progress",
}: {
  steps: StepDef[];
  current: number;
  onJump?: (index: number) => void;
  vertical?: boolean;
  label?: string;
}) {
  return (
    <ol className={`steps ${s.stepper} ${vertical ? s.vertical : ""}`} aria-label={label}>
      {steps.map((st, i) => {
        const done = i < current;
        const jump = done && onJump;
        return (
          <li key={st.label} aria-current={i === current ? "step" : undefined} data-done={done || undefined}>
            <span className={s.stepLabel} aria-hidden={jump ? true : undefined}>
              {st.label}
            </span>
            {done && st.value ? (
              <span className={s.stepValue} aria-hidden={jump ? true : undefined}>
                {st.value}
              </span>
            ) : null}
            {jump ? (
              <button type="button" className={s.stepHit} onClick={() => onJump(i)}>
                <span className="sr-only">
                  Step {i + 1}, {st.label}: done. Go back to edit.
                </span>
              </button>
            ) : (
              <span className="sr-only">{i === current ? ", current step" : ", not started"}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
