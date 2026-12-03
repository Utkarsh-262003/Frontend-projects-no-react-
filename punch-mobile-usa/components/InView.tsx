"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

/**
 * Renders `as` with data-inview="true" once it scrolls into view (once only),
 * so CSS can run an entrance. Content is fully visible without JS.
 */
export function InView({
  as: Tag = "div",
  className,
  children,
  threshold = 0.25,
  ...rest
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  threshold?: number;
} & Record<string, unknown>) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "armed" | "in">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Already on screen at load? Still play, but only after arming.
    setState("armed");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("in");
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <Tag ref={ref} className={className} data-inview={state} {...rest}>
      {children}
    </Tag>
  );
}
