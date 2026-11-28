import { ImageResponse } from "next/og";

export const alt = "Freshround: Get hired by startups that just raised";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B0F14",
          color: "#F8FAFC",
          padding: "72px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: 32,
            color: "#F59E0B",
          }}
        >
          <span>freshround</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 68,
              lineHeight: 1.08,
              fontWeight: 600,
              maxWidth: "960px",
            }}
          >
            They just raised. Now they&apos;re hiring you.
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#94A3B8",
              maxWidth: "880px",
            }}
          >
            Daily matches with freshly funded startups, the founder&apos;s email,
            and a cold email written for you. From $12/month.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: 22,
            color: "#0F766E",
          }}
        >
          <span>Start free, no card</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
