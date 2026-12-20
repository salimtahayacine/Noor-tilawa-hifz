import type { Metadata } from "next";
import { CircleSettings } from "@/components/circle-settings";

export const metadata: Metadata = { title: "Le cercle et les réglages" };

export default function CirclePage() {
  return <CircleSettings />;
}
