import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ethoshabitats | Premium Architectural Portfolio",
  description: "An immersive digital exhibition displaying luxury minimal, brutalist architectural structures and spatial design.",
  keywords: ["Architecture Portfolio", "ethoshabitats", "Luxury Minimal Design", "Brutalist Pavilion", "Immersive Portfolio"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col text-black">
        <div className="website-background fixed inset-0 -z-10" aria-hidden />
        {children}
      </body>
    </html>
  );
}
