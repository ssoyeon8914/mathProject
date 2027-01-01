import { ProfileClient } from "@/components/ProfileClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "프로필" };

export default function ProfilePage() {
  return <ProfileClient />;
}
