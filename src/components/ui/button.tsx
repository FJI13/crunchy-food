import type { Icon } from "@phosphor-icons/react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-jaune text-brun",
  secondary: "bg-brun text-creme",
  ghost: "bg-blanc text-brun",
  danger: "bg-erreur text-creme",
};

const sizes = {
  sm: { box: "h-9 px-[14px] text-16", icon: 16 },
  md: { box: "h-12 px-[22px] text-18", icon: 20 },
  lg: { box: "h-[60px] px-[30px] text-24", icon: 24 },
};

type ButtonProps = React.ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  icon?: Icon;
  iconRight?: Icon;
  fullWidth?: boolean;
  /** Rend l'enfant (ex. un lien Next) avec le style du bouton. */
  asChild?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  icon: IconLeft,
  iconRight: IconRight,
  fullWidth,
  asChild,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const s = sizes[size];
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={asChild ? undefined : type}
      className={cn(
        "cf-press inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-control border-2 border-brun font-label font-bold leading-none tracking-label no-underline",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none",
        variants[variant],
        s.box,
        fullWidth && "flex w-full",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {IconLeft && <IconLeft size={s.icon} weight="bold" aria-hidden />}
          {children}
          {IconRight && <IconRight size={s.icon} weight="bold" aria-hidden />}
        </>
      )}
    </Comp>
  );
}
