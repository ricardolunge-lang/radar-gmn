import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "Análise Braza", description: "Análise de perfil no Google, site e busca por IA", robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
