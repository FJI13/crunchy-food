import type { Icon } from "@phosphor-icons/react";
import { cn, formatFCFA } from "@/lib/utils";

/* Price ------------------------------------------------------------------ */

type PriceProps = {
  amount: number;
  /** Ancien prix, barré. */
  was?: number;
  size?: number;
  className?: string;
};

export function Price({ amount, was, size = 24, className }: PriceProps) {
  return (
    <span className={cn("inline-flex items-baseline gap-2 whitespace-nowrap text-brun", className)}>
      <span className="font-label leading-none font-bold" style={{ fontSize: size }}>
        {formatFCFA(amount)}
      </span>
      {was != null && (
        <s className="font-label font-normal text-brun-80" style={{ fontSize: Math.max(14, size * 0.6) }}>
          <span className="sr-only">au lieu de </span>
          {formatFCFA(was)}
        </s>
      )}
    </span>
  );
}

/* Sticker ---------------------------------------------------------------- */

const stickerTones = {
  jaune: "bg-jaune text-brun",
  orange: "bg-orange text-creme",
  brun: "bg-brun text-creme",
  creme: "bg-creme text-brun",
};

type StickerProps = {
  children: React.ReactNode;
  tone?: keyof typeof stickerTones;
  /** Inclinaison en degrés, bornée à ±6. */
  tilt?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
};

export function Sticker({ children, tone = "orange", tilt = -4, size = "md", className }: StickerProps) {
  const t = Math.max(-6, Math.min(6, tilt));
  return (
    <span
      className={cn(
        "inline-block rounded-control border-4 border-creme font-label leading-none font-bold tracking-label whitespace-nowrap shadow-hard",
        stickerTones[tone],
        size === "sm" ? "px-2.5 py-1.5 text-[15px]" : "px-4 py-[9px]",
        size === "md" && "text-[20px]",
        size === "lg" && "text-[28px]",
        className,
      )}
      style={{ transform: `rotate(${t}deg)` }}
    >
      {children}
    </span>
  );
}

/* Badge ------------------------------------------------------------------ */

const badgeTones = {
  neutre: "bg-creme-fonce text-brun",
  jaune: "bg-jaune text-brun",
  brun: "bg-brun text-creme",
  succes: "bg-succes text-creme",
  erreur: "bg-erreur text-creme",
};

type BadgeProps = {
  children: React.ReactNode;
  tone?: keyof typeof badgeTones;
  icon?: Icon;
  className?: string;
};

export function Badge({ children, tone = "neutre", icon: Glyph, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center gap-1.5 rounded-control px-2.5 font-label text-14 font-bold tracking-label whitespace-nowrap",
        badgeTones[tone],
        className,
      )}
    >
      {Glyph && <Glyph size={14} weight="fill" aria-hidden />}
      {children}
    </span>
  );
}

/* Card ------------------------------------------------------------------- */

const cardTones = {
  blanc: "bg-blanc text-brun",
  creme: "bg-creme text-brun",
  "creme-fonce": "bg-creme-fonce text-brun",
  jaune: "bg-jaune text-brun",
  brun: "bg-brun text-creme",
};

type CardProps = React.ComponentProps<"div"> & {
  tone?: keyof typeof cardTones;
  shadow?: boolean;
  /** Effet « on appuie » au survol. */
  interactive?: boolean;
  croquee?: boolean;
};

export function Card({ tone = "blanc", shadow = true, interactive, croquee, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "box-border rounded-card border-2 border-brun p-6",
        cardTones[tone],
        shadow && "shadow-hard",
        interactive && "cf-press cursor-pointer",
        croquee && "cf-croquee",
        className,
      )}
      {...props}
    />
  );
}
