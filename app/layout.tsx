import type { Metadata, Viewport } from "next";
import { Jua, Noto_Sans_KR } from "next/font/google";
import { AppHeader } from "@/components/AppHeader";
import { AuthProvider } from "@/components/AuthProvider";
import { BottomNav } from "@/components/BottomNav";
import { ThemeSync } from "@/components/ThemeSync";
import { PwaSetup } from "@/components/PwaSetup";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import "./globals.css";

// 한글 글꼴. 한글 글자는 구글 폰트가 여러 조각(unicode-range)으로 나눠 필요한 것만 받으므로
// 미리 받기(preload)는 latin 조각만 한다.
const body = Noto_Sans_KR({
  variable: "--font-body",
  subsets: ["latin"],
});

// 제목·숫자용 둥근 글꼴
const display = Jua({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  // 각 페이지는 제목만 정하고 뒤에 " | 수학탐험"이 붙는다 (홈은 기본 제목)
  title: {
    default: "수학탐험 | 초등·중등·고등 수학 문제 풀이",
    template: "%s | 수학탐험",
  },
  description: "초등학생부터 고등학생까지 학년·유형별로 수학 문제를 풀고 바로 채점받는 연습 앱",
  // 아이폰·아이패드 홈 화면에 설치했을 때의 이름·아이콘 (안드로이드는 app/manifest.ts)
  appleWebApp: { capable: true, title: "수학탐험", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#d9480f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // data-theme은 아래 스크립트가 그리기 전에 붙이므로 서버 HTML과 다를 수 있다
    <html lang="ko" className={`${body.variable} ${display.variable} min-h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col antialiased">
        <AuthProvider>
          <AppHeader />
          <main className="flex-1">{children}</main>
          <footer className="hidden border-t border-ink/5 py-4 text-center text-xs text-ink/45 sm:block">
            수학탐험 · 초등부터 고등 수학까지
          </footer>
          <BottomNav />
          <ThemeSync />
          <PwaSetup />
        </AuthProvider>
      </body>
    </html>
  );
}
