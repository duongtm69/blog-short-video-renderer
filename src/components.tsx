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
import { Feather, PawPrint } from "lucide-react";
import type { BrandTheme } from "./tokens";
import type { MotionDirection } from "./types";

export function resolveMediaSrc(src: string | null | undefined): string | null {
  if (!src?.trim()) return null;
  const trimmed = src.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return staticFile(trimmed.replace(/^\/+/, ""));
}

export const TopMasthead: React.FC<{
  theme: BrandTheme;
  sceneIndex: number;
  totalScenes: number;
  categoryLabel: string;
  globalFrame: number;
  globalDuration: number;
}> = ({ theme, sceneIndex, totalScenes, categoryLabel, globalFrame, globalDuration }) => {
  const progress = Math.min(1, Math.max(0, globalFrame / Math.max(1, globalDuration - 1)));
  const isPet = theme.id === "petcare84";

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        padding: "56px 68px 26px 68px",
        background: `linear-gradient(180deg, rgba(${theme.colors.overlayRgb}, 0.90) 0%, rgba(${theme.colors.overlayRgb}, 0.45) 70%, rgba(${theme.colors.overlayRgb}, 0) 100%)`,
      }}
    >
      <div
        style={{
          width: "100%",
          height: 5,
          borderRadius: theme.radius.badge,
          overflow: "hidden",
          backgroundColor: theme.colors.dividerLight,
          marginBottom: 22,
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

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: theme.colors.primary,
            border: `1.5px solid ${theme.colors.accentSoft}`,
            borderRadius: theme.radius.badge,
            padding: "9px 18px",
            fontFamily: theme.fonts.display,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: "0.10em",
            color: theme.colors.surface,
            textTransform: "uppercase",
          }}
        >
          {isPet ? (
            <PawPrint size={22} strokeWidth={2.3} color={theme.colors.accentSoft} />
          ) : (
            <Feather size={22} strokeWidth={2.1} color={theme.colors.accentSoft} />
          )}
          <span>{theme.name}</span>
        </div>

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
      </div>

      <div
        style={{
          marginTop: 14,
          fontFamily: theme.fonts.mono,
          fontWeight: 500,
          fontSize: 19,
          letterSpacing: "0.09em",
          color: theme.colors.accentSoft,
          textTransform: "uppercase",
        }}
      >
        {categoryLabel}
      </div>
    </div>
  );
};

export const KenBurnsPhoto: React.FC<{
  theme: BrandTheme;
  src: string | null | undefined;
  direction?: MotionDirection;
  overlayOpacity?: number;
  focalPosition?: string;
}> = ({ theme, src, direction = "zoom-in", overlayOpacity = 0.5, focalPosition = "50% 50%" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const resolved = resolveMediaSrc(src);

  const scaleRange: [number, number] =
    direction === "zoom-out"
      ? [1.16, 1.03]
      : direction === "zoom-in"
        ? [1.03, 1.16]
        : [1.14, 1.14];

  const translateXRange: [number, number] =
    direction === "pan-left"
      ? [30, -30]
      : direction === "pan-right"
        ? [-30, 30]
        : [0, 0];

  const scale = interpolate(frame, [0, durationInFrames], scaleRange, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tx = interpolate(frame, [0, durationInFrames], translateXRange, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        backgroundColor: theme.colors.primaryDeep,
        backgroundImage: !resolved
          ? `linear-gradient(155deg, ${theme.colors.primary} 0%, ${theme.colors.primaryDeep} 100%)`
          : undefined,
      }}
    >
      {resolved && (
        <Img
          src={resolved}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: focalPosition,
            scale: `${scale}`,
            translate: `${tx}px 0px`,
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(${theme.colors.overlayRgb}, ${overlayOpacity * 0.65}) 0%, rgba(${theme.colors.overlayRgb}, ${overlayOpacity * 0.35}) 38%, rgba(${theme.colors.overlayRgb}, ${Math.min(0.95, overlayOpacity + 0.44)}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const SubtitleCard: React.FC<{
  theme: BrandTheme;
  text: string;
  bottomOffset?: number;
}> = ({ theme, text, bottomOffset = 220 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [0, Math.round(0.32 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ty = interpolate(frame, [0, Math.round(0.38 * fps)], [22, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 68,
        right: 96,
        bottom: bottomOffset,
        opacity,
        translate: `0px ${ty}px`,
        backgroundColor: theme.colors.subtitleBg,
        borderLeft: `6px solid ${theme.colors.subtitleBorder}`,
        borderTop: `1px solid ${theme.colors.dividerLight}`,
        borderRight: `1px solid ${theme.colors.dividerLight}`,
        borderBottom: `1px solid ${theme.colors.dividerLight}`,
        borderRadius: theme.radius.card > 0 ? 14 : 0,
        padding: "26px 32px",
      }}
    >
      <div
        style={{
          fontFamily: theme.fonts.body,
          fontWeight: 600,
          fontSize: 34,
          lineHeight: 1.4,
          color: theme.colors.surface,
        }}
      >
        {text}
      </div>
    </div>
  );
};
