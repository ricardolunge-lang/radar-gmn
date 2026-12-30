import type { ReactNode } from "react";
export const metadata = { title: "Robô de prospecção", manifest: "/robo.webmanifest", appleWebApp: { capable: true, title: "Robô" }, icons: { apple: "/icone128.png" } };
export default function Layout({ children }: { children: ReactNode }) { return children; }
