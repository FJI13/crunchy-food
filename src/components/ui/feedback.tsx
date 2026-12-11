"use client";

import type { Icon } from "@phosphor-icons/react";
import { BellRingingIcon, CheckCircleIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { Dialog as RDialog, Tooltip as RTooltip } from "radix-ui";
import { useRetourFocus } from "@/lib/use-retour-focus";
import { cn } from "@/lib/utils";
import { IconButton } from "./icon-button";

/* Dialog ----------------------------------------------------------------- */

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /** Texte lu par les lecteurs d'écran sous le titre (facultatif). */
  description?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  width?: number;
};

const overlayCls = "fixed inset-0 z-100 bg-brun/72";

export function Dialog({ open, onOpenChange, title, description, children, actions, width = 480 }: DialogProps) {
  const focus = useRetourFocus();
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      <RDialog.Portal>
        <RDialog.Overlay className={overlayCls} />
        <RDialog.Content
          {...focus}
          className="fixed top-1/2 left-1/2 z-101 box-border w-[calc(100%-48px)] -translate-x-1/2 -translate-y-1/2 rounded-card border-2 border-brun bg-creme p-7 font-body text-brun shadow-hard-lg"
          style={{ maxWidth: width }}
        >
          <RDialog.Close asChild>
            <IconButton icon={XIcon} label="Fermer" variant="plain" size={40} className="absolute top-3.5 right-3.5" />
          </RDialog.Close>
          <RDialog.Title className="cf-display mt-0 mr-12 mb-3 text-42">{title}</RDialog.Title>
          {description ? (
            <RDialog.Description className="text-17 leading-body">{description}</RDialog.Description>
          ) : (
            <RDialog.Description className="sr-only">{title}</RDialog.Description>
          )}
          {children && <div className="text-17 leading-body">{children}</div>}
          {actions && <div className="mt-6 flex flex-wrap justify-end gap-3">{actions}</div>}
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

/* Sheet (panneau latéral : panier, menu mobile) --------------------------- */

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  side?: "right" | "left" | "bottom";
  children?: React.ReactNode;
  className?: string;
};

const sheetSides = {
  right: "inset-y-0 right-0 h-dvh w-full max-w-[440px] border-l-2",
  left: "inset-y-0 left-0 h-dvh w-full max-w-[440px] border-r-2",
  bottom: "inset-x-0 bottom-0 max-h-[90dvh] w-full rounded-t-card border-t-2",
};

export function Sheet({ open, onOpenChange, title, side = "right", children, className }: SheetProps) {
  const focus = useRetourFocus();
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      <RDialog.Portal>
        <RDialog.Overlay className={overlayCls} />
        <RDialog.Content
          {...focus}
          aria-describedby={undefined}
          className={cn(
            "fixed z-101 flex flex-col overflow-y-auto border-brun bg-creme font-body text-brun",
            sheetSides[side],
            className,
          )}
        >
          <div className="flex items-center justify-between gap-4 border-b-2 border-creme-fonce px-6 py-4">
            <RDialog.Title className="cf-display m-0 text-42">{title}</RDialog.Title>
            <RDialog.Close asChild>
              <IconButton icon={XIcon} label="Fermer" variant="plain" size={40} />
            </RDialog.Close>
          </div>
          <div className="flex-1 p-6">{children}</div>
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

/* Toast ------------------------------------------------------------------ */

const toastTones: Record<string, [string, Icon]> = {
  info: ["bg-jaune text-brun", BellRingingIcon],
  succes: ["bg-succes text-creme", CheckCircleIcon],
  erreur: ["bg-erreur text-creme", WarningCircleIcon],
};

type ToastProps = {
  children: React.ReactNode;
  tone?: "info" | "succes" | "erreur";
  icon?: Icon;
  action?: string;
  onAction?: () => void;
  onClose?: () => void;
  className?: string;
};

export function Toast({ children, tone = "info", icon, action, onAction, onClose, className }: ToastProps) {
  const [chip, DefaultIcon] = toastTones[tone];
  const Glyph = icon ?? DefaultIcon;
  return (
    <div
      role={tone === "erreur" ? "alert" : "status"}
      className={cn(
        "flex max-w-[440px] items-center gap-3.5 rounded-card border-2 border-brun bg-brun p-2 pr-4 font-body text-16 leading-[1.35] text-creme shadow-hard-jaune",
        className,
      )}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-[10px]", chip)}>
        <Glyph size={22} weight="fill" aria-hidden />
      </span>
      <span className="flex-1">{children}</span>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="cursor-pointer border-0 bg-transparent p-0 font-label text-16 font-bold text-jaune"
        >
          {action}
        </button>
      )}
      {onClose && (
        <button
          type="button"
          aria-label="Fermer"
          onClick={onClose}
          className="flex cursor-pointer border-0 bg-transparent p-0 text-creme"
        >
          <XIcon size={18} weight="bold" aria-hidden />
        </button>
      )}
    </div>
  );
}

/* Tooltip ---------------------------------------------------------------- */

type TooltipProps = {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "bottom";
};

export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  return (
    <RTooltip.Provider delayDuration={200}>
      <RTooltip.Root>
        <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
        <RTooltip.Portal>
          <RTooltip.Content
            side={side}
            sideOffset={10}
            className="z-50 rounded-control bg-brun px-2.5 py-[7px] font-body text-14 leading-[1.3] whitespace-nowrap text-creme shadow-[3px_3px_0_var(--cf-jaune)]"
          >
            {content}
          </RTooltip.Content>
        </RTooltip.Portal>
      </RTooltip.Root>
    </RTooltip.Provider>
  );
}
