import { HistoryClient } from "@/components/HistoryClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "성적" };

export default function HistoryPage() {
  return <HistoryClient />;
}
