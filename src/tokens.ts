import { loadFont as loadBeVietnamPro } from "@remotion/google-fonts/BeVietnamPro";
import { loadFont as loadPlayfairDisplay } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";
import type { BrandId } from "./types";

const beVietnamPro = loadBeVietnamPro("normal", {
  weights: ["700", "800"],
  subsets: ["vietnamese", "latin"],
});

const playfair = loadPlayfairDisplay("normal", {
  weights: ["600", "700", "800"],
  subsets: ["vietnamese", "latin"],
});

const inter = loadInter("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["vietnamese", "latin"],
});

const mono = loadJetBrainsMono("normal", {
  weights: ["500", "700"],
  subsets: ["vietnamese", "latin"],
});

export interface BrandTheme {
  id: BrandId;
  name: string;
  badgeText: string;
  tagline: string;
  blogDomain: string;
  mainDomain: string;
  fonts: {
    display: string;
    body: string;
    mono: string;
  };
  colors: {
    primary: string;
    primaryDeep: string;
    primaryBright: string;
    accent: string;
    accentSoft: string;
    cardBg: string;
    cardText: string;
    cardMuted: string;
    subtitleBg: string;
    subtitleBorder: string;
    surface: string;
    overlayRgb: string;
    dividerLight: string;
    dividerDark: string;
  };
  radius: {
    card: number;
    badge: number;
    frame: number;
  };
  ambientVolume: number;
}

export const BRAND_THEMES: Record<BrandId, BrandTheme> = {
  petcare84: {
    id: "petcare84",
    name: "PETCARE84",
    badgeText: "PETCARE84 BLOG",
    tagline: "Cẩm Nang Chăm Sóc Thú Cưng Việt Nam",
    blogDomain: "blog.petcare84.com",
    mainDomain: "petcare84.com",
    fonts: {
      display: beVietnamPro.fontFamily,
      body: inter.fontFamily,
      mono: mono.fontFamily,
    },
    colors: {
      primary: "#018749",
      primaryDeep: "#062116",
      primaryBright: "#10B981",
      accent: "#F99D2A",
      accentSoft: "#FEF3C7",
      cardBg: "#F8FAFC",
      cardText: "#14221C",
      cardMuted: "#475569",
      subtitleBg: "rgba(6, 33, 22, 0.90)",
      subtitleBorder: "#F99D2A",
      surface: "#FFFFFF",
      overlayRgb: "6, 33, 22",
      dividerLight: "rgba(255, 255, 255, 0.22)",
      dividerDark: "rgba(1, 135, 73, 0.16)",
    },
    radius: {
      card: 18,
      badge: 10,
      frame: 14,
    },
    ambientVolume: 0.14,
  },
  maimainho: {
    id: "maimainho",
    name: "MÃI MÃI NHỚ",
    badgeText: "MÃI MÃI NHỚ",
    tagline: "Lưu Giữ Ký Ức • Gìn Giữ Tình Thương",
    blogDomain: "blog.maimainho.com",
    mainDomain: "maimainho.com",
    fonts: {
      display: playfair.fontFamily,
      body: inter.fontFamily,
      mono: mono.fontFamily,
    },
    colors: {
      primary: "#3E6C60",
      primaryDeep: "#0D1F19",
      primaryBright: "#5A8F80",
      accent: "#C69D45",
      accentSoft: "#F0C869",
      cardBg: "#FDFCFA",
      cardText: "#162620",
      cardMuted: "#55625C",
      subtitleBg: "rgba(13, 31, 25, 0.92)",
      subtitleBorder: "#C69D45",
      surface: "#FDFCFA",
      overlayRgb: "13, 31, 25",
      dividerLight: "rgba(240, 200, 105, 0.28)",
      dividerDark: "rgba(62, 108, 96, 0.18)",
    },
    radius: {
      card: 0,
      badge: 0,
      frame: 0,
    },
    ambientVolume: 0.11,
  },
};
