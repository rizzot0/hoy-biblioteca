import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0c0b0a",
        }}
      >
        <div style={{ width: 18, height: 180, background: "#e8c39a" }} />
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 44,
              border: "6px solid #e8c39a",
              background: "#1a1612",
            }}
          />
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 44,
              border: "6px solid #e8c39a",
              background: "#1a1612",
            }}
          />
        </div>
      </div>
    ),
    size,
  );
}
