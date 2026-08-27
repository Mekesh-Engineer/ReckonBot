import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/app/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ReckonBot V2X | Autonomous Robotics & Command Center",
  description:
    "Next-generation edge robotics command center featuring dual-node ESP32 kinematics, YOLOv8 vision intelligence, and GPS geofencing.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Round"
        />
      </head>
      <body className="antialiased bg-[var(--sys-bg-primary)] text-[var(--sys-text-primary)] min-h-screen transition-colors duration-300">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
