import { ITEMS } from "@/lib/growth";
import { josa } from "@/lib/problems/utils";

type Mood = "happy" | "cheer" | "oops";

type Props = {
  /** 지름(px) */
  size?: number;
  mood?: Mood;
  /** 입힌 아이템 id */
  equipped?: string | null;
  className?: string;
};

/**
 * 수학 친구 "콩이". 그림 파일 없이 CSS로만 그린 자체 캐릭터다.
 * 크기에 비례해 눈·볼·입을 그리고, 입힌 아이템은 머리 위에 이모지로 올린다.
 */
export function Kongi({ size = 64, mood = "happy", equipped = null, className = "" }: Props) {
  const item = ITEMS.find((i) => i.id === equipped);
  const u = size / 100; // 100 기준 비율
  return (
    <span
      className={`relative inline-block shrink-0 ${className}`}
      style={{ width: size, height: size * 0.92 }}
      role="img"
      aria-label={item ? `${josa(item.name, "을/를")} 쓴 콩이` : "콩이"}
    >
      <span
        className="absolute inset-0 rounded-[50%_50%_46%_46%] bg-[radial-gradient(circle_at_35%_30%,#a8f0c8,#56d39a_70%)] shadow-[inset_-6px_-8px_0_rgba(0,0,0,0.06)]"
        aria-hidden
      />
      {!item && (
        <span
          className="absolute rounded-[50%_0_50%_0] bg-[#3cb87d]"
          style={{ left: 44 * u, top: -14 * u, width: 12 * u, height: 18 * u, transform: "rotate(-20deg)" }}
          aria-hidden
        />
      )}
      {[28, 60].map((x) => (
        <span
          key={x}
          className="absolute rounded-full bg-[#2d2438]"
          style={{ left: x * u, top: (mood === "oops" ? 40 : 36) * u, width: 11 * u, height: (mood === "cheer" ? 6 : 14) * u }}
          aria-hidden
        />
      ))}
      {[16, 72].map((x) => (
        <span
          key={x}
          className="absolute rounded-full bg-[#ff9fc3] opacity-80"
          style={{ left: x * u, top: 54 * u, width: 12 * u, height: 7 * u }}
          aria-hidden
        />
      ))}
      <span
        className="absolute border-[#2d2438]"
        style={{
          left: 40 * u,
          top: (mood === "oops" ? 62 : 56) * u,
          width: 20 * u,
          height: 9 * u,
          borderWidth: 0,
          ...(mood === "oops"
            ? { borderTopWidth: Math.max(2, 3 * u), borderRadius: `${20 * u}px ${20 * u}px 0 0` }
            : { borderBottomWidth: Math.max(2, 3 * u), borderRadius: `0 0 ${20 * u}px ${20 * u}px` }),
        }}
        aria-hidden
      />
      {item && (
        <span className="absolute left-1/2 -translate-x-1/2 leading-none" style={{ top: -26 * u, fontSize: 30 * u }} aria-hidden>
          {item.emoji}
        </span>
      )}
    </span>
  );
}
