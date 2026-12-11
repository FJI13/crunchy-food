import Image from "next/image";
import { PlusIcon } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";
import { Price, Sticker } from "./display";

const photoBgs = {
  jaune: "bg-jaune",
  orange: "bg-orange",
  creme: "bg-creme-fonce",
};

type ProductCardProps = {
  name: string;
  description?: string;
  price: number;
  was?: number;
  image?: string;
  sticker?: string;
  stickerTone?: "jaune" | "orange" | "brun" | "creme";
  soldOut?: boolean;
  photoBg?: keyof typeof photoBgs;
  onAdd?: () => void;
  onClick?: () => void;
  className?: string;
};

export function ProductCard({
  name,
  description,
  price,
  was,
  image,
  sticker,
  stickerTone = "orange",
  soldOut,
  photoBg = "jaune",
  onAdd,
  onClick,
  className,
}: ProductCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "group cf-press relative flex flex-col rounded-card border-2 border-brun bg-blanc font-body text-brun",
        onClick ? "cursor-pointer" : "cursor-default",
        className,
      )}
    >
      <div
        className={cn(
          "cf-croquee relative aspect-[4/3] overflow-hidden rounded-t-[14px] border-b-2 border-brun",
          photoBgs[photoBg],
        )}
      >
        {image ? (
          <Image
            src={image}
            alt={name}
            fill
            unoptimized={image.endsWith(".svg")}
            sizes="(max-width: 640px) 80vw, 320px"
            className={cn("object-cover", soldOut && "grayscale")}
          />
        ) : (
          <div className="absolute inset-[14%_18%] flex items-center justify-center rounded-xl bg-brun p-2 text-center text-[13px] text-creme transition-transform duration-(--dur-slow) ease-snap group-hover:scale-[1.04] group-hover:-rotate-2">
            Photo · {name}
          </div>
        )}
      </div>
      {sticker && (
        <div className="absolute top-3 -left-2">
          <Sticker tone={stickerTone} tilt={-5} size="sm">
            {sticker}
          </Sticker>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-1.5 px-4 pt-4 pb-[18px]">
        <div className="font-label text-[22px] leading-[1.1] font-bold">{name}</div>
        {description && <div className="text-14 leading-[1.4] text-pretty text-brun-80">{description}</div>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          {soldOut ? (
            <span className="font-label text-16 font-bold text-erreur">Épuisé</span>
          ) : (
            <Price amount={price} was={was} size={22} />
          )}
          {!soldOut && onAdd && (
            <button
              type="button"
              aria-label={`Ajouter ${name}`}
              onClick={(e) => {
                e.stopPropagation();
                onAdd();
              }}
              className="cf-press-sm flex size-[42px] cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-jaune p-0 text-brun"
            >
              <PlusIcon size={20} weight="bold" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
