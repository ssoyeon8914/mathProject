"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { getLearnerGrade } from "@/lib/storage";
import { applyTheme } from "@/lib/theme";

/**
 * 화면을 옮길 때 아이의 학년(홈에서 마지막으로 고른 학년)에 맞는 색을 입힌다.
 * 홈(고르는 학년)과 문제 풀이(그 세트의 학년)는 화면이 직접 정한다.
 */
export function ThemeSync() {
  const pathname = usePathname();
  const { user, ready } = useAuth();
  useEffect(() => {
    if (!ready || !user || pathname === "/" || pathname.startsWith("/quiz")) return;
    applyTheme(getLearnerGrade());
  }, [pathname, ready, user]);
  return null;
}
