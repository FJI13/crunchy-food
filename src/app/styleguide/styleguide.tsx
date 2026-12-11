"use client";

import { useState } from "react";
import {
  ArrowRightIcon,
  BagIcon,
  ChatCircleDotsIcon,
  FireIcon,
  HamburgerIcon,
  HeartIcon,
  LeafIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  PhoneIcon,
  ShoppingBagIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Badge, Card, Price, Sticker } from "@/components/ui/display";
import { ProductCard } from "@/components/ui/product-card";
import { Checkbox, Input, QuantityStepper, Radio, RadioGroup, Select, Switch } from "@/components/ui/forms";
import { Tabs, Tag } from "@/components/ui/navigation";
import { Dialog, Sheet, Toast, Tooltip } from "@/components/ui/feedback";
import { ChefAvatar, ChefLoader, Coulure } from "@/components/ui/brand";
import { useReducedMotion } from "@/components/motion/motion-provider";

const couleurs = [
  ["jaune", "#FFB800", "Action principale, promos"],
  ["orange", "#E85D04", "Repère, stickers, actif"],
  ["brun", "#3A1D0D", "Texte, fonds sombres, ombres"],
  ["creme", "#FFF8EC", "Fond de page"],
  ["blanc", "#FFFFFF", "Cartes, champs"],
  ["brun-80", "#5A3A26", "Texte secondaire"],
  ["creme-fonce", "#F3E6CF", "Filets, fonds alternatifs"],
  ["succes", "#2F7A3D", "Succès"],
  ["erreur", "#C0281C", "Erreur"],
] as const;

const swatch: Record<string, string> = {
  jaune: "bg-jaune",
  orange: "bg-orange",
  brun: "bg-brun",
  creme: "bg-creme",
  blanc: "bg-blanc",
  "brun-80": "bg-brun-80",
  "creme-fonce": "bg-creme-fonce",
  succes: "bg-succes",
  erreur: "bg-erreur",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6 border-t-2 border-creme-fonce py-12">
      <h2 className="cf-display m-0 text-56">{title}</h2>
      {children}
    </section>
  );
}

