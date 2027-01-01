import { QuizClient } from "@/components/QuizClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "문제 풀이" };

export default function QuizPage() {
  return <QuizClient />;
}
