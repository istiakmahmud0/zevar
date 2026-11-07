import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--cormorant",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--jost",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Zevar by Zahid — Premium Fashion Accessories",
    template: "%s | Zevar by Zahid",
  },
  description:
    "Zevar by Zahid — premium fashion accessories for Bangladesh. Handpicked bags, watches and girls' ornaments, delivered across the country.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "Zevar by Zahid — Premium Fashion Accessories",
    description:
      "Premium bags, watches and girls' ornaments. Cash on delivery across Bangladesh.",
    type: "website",
    siteName: "Zevar by Zahid",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body className="flex min-h-screen flex-col">
        {children}
        <Toaster position="bottom-center" richColors />
      </body>
    </html>
  );
}
