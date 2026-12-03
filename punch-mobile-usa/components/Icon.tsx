/**
 * The one icon set used on the site: 20×20, 1.6px stroke, square-ish terminals.
 * Add new glyphs here rather than pulling in a second library.
 */
import type { SVGProps } from "react";

const PATHS = {
  arrow: "M4 10h12M11 5l5 5-5 5",
  check: "M4 10.5l4 4 8-9",
  x: "M5 5l10 10M15 5L5 15",
  plus: "M10 4v12M4 10h12",
  minus: "M4 10h12",
  menu: "M3 6h14M3 10h14M3 14h14",
  cart: "M2.5 3.5h2.2l1.9 9.2h8.9l1.6-6.4H6",
  user: "M10 10a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7ZM3.5 17.5c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5",
  pin: "M10 18s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10ZM10 10a2 2 0 1 0 0-4a2 2 0 0 0 0 4Z",
  phone: "M6.5 2.5h7a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1ZM9 15h2",
  sim: "M6 2.5h5.5l3.5 3.5v10.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1ZM7.5 9.5h5v5h-5zM10 9.5v5",
  signal: "M4 16v-2M8 16v-5M12 16V8M16 16V4",
  bolt: "M11 2.5L4.5 11H10l-1 6.5L15.5 9H10l1-6.5Z",
  chat: "M3.5 4.5h13v9h-7l-4 3v-3h-2z",
  send: "M3 10l14-6-6 14-2-6-6-2Z",
  refresh: "M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.5h-3.5",
  shield: "M10 2.5l6 2.5v4.5c0 4-2.6 6.8-6 8-3.4-1.2-6-4-6-8V5z",
  copy: "M7 7h9v9H7zM4 13V4h9",
  download: "M10 3v10M6 9l4 4 4-4M4 16.5h12",
  link: "M8.5 11.5l3-3M7 9.5L5.2 11.3a2.6 2.6 0 0 0 3.6 3.6l1.8-1.8M13 10.5l1.8-1.8a2.6 2.6 0 0 0-3.6-3.6L9.4 6.9",
  logout: "M8 3.5H4.5v13H8M12 6.5l3.5 3.5-3.5 3.5M15.5 10H7.5",
  wifi: "M2.5 7.5a11 11 0 0 1 15 0M5 10.5a7.2 7.2 0 0 1 10 0M7.5 13.3a3.6 3.6 0 0 1 5 0M10 16.2h.01",
  globe: "M10 17.5a7.5 7.5 0 1 0 0-15a7.5 7.5 0 0 0 0 15ZM2.5 10h15M10 2.5c2 2 3 4.5 3 7.5s-1 5.5-3 7.5c-2-2-3-4.5-3-7.5s1-5.5 3-7.5Z",
  card: "M2.5 5h15v10h-15zM2.5 8.5h15M5.5 12h3",
  search: "M9 15a6 6 0 1 0 0-12a6 6 0 0 0 0 12ZM13.5 13.5L17 17",
  sun: "M10 13.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7ZM10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18",
  moon: "M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 20,
  title,
  ...rest
}: { name: IconName; size?: number; title?: string } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path d={PATHS[name]} />
    </svg>
  );
}
