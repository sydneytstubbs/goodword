import NextLink from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "../icon";
import { buttonClass, type ButtonStyle } from "./button-styles";

// A link that looks like a button (DESIGN-SYSTEM.md 4.1.1, 4.1.3): for actions
// that navigate, like "Start a group". Links go somewhere; buttons do things.
export function ButtonLink({
  variant,
  size,
  shape,
  icon,
  fullWidth,
  className,
  children,
  ...props
}: ComponentProps<typeof NextLink> & ButtonStyle & { icon?: IconName }) {
  return (
    <NextLink className={cn(buttonClass({ variant, size, shape, fullWidth }), className)} {...props}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </NextLink>
  );
}
