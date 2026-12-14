import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BrickGallery — 私人乐高数字画廊 & 3D 展厅",
  description: "明亮纯净画廊风的个人乐高收藏展示与 3D 数模展厅",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
