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
          background: "#FFFCF2",
          color: "#252422",
          fontFamily: "sans-serif",
          border: "16px solid #F2EEE5",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 999,
                background: "#FFFFFF",
                border: "2px solid #CCC5B9",
                color: "#FB6107",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 22,
              }}
            >
              D
            </div>
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Dott<span style={{ color: "#FB6107" }}>Nest</span>
            </div>
          </div>
          <div
            style={{
              padding: "8px 16px",
              borderRadius: 999,
              background: "#FFECDF",
              color: "#A63A00",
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
            <div style={{ fontSize: 24, color: "#403D39", lineHeight: 1.4 }}>
              True-shape laser &amp; CNC vector nesting for SVG, DXF, and PDF layouts — directly in your browser.
            </div>
          </div>

          <div
            style={{
              width: 390,
              height: 270,
              borderRadius: 14,
              border: "2px solid #CCC5B9",
              background: "#FFFFFF",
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
                  background: "#FFECDF",
                  border: "2px solid #FB6107",
                }}
              />
              <div
                style={{
                  width: 110,
                  height: 160,
                  borderRadius: 8,
                  background: "#F2EEE5",
                  border: "2px solid #403D39",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div
                  style={{
                    width: 100,
                    height: 74,
                    borderRadius: 8,
                    background: "#F2EEE5",
                    border: "2px solid #403D39",
                  }}
                />
                <div
                  style={{
                    width: 100,
                    height: 74,
                    borderRadius: 8,
                    background: "#F2EEE5",
                    border: "2px solid #403D39",
                  }}
                />
              </div>
            </div>
            <div style={{ fontSize: 15, color: "#696259" }}>SVG · DXF R2000 · Vector PDF · Local-first</div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
