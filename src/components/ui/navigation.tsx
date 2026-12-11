"use client";

import type { Icon } from "@phosphor-icons/react";
import { Tabs as RTabs } from "radix-ui";
import { cn } from "@/lib/utils";

/* Tabs ------------------------------------------------------------------- */

type TabItem = { value: string; label: string; icon?: Icon; count?: number };

type TabsProps = {
  items: TabItem[];
  value: string;
  onValueChange: (v: string) => void;
  variant?: "boxed" | "line";
  /** Contenu des onglets (RTabs.Content), facultatif. */
  children?: React.ReactNode;
  className?: string;
  "aria-label"?: string;
};

export function Tabs({ items, value, onValueChange, variant = "boxed", children, className, ...rest }: TabsProps) {
  return (
    <RTabs.Root value={value} onValueChange={onValueChange} className={className}>
      <RTabs.List
        aria-label={rest["aria-label"]}
        className={cn("flex flex-wrap", variant === "boxed" ? "gap-2" : "gap-7 border-b-2 border-creme-fonce")}
      >
        {items.map(({ value: v, label, icon: Glyph, count }) => (
          <RTabs.Trigger
            key={v}
            value={v}
            className={cn(
              "group/tab inline-flex h-11 cursor-pointer items-center gap-2 font-label text-18 text-brun",
              variant === "line"
                ? "-mb-0.5 border-0 border-b-4 border-transparent bg-transparent p-0 font-normal data-[state=active]:border-orange data-[state=active]:font-bold"
                : "rounded-control border-2 border-transparent bg-transparent px-[18px] font-bold data-[state=active]:border-brun data-[state=active]:bg-jaune data-[state=active]:shadow-hard-sm",
            )}
          >
            {Glyph && <Glyph size={18} weight={v === value ? "fill" : "bold"} aria-hidden />}
            {label}
            {count != null && <span className="text-14 text-brun-80">{count}</span>}
          </RTabs.Trigger>
        ))}
      </RTabs.List>
      {children}
    </RTabs.Root>
  );
}

export const TabsContent = RTabs.Content;

/* Tag (filtre) ----------------------------------------------------------- */

type TagProps = Omit<React.ComponentProps<"button">, "children"> & {
  children: React.ReactNode;
  selected?: boolean;
  icon?: Icon;
};

export function Tag({ children, selected, icon: Glyph, className, ...props }: TagProps) {
  return (
    <button
      type="button"
      aria-pressed={!!selected}
      className={cn(
        "inline-flex h-10 cursor-pointer items-center gap-2 rounded-control border-2 border-brun px-4 font-label text-17 font-bold whitespace-nowrap transition-colors duration-(--dur-fast)",
        selected ? "bg-brun text-creme" : "bg-blanc text-brun hover:bg-creme-fonce",
        className,
      )}
      {...props}
    >
      {Glyph && (
        <Glyph size={18} weight={selected ? "fill" : "bold"} className={cn(selected && "text-jaune")} aria-hidden />
      )}
      {children}
    </button>
  );
}
