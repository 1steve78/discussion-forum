import type { Metadata } from "next";
import {
  Courier_Prime,
  DotGothic16,
  Libre_Baskerville,
  Playfair_Display,
  Share_Tech_Mono,
  Silkscreen,
  VT323,
} from "next/font/google";
import { PreferencesProvider } from "@/components/bbs/preferences-provider";
import { ToastProvider } from "@/components/bbs/toast-provider";
import "./globals.css";

const shareTechMono = Share_Tech_Mono({
  variable: "--font-share-tech-mono",
  subsets: ["latin"],
  weight: "400",
});

const dotGothic16 = DotGothic16({
  variable: "--font-dotgothic16",
  subsets: ["latin"],
  weight: "400",
});

const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: "400",
});

const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const libreBaskerville = Libre_Baskerville({
  variable: "--font-libre-baskerville",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: "Paglus匿名 // BBS NODE 01 (匿名掲示板)",
  description:
    "Speak freely. Nobody needs to know it's you. 誰にも知られずに。An anonymous P31 phosphor bulletin board — no accounts, no profiles, just unfiltered opinions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${shareTechMono.variable} ${dotGothic16.variable} ${courierPrime.variable} ${vt323.variable} ${silkscreen.variable} ${libreBaskerville.variable} ${playfairDisplay.variable} h-full antialiased`}
    >
      <body className="flex min-h-screen flex-col bg-crtblack text-phosphor selection:bg-phosphor selection:text-crtblack">
        <div className="crt-scanlines" aria-hidden="true" />
        <PreferencesProvider>
          <ToastProvider>{children}</ToastProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
