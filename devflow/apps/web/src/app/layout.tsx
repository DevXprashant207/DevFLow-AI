import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DevFlow AI — From requirements to reviewable code",
    template: "%s · DevFlow AI",
  },
  description:
    "AI-powered SDLC automation for startup engineering teams. Turn product requirements into approved plans, isolated implementations, tested code and reviewable pull requests.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
