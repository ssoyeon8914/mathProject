import type { Metadata } from "next";
import { AdminClient } from "@/components/AdminClient";

export const metadata: Metadata = { title: "계정 관리" };

export default function AdminPage() {
  return <AdminClient />;
}
