import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Feather,
  Heart,
  PawPrint,
  Sparkles,
} from "lucide-react";
import { BRAND_THEMES, type BrandTheme } from "./tokens";
import {
  KenBurnsPhoto,
  SubtitleCard,
  TopMasthead,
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

const HookSceneView: React.FC<{ scene: SceneRenderProps; theme: BrandTheme }> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [0, Math.round(0.42 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ty = interpolate(frame, [0, Math.round(0.48 * fps)], [34, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const barWidth = interpolate(frame, [5, Math.round(0.65 * fps)], [0, 152], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const headlineSize = scene.headline.length > 52 ? 58 : scene.headline.length > 34 ? 68 : 78;

  return (
    <AbsoluteFill>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <KenBurnsPhoto theme={theme} src={scene.imageSrc} direction={scene.motion} overlayOpacity={0.52} />

      <div
        style={{
          position: "absolute",
          left: 68,
          right: 88,
          top: 470,
          opacity,
          translate: `0px ${ty}px`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            backgroundColor: theme.colors.accent,
            borderRadius: theme.radius.badge,
            padding: "10px 20px",
            fontFamily: theme.fonts.mono,
            fontWeight: 700,
            fontSize: 21,
            letterSpacing: "0.08em",
            color: theme.colors.primaryDeep,
            textTransform: "uppercase",
            marginBottom: 24,
          }}
        >
          {theme.id === "petcare84" ? (
            <Sparkles size={20} strokeWidth={2.3} color={theme.colors.primaryDeep} />
          ) : (
            <Heart size={20} strokeWidth={2.2} color={theme.colors.primaryDeep} />
          )}
          <span>{scene.tag}</span>
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: theme.fonts.display,
            fontWeight: 800,
            fontSize: headlineSize,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            color: theme.colors.surface,
            textShadow: `0 6px 32px rgba(${theme.colors.overlayRgb}, 0.65)`,
          }}
        >
          {scene.headline}
        </h1>

        <div
          style={{
            width: barWidth,
            height: 6,
            borderRadius: theme.radius.badge,
            backgroundColor: theme.colors.accent,
            marginTop: 28,
            marginBottom: 20,
          }}
        />

        {scene.subheadline && (
          <div
            style={{
              fontFamily: theme.fonts.body,
              fontWeight: 600,
              fontSize: 30,
              lineHeight: 1.36,
              color: theme.colors.accentSoft,
            }}
          >
            {scene.subheadline}
          </div>
        )}
      </div>

      <SubtitleCard theme={theme} text={scene.narrationVi} />
    </AbsoluteFill>
  );
};

const InsightSceneView: React.FC<{ scene: SceneRenderProps; theme: BrandTheme }> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [4, Math.round(0.45 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ty = interpolate(frame, [4, Math.round(0.5 * fps)], [38, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <KenBurnsPhoto
        theme={theme}
        src={scene.imageSrc}
        direction={scene.motion}
        overlayOpacity={0.56}
        focalPosition="35% 45%"
      />

      <div
        style={{
          position: "absolute",
          left: 68,
          right: 88,
          top: 410,
          opacity,
          translate: `0px ${ty}px`,
          backgroundColor: theme.colors.cardBg,
          borderTop: `8px solid ${theme.colors.primary}`,
          borderRadius: theme.radius.card,
          padding: "38px 42px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.32)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            paddingBottom: 16,
            borderBottom: `1px solid ${theme.colors.dividerDark}`,
            fontFamily: theme.fonts.mono,
            fontWeight: 700,
            fontSize: 21,
            color: theme.colors.primary,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {theme.id === "petcare84" ? (
            <CheckCircle2 size={22} strokeWidth={2.3} color={theme.colors.primary} />
          ) : (
            <BookOpen size={22} strokeWidth={2.1} color={theme.colors.primary} />
          )}
          <span>{scene.tag}</span>
        </div>

        <div style={{ marginTop: 22, display: "grid", gap: 16 }}>
          {scene.factHighlight && (
            <div
              style={{
                fontFamily: theme.fonts.display,
                fontWeight: 800,
                fontSize: scene.factHighlight.length <= 10 ? 78 : 48,
                lineHeight: 1.08,
                color: theme.colors.primary,
                letterSpacing: "-0.02em",
              }}
            >
              {scene.factHighlight}
            </div>
          )}

          <div
            style={{
              fontFamily: theme.fonts.display,
              fontWeight: 800,
              fontSize: 40,
              lineHeight: 1.2,
              color: theme.colors.cardText,
            }}
          >
            {scene.headline}
          </div>

          {scene.subheadline && (
            <div
              style={{
                fontFamily: theme.fonts.body,
                fontWeight: 500,
                fontSize: 27,
                lineHeight: 1.4,
                color: theme.colors.cardMuted,
                paddingTop: 12,
                borderTop: `1px solid ${theme.colors.dividerDark}`,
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

const TakeawaySceneView: React.FC<{ scene: SceneRenderProps; theme: BrandTheme }> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [3, Math.round(0.42 * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tx = interpolate(frame, [3, Math.round(0.48 * fps)], [-26, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const secondaryResolved = resolveMediaSrc(scene.secondaryImageSrc || scene.imageSrc);
  const bullets = (scene.bulletPoints || []).filter(Boolean).slice(0, 3);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.primaryDeep }}>
      <SceneAudioTrack audioSrc={scene.audioSrc} />
      <KenBurnsPhoto
        theme={theme}
        src={scene.imageSrc}
        direction={scene.motion}
        overlayOpacity={0.62}
        focalPosition="65% 40%"
      />

      <div
        style={{
          position: "absolute",
          left: 68,
          right: 88,
          top: 300,
          opacity,
          translate: `${tx}px 0px`,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        {secondaryResolved && (
          <div
            style={{
              width: "100%",
              height: 410,
              overflow: "hidden",
              borderRadius: theme.radius.frame,
              border: `2px solid ${theme.colors.accentSoft}`,
              boxShadow: "0 18px 48px rgba(0, 0, 0, 0.38)",
            }}
          >
            <Img
              src={secondaryResolved}
              style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 22%" }}
            />
          </div>
        )}

        <div
          style={{
            backgroundColor: theme.colors.cardBg,
            borderLeft: `8px solid ${theme.colors.accent}`,
            borderRadius: theme.radius.card,
            padding: "30px 36px",
            boxShadow: "0 16px 46px rgba(0, 0, 0, 0.32)",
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
              marginBottom: 12,
            }}
          >
            {scene.tag}
          </div>

          <div
            style={{
              fontFamily: theme.fonts.display,
              fontWeight: 800,
              fontSize: 38,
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
      <KenBurnsPhoto theme={theme} src={scene.imageSrc} direction="zoom-out" overlayOpacity={0.76} />

      <div
        style={{
          position: "absolute",
          left: 68,
          right: 68,
          top: 520,
          opacity,
          scale: `${scale}`,
          backgroundColor: theme.colors.cardBg,
          borderTop: `10px solid ${theme.colors.accent}`,
          borderRadius: theme.radius.card,
          padding: "52px 48px",
          textAlign: "center",
          boxShadow: "0 24px 70px rgba(0, 0, 0, 0.42)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.badge,
            padding: "10px 22px",
            fontFamily: theme.fonts.mono,
            fontWeight: 700,
            fontSize: 21,
            letterSpacing: "0.08em",
            color: theme.colors.surface,
            textTransform: "uppercase",
            marginBottom: 28,
          }}
        >
          {theme.id === "petcare84" ? (
            <PawPrint size={20} strokeWidth={2.2} color={theme.colors.accentSoft} />
          ) : (
            <Feather size={20} strokeWidth={2.1} color={theme.colors.accentSoft} />
          )}
          <span>{ctaBadge}</span>
        </div>

        <h2
          style={{
            margin: 0,
            fontFamily: theme.fonts.display,
            fontWeight: 800,
            fontSize: 48,
            lineHeight: 1.18,
            color: theme.colors.cardText,
          }}
        >
          {scene.headline}
        </h2>

        <div
          style={{
            marginTop: 20,
            fontFamily: theme.fonts.body,
            fontWeight: 500,
            fontSize: 27,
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

  // Compute active scene index for top masthead counter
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
