import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-jaune text-brun border-brun cf-press-sm",
  secondary: "bg-brun text-creme border-brun cf-press-sm",
  ghost: "bg-blanc text-brun border-brun cf-press-sm",
  plain: "bg-transparent text-brun border-transparent hover:bg-creme-fonce",
};

type IconButtonProps = Omit<React.ComponentProps<"button">, "children"> & {
  icon: Icon;
  /** Obligatoire : seul texte lu par les lecteurs d'écran. */
  label: string;
  variant?: keyof typeof variants;
  size?: number;
  badge?: React.ReactNode;
  active?: boolean;
};

export function IconButton({
  icon: Glyph,
  label,
  variant = "ghost",
  size = 44,
  badge,
  active,
  className,
  style,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-control border-2 p-0",
        "transition-colors duration-(--dur-fast) disabled:cursor-not-allowed disabled:opacity-45",
        variants[variant],
        active && "text-orange",
        className,
      )}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <Glyph size={Math.round(size * 0.48)} weight={active ? "fill" : "bold"} aria-hidden />
      {badge != null && (
        <span className="absolute -top-[9px] -right-[9px] box-border h-[22px] min-w-[22px] rounded-pill border-2 border-creme bg-orange px-1.5 text-center font-label text-[13px] leading-[18px] font-bold text-creme">
          {badge}
        </span>
      )}
    </button>
  );
}
