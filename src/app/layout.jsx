import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Login from "./Auth/login";
import Providers from "@/Components/providers";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import GlobalLoader from "@/Components/GlobalLoader";
import OfflineModal from "@/Components/OfflineModal";
import DomTranslator from "@/Components/i18n/DomTranslator";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "Navio Admin",
    template: "%s | Navio Admin",
  },
  description: "Admin dashboard for Navio.",
  icons: {
    icon: [
      { url: "/favicon.png" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
  other: {
    google: "notranslate",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" translate="no" className="notranslate">
      <head>
        <meta name="google" content="notranslate" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <DomTranslator />
          <GlobalLoader />
          <OfflineModal />
          {children}
          <ToastContainer position="top-right" autoClose={3000} />
        </Providers>
      </body>
    </html>
  );
}
