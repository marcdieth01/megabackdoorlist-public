import { ImageResponse } from "next/og";

export const alt = "After-Tax 401k List: employers that allow the mega backdoor Roth";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#fbfaf7",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, fontWeight: 800, color: "#16181d" }}>
          After-Tax <span style={{ color: "#0f6b4f", margin: "0 10px" }}>401k</span> List
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 72, fontWeight: 800, color: "#16181d", lineHeight: 1.05, letterSpacing: -2 }}>
            Which employers allow the mega backdoor Roth?
          </div>
          <div style={{ fontSize: 32, color: "#5b616e", marginTop: 24 }}>
            After-tax 401(k) contributions + Roth conversions. Crowdsourced, with sources.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {["In-plan Roth conversion", "In-service withdrawal", "2026 IRS limits"].map((t) => (
            <div key={t} style={{ display: "flex", background: "#e3f3ec", color: "#0f6b4f", padding: "10px 20px", borderRadius: 999, fontSize: 26, fontWeight: 700 }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
