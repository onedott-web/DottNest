import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "#FFFFFF",
          color: "#17221E",
          fontFamily: "sans-serif",
          border: "16px solid #F7F8F9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "#101413",
                color: "#7BDCB5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 22,
              }}
            >
              DN
            </div>
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Dott<span style={{ color: "#176B50" }}>Nest</span>
            </div>
          </div>
          <div
            style={{
              padding: "8px 16px",
              borderRadius: 999,
              background: "#E8F7F0",
              color: "#176B50",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Illustrative sheet preview · by OneDott
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 620 }}>
            <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em" }}>
              Precision in every placement.
            </div>
            <div style={{ fontSize: 24, color: "#59665F", lineHeight: 1.4 }}>
              True-shape laser & CNC vector nesting for SVG, DXF, and PDF layouts — directly in your browser.
            </div>
          </div>

          <div
            style={{
              width: 390,
              height: 270,
              borderRadius: 14,
              border: "2px solid #E1E6E9",
              background: "#F7F8F9",
              padding: 20,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 14, alignItems: "flex-end" }}>
              <div
                style={{
                  width: 110,
                  height: 160,
                  borderRadius: 8,
                  background: "#E8F7F0",
                  border: "2px solid #176B50",
                }}
              />
              <div
                style={{
                  width: 110,
                  height: 160,
                  borderRadius: 8,
                  background: "#E0F2FE",
                  border: "2px solid #0284C7",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div
                  style={{
                    width: 100,
                    height: 74,
                    borderRadius: 8,
                    background: "#FEF3C7",
                    border: "2px solid #D97706",
                  }}
                />
                <div
                  style={{
                    width: 100,
                    height: 74,
                    borderRadius: 8,
                    background: "#EDE9FE",
                    border: "2px solid #7C3AED",
                  }}
                />
              </div>
            </div>
            <div style={{ fontSize: 15, color: "#59665F" }}>SVG · DXF R2000 · Vector PDF · Local-first</div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
