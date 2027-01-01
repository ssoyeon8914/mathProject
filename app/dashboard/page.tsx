import { DashboardClient } from "@/components/DashboardClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "진도" };

export default function DashboardPage() {
  return <DashboardClient />;
}
