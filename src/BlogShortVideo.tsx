import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { ArrowUpRight, BookOpen, CheckCircle2, Heart, Sparkles } from "lucide-react";
import { BRAND_THEMES, type BrandTheme } from "./tokens";
import {
  AmbientBlurredBackdrop,
  BrandLogoLockup,
  SubtitleCard,
  TopMasthead,
  UncroppedPhotoFrame,
  resolveMediaSrc,
} from "./components";
import {
  TRANSITION_FRAMES,
  calculateTotalFrames,
  type BlogShortVideoProps,
  type SceneRenderProps,
} from "./types";

const SceneAudioTrack: React.FC<{ audioSrc: string | null | undefined }> = ({ audioSrc }) => {
  const resolved = resolveMediaSrc(audioSrc);
  if (!resolved) return null;
  return <Audio src={resolved} volume={1} />;
};

/**
 * Scene 1 (Hook):
 * Clean editorial hook headline ABOVE a 100% uncropped showcase photo — nothing overlaps faces or heads.
 */
const HookSceneView: React.FC<{ scene: SceneRenderProps; theme: BrandTheme }> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [0, Math.round(0.4 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ty = interpolate(frame, [0, Math.round(0.45 * fps)], [28, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const photoOpacity = interpolate(frame, [4, Math.round(0.5 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const headlineSize = scene.headline.length > 52 ? 50 : scene.headline.length > 34 ? 56 : 64;

  return (
    <AbsoluteFill>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <AmbientBlurredBackdrop theme={theme} src={scene.imageSrc} />

      <div
        style={{
          position: "absolute",
          top: 218,
          left: 64,
          right: 64,
          bottom: 420,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 44,
        }}
      >
        {/* Top Hook Copy Block — strictly above the photo */}
        <div style={{ opacity, translate: `0px ${ty}px` }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: theme.colors.accent,
              borderRadius: theme.radius.badge,
              padding: "9px 18px",
              fontFamily: theme.fonts.mono,
              fontWeight: 700,
              fontSize: 20,
              letterSpacing: "0.08em",
              color: theme.colors.primaryDeep,
              textTransform: "uppercase",
              marginBottom: 18,
            }}
          >
            {theme.id === "petcare84" ? (
              <Sparkles size={19} strokeWidth={2.3} color={theme.colors.primaryDeep} />
            ) : (
              <Heart size={19} strokeWidth={2.2} color={theme.colors.primaryDeep} />
            )}
            <span>{scene.tag}</span>
          </div>

          <h1
            style={{
              margin: 0,
              fontFamily: theme.fonts.display,
              fontWeight: 800,
              fontSize: headlineSize,
              lineHeight: 1.14,
              letterSpacing: "-0.02em",
              color: theme.colors.surface,
              textShadow: `0 6px 28px rgba(${theme.colors.overlayRgb}, 0.6)`,
            }}
          >
            {scene.headline}
          </h1>

          {scene.subheadline && (
            <div
              style={{
                marginTop: 14,
                fontFamily: theme.fonts.body,
                fontWeight: 500,
                fontSize: 27,
                lineHeight: 1.35,
                color: theme.colors.accentSoft,
              }}
            >
              {scene.subheadline}
            </div>
          )}
        </div>

        {/* Full Uncropped Photo Frame — 100% of subject visible */}
        <div style={{ opacity: photoOpacity, display: "flex", justifyContent: "center" }}>
          <UncroppedPhotoFrame
            theme={theme}
            src={scene.imageSrc}
            width={920}
            height={820}
            direction={scene.motion}
          />
        </div>
      </div>

      <SubtitleCard theme={theme} text={scene.narrationVi} />
    </AbsoluteFill>
  );
};

/**
 * Scene 2 (Insight):
 * Full uncropped photo in the upper half + clean Insight Card directly below (zero overlap!).
 */
const InsightSceneView: React.FC<{ scene: SceneRenderProps; theme: BrandTheme }> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardOpacity = interpolate(frame, [4, Math.round(0.45 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const cardY = interpolate(frame, [4, Math.round(0.5 * fps)], [30, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <AmbientBlurredBackdrop theme={theme} src={scene.imageSrc} />

      <div
        style={{
          position: "absolute",
          top: 220,
          left: 64,
          right: 64,
          bottom: 430,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 28,
        }}
      >
        <UncroppedPhotoFrame
          theme={theme}
          src={scene.imageSrc}
          width={920}
          height={640}
          direction={scene.motion}
        />

        <div
          style={{
            opacity: cardOpacity,
            translate: `0px ${cardY}px`,
            backgroundColor: theme.colors.cardBg,
            borderTop: `8px solid ${theme.colors.primary}`,
            borderRadius: theme.radius.card,
            padding: "32px 38px",
            boxShadow: "0 20px 56px rgba(0, 0, 0, 0.34)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingBottom: 14,
              borderBottom: `1px solid ${theme.colors.dividerDark}`,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                fontFamily: theme.fonts.mono,
                fontWeight: 700,
                fontSize: 20,
                color: theme.colors.primary,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {theme.id === "petcare84" ? (
                <CheckCircle2 size={21} strokeWidth={2.3} color={theme.colors.primary} />
              ) : (
                <BookOpen size={21} strokeWidth={2.1} color={theme.colors.primary} />
              )}
              <span>{scene.tag}</span>
            </div>

            {scene.factHighlight && (
              <div
                style={{
                  backgroundColor: theme.colors.primary,
                  color: theme.colors.surface,
                  borderRadius: theme.radius.badge,
                  padding: "6px 14px",
                  fontFamily: theme.fonts.mono,
                  fontWeight: 700,
                  fontSize: 18,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                }}
              >
                {scene.factHighlight}
              </div>
            )}
          </div>

          <div
            style={{
              marginTop: 18,
              fontFamily: theme.fonts.display,
              fontWeight: 800,
              fontSize: 38,
              lineHeight: 1.22,
              color: theme.colors.cardText,
            }}
          >
            {scene.headline}
          </div>

          {scene.subheadline && (
            <div
              style={{
                marginTop: 14,
                fontFamily: theme.fonts.body,
                fontWeight: 500,
                fontSize: 26,
                lineHeight: 1.4,
                color: theme.colors.cardMuted,
              }}
            >
              {scene.subheadline}
            </div>
          )}
        </div>
      </div>

      <SubtitleCard theme={theme} text={scene.narrationVi} />
    </AbsoluteFill>
  );
};

/**
 * Scene 3 (Takeaway):
 * Full uncropped photo frame + 3-bullet editorial takeaway card right underneath (zero clipping!).
 */
const TakeawaySceneView: React.FC<{ scene: SceneRenderProps; theme: BrandTheme }> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [3, Math.round(0.42 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ty = interpolate(frame, [3, Math.round(0.48 * fps)], [26, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const bullets = (scene.bulletPoints || []).filter(Boolean).slice(0, 3);

  return (
    <AbsoluteFill>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <AmbientBlurredBackdrop theme={theme} src={scene.secondaryImageSrc || scene.imageSrc} />

      <div
        style={{
          position: "absolute",
          top: 220,
          left: 64,
          right: 64,
          bottom: 430,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 28,
        }}
      >
        <UncroppedPhotoFrame
          theme={theme}
          src={scene.secondaryImageSrc || scene.imageSrc}
          width={920}
          height={600}
          direction={scene.motion}
        />

        <div
          style={{
            opacity,
            translate: `0px ${ty}px`,
            backgroundColor: theme.colors.cardBg,
            borderLeft: `8px solid ${theme.colors.accent}`,
            borderRadius: theme.radius.card,
            padding: "30px 36px",
            boxShadow: "0 18px 50px rgba(0, 0, 0, 0.34)",
          }}
        >
          <div
            style={{
              fontFamily: theme.fonts.mono,
              fontWeight: 700,
              fontSize: 20,
              letterSpacing: "0.08em",
              color: theme.colors.primary,
              textTransform: "uppercase",
              marginBottom: 10,
            }}
          >
            {scene.tag}
          </div>

          <div
            style={{
              fontFamily: theme.fonts.display,
              fontWeight: 800,
              fontSize: 36,
              lineHeight: 1.22,
              color: theme.colors.cardText,
              marginBottom: bullets.length > 0 ? 18 : 0,
            }}
          >
            {scene.headline}
          </div>

          {bullets.length > 0 && (
            <div style={{ display: "grid", gap: 12 }}>
              {bullets.map((b, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    fontFamily: theme.fonts.body,
                    fontWeight: 600,
                    fontSize: 26,
                    lineHeight: 1.35,
                    color: theme.colors.cardMuted,
                  }}
                >
                  <span style={{ color: theme.colors.primary, fontWeight: 800 }}>•</span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <SubtitleCard theme={theme} text={scene.narrationVi} />
    </AbsoluteFill>
  );
};

/**
 * Scene 4 (Outro):
 * Official Brand Logo front-and-center + Headline + Blog CTA on blurred ambient background.
 */
const OutroSceneView: React.FC<{
  scene: SceneRenderProps;
  theme: BrandTheme;
  publicUrlDisplay: string;
  brandTagline: string;
  ctaBadge: string;
}> = ({ scene, theme, publicUrlDisplay, brandTagline, ctaBadge }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [0, Math.round(0.4 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(frame, [0, Math.round(0.5 * fps)], [0.95, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <AmbientBlurredBackdrop theme={theme} src={scene.imageSrc} />

      <div
        style={{
          position: "absolute",
          left: 64,
          right: 64,
          top: 430,
          opacity,
          scale: `${scale}`,
          backgroundColor: theme.colors.cardBg,
          borderTop: `10px solid ${theme.colors.accent}`,
          borderRadius: theme.radius.card,
          padding: "54px 48px",
          textAlign: "center",
          boxShadow: "0 26px 72px rgba(0, 0, 0, 0.44)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <BrandLogoLockup theme={theme} size="outro" />

        <div
          style={{
            marginTop: 32,
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.badge,
            padding: "9px 22px",
            fontFamily: theme.fonts.mono,
            fontWeight: 700,
            fontSize: 19,
            letterSpacing: "0.08em",
            color: theme.colors.surface,
            textTransform: "uppercase",
          }}
        >
          {ctaBadge}
        </div>

        <h2
          style={{
            margin: "24px 0 0 0",
            fontFamily: theme.fonts.display,
            fontWeight: 800,
            fontSize: 44,
            lineHeight: 1.2,
            color: theme.colors.cardText,
          }}
        >
          {scene.headline}
        </h2>

        <div
          style={{
            marginTop: 18,
            fontFamily: theme.fonts.body,
            fontWeight: 500,
            fontSize: 26,
            lineHeight: 1.4,
            color: theme.colors.cardMuted,
          }}
        >
          {brandTagline}
        </div>

        <div
          style={{
            marginTop: 34,
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: theme.colors.primaryDeep,
            border: `2px solid ${theme.colors.accent}`,
            borderRadius: theme.radius.badge,
            padding: "18px 34px",
            fontFamily: theme.fonts.mono,
            fontWeight: 700,
            fontSize: 28,
            color: theme.colors.surface,
          }}
        >
          <span>{publicUrlDisplay}</span>
          <ArrowUpRight size={28} strokeWidth={2.4} color={theme.colors.accent} />
        </div>
      </div>

      <SubtitleCard theme={theme} text={scene.narrationVi} bottomOffset={200} />
    </AbsoluteFill>
  );
};

export const BlogShortVideo: React.FC<BlogShortVideoProps> = (props) => {
  const frame = useCurrentFrame();
  const theme = BRAND_THEMES[props.brand];
  const totalFrames = calculateTotalFrames(props.scenes);
  const ambientSrc = resolveMediaSrc(props.ambientAudioSrc);

  let activeSceneIdx = 1;
  let cursor = 0;
  for (let i = 0; i < props.scenes.length; i++) {
    const end = cursor + props.scenes[i].durationInFrames - (i > 0 ? TRANSITION_FRAMES : 0);
    if (frame <= end) {
      activeSceneIdx = i + 1;
      break;
    }
    cursor = end;
    activeSceneIdx = i + 1;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.primaryDeep }}>
      {ambientSrc && <Audio src={ambientSrc} volume={theme.ambientVolume} />}

      <TransitionSeries>
        {props.scenes.map((scene, idx) => (
          <React.Fragment key={scene.sceneNumber}>
            <TransitionSeries.Sequence durationInFrames={scene.durationInFrames}>
              {scene.layout === "hook" ? (
                <HookSceneView scene={scene} theme={theme} />
              ) : scene.layout === "insight" ? (
                <InsightSceneView scene={scene} theme={theme} />
              ) : scene.layout === "outro" ? (
                <OutroSceneView
                  scene={scene}
                  theme={theme}
                  publicUrlDisplay={props.publicUrlDisplay}
                  brandTagline={props.brandTagline}
                  ctaBadge={props.ctaBadge}
                />
              ) : (
                <TakeawaySceneView scene={scene} theme={theme} />
              )}
            </TransitionSeries.Sequence>
            {idx < props.scenes.length - 1 && (
              <TransitionSeries.Transition
                presentation={fade()}
                timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
              />
            )}
          </React.Fragment>
        ))}
      </TransitionSeries>

      <TopMasthead
        theme={theme}
        sceneIndex={activeSceneIdx}
        totalScenes={props.scenes.length}
        categoryLabel={props.categoryLabel}
        globalFrame={frame}
        globalDuration={totalFrames}
      />
    </AbsoluteFill>
  );
};
