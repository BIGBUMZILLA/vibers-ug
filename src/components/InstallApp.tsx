import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Download, ExternalLink, LoaderCircle, Share, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CatBrand } from "@/components/CatBrand";
import { installPlatform, isStandalone, type InstallPlatform } from "@/lib/install";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallContext = createContext({ installed: false, open: () => {} });

export function InstallAppProvider({ children }: { children: ReactNode }) {
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>("desktop");
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);
  const prompt = useRef<InstallPrompt | null>(null);

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    const update = () => setInstalled(isStandalone(mode.matches, (navigator as Navigator & { standalone?: boolean }).standalone));
    update();
    setPlatform(installPlatform(navigator.userAgent, navigator.maxTouchPoints));
    setPreview(window.location.hostname === "localhost" || window.location.hostname.startsWith("id-preview") || window.self !== window.top);
    const capture = (event: Event) => {
      event.preventDefault();
      prompt.current = event as InstallPrompt;
      setAvailable(true);
    };
    const installedNow = () => {
      prompt.current = null;
      setAvailable(false);
      setInstalled(true);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installedNow);
    mode.addEventListener("change", update);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installedNow);
      mode.removeEventListener("change", update);
    };
  }, []);

  async function install() {
    const pending = prompt.current;
    if (!pending) return;
    setBusy(true);
    setNotice("");
    try {
      await pending.prompt();
      const choice = await pending.userChoice;
      if (choice.outcome === "accepted") setOpen(false);
      else setNotice("Installation cancelled. You can still add VIBERS from your browser menu.");
    } catch {
      setNotice("Your browser couldn't install VIBERS. Use the steps below instead.");
    } finally {
      prompt.current = null;
      setAvailable(false);
      setBusy(false);
    }
  }

  return <InstallContext.Provider value={{ installed, open: () => { setNotice(""); setOpen(true); } }}>
    {children}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100%-32px)] max-w-sm rounded-lg border-primary/30 bg-card">
        <DialogHeader>
          <div className="mb-2 flex justify-center"><CatBrand compact /></div>
          <DialogTitle className="font-display">Download VIBERS</DialogTitle>
          <DialogDescription>VIBERS UG 256 · Your people. Your city.</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">Add VIBERS to your home screen and open it from the Garry cat icon. Open the published app online first to save it for offline use. Previously loaded chats can be read without internet; sending, receiving, photos and GARRY AI need a connection.</p>
        {preview ? <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Install from the live website, not this preview. New changes appear there after publishing.</p>
          <Button asChild className="w-full"><a href="https://vibers-ug-256.lovable.app" target="_blank" rel="noopener noreferrer"><ExternalLink />Open VIBERS website</a></Button>
        </div> : <>
          {available && <Button disabled={busy} onClick={() => void install()} className="h-11 w-full">{busy ? <LoaderCircle className="animate-spin" /> : <Download />}Install VIBERS</Button>}
          {platform === "ios" ? <ol className="space-y-3 text-sm">
            <li className="flex gap-3"><span className="font-bold text-primary">1.</span>Open this website in Safari.</li>
            <li className="flex gap-3"><span className="font-bold text-primary">2.</span><span>Tap <Share className="inline h-4 w-4 text-primary" /> Share, then Add to Home Screen.</span></li>
            <li className="flex gap-3"><span className="font-bold text-primary">3.</span>Keep Open as Web App enabled if shown, then tap Add.</li>
          </ol> : <ol className="space-y-3 text-sm">
            <li className="flex gap-3"><span className="font-bold text-primary">1.</span>{platform === "android" ? "Open this website in Chrome on your phone." : "Open this website in Chrome or Edge."}</li>
            <li className="flex gap-3"><span className="font-bold text-primary">2.</span>{platform === "android" ? "Open the ⋮ menu and choose Install app or Add to Home screen." : "Choose Install VIBERS from the address bar or browser menu, if available."}</li>
            <li className="flex gap-3"><span className="font-bold text-primary">3.</span><span>Confirm, then launch VIBERS from the cat icon.</span></li>
          </ol>}
        </>}
        {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
        <p className="flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground"><Smartphone className="h-4 w-4 shrink-0 text-primary" />No separate APK or App Store download.</p>
      </DialogContent>
    </Dialog>
  </InstallContext.Provider>;
}

export function InstallAppButton({ className = "" }: { className?: string }) {
  const { installed, open } = useContext(InstallContext);
  if (installed) return null;
  return <Button variant="outline" className={`border-primary/40 bg-card text-foreground ${className}`} onClick={open}><Download className="text-primary" />Download VIBERS</Button>;
}