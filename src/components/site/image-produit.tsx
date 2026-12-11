import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Produit } from "@/lib/carte/types";

type ImageProduitProps = {
  produit: Pick<Produit, "nom" | "image">;
  sizes: string;
  className?: string;
  priority?: boolean;
} & ({ fill: true; width?: never; height?: never } | { fill?: false; width: number; height: number });

/** Photo (optimisée) ou illustration SVG (servie telle quelle) d'un produit. */
export function ImageProduit({ produit, className, ...props }: ImageProduitProps) {
  if (!produit.image) return null;
  return (
    <Image
      src={produit.image}
      alt={produit.nom}
      unoptimized={produit.image.endsWith(".svg")}
      className={cn("object-cover", className)}
      {...props}
    />
  );
}
