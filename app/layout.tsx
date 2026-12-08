import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Tv } from "@/components/site/Tv";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Neue Haas Grotesk Display (licenciada, TTFs em public/fonts). Só os pesos
// que o site usa: o next/font pré-carrega e calcula o fallback métrico.
const neueHaas = localFont({
  src: [
    { path: "../public/fonts/NeueHaasDisplayRoman.ttf", weight: "400", style: "normal" },
    { path: "../public/fonts/NeueHaasDisplayMedium.ttf", weight: "500", style: "normal" },
    { path: "../public/fonts/NeueHaasDisplayBold.ttf", weight: "700", style: "normal" }
  ],
  variable: "--font-neue",
  display: "swap"
});

// TODO(copy): título e descrição neutros até o Felipe aprovar a copy do site novo.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Made by Felipe — Design e direção de arte",
  description: "Made by Felipe: design e direção de arte. Portfólio, sobre e contato.",
  applicationName: "Made by Felipe",
  icons: {
    icon: "/logo-no-text-white.png",
    apple: "/logo-no-text-white.png"
  },
  openGraph: {
    title: "Made by Felipe — Design e direção de arte",
    description: "Made by Felipe: design e direção de arte.",
    url: "/",
    siteName: "Made by Felipe",
    locale: "pt_BR",
    type: "website"
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f6" },
    { media: "(prefers-color-scheme: dark)", color: "#151515" }
  ]
};

// Tema aplicado antes da pintura (sem piscar no claro). Escolha salva vence;
// sem escolha, segue o sistema. Também lê a transição deixada pela página
// anterior ("tv" liga a TV, "return" sai do preto, "fade" com reduced-motion;
// ver components/home/motion.ts e components/site/Tv.tsx) e a consome.
const temaAntesDaPintura = `try{var t=localStorage.getItem("mbf-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}try{var e=sessionStorage.getItem("mbf-enter");if(e==="tv"||e==="return"||e==="fade"){document.documentElement.dataset.enter=e}sessionStorage.removeItem("mbf-enter")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={neueHaas.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaAntesDaPintura }} />
      </head>
      <body>
        {children}
        <Tv />
      </body>
    </html>
  );
}
