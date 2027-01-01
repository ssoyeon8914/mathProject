import { ClosetClient } from "@/components/ClosetClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "옷장·레벨" };

export default function ClosetPage() {
  return <ClosetClient />;
}
