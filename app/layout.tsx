import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { site } from "@/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.shortName}` },
  description: site.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="th"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          theme="light"
          position="top-right"
          richColors
          closeButton
          duration={5000}
          containerAriaLabel="การแจ้งเตือน"
          toastOptions={{
            closeButtonAriaLabel: "ปิดการแจ้งเตือน",
            style: { fontFamily: "var(--font-geist-sans), Arial, sans-serif" },
          }}
        />
      </body>
    </html>
  );
}
