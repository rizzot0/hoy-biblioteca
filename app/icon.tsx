import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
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
        <div style={{ width: 4, height: 32, background: "#e8c39a" }} />
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 3,
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 8,
              border: "1.5px solid #e8c39a",
              background: "#1a1612",
            }}
          />
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 8,
              border: "1.5px solid #e8c39a",
              background: "#1a1612",
            }}
          />
        </div>
      </div>
    ),
    size,
  );
}
