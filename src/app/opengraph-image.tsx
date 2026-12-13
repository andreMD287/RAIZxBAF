import { ImageResponse } from "next/og";
import { foundation } from "@/content/foundation";

/** La imagen que acompaña al enlace cuando alguien comparte el sitio. */
export const alt = `${foundation.name}: dona y mira a dónde llega`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#14332a";
const PAPER = "#f6faf0";
const PALETTE = ["#eea8cd", "#f4e7aa", "#bbdd89", "#bcebae", "#96e5c2"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: INK,
          color: PAPER,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              background: PALETTE[1],
              display: "flex",
            }}
          />
          <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>{foundation.shortName}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 92,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: -3,
              maxWidth: 980,
            }}
          >
            Dona y mira a dónde llega
          </div>
          <div style={{ display: "flex", fontSize: 36, color: "#b9d3c4", maxWidth: 900 }}>
            {`${foundation.years} años con los niños y niñas de ${foundation.place}. Cada donación se puede comprobar.`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 0, height: 28, borderRadius: 14, overflow: "hidden" }}>
          {PALETTE.map((color) => (
            <div key={color} style={{ display: "flex", flex: 1, background: color }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
