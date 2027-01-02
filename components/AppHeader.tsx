"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

import { navLinksFor } from "@/components/nav-links";
import { useSecondaryTheme } from "@/lib/use-secondary-theme";

export function AppHeader() {
  const pathname = usePathname();
  const { user, ready } = useAuth();
  const secondary = useSecondaryTheme();

  return (
    <header className="border-b border-ink/10 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 lg:max-w-5xl">
        <Link href="/" className="group flex min-w-0 items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white shadow-sm transition group-hover:scale-105">
            수
          </span>
          <div className="min-w-0 leading-tight">
            <p className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-ink">
              수학탐험
            </p>
            <p className="truncate text-xs text-ink/70">초등부터 고등까지 수학 연습</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <nav className="hidden gap-1 sm:flex" aria-label="주요 메뉴">
            {navLinksFor(secondary).map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-brand text-white"
                      : "text-ink/70 hover:bg-brand-soft"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/profile"
            className={`flex max-w-[8.5rem] items-center gap-2 rounded-full px-2.5 py-1.5 text-sm font-bold transition ${
              pathname === "/profile"
                ? "bg-brand text-white"
                : "bg-brand-soft text-ink hover:bg-brand-line"
            }`}
            aria-label="내 프로필"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                pathname === "/profile"
                  ? "bg-white/20 text-white"
                  : "bg-brand text-white"
              }`}
            >
              {ready && user ? user.displayName.slice(0, 1) : "?"}
            </span>
            <span className="truncate">
              {ready && user ? user.displayName : "…"}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
