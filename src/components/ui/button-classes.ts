export type ButtonVariant = "solid" | "game" | "soft" | "raised" | "ghost" | "danger";

// Lift on hover, press in on click. Guarded so reduced-motion users and disabled buttons stay still.
const press =
  "motion-safe:not-disabled:hover:-translate-y-px motion-safe:not-disabled:active:translate-y-0 motion-safe:not-disabled:active:scale-97";

/** The resting depth looks, without hover or press, for pressable-looking things that aren't buttons
 *  (the selected tab, the avatar). Depth marks what can be pressed; ghost and danger stay flat
 *  (docs/adr/0002-soft-depth-on-interactive-elements.md). */
export const depthLook = {
  // The light corner is too pale for white text, so primary sits in the middle where the label is.
  solid: "bg-linear-to-br from-primary-start via-primary to-primary-hover text-primary-fg shadow-depth-solid",
  // The solid recipe in pink, for the utopia intro's main actions only (docs/adr/0007-pink-game-colour-in-the-intro.md).
  game: "bg-linear-to-br from-game-start via-game to-game-hover text-game-fg shadow-depth-game",
  soft: "bg-linear-to-b from-primary-soft-start to-primary-soft text-primary shadow-depth-soft",
  raised: "bg-linear-to-b from-surface to-muted shadow-depth-raised",
} as const;

const variants: Record<ButtonVariant, string> = {
  solid: `${depthLook.solid} hover:shadow-depth-solid-hover active:shadow-depth-solid-pressed ${press}`,
  soft: `${depthLook.soft} hover:shadow-depth-soft-hover active:shadow-depth-soft-pressed ${press}`,
  raised: `${depthLook.raised} text-fg hover:shadow-depth-raised-hover active:shadow-depth-raised-pressed ${press}`,
  game: `${depthLook.game} hover:shadow-depth-game-hover active:shadow-depth-game-pressed ${press}`,
  ghost: "text-fg-muted hover:bg-muted hover:text-fg",
  danger: "bg-danger text-danger-fg hover:opacity-90",
};

export type ButtonSize = "sm" | "md" | "lg" | "xl" | "icon";

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1 px-3 text-sm",
  md: "h-10 gap-2 px-4",
  lg: "h-12 gap-2 px-6",
  xl: "h-16 gap-3 px-10 text-xl",
  icon: "size-11",
};

/** What the button sits on, so the focus ring's gap shows the same color. */
export type ButtonSurface = "bg" | "surface";

const ringOffset: Record<ButtonSurface, string> = {
  bg: "focus-visible:ring-offset-bg",
  surface: "focus-visible:ring-offset-surface",
};

const base =
  "inline-flex shrink-0 items-center justify-center rounded-full font-medium select-none transition ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

/** Classes for anything that looks like a button: the Button component, and links styled as one. */
export function buttonClasses(variant: ButtonVariant, size: ButtonSize = "md", ringOffsetOn: ButtonSurface = "bg"): string {
  return `${base} ${ringOffset[ringOffsetOn]} ${sizes[size]} ${variants[variant]}`;
}
