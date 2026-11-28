import type { CSSProperties, ReactElement } from "react";

export interface LogoProps {
  size?: number;
  markOnly?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Logo({ size = 24, markOnly = false, className, style }: LogoProps): ReactElement {
  if (markOnly) {
    return (
      <svg
        viewBox="0 0 475 380"
        role="img"
        aria-label="Khaleev"
        className={className}
        style={{ height: size, width: (size * 475) / 380, ...style }}
      >
        <polygon points="0,60 112,60 220,247 363,0 475,0 255,380 185,380" fill="var(--cite)" />
      </svg>
    );
  }

  return (
    <span
      role="img"
      aria-label="Khaleev"
      className={className}
      style={{
        fontFamily: "var(--font-brand)",
        fontSize: size,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: "-0.02em",
        color: "var(--ink)",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      khalee
      <svg
        aria-hidden="true"
        viewBox="0 0 44 32"
        style={{ width: "0.68em", height: "0.486em", overflow: "visible", marginLeft: "0.03em" }}
      >
        <polygon points="0,0 11.2,0 22,18.7 36.3,-6 47.5,-6 25.5,32 18.5,32" fill="var(--cite)" />
      </svg>
    </span>
  );
}
