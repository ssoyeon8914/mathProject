"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinksFor, type NavIcon } from "@/components/nav-links";
import { useSecondaryTheme } from "@/lib/use-secondary-theme";

/** 탭 아이콘 (24px, 선 굵기 2) */
function Icon({ name }: { name: NavIcon }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (name) {
    case "practice": // 지도
      return (
        <svg {...common}>
          <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
          <path d="M9 4v14M15 6v14" />
        </svg>
      );
    case "progress": // 막대그래프
      return (
        <svg {...common}>
          <path d="M4 20h16M7 16v-5M12 16V7M17 16v-8" />
        </svg>
      );
    case "notes": // 공책
      return (
        <svg {...common}>
          <path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6V3Z" />
          <path d="M6 3v18M10 8h5M10 12h5" />
        </svg>
      );
    case "closet": // 옷걸이
      return (
        <svg {...common}>
          <path d="M12 7a2 2 0 1 1 2-2" />
          <path d="M12 7v1.5L3.5 15a1.5 1.5 0 0 0 1 2.6h15a1.5 1.5 0 0 0 1-2.6L12 8.5" />
        </svg>
      );
    case "level": // 배지
      return (
        <svg {...common}>
          <circle cx="12" cy="9" r="6" />
          <path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" />
        </svg>
      );
    case "history": // 별
      return (
        <svg {...common}>
          <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
        </svg>
      );
  }
}

/**
 * 휴대폰 화면의 하단 탭 메뉴. 한 손 엄지로 누르기 쉽게 아래에 둔다.
 * 문제를 푸는 동안(/quiz)은 실수로 나가지 않게 숨긴다.
 */
export function BottomNav() {
  const pathname = usePathname();
  const secondary = useSecondaryTheme();
  if (pathname.startsWith("/quiz")) return null;

  return (
    <>
      {/* 고정 메뉴에 내용이 가리지 않도록 같은 높이만큼 자리를 둔다 */}
      <div className="h-20 sm:hidden" aria-hidden />
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
        aria-label="주요 메뉴"
      >
        <ul className="mx-auto flex max-w-lg justify-around px-2 pt-2 pb-2">
          {navLinksFor(secondary).map((link) => {
            const active = pathname === link.href;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-w-14 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active ? "text-brand-strong" : "text-ink/45 hover:text-ink/70"
                  }`}
                >
                  <Icon name={link.icon} />
                  {link.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
