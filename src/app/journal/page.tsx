import type { Metadata } from "next";
import { Journal } from "@/components/journal";

export const metadata: Metadata = { title: "Journal des sessions" };

export default function JournalPage() {
  return <Journal />;
}
