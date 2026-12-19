import { Check, FileCode2 } from "lucide-react";

const FORMATS = [
  {
    key: "svg",
    label: ".SVG",
    title: "Scalable Vector Graphics",
    tools: "Illustrator · Inkscape · CorelDRAW · Figma",
    desc: "Reads explicit physical units (mm, cm, in, pt, px) and viewBox transforms so your parts stay true to scale.",
    accent: "#FB6107",
    snippet: `<svg viewBox="0 0 1200 600" width="1200mm">\n  <path d="M12 44 L12 10 C..." />\n  <circle cx="84" cy="38" r="16" />\n</svg>`,
    specs: [
      "Preserves <path>, <rect>, <circle>, <ellipse>, <polygon>",
      "Flattens nested <g> transforms automatically",
      "Keeps inner holes and islands intact",
    ],
  },
  {
    key: "dxf",
    label: ".DXF",
    title: "ASCII DXF R2000",
    tools: "AutoCAD · Fusion 360 · Rhino · LightBurn",
    desc: "Parses ASCII 2D polylines, bulges, splines, lines, and arcs with standard y-up millimeter coordinates.",
    accent: "#5271FF",
    snippet: `0\nSECTION\n2\nENTITIES\n0\nLWPOLYLINE\n8\nCUT_OUTER`,
    specs: [
      "Supports LWPOLYLINE (with arc bulges) & POLYLINE",
      "Converts SPLINE, LINE, ARC, and CIRCLE cleanly",
      "Exports ASCII DXF R2000 for laser & CAM",
    ],
  },
];

export default function FormatExplorer() {
  return (
    <div className="space-y-5">
      <div className="grid gap-6 lg:grid-cols-2">
        {FORMATS.map((item) => (
          <div
            key={item.key}
            className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs transition duration-200 hover:border-[#101217]/25 hover:shadow-md sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-white"
                    style={{ backgroundColor: item.accent }}
                  >
                    <FileCode2 size={20} />
                  </span>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#20242C]/55">
                      {item.tools}
                    </div>
                    <h3 className="text-xl font-extrabold text-[#101217]">{item.title}</h3>
                  </div>
                </div>
                <span className="rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-3 py-1 font-mono text-xs font-bold text-[#101217]">
                  {item.label}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#20242C]/80">{item.desc}</p>

              {/* Technical Code / Entity Preview */}
              <pre className="mt-5 overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8] p-4 font-mono text-[11px] leading-relaxed text-[#101217]/85">
                <code>{item.snippet}</code>
              </pre>
            </div>

            <ul className="mt-5 space-y-2 border-t border-[#E5E7EB] pt-5">
              {item.specs.map((spec) => (
                <li key={spec} className="flex items-center gap-2.5 text-xs font-medium text-[#101217]">
                  <Check size={14} className="shrink-0" style={{ color: item.accent }} />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Unified Export Guarantee Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-3.5 text-xs font-medium text-[#20242C]/80">
        <span>Physical units preserved (mm / in) · Single-sheet or multi-sheet ZIP archive</span>
        <span className="font-mono font-bold text-[#101217]">SVG · DXF R2000 · Multi-Sheet ZIP</span>
      </div>
    </div>
  );
}
