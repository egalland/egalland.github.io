import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Green Room • Le jeu des 10 réponses",
  description: "Un thème, dix réponses à trouver avant tes amis. Rejoins le plateau de Green Room pour une course aux mots entre aliens.",
  icons: { icon: "/favicon.svg" }
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>
}
