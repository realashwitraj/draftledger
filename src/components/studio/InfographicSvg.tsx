import type { Ref } from "react";
import type { InfographicLayout, InfographicSpec } from "@/lib/types";

function wrapText(text: string, maxChars: number): string[] {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length <= maxChars) {
      line = (line + " " + w).trim();
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function normalizeLayout(
  layout: InfographicLayout
): "mece-tree" | "matrix" | "scqa" {
  if (layout === "matrix" || layout === "comparison") return "matrix";
  if (layout === "scqa" || layout === "steps") return "scqa";
  return "mece-tree";
}

/** The one drawing of an infographic: on-screen preview, SVG/PNG download and LinkedIn image. */
export function InfographicSvg({
  spec,
  ref,
}: {
  spec: InfographicSpec;
  ref?: Ref<SVGSVGElement>;
}) {
  const activeLayout = normalizeLayout(spec.layout);
  const titleLines = wrapText(spec.title, 34).slice(0, 3);
  const subtitleLines = wrapText(spec.subtitle, 58).slice(0, 2);
  const takeawayLines = wrapText(spec.takeaway, 56).slice(0, 3);
  const items = spec.items.slice(0, 3);
  const headerBottomY = 200 + titleLines.length * 56 + subtitleLines.length * 34;

  return (
    <svg
      ref={ref}
      viewBox="0 0 1080 1350"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full bg-[#f6f7f9]"
    >
      <defs>
        <pattern
          id="dl-dots"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.2" fill="#cbd5e1" opacity="0.65" />
        </pattern>
      </defs>

      <rect width="1080" height="1350" fill="#f6f7f9" />
      <rect width="1080" height="1350" fill="url(#dl-dots)" />

      {/* Outer Editorial Frame */}
      <rect
        x="40"
        y="40"
        width="1000"
        height="1270"
        rx="22"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="2"
      />

      {/* Top Masthead Band */}
      <rect x="40" y="40" width="1000" height="72" rx="22" fill="#0f172a" />
      <rect x="40" y="90" width="1000" height="22" fill="#0f172a" />
      <text
        x="84"
        y="84"
        fill="#93c5fd"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="18"
        fontWeight="700"
        letterSpacing="2.2"
      >
        {spec.kicker.toUpperCase()}
      </text>
      <rect
        x="826"
        y="58"
        width="174"
        height="36"
        rx="18"
        fill="#2563eb"
      />
      <text
        x="913"
        y="82"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="16"
        fontWeight="700"
        letterSpacing="1"
      >
        MECE BRIEF
      </text>

      {/* Title & Governing Subtitle */}
      {titleLines.map((line, i) => (
        <text
          key={i}
          x="84"
          y={184 + i * 56}
          fill="#0f172a"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="46"
          fontWeight="800"
        >
          {line}
        </text>
      ))}

      {subtitleLines.map((line, i) => (
        <text
          key={i}
          x="84"
          y={192 + titleLines.length * 56 + i * 34}
          fill="#475569"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="23"
        >
          {line}
        </text>
      ))}

      <line
        x1="84"
        y1={Math.max(365, headerBottomY + 18)}
        x2="996"
        y2={Math.max(365, headerBottomY + 18)}
        stroke="#e2e8f0"
        strokeWidth="2"
      />

      {/* Layout 1: MECE Tree / Pillar Architecture */}
      {activeLayout === "mece-tree" && (
        <g>
          {/* Governing Thesis Spine */}
          <rect
            x="84"
            y="398"
            width="912"
            height="52"
            rx="10"
            fill="#eff6ff"
            stroke="#bfdbfe"
            strokeWidth="1.5"
          />
          <text
            x="540"
            y="431"
            textAnchor="middle"
            fill="#1d4ed8"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="19"
            fontWeight="700"
            letterSpacing="1.2"
          >
            {items.length === 1
              ? "1 DIMENSION"
              : `${items.length} MUTUALLY EXCLUSIVE DIMENSIONS · ZERO OVERLAP`}
          </text>

          {items.map((item, idx) => {
            const y = 472 + idx * 204;
            const detailLines = wrapText(item.detail, 46).slice(0, 2);
            const metricText = (item.metric || `0${idx + 1}`).slice(0, 11);
            return (
              <g key={idx}>
                <line
                  x1="158"
                  y1={idx === 0 ? 450 : y - 20}
                  x2="158"
                  y2={y}
                  stroke="#93c5fd"
                  strokeWidth="2.5"
                />
                <rect
                  x="84"
                  y={y}
                  width="912"
                  height="182"
                  rx="14"
                  fill="#f8fafc"
                  stroke="#cbd5e1"
                  strokeWidth="1.5"
                />
                {/* Left Metric Callout Box */}
                <rect
                  x="104"
                  y={y + 20}
                  width="136"
                  height="142"
                  rx="10"
                  fill="#0f172a"
                />
                <text
                  x="172"
                  y={y + 84}
                  textAnchor="middle"
                  fill="#60a5fa"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize={metricText.length > 6 ? "22" : "30"}
                  fontWeight="800"
                >
                  {metricText}
                </text>
                <text
                  x="172"
                  y={y + 118}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="13"
                  fontWeight="700"
                  letterSpacing="1"
                >
                  PILLAR 0{idx + 1}
                </text>

                {/* Pillar Label & Citation */}
                <text
                  x="264"
                  y={y + 42}
                  fill="#2563eb"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="16"
                  fontWeight="700"
                  letterSpacing="1.4"
                >
                  {item.label.toUpperCase()}
                </text>
                <rect
                  x="828"
                  y={y + 20}
                  width="148"
                  height="28"
                  rx="14"
                  fill="#ecfdf5"
                  stroke="#a7f3d0"
                />
                <text
                  x="902"
                  y={y + 39}
                  textAnchor="middle"
                  fill="#059669"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="14"
                  fontWeight="700"
                >
                  {item.citationTag.slice(0, 18)}
                </text>

                <text
                  x="264"
                  y={y + 78}
                  fill="#0f172a"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="26"
                  fontWeight="800"
                >
                  {item.heading.slice(0, 42)}
                </text>

                {detailLines.map((dLine, lIdx) => (
                  <text
                    key={lIdx}
                    x="264"
                    y={y + 114 + lIdx * 26}
                    fill="#475569"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize="19"
                  >
                    {dLine}
                  </text>
                ))}

                {item.contrastOld && (
                  <text
                    x="264"
                    y={y + 166}
                    fill="#94a3b8"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize="14"
                    fontWeight="600"
                  >
                    INSTEAD OF: {item.contrastOld.slice(0, 56)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* Layout 2: Side-by-Side MECE Matrix */}
      {activeLayout === "matrix" && (
        <g>
          <rect x="84" y="400" width="380" height="44" rx="8" fill="#fee2e2" />
          <text
            x="274"
            y="428"
            textAnchor="middle"
            fill="#b91c1c"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="17"
            fontWeight="800"
            letterSpacing="1"
          >
            STATUS QUO / GENERIC
          </text>

          <rect x="484" y="400" width="512" height="44" rx="8" fill="#dbeafe" />
          <text
            x="740"
            y="428"
            textAnchor="middle"
            fill="#1d4ed8"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="17"
            fontWeight="800"
            letterSpacing="1"
          >
            GROUNDED PRACTITIONER SHIFT
          </text>

          {items.map((item, idx) => {
            const y = 466 + idx * 204;
            const oldLines = wrapText(
              item.contrastOld || "Generic volume playbooks without proof.",
              26
            ).slice(0, 3);
            const newLines = wrapText(item.detail, 38).slice(0, 3);
            return (
              <g key={idx}>
                <rect
                  x="84"
                  y={y}
                  width="380"
                  height="184"
                  rx="12"
                  fill="#fef2f2"
                  stroke="#fecaca"
                />
                <text
                  x="108"
                  y={y + 34}
                  fill="#b91c1c"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="14"
                  fontWeight="700"
                >
                  0{idx + 1} · WEAK PATTERN
                </text>
                {oldLines.map((l, li) => (
                  <text
                    key={li}
                    x="108"
                    y={y + 72 + li * 28}
                    fill="#7f1d1d"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize="20"
                    fontWeight="600"
                  >
                    {l}
                  </text>
                ))}

                <rect
                  x="484"
                  y={y}
                  width="512"
                  height="184"
                  rx="12"
                  fill="#f8fafc"
                  stroke="#93c5fd"
                  strokeWidth="1.5"
                />
                <text
                  x="508"
                  y={y + 34}
                  fill="#2563eb"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="15"
                  fontWeight="800"
                >
                  {item.heading.slice(0, 34)}
                </text>
                <text
                  x="976"
                  y={y + 34}
                  textAnchor="end"
                  fill="#059669"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="14"
                  fontWeight="700"
                >
                  {item.citationTag}
                </text>
                {newLines.map((l, li) => (
                  <text
                    key={li}
                    x="508"
                    y={y + 74 + li * 28}
                    fill="#0f172a"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize="20"
                  >
                    {l}
                  </text>
                ))}
              </g>
            );
          })}
        </g>
      )}

      {/* Layout 3: SCQA Vertical Flow */}
      {activeLayout === "scqa" && (
        <g>
          {items.map((item, idx) => {
            const y = 414 + idx * 222;
            const stageNames = ["01 · SITUATION", "02 · COMPLICATION", "03 · RESOLUTION"];
            const detailLines = wrapText(item.detail, 56).slice(0, 2);
            return (
              <g key={idx}>
                <rect
                  x="84"
                  y={y}
                  width="912"
                  height="182"
                  rx="14"
                  fill={idx === 2 ? "#eff6ff" : "#f8fafc"}
                  stroke={idx === 2 ? "#2563eb" : "#cbd5e1"}
                  strokeWidth={idx === 2 ? "2" : "1.5"}
                />
                <rect
                  x="108"
                  y={y + 22}
                  width="210"
                  height="30"
                  rx="6"
                  fill={idx === 2 ? "#2563eb" : "#0f172a"}
                />
                <text
                  x="213"
                  y={y + 42}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="14"
                  fontWeight="700"
                  letterSpacing="1"
                >
                  {stageNames[idx] || item.label.toUpperCase()}
                </text>
                <text
                  x="968"
                  y={y + 42}
                  textAnchor="end"
                  fill="#059669"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="16"
                  fontWeight="700"
                >
                  {item.citationTag}
                </text>

                <text
                  x="108"
                  y={y + 88}
                  fill="#0f172a"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="27"
                  fontWeight="800"
                >
                  {item.heading.slice(0, 48)}
                </text>

                {detailLines.map((l, li) => (
                  <text
                    key={li}
                    x="108"
                    y={y + 124 + li * 28}
                    fill="#475569"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize="20"
                  >
                    {l}
                  </text>
                ))}

                {idx < 2 && (
                  <g>
                    <line
                      x1="540"
                      y1={y + 182}
                      x2="540"
                      y2={y + 216}
                      stroke="#2563eb"
                      strokeWidth="3"
                    />
                    <polygon
                      points={`532,${y + 206} 548,${y + 206} 540,${y + 218}`}
                      fill="#2563eb"
                    />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* Executive Takeaway Banner */}
      <rect
        x="84"
        y="1096"
        width="912"
        height="132"
        rx="14"
        fill="#0f172a"
      />
      <text
        x="116"
        y="1130"
        fill="#60a5fa"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="15"
        fontWeight="700"
        letterSpacing="1.6"
      >
        GOVERNING TAKEAWAY
      </text>
      {takeawayLines.map((line, i) => (
        <text
          key={i}
          x="116"
          y={1164 + i * 28}
          fill="#ffffff"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="22"
          fontWeight="700"
        >
          {line}
        </text>
      ))}

      {/* Source & Author Footer */}
      <text
        x="84"
        y="1272"
        fill="#64748b"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="16"
      >
        {spec.footerLabel.slice(0, 62)}
      </text>
      <text
        x="996"
        y="1272"
        textAnchor="end"
        fill="#2563eb"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="16"
        fontWeight="700"
      >
        DraftLedger · Ashwit Raj
      </text>
    </svg>
  );
}
