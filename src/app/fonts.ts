import localFont from "next/font/local";

export const maidenOrange = localFont({
  src: "./fonts/MaidenOrange-Regular.woff2",
  weight: "400",
  variable: "--font-maiden",
  display: "swap",
});

export const ranga = localFont({
  src: [
    { path: "./fonts/Ranga-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Ranga-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ranga",
  display: "swap",
});

export const bricolage = localFont({
  src: "./fonts/BricolageGrotesque-Variable.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});
