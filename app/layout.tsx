import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Green Room • Le jeu des 10 réponses",
  description: "Un thème, dix réponses à trouver. Joue en solo, rejoins un salon libre ou invite tes amis sur le plateau de Green Room.",
  icons: { icon: "/favicon.svg" }
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>
}
