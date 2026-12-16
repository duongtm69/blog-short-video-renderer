import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { BrandTheme } from "./tokens";
import type { MotionDirection } from "./types";

export function resolveMediaSrc(src: string | null | undefined): string | null {
  if (!src?.trim()) return null;
  const trimmed = src.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return staticFile(trimmed.replace(/^\/+/, ""));
}

export const BrandLogoLockup: React.FC<{
  theme: BrandTheme;
  size?: "header" | "outro";
}> = ({ theme, size = "header" }) => {
  const isHeader = size === "header";

  if (theme.id === "petcare84") {
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: isHeader ? 14 : 20,
          backgroundColor: "#FFFFFF",
          border: `2px solid ${theme.colors.primary}`,
          borderRadius: isHeader ? 14 : 20,
          padding: isHeader ? "10px 20px 10px 12px" : "18px 34px 18px 22px",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.22)",
        }}
      >
        <Img
          src={staticFile("branding/petcare84/logo-paw.png")}
          style={{
            width: isHeader ? 46 : 72,
            height: isHeader ? 46 : 72,
            borderRadius: isHeader ? 10 : 14,
            objectFit: "contain",
          }}
        />
        <Img
          src={staticFile("branding/petcare84/logo-text.png")}
          style={{
            height: isHeader ? 30 : 48,
            width: "auto",
            objectFit: "contain",
          }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        backgroundColor: "#FDFCFA",
        border: `2px solid ${theme.colors.accent}`,
        borderRadius: 0,
        padding: isHeader ? "4px 12px" : "12px 26px",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.26)",
      }}
    >
      <Img
        src={staticFile("branding/maimainho/logo.png")}
        style={{
          height: isHeader ? 68 : 118,
          width: "auto",
          objectFit: "contain",
        }}
      />
    </div>
  );
};

export const TopMasthead: React.FC<{
  theme: BrandTheme;
  sceneIndex: number;
  totalScenes: number;
  categoryLabel: string;
  globalFrame: number;
  globalDuration: number;
}> = ({ theme, sceneIndex, totalScenes, categoryLabel, globalFrame, globalDuration }) => {
  const progress = Math.min(1, Math.max(0, globalFrame / Math.max(1, globalDuration - 1)));

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        padding: "52px 64px 20px 64px",
        background: `linear-gradient(180deg, rgba(${theme.colors.overlayRgb}, 0.92) 0%, rgba(${theme.colors.overlayRgb}, 0.55) 75%, rgba(${theme.colors.overlayRgb}, 0) 100%)`,
      }}
    >
      <div
        style={{
          width: "100%",
          height: 5,
          borderRadius: theme.radius.badge,
          overflow: "hidden",
          backgroundColor: theme.colors.dividerLight,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            backgroundColor: theme.colors.accent,
          }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <BrandLogoLockup theme={theme} size="header" />

        <div style={{ textAlign: "right" }}>
          <div
            style={{
              fontFamily: theme.fonts.mono,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.08em",
              color: theme.colors.accentSoft,
            }}
          >
            {String(sceneIndex).padStart(2, "0")}/{String(totalScenes).padStart(2, "0")}
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: theme.fonts.mono,
              fontWeight: 500,
              fontSize: 16,
              letterSpacing: "0.07em",
              color: theme.colors.surface,
              opacity: 0.85,
              textTransform: "uppercase",
              maxWidth: 480,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {categoryLabel}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Full-bleed ambient blurred background — gives rich vertical depth without ever relying on cropped subjects.
 */
export const AmbientBlurredBackdrop: React.FC<{
  theme: BrandTheme;
  src: string | null | undefined;
}> = ({ theme, src }) => {
  const resolved = resolveMediaSrc(src);

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        backgroundColor: theme.colors.primaryDeep,
        backgroundImage: `linear-gradient(160deg, ${theme.colors.primary} 0%, ${theme.colors.primaryDeep} 100%)`,
      }}
    >
      {resolved && (
        <Img
          src={resolved}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: "scale(1.22)",
            filter: "blur(34px) brightness(0.32) saturate(1.15)",
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(${theme.colors.overlayRgb}, 0.72) 0%, rgba(${theme.colors.overlayRgb}, 0.42) 45%, rgba(${theme.colors.overlayRgb}, 0.86) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * 100% Uncropped Full-Subject Showcase Frame:
 * Uses `objectFit: "contain"` inside a styled editorial viewport with gentle breathing motion (1.00 -> 1.035)
 * so faces, heads, ears, and entire compositions are NEVER clipped or cut off.
 */
export const UncroppedPhotoFrame: React.FC<{
  theme: BrandTheme;
  src: string | null | undefined;
  width: number;
  height: number;
  direction?: MotionDirection;
}> = ({ theme, src, width, height, direction = "zoom-in" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const resolved = resolveMediaSrc(src);

  const scaleRange: [number, number] =
    direction === "zoom-out" ? [1.035, 1.0] : [1.0, 1.035];
  const scale = interpolate(frame, [0, durationInFrames], scaleRange, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (!resolved) return null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          overflow: "hidden",
          borderRadius: theme.radius.frame,
          border: `3px solid ${theme.colors.accentSoft}`,
          backgroundColor: `rgba(${theme.colors.overlayRgb}, 0.78)`,
          boxShadow: "0 22px 64px rgba(0, 0, 0, 0.48)",
        }}
      >
        <Img
          src={resolved}
          style={{
            display: "block",
            maxWidth: width,
            maxHeight: height,
            width: "auto",
            height: "auto",
            objectFit: "contain",
            transform: `scale(${scale})`,
          }}
        />
      </div>
    </div>
  );
};

export const SubtitleCard: React.FC<{
  theme: BrandTheme;
  text: string;
  bottomOffset?: number;
}> = ({ theme, text, bottomOffset = 205 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [0, Math.round(0.32 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ty = interpolate(frame, [0, Math.round(0.38 * fps)], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 92,
        bottom: bottomOffset,
        opacity,
        translate: `0px ${ty}px`,
        backgroundColor: theme.colors.subtitleBg,
        borderLeft: `6px solid ${theme.colors.subtitleBorder}`,
        borderTop: `1px solid ${theme.colors.dividerLight}`,
        borderRight: `1px solid ${theme.colors.dividerLight}`,
        borderBottom: `1px solid ${theme.colors.dividerLight}`,
        borderRadius: theme.radius.card > 0 ? 14 : 0,
        padding: "24px 30px",
      }}
    >
      <div
        style={{
          fontFamily: theme.fonts.body,
          fontWeight: 600,
          fontSize: 33,
          lineHeight: 1.38,
          color: theme.colors.surface,
        }}
      >
        {text}
      </div>
    </div>
  );
};
