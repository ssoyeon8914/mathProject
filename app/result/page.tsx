import { ResultClient } from "@/components/ResultClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "결과" };

export default function ResultPage() {
  return <ResultClient />;
}
