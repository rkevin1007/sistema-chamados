import { AppShell } from "@/components/app-shell";

// Layout de todas as telas internas (cliente, técnico, admin e detalhe do chamado).
export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
