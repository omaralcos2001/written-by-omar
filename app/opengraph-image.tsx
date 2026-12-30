import { ImageResponse } from "next/og";

export const alt = "Written by Omar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const spines = [
  [70, 250, "#C2452D"], [44, 300, "#F2B530"], [96, 270, "#8DBDEB"],
  [58, 320, "#FFFFFF"], [80, 240, "#EBA3B6"], [50, 290, "#23704B"],
] as const;

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0F4C4A", color: "#EFC56A", padding: "64px 72px 72px" }}>
        <div style={{ fontSize: 104, letterSpacing: -4 }}>Written by Omar</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, borderBottom: "12px solid #EFC56A" }}>
          {spines.map(([w, h, c]) => (
            <div key={c} style={{ width: w, height: h, background: c }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
