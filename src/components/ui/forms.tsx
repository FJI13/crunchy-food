"use client";

import { useId } from "react";
import type { Icon } from "@phosphor-icons/react";
import { CaretDownIcon, CheckIcon, MinusIcon, PlusIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Checkbox as RCheckbox, RadioGroup as RRadioGroup, Switch as RSwitch } from "radix-ui";
import { cn } from "@/lib/utils";

const labelCls = "font-label text-16 font-bold text-brun";
const hintCls = "text-14 text-brun-80";

/* Input ------------------------------------------------------------------ */

type InputProps = Omit<React.ComponentProps<"input">, "size"> & {
  label?: string;
  icon?: Icon;
  suffix?: React.ReactNode;
  hint?: string;
  /** Message affiché sous le champ : ce qui s'est passé et quoi faire. */
  error?: string;
};

export function Input({ label, icon: Glyph, suffix, hint, error, className, id, disabled, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const msgId = `${inputId}-msg`;
  return (
    <div className={cn("flex w-full flex-col gap-1.5 font-body", className)}>
      {label && (
        <label htmlFor={inputId} className={labelCls}>
          {label}
        </label>
      )}
      <span
        className={cn(
          "flex h-12 items-center gap-2.5 rounded-control border-2 px-3.5 transition-shadow duration-(--dur-fast)",
          disabled ? "bg-creme-fonce" : "bg-blanc",
          error ? "border-erreur focus-within:shadow-hard-erreur" : "border-brun focus-within:shadow-hard",
        )}
      >
        {Glyph && <Glyph size={20} weight="bold" className="shrink-0 text-brun-80" aria-hidden />}
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? msgId : undefined}
          className="min-w-0 flex-1 border-0 bg-transparent font-body text-17 text-brun outline-0 placeholder:text-brun-80/70"
          {...props}
        />
        {suffix && <span className="font-label text-16 font-bold text-brun-80">{suffix}</span>}
      </span>
      {(error || hint) && (
        <span id={msgId} className={cn("flex items-center gap-1.5 text-14", error ? "text-erreur" : "text-brun-80")}>
          {error && <WarningCircleIcon size={16} weight="fill" aria-hidden />}
          {error || hint}
        </span>
      )}
    </div>
  );
}

/* Select ----------------------------------------------------------------- */

type SelectProps = React.ComponentProps<"select"> & {
  label?: string;
  options: (string | { value: string; label: string })[];
  icon?: Icon;
  hint?: string;
};

export function Select({ label, options, icon: Glyph, hint, className, id, ...props }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className={cn("flex w-full flex-col gap-1.5 font-body", className)}>
      {label && (
        <label htmlFor={selectId} className={labelCls}>
          {label}
        </label>
      )}
      <span className="relative flex h-12 items-center rounded-control border-2 border-brun bg-blanc transition-shadow duration-(--dur-fast) focus-within:shadow-hard">
        {Glyph && (
          <Glyph size={20} weight="bold" className="pointer-events-none absolute left-3.5 text-brun-80" aria-hidden />
        )}
        <select
          id={selectId}
          className={cn(
            "h-full w-full cursor-pointer appearance-none border-0 bg-transparent pr-11 font-body text-17 text-brun outline-0",
            Glyph ? "pl-11" : "pl-3.5",
          )}
          {...props}
        >
          {options.map((o) =>
            typeof o === "string" ? (
              <option key={o}>{o}</option>
            ) : (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ),
          )}
        </select>
        <CaretDownIcon size={18} weight="bold" className="pointer-events-none absolute right-3.5" aria-hidden />
      </span>
      {hint && <span className={hintCls}>{hint}</span>}
    </div>
  );
}

/* Checkbox --------------------------------------------------------------- */

type CheckboxProps = React.ComponentProps<typeof RCheckbox.Root> & {
  label: React.ReactNode;
  hint?: string;
};

