export type ButtonVariant = "solid" | "soft" | "raised" | "ghost" | "danger";

// Lift on hover, press in on click. Guarded so reduced-motion users and disabled buttons stay still.
const press =
  "motion-safe:not-disabled:hover:-translate-y-px motion-safe:not-disabled:active:translate-y-0 motion-safe:not-disabled:active:scale-97";

// Depth (gradient + inner highlight + tinted glow) marks what can be pressed; ghost and danger stay flat
// (docs/adr/0002-soft-depth-on-interactive-elements.md).
const variants: Record<ButtonVariant, string> = {
  solid: `bg-linear-to-br from-primary-start to-primary-hover text-primary-fg shadow-depth-solid hover:shadow-depth-solid-hover active:shadow-depth-solid-pressed ${press}`,
  soft: `bg-linear-to-b from-primary-soft-start to-primary-soft text-primary shadow-depth-soft hover:shadow-depth-soft-hover active:shadow-depth-soft-pressed ${press}`,
  raised: `bg-linear-to-b from-surface to-muted text-fg shadow-depth-raised hover:shadow-depth-raised-hover active:shadow-depth-raised-pressed ${press}`,
  ghost: "text-fg-muted hover:bg-muted hover:text-fg",
  danger: "bg-danger text-danger-fg hover:opacity-90",
};

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1 px-3 text-sm",
  md: "h-10 gap-2 px-4",
  lg: "h-12 gap-2 px-6",
  icon: "size-11",
};

/** What the button sits on, so the focus ring's gap shows the same color. */
export type ButtonSurface = "bg" | "surface";

const ringOffset: Record<ButtonSurface, string> = {
  bg: "focus-visible:ring-offset-bg",
  surface: "focus-visible:ring-offset-surface",
};

const base =
  "inline-flex shrink-0 items-center justify-center rounded-full font-medium select-none transition duration-200 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

/** Classes for anything that looks like a button: the Button component, and links styled as one. */
export function buttonClasses(variant: ButtonVariant, size: ButtonSize = "md", on: ButtonSurface = "bg"): string {
  return `${base} ${ringOffset[on]} ${sizes[size]} ${variants[variant]}`;
}
