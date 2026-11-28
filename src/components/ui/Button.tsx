import type { ComponentProps } from "react";
import { buttonClasses, type ButtonSize, type ButtonSurface, type ButtonVariant } from "./button-classes";

type ButtonProps = ComponentProps<"button"> & {
  variant: ButtonVariant;
  size?: ButtonSize;
  /** What the button sits on, for the focus ring gap. Defaults to the page background. */
  on?: ButtonSurface;
};

/** The one button. Links that should look like a button use `buttonClasses` directly. */
export function Button({ variant, size, on, className, type = "button", ...props }: ButtonProps) {
  const classes = buttonClasses(variant, size, on);
  return <button type={type} className={className ? `${classes} ${className}` : classes} {...props} />;
}
