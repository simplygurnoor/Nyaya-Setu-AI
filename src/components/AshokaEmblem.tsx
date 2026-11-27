import React from "react";

interface AshokaEmblemProps {
  className?: string;
  showMotto?: boolean;
  tone?: "navy" | "gold" | "light";
  size?: "sm" | "md" | "lg";
}

/**
 * Custom dignified SVG of the National Emblem of India (Lion Capital of Ashoka)
 * with the 24-spoke Ashoka Chakra abacus, inverted bell lotus base, and "सत्यमेव जयते".
 */
export const AshokaEmblem: React.FC<AshokaEmblemProps> = ({
  className = "",
  showMotto = true,
  tone = "navy",
  size = "md",
}) => {
  const colorMap = {
    navy: { primary: "#0F172A", accent: "#B45309", muted: "#334155" },
    gold: { primary: "#D97706", accent: "#F59E0B", muted: "#FDE68A" },
    light: { primary: "#F8FAFC", accent: "#F59E0B", muted: "#CBD5E1" },
  };
  const { primary, accent, muted } = colorMap[tone];

  const dims = {
    sm: "w-8 h-10",
    md: "w-11 h-14",
    lg: "w-16 h-20",
  }[size];

  // Generate 24 radial spokes for the Ashoka Chakra centered at (50, 74), radius 6.5
  const spokes = Array.from({ length: 24 }, (_, idx) => {
    const angle = (idx * 15 * Math.PI) / 180;
    const x2 = 50 + Math.cos(angle) * 6.2;
    const y2 = 74 + Math.sin(angle) * 6.2;
    return { x2, y2 };
  });

  return (
    <div className={`inline-flex flex-col items-center select-none shrink-0 pointer-events-none ${className}`}>
      <svg
        viewBox="0 0 100 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={dims}
        role="img"
        aria-label="National Emblem of India — Lion Capital of Ashoka"
      >
        {/* Center Facing Asiatic Lion */}
        <path
          d="M50 8C44.5 8 40.5 11.8 40.5 17C40.5 19.6 41.4 21.8 42.8 23.4C40.6 25.4 39.4 28.5 39.8 32.2L41.2 44.5C41.5 47.4 43 49.5 44.5 51.2L43.6 62H56.4L55.5 51.2C57 49.5 58.5 47.4 58.8 44.5L60.2 32.2C60.6 28.5 59.4 25.4 57.2 23.4C58.6 21.8 59.5 19.6 59.5 17C59.5 11.8 55.5 8 50 8Z"
          fill={primary}
        />
        {/* Center Lion Mane & Facial Carving */}
        <path
          d="M44.5 17.5C44.5 14.5 47 12.5 50 12.5C53 12.5 55.5 14.5 55.5 17.5C55.5 20.8 53 23.2 50 23.2C47 23.2 44.5 20.8 44.5 17.5Z"
          stroke={tone === "light" ? "#0F172A" : "#FFFFFF"}
          strokeWidth="1.2"
          fill="none"
        />
        <circle cx="47.8" cy="17.2" r="1" fill={tone === "light" ? "#0F172A" : "#FFFFFF"} />
        <circle cx="52.2" cy="17.2" r="1" fill={tone === "light" ? "#0F172A" : "#FFFFFF"} />
        <path
          d="M47.8 20.5H52.2M50 18.6V20.5"
          stroke={tone === "light" ? "#0F172A" : "#FFFFFF"}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Mane Ridges */}
        <path
          d="M43 27.5C46 29.2 54 29.2 57 27.5M43.5 33C46.5 34.8 53.5 34.8 56.5 33M44.5 39C47 40.5 53 40.5 55.5 39"
          stroke={tone === "light" ? "#0F172A" : "#FFFFFF"}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Left Profile Lion */}
        <path
          d="M38 14.5C32.5 14 27 17 24.8 21.8C23.5 24.6 24.4 27.4 26.5 28.5C24.8 31.8 24.6 36.2 26 41.2L29 51.5L27.5 62H39.5L40.2 49.5L38.2 31.5C38 26.5 39.2 22 40.5 18.5C40.1 16.5 39.2 14.6 38 14.5Z"
          fill={primary}
        />
        <path
          d="M27.8 22.8C29.5 21.2 32.5 21 34.8 22.4M27.6 32.5C30.5 33.8 33.8 33.5 36.5 32"
          stroke={tone === "light" ? "#0F172A" : "#FFFFFF"}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Right Profile Lion */}
        <path
          d="M62 14.5C67.5 14 73 17 75.2 21.8C76.5 24.6 75.6 27.4 73.5 28.5C75.2 31.8 75.4 36.2 74 41.2L71 51.5L72.5 62H60.5L59.8 49.5L61.8 31.5C62 26.5 60.8 22 59.5 18.5C59.9 16.5 60.8 14.6 62 14.5Z"
          fill={primary}
        />
        <path
          d="M72.2 22.8C70.5 21.2 67.5 21 65.2 22.4M72.4 32.5C69.5 33.8 66.2 33.5 63.5 32"
          stroke={tone === "light" ? "#0F172A" : "#FFFFFF"}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Abacus Top & Bottom Moldings */}
        <rect x="22" y="62.5" width="56" height="3.2" rx="1.2" fill={primary} />
        <rect x="24" y="66.5" width="52" height="15" rx="2" stroke={primary} strokeWidth="1.8" fill="none" />
        <rect x="20" y="82.5" width="60" height="3.4" rx="1.2" fill={primary} />

        {/* Bull silhouette (left of Chakra) */}
        <path
          d="M28.5 78.2V73.8C28.5 72.2 30.2 71.2 32.2 71.2H36.2C37.8 71.2 38.8 72.3 38.8 73.8V78.2H36.8V75.4H30.5V78.2H28.5Z"
          fill={muted}
        />
        {/* Galloping Horse silhouette (right of Chakra) */}
        <path
          d="M61.2 78.2V74.2C61.2 72.5 62.6 71.4 64.5 71.4H68.6C70.2 71.4 71.5 72.4 71.5 74.2V78.2H69.5V75.4H63.2V78.2H61.2Z"
          fill={muted}
        />

        {/* Central 24-Spoke Ashoka Chakra */}
        <circle cx="50" cy="74" r="6.5" stroke={accent} strokeWidth="1.5" fill="none" />
        <circle cx="50" cy="74" r="1.4" fill={accent} />
        {spokes.map((sp, i) => (
          <line
            key={i}
            x1="50"
            y1="74"
            x2={sp.x2}
            y2={sp.y2}
            stroke={accent}
            strokeWidth="0.65"
          />
        ))}

        {/* Inverted Bell Lotus Pedestal */}
        <path
          d="M25 86.8H75L70 95.5C64 98 36 98 30 95.5L25 86.8Z"
          fill={primary}
          opacity="0.92"
        />
        <path
          d="M34 87.5L36 95.5M42 87.5L43 96.5M50 87.5V97M58 87.5L57 96.5M66 87.5L64 95.5"
          stroke={tone === "light" ? "#0F172A" : "#FFFFFF"}
          strokeWidth="1"
          opacity="0.55"
        />

        {/* Satyameva Jayate Motto */}
        {showMotto && (
          <text
            x="50"
            y="108.5"
            textAnchor="middle"
            fill={primary}
            fontSize="8.6"
            fontWeight="700"
            fontFamily="'Noto Sans Devanagari', sans-serif"
          >
            सत्यमेव जयते
          </text>
        )}
      </svg>
    </div>
  );
};
