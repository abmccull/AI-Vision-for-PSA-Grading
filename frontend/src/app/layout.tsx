import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Card grade estimator",
  description:
    "Upload a sports-card photo to get an unofficial PSA-style condition estimate based on centering, corners, edges, and surface.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
