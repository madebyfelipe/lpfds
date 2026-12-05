import type { Metadata } from "next";
import Image from "next/image";
import { existsSync } from "node:fs";
import path from "node:path";
import { About } from "@/components/about/About";
import { getImageSize } from "@/lib/image-size";
import "@/components/about/about.css";

// TODO(copy): metadata provisória, alinhada à direção de arte da home.
export const metadata: Metadata = {
  title: "Sobre — Made by Felipe",
  description: "Felipe: design, direção de arte e processo criativo.",
  alternates: { canonical: "/sobre" },
  openGraph: { title: "Sobre — Made by Felipe", description: "Design e direção de arte por Felipe.", url: "/sobre" }
};

export default function AboutPage() {
  const logo = getImageSize("/logo-red.png");
  const hasModel = existsSync(path.join(process.cwd(), "public/models/felipe.glb"));
  const hasImage = existsSync(path.join(process.cwd(), "public/avatar/avatar-1.png"));
  return <About hasModel={hasModel} avatarImage={hasImage ? "/avatar/avatar-1.png" : null}
    brand={<Image src="/logo-red.png" alt="Made by Felipe" width={logo.width} height={logo.height}
      sizes="(max-width: 860px) 120px, 155px" priority />} />;
}
