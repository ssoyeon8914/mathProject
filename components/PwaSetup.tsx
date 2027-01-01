"use client";

import { useEffect } from "react";
import { initPwa } from "@/lib/pwa";

/** 앱이 뜰 때 PWA(설치 이벤트 받기·서비스 워커 등록)를 준비한다 */
export function PwaSetup() {
  useEffect(() => {
    initPwa();
  }, []);
  return null;
}
