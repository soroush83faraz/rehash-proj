// hero.ts
import { heroui } from "@heroui/react";

/**
 * Rehash — "Golden Twilight" HeroUI theme (navy + gold).
 * primary = gold accent (main CTAs)   secondary = brand navy
 * success/warning/danger keep their semantic hues, tuned per mode.
 */
export default heroui({
  themes: {
    light: {
      colors: {
        background: "#F5F7FA",
        foreground: "#0E1E3C",
        focus: "#FFC300",
        divider: "#E2E8F0",
        content1: { DEFAULT: "#FFFFFF", foreground: "#0E1E3C" },
        content2: { DEFAULT: "#EDF1F7", foreground: "#0E1E3C" },
        primary: { DEFAULT: "#FFC300", foreground: "#000814" },
        secondary: { DEFAULT: "#001D3D", foreground: "#FFFFFF" },
        success: { DEFAULT: "#12B886", foreground: "#04130D" },
        warning: { DEFAULT: "#F08C00", foreground: "#FFFFFF" },
        danger: { DEFAULT: "#FA5252", foreground: "#FFFFFF" },
        default: { DEFAULT: "#E2E8F0", foreground: "#0E1E3C" },
      },
    },
    dark: {
      colors: {
        background: "#0B1C33",
        foreground: "#ECF2FA",
        focus: "#FFC300",
        divider: "#21385C",
        content1: { DEFAULT: "#142845", foreground: "#ECF2FA" },
        content2: { DEFAULT: "#0E1F38", foreground: "#ECF2FA" },
        primary: { DEFAULT: "#FFC300", foreground: "#000814" },
        secondary: { DEFAULT: "#16294A", foreground: "#ECF2FA" },
        success: { DEFAULT: "#2BD4A0", foreground: "#04130D" },
        warning: { DEFAULT: "#FFA94D", foreground: "#241500" },
        danger: { DEFAULT: "#FF6B6B", foreground: "#1B0606" },
        default: { DEFAULT: "#1B2E4D", foreground: "#ECF2FA" },
      },
    },
  },
  layout: {
    radius: { small: "10px", medium: "14px", large: "20px" },
  },
});
