import type { ComponentProps } from "react";
import { buttonClasses, type ButtonSize, type ButtonSurface, type ButtonVariant } from "./button-classes";

type ButtonProps = ComponentProps<"button"> & {
  variant: ButtonVariant;
  size?: ButtonSize;
  /** What the button sits on, so the focus ring's gap matches it. Defaults to the page background. */
  ringOffset?: ButtonSurface;
};

/** The one button. Links that should look like a button use `buttonClasses` directly. */
export function Button({ variant, size, ringOffset, className, type = "button", ...props }: ButtonProps) {
  const classes = buttonClasses(variant, size, ringOffset);
  return <button type={type} className={className ? `${classes} ${className}` : classes} {...props} />;
}