export function Styleguide() {
  const reduced = useReducedMotion();
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState("burgers");
  const [filtre, setFiltre] = useState("tout");
  const [paiement, setPaiement] = useState("orange");
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [ouvert, setOuvert] = useState(true);
  const [tel, setTel] = useState("07 08");

  return (
    <main className="mx-auto max-w-site px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG vectoriel, pas d'optimisation utile */}
        <img src="/marque/logo-texte-ligne.svg" alt="Crunchy Food" className="h-10 w-auto self-start" />
        <h1 className="cf-display m-0 text-75 sm:text-100">Système de design</h1>
        <p className="m-0 max-w-[60ch] text-brun-80">
          Référence de contrôle du Lot A : chaque composant reprend les valeurs exactes du système de design
          Claude Design. Mouvement réduit : <strong>{reduced ? "oui" : "non"}</strong>.
        </p>
      </header>

      <Section title="Couleurs">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {couleurs.map(([nom, hex, role]) => (
            <div key={nom} className="overflow-hidden rounded-card border-2 border-brun bg-blanc">
              <div className={`h-20 border-b-2 border-brun ${swatch[nom]}`} />
              <div className="p-3">
                <div className="cf-label text-18">{nom}</div>
                <div className="text-14 text-brun-80">{hex}</div>
                <div className="text-14">{role}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typographie">
        <div className="flex flex-col gap-4">
          <p className="cf-display m-0 text-75 sm:text-133">Ça craque.</p>
          <p className="cf-display m-0 text-56">Maiden Orange · titres</p>
          <p className="m-0 font-label text-32 font-bold">Ranga 700 · prix, boutons, H3</p>
          <p className="m-0 font-label text-24">Ranga 400 · navigation</p>
          <p className="m-0 max-w-[60ch]">
            Bricolage Grotesque · texte courant 17 px, interligne 1,55. Mariné 12 heures, pané deux fois, servi
            brûlant. Livraison en 25 à 40 min selon la circulation sur le pont.
          </p>
          <Price amount={4500} />
          <Price amount={3000} was={3500} size={32} />
        </div>
      </Section>

      <Section title="Boutons">
        <div className="flex flex-wrap items-center gap-4">
          <Button icon={ShoppingBagIcon}>Commander</Button>
          <Button variant="secondary" iconRight={ArrowRightIcon}>
            Voir la carte
          </Button>
          <Button variant="ghost">Annuler</Button>
          <Button variant="danger">Supprimer</Button>
          <Button disabled>Indisponible</Button>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="sm">Petit</Button>
          <Button size="md">Moyen</Button>
          <Button size="lg" icon={FireIcon}>
            Grand
          </Button>
          <Button asChild variant="secondary">
            <a href="#formulaires">Lien en bouton</a>
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <IconButton icon={ShoppingBagIcon} label="Panier, 3 articles" variant="primary" badge={3} />
          <IconButton icon={HeartIcon} label="Favori" active />
          <IconButton icon={MagnifyingGlassIcon} label="Rechercher" variant="secondary" />
          <IconButton icon={PhoneIcon} label="Appeler" variant="plain" />
        </div>
      </Section>

      <Section title="Stickers, badges, filtres">
        <div className="flex flex-wrap items-center gap-5">
          <Sticker>Nouveau</Sticker>
          <Sticker tone="jaune" tilt={3}>
            -10 %
          </Sticker>
          <Sticker tone="brun" size="lg" tilt={-2}>
            Signature
          </Sticker>
          <Sticker tone="creme" size="sm">
            Du pays
          </Sticker>
        </div>
        <div className="flex flex-wrap gap-3">
          <Badge>Neutre</Badge>
          <Badge tone="jaune" icon={FireIcon}>
            Piquant
          </Badge>
          <Badge tone="brun">Retrait</Badge>
          <Badge tone="succes">Payée</Badge>
          <Badge tone="erreur">Échouée</Badge>
        </div>
        <div className="flex flex-wrap gap-3">
          {[
            ["tout", "Tout", undefined],
            ["burgers", "Burgers", HamburgerIcon],
            ["vege", "Végé", LeafIcon],
          ].map(([v, l, ic]) => (
            <Tag
              key={v as string}
              selected={filtre === v}
              icon={ic as typeof HamburgerIcon | undefined}
              onClick={() => setFiltre(v as string)}
            >
              {l as string}
            </Tag>
          ))}
        </div>
      </Section>

      <Section title="Cartes">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <ProductCard
            name="Double Smash"
            description="Deux steaks smashés, cheddar fondu, oignons caramélisés."
            price={4500}
            image="/photos/burger-double-smash.jpg"
            sticker="Signature"
            onClick={() => {}}
            onAdd={() => setQty((q) => q + 1)}
          />
          <ProductCard
            name="Tacos Mixte"
            description="Poulet croustillant, viande hachée, cheddar, frites."
            price={4000}
            was={4500}
            image="/photos/tacos-francais-frites.jpg"
            sticker="-500"
            stickerTone="jaune"
            onAdd={() => {}}
          />
          <ProductCard name="Bouye" description="Jus de pain de singe, glacé." price={1000} soldOut />
          <ProductCard name="Alloco" description="Bananes plantain frites." price={1000} photoBg="orange" onAdd={() => {}} />
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          <Card>Carte blanche</Card>
          <Card tone="jaune" interactive>
            Carte interactive
          </Card>
          <Card tone="brun" croquee>
            Carte croquée
          </Card>
        </div>
      </Section>

      <Section title="Formulaires">
        <div id="formulaires" className="grid gap-6 sm:grid-cols-2">
          <Input
            label="Téléphone"
            icon={PhoneIcon}
            inputMode="tel"
            value={tel}
            onChange={(e) => setTel(e.target.value)}
            hint="Le livreur vous appelle à l'arrivée."
          />
          <Input
            label="Repère de livraison"
            icon={MapPinIcon}
            defaultValue=""
            error="Indiquez un repère : le livreur en a besoin pour vous trouver."
          />
          <Select
            label="Commune"
            icon={MapPinIcon}
            options={["Cocody", "Plateau", "Marcory", "Treichville", "Koumassi", "Yopougon", "Adjamé", "Abobo", "Port-Bouët"]}
          />
          <Input label="Code promo" suffix="−10 %" defaultValue="CRUNCH10" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <RadioGroup value={paiement} onValueChange={setPaiement} aria-label="Moyen de paiement">
            <Radio card value="orange" label="Orange Money" hint="Validez sur votre téléphone" />
            <Radio card value="wave" label="Wave" />
            <Radio card value="especes" label="Espèces à la livraison" disabled />
          </RadioGroup>
          <div className="flex flex-col gap-5">
            <Checkbox label="Sans oignons" defaultChecked />
            <Checkbox label="Sauce à part" hint="+ 0 FCFA" />
            <Switch label={ouvert ? "Restaurant ouvert" : "Restaurant fermé"} checked={ouvert} onCheckedChange={setOuvert} />
            <div className="flex items-center gap-4">
              <QuantityStepper value={qty} onChange={setQty} itemLabel="Double Smash" />
              <QuantityStepper value={qty} onChange={setQty} size="sm" min={1} />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Onglets">
        <Tabs
          aria-label="Catégories"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: "burgers", label: "Burgers", icon: HamburgerIcon, count: 8 },
            { value: "poulet", label: "Poulet", count: 6 },
            { value: "tacos", label: "Tacos", count: 5 },
          ]}
        />
        <Tabs
          aria-label="Commandes"
          variant="line"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: "burgers", label: "En cours" },
            { value: "poulet", label: "Livrées" },
            { value: "tacos", label: "Annulées" },
          ]}
        />
      </Section>

      <Section title="Retours">
        <div className="flex flex-wrap gap-4">
          <Button onClick={() => setDialog(true)}>Ouvrir la fenêtre</Button>
          <Button variant="secondary" icon={BagIcon} onClick={() => setSheet(true)}>
            Ouvrir le panier
          </Button>
          <Tooltip content="Le chef répond en direct">
            <IconButton icon={ChatCircleDotsIcon} label="Parler au chef" />
          </Tooltip>
        </div>
        <div className="flex flex-col gap-3">
          <Toast action="Voir">Double Smash ajouté au panier.</Toast>
          <Toast tone="succes" onClose={() => {}}>
            Paiement confirmé. Le chef lance votre commande.
          </Toast>
          <Toast tone="erreur">Paiement refusé par Orange Money. Réessayez.</Toast>
        </div>
        <div className="flex flex-wrap items-end gap-8">
          <ChefAvatar size={64} online />
          <ChefLoader />
        </div>
        <Dialog
          open={dialog}
          onOpenChange={setDialog}
          title="Vider le panier ?"
          actions={
            <>
              <Button variant="ghost" onClick={() => setDialog(false)}>
                Garder
              </Button>
              <Button variant="danger" onClick={() => setDialog(false)}>
                Vider
              </Button>
            </>
          }
        >
          Les 3 articles de votre panier seront retirés.
        </Dialog>
        <Sheet open={sheet} onOpenChange={setSheet} title="Panier">
          <p className="m-0">Votre panier est vide. Le chef vous attend.</p>
        </Sheet>
      </Section>

      <section className="-mx-4 sm:-mx-6">
        <div className="bg-jaune px-6 py-12">
          <p className="cf-display m-0 text-56">La coulure</p>
        </div>
        <Coulure color="jaune" into="creme" />
        <div className="cf-damier h-4" />
      </section>
    </main>
  );
}
