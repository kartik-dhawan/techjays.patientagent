import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ApolloWrapper } from "@/lib/apollo-provider";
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
  title: "Patient Onboarding Agent",
  description: "Voice-first hospital onboarding assistant",
};

// The root layout wraps the entire app — sets up fonts, metadata, and the Apollo GraphQL provider
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className={`${geistMono.className} min-h-full flex flex-col`}>
        <ApolloWrapper>{children}</ApolloWrapper>
      </body>
    </html>
  );
}
