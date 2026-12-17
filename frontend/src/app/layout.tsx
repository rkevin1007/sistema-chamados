import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { ToastProvider } from "@/components/toast";
import { SCRIPT_TEMA } from "@/lib/tema-script";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono-geist",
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
      className={`${inter.variable} ${geistMono.variable} h-full`}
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
