import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Exo_2 } from "next/font/google";
import "./globals.css";

// Titles and labels: cut corners that echo the triangular shards.
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  weight: ["500", "600"],
  subsets: ["latin", "vietnamese"],
});

// Body text: same futuristic feel, easier to read in longer lines.
const exo2 = Exo_2({
  variable: "--font-exo-2",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "Giáng sinh an lành",
  description: "Cây thông Noel 3D và một lời chúc ngẫu nhiên dành cho bạn.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${chakraPetch.variable} ${exo2.variable}`}>
      <body>{children}</body>
    </html>
  );
}
