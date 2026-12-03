import type { ButtonHTMLAttributes } from "react";
import styles from "./TextButton.module.css";

/** Inline, underlined text action — for "Use demo login"-style helpers inside hints. */
export function TextButton({ className, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={`${styles.btn} ${className ?? ""}`} {...rest} />;
}
