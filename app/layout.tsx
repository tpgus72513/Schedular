import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "그만미루 — 지금 뭐부터 해야 할지 말해주는 AI 펫 투두 코치",
  description:
    "화면 속 귀여운 펫에게 '나 지금 2시간 있고 좀 피곤해' 한 줄에, AI가 딱 하나의 할 일을 추천해줍니다.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-cream">{children}</body>
    </html>
  );
}
