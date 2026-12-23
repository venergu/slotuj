import type { Metadata } from "next";
import { Familjen_Grotesk, Figtree } from "next/font/google";
import { PRODUCT_NAME } from "@/data/salon";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin", "latin-ext"],
});

const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: PRODUCT_NAME, template: `%s | ${PRODUCT_NAME}` },
  description:
    "Rezerwacje wizyt dla barbera, kosmetyczki i warsztatu. Klient widzi wolne okienka, firma widzi cały dzień.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${figtree.variable} ${familjen.variable}`}>
      <body>{children}</body>
    </html>
  );
}