export function Checkbox({ label, hint, className, id, disabled, ...props }: CheckboxProps) {
  const autoId = useId();
  const boxId = id ?? autoId;
  return (
    <div className={cn("flex items-start gap-3 font-body text-17 leading-[1.4]", disabled && "opacity-45", className)}>
      <RCheckbox.Root
        id={boxId}
        disabled={disabled}
        className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc transition-colors duration-(--dur-fast) data-[state=checked]:bg-jaune data-[state=checked]:shadow-hard-sm disabled:cursor-not-allowed"
        {...props}
      >
        <RCheckbox.Indicator>
          <CheckIcon size={16} weight="bold" className="text-brun" aria-hidden />
        </RCheckbox.Indicator>
      </RCheckbox.Root>
      <label htmlFor={boxId} className={cn("flex flex-col", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
        {label}
        {hint && <span className={hintCls}>{hint}</span>}
      </label>
    </div>
  );
}

/* Radio ------------------------------------------------------------------ */

export const RadioGroup = ({ className, ...props }: React.ComponentProps<typeof RRadioGroup.Root>) => (
  <RRadioGroup.Root className={cn("flex flex-col gap-3", className)} {...props} />
);

type RadioProps = React.ComponentProps<typeof RRadioGroup.Item> & {
  label: React.ReactNode;
  hint?: string;
  trailing?: React.ReactNode;
  /** Variante carte : bordure, ombre et soulèvement quand sélectionnée. */
  card?: boolean;
};

export function Radio({ label, hint, trailing, card, className, id, disabled, ...props }: RadioProps) {
  const autoId = useId();
  const itemId = id ?? autoId;
  return (
    <label
      htmlFor={itemId}
      className={cn(
        "group/radio flex items-center gap-3 font-body text-17",
        disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer",
        card &&
          "rounded-card border-2 border-brun bg-blanc px-4 py-3.5 transition-all duration-(--dur-fast) has-[[data-state=checked]]:-translate-x-0.5 has-[[data-state=checked]]:-translate-y-0.5 has-[[data-state=checked]]:shadow-hard",
        className,
      )}
    >
      <RRadioGroup.Item
        id={itemId}
        disabled={disabled}
        className="flex size-6 shrink-0 cursor-[inherit] items-center justify-center rounded-full border-2 border-brun bg-blanc data-[state=checked]:bg-jaune"
        {...props}
      >
        <RRadioGroup.Indicator className="size-2.5 rounded-full bg-brun" />
      </RRadioGroup.Item>
      <span className="flex flex-1 flex-col">
        <span className={cn(card && "font-label text-18 font-bold")}>{label}</span>
        {hint && <span className={hintCls}>{hint}</span>}
      </span>
      {trailing}
    </label>
  );
}

/* Switch ----------------------------------------------------------------- */

type SwitchProps = React.ComponentProps<typeof RSwitch.Root> & { label?: React.ReactNode };

export function Switch({ label, className, id, disabled, ...props }: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;
  return (
    <div className={cn("inline-flex items-center gap-3 font-body text-17", disabled && "opacity-45", className)}>
      <RSwitch.Root
        id={switchId}
        disabled={disabled}
        className="group/sw relative h-[30px] w-[52px] shrink-0 cursor-pointer rounded-control border-2 border-brun bg-creme-fonce transition-colors duration-(--dur-base) data-[state=checked]:bg-jaune disabled:cursor-not-allowed"
        {...props}
      >
        <RSwitch.Thumb className="absolute top-0.5 left-0.5 block size-[22px] rounded-[4px] border-2 border-brun bg-blanc transition-[left] duration-(--dur-base) ease-snap data-[state=checked]:left-6 data-[state=checked]:border-0 data-[state=checked]:bg-brun" />
      </RSwitch.Root>
      {label && (
        <label htmlFor={switchId} className="cursor-pointer">
          {label}
        </label>
      )}
    </div>
  );
}

/* QuantityStepper -------------------------------------------------------- */

type QuantityStepperProps = {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  /** Nom du produit, pour des libellés accessibles précis. */
  itemLabel?: string;
};

export function QuantityStepper({ value, onChange, min = 0, max = 20, size = "md", itemLabel }: QuantityStepperProps) {
  const h = size === "sm" ? 36 : 44;
  const ic = size === "sm" ? 16 : 18;
  const set = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  // À 1 avec un minimum de 0, le « moins » devient une corbeille : retirer l'article.
  const DecIcon = value - 1 <= min && min === 0 ? TrashIcon : MinusIcon;
  const btn = "flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-brun disabled:cursor-not-allowed disabled:opacity-35";
  const suffix = itemLabel ? ` ${itemLabel}` : "";
  return (
    <span
      className="box-border inline-flex items-center rounded-pill border-2 border-brun bg-jaune shadow-hard-sm"
      style={{ height: h }}
    >
      <button
        type="button"
        aria-label={`Retirer${suffix}`}
        disabled={value <= min}
        onClick={() => set(value - 1)}
        className={btn}
        style={{ width: h, height: h - 4 }}
      >
        <DecIcon size={ic} weight="bold" aria-hidden />
      </button>
      <span
        aria-live="polite"
        className="min-w-6 text-center font-label font-bold"
        style={{ fontSize: size === "sm" ? 16 : 20 }}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label={`Ajouter${suffix}`}
        disabled={value >= max}
        onClick={() => set(value + 1)}
        className={btn}
        style={{ width: h, height: h - 4 }}
      >
        <PlusIcon size={ic} weight="bold" aria-hidden />
      </button>
    </span>
  );
}
