import type { MetadataRoute } from "next";

// 정적 배포에서도 빌드할 때 한 번 만들어 out/manifest.webmanifest로 나간다
export const dynamic = "force-static";

/** 홈 화면에 설치하는 웹앱 정보 (PWA) */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "수학탐험 — 초등·중등·고등 수학 연습",
    short_name: "수학탐험",
    description: "학년·유형별로 수학 문제를 풀고 바로 채점받는 연습 앱",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#eef8ff",
    theme_color: "#d9480f",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
