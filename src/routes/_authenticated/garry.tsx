import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { GarryChat } from "@/components/GarryAssistant";

export const Route = createFileRoute("/_authenticated/garry")({
  head: () => ({
    meta: [
      { title: "GARRY AI — VIBERS UG 256 assistant" },
      { name: "description", content: "Chat with GARRY, the VIBERS UG 256 cat assistant, and create original pictures." },
      { property: "og:title", content: "GARRY AI — VIBERS UG 256 assistant" },
      { property: "og:description", content: "Chat with GARRY, plan your next move, and generate original pictures." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AppShell pane="detail">
      <div className="flex h-full min-h-0 flex-col">
        <div className="border-b p-4 font-display font-bold">GARRY AI</div>
        <GarryChat />
      </div>
    </AppShell>
  ),
});
