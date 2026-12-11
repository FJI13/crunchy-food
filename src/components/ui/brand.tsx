import Image from "next/image";
import { cn } from "@/lib/utils";

const CHEF = "/marque/chef-avatar-512.png";

/* ChefAvatar ------------------------------------------------------------- */

type ChefAvatarProps = { size?: number; online?: boolean; className?: string };

export function ChefAvatar({ size = 48, online, className }: ChefAvatarProps) {
  const dot = Math.max(10, size * 0.24);
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      <Image src={CHEF} alt="Le Chef Crunchy" width={size} height={size} className="block rounded-full" />
      {online && (
        <span
          className="absolute right-0 bottom-0 box-border rounded-full border-2 border-creme bg-succes"
          style={{ width: dot, height: dot }}
        >
          <span className="sr-only">En ligne</span>
        </span>
      )}
    </span>
  );
}

/* ChefLoader ------------------------------------------------------------- */

type ChefLoaderProps = { message?: string; size?: number };

export function ChefLoader({ message = "Le chef s'en occupe…", size = 96 }: ChefLoaderProps) {
  return (
    <div role="status" className="inline-flex flex-col items-center gap-3.5 font-label text-18 font-bold text-brun">
      <Image
        src={CHEF}
        alt=""
        width={size}
        height={size}
        className="animate-[cf-chef-hop_900ms_var(--ease-out)_infinite]"
      />
      <span
        aria-hidden
        className="-mt-2.5 h-2 animate-[cf-chef-shadow_900ms_var(--ease-out)_infinite] rounded-[50%] bg-brun"
        style={{ width: size * 0.6 }}
      />
      {message && <span>{message}</span>}
    </div>
  );
}

/* Coulure : la sauce qui coule entre deux sections ----------------------- */

const DRIPS = [38, 64, 22, 90, 46, 30, 72, 18, 54, 84, 28, 60, 40, 76, 24, 50];

const fills = {
  jaune: "var(--cf-jaune)",
  orange: "var(--cf-orange)",
  brun: "var(--cf-brun)",
  creme: "var(--cf-creme)",
  blanc: "var(--cf-blanc)",
};

type CoulureProps = {
  /** Couleur de la sauce (section du dessus). */
  color?: keyof typeof fills;
  /** Couleur de fond (section du dessous). */
  into?: keyof typeof fills;
  height?: number;
  count?: number;
};

export function Coulure({ color = "jaune", into = "creme", height = 90, count = 16 }: CoulureProps) {
  const c = fills[color];
  return (
    <div aria-hidden className="relative overflow-hidden" style={{ height, background: fills[into] }}>
      <div className="absolute inset-x-0 top-0 h-3.5" style={{ background: c }} />
      <div className="absolute inset-0 flex justify-between px-[2%]">
        {Array.from({ length: count }, (_, i) => {
          const w = 14 + ((i * 7) % 18);
          return (
            <span
              key={i}
              className="block"
              style={{
                width: w,
                height: (DRIPS[i % DRIPS.length] / 100) * height,
                background: c,
                borderRadius: `0 0 ${w}px ${w}px`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
