import { cn } from "@/lib/cn";

// Button styles (DESIGN-SYSTEM.md 4.1.1), in a plain module so server
// components can style a link as a button too (the marketing CTA).

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "wash";
export type ButtonSize = "lg" | "md" | "sm";
/**
 * control: the default. pill: the profile and title page's full-width
 * actions, in label-caps (DS 4.1.1, v3.7.0). round: a pill with the label in
 * sentence case, for a Home card's two actions (v3.9.0).
 */
export type ButtonShape = "control" | "pill" | "round";

export const buttonBase =
  "relative inline-flex items-center justify-center whitespace-nowrap select-none transition duration-fast ease-standard motion-ok:active:scale-98 fc-edge aria-disabled:opacity-40 aria-disabled:cursor-not-allowed disabled:opacity-40 disabled:cursor-not-allowed";

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-action text-on-action hover:bg-action-hover active:bg-action-hover",
  secondary:
    "bg-surface-raised text-default border border-subtle shadow-sm hover:bg-surface-hover active:bg-surface-pressed",
  outline: "bg-surface-raised text-default border border-strong hover:bg-surface-hover active:bg-surface-pressed",
  ghost: "bg-transparent text-default hover:bg-surface-hover active:bg-surface-pressed",
  danger: "bg-surface-raised text-danger border border-subtle shadow-sm hover:bg-danger-tint active:bg-danger-tint",
  // A toggle that's on, quietly: the vouch button once vouched (DS 4.2.3).
  wash: "bg-action-wash text-action-text fc-selected",
};

// md and sm extend their hit area to 44px with a pseudo-element (3.9).
export const buttonSizes: Record<ButtonSize, string> = {
  lg: "h-12",
  md: "h-10 before:absolute before:inset-x-0 before:-inset-y-0.5",
  sm: "h-8 before:absolute before:inset-x-0 before:-inset-y-1.5",
};

// Side padding and gap by size; the round shape is tighter (it sets its own).
const buttonSpacing: Record<ButtonSize, string> = { lg: "gap-2 px-5", md: "gap-2 px-4", sm: "gap-2 px-3" };

export const buttonShapes: Record<ButtonShape, string> = {
  control: "rounded-control text-label font-semibold",
  pill: "rounded-pill text-label-caps",
  // Tighter, so two fit side by side; below `sm` their icons step aside (DS 4.2.2 home).
  round: "rounded-pill text-label font-semibold gap-1 px-3",
};

export type ButtonStyle = { variant?: ButtonVariant; size?: ButtonSize; shape?: ButtonShape; fullWidth?: boolean };

/** The classes for a button, or a link that looks like one. */
export function buttonClass({ variant = "secondary", size = "md", shape = "control", fullWidth = false }: ButtonStyle = {}): string {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], shape !== "round" && buttonSpacing[size], buttonShapes[shape], fullWidth && "w-full");
}
