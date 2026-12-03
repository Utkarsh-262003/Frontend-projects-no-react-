"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import styles from "./confirmation.module.css";

// qrcode only takes literal colours: this is --ink. The tile behind it is always --chalk,
// so the code keeps its contrast (and scans) in the dark theme too.
const INK = "#15120f";

/** Client-side QR for an eSIM activation string. Demo payload only. */
export function EsimQr({ value, label }: { value: string; label: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    QRCode.toString(value, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: INK, light: "#0000" },
    })
      .then((s) => {
        if (live) setSvg(s);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [value]);

  return (
    <div className={styles.qrTile} role="img" aria-label={label}>
      {svg ? (
        <div className={styles.qrCode} dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className={styles.qrPending}>{failed ? "Code unavailable" : null}</div>
      )}
    </div>
  );
}
