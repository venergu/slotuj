import type { Metadata } from "next";
import { Familjen_Grotesk, Figtree } from "next/font/google";
import { PRODUCT_NAME } from "@/data/salon";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin", "latin-ext"],
});

const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin", "latin-ext"],
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl("/")),
  title: { default: PRODUCT_NAME, template: `%s | ${PRODUCT_NAME}` },
  description:
    "Rezerwacje wizyt dla fryzjera, barbera i kosmetyczki. Klient widzi wolne okienka, firma widzi cały dzień.",
  openGraph: { siteName: PRODUCT_NAME, locale: "pl_PL", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${figtree.variable} ${familjen.variable}`}>
      <body>
        <p className="bg-lamp px-4 py-1.5 text-center text-[14px] font-semibold text-pretty text-ink">
          Strona pokazowa: opinie, rezerwacje i płatności są na niby. Nie podawaj tu danych karty.
        </p>
        {children}
      </body>
    </html>
  );
}
