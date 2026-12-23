import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { ToastProvider } from "@/components/toast";
import { SCRIPT_TEMA } from "@/lib/tema-script";
import "./globals.css";

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Central de Chamados",
    template: "%s · Central de Chamados",
  },
  description: "Chamados e ordens de serviço do provedor de internet",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: o script abaixo coloca a classe "dark" antes do React carregar.
    <html
      lang="pt-BR"
      className={`${hanken.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full font-sans">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
