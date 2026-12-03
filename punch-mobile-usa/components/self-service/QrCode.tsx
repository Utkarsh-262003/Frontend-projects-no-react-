"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import s from "./SelfService.module.css";

/**
 * Renders `text` as an SVG QR code. The library needs a literal hex colour, so the
 * ink token is read from the document at runtime (with the token's value as fallback).
 */
export function QrCode({ text, label }: { text: string; label: string }) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#15120f";
    QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: ink, light: "#0000" } })
      .then((out) => {
        if (alive) setSvg(out);
      })
      .catch(() => {
        if (alive) setSvg(null);
      });
    return () => {
      alive = false;
    };
  }, [text]);

  if (!svg) return <div className={s.qr} data-loading="true" role="img" aria-label={`${label} (loading)`} />;
  return <div className={s.qr} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}
