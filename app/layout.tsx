import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "アルコール分解時間計算ツール",
  description: "飲酒量からアルコール分解時間・血中アルコール濃度・運転可能時間を計算します",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
