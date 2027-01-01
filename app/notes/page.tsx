import { NotesClient } from "@/components/NotesClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "오답 노트" };

export default function NotesPage() {
  return <NotesClient />;
}
