import type { Metadata, Viewport } from "next";
import { Dancing_Script, Inter } from "next/font/google";
import "./globals.css";

// Quotes and wishes: handwriting, like the inside of a Christmas card.
const dancingScript = Dancing_Script({
  variable: "--font-dancing-script",
  subsets: ["latin", "vietnamese"],
});

// Labels: stand-in for PPNeueMontreal (see DESIGN.MD).
const inter = Inter({
  variable: "--font-inter",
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
    <html lang="vi" className={`${dancingScript.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
