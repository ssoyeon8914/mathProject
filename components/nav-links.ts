/** 상단 메뉴(넓은 화면)와 하단 탭(휴대폰)이 같이 쓰는 주요 메뉴 */
export const NAV_LINKS = [
  { href: "/", label: "연습하기", short: "연습", icon: "practice" },
  { href: "/dashboard", label: "진도", short: "진도", icon: "progress" },
  { href: "/notes", label: "오답 노트", short: "오답", icon: "notes" },
  { href: "/history", label: "성적", short: "성적", icon: "history" },
  { href: "/closet", label: "옷장", short: "옷장", icon: "closet" },
] as const;

export type NavIcon = (typeof NAV_LINKS)[number]["icon"];
