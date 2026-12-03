import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { GarryChat } from "@/components/GarryAssistant";
import { CatBrand } from "@/components/CatBrand";

export default function GarryModal({ onClose }: { onClose: () => void }) {
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="flex h-[min(650px,85dvh)] w-[calc(100%-24px)] max-w-lg flex-col p-0"><DialogHeader className="border-b p-5"><DialogTitle className="flex items-center gap-3 font-display"><CatBrand compact/>GARRY AI</DialogTitle><DialogDescription>Your Kampala sidekick for answers and pictures.</DialogDescription></DialogHeader><GarryChat/></DialogContent></Dialog>;
}