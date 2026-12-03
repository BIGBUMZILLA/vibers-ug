import regularMascot from "@/assets/garry-regular.webp.asset.json";
import christmasMascot from "@/assets/garry-christmas.webp.asset.json";
import { useSeason } from "@/components/SeasonalDecor";

export function CatBrand({ compact = false }: { compact?: boolean }) {
  const christmas = useSeason() === "christmas";
  return (
    <div
      className={`cat-badge flex shrink-0 items-center justify-center rounded-full bg-background cat-glow ${
        compact ? "h-11 w-11" : "h-40 w-40 sm:h-44 sm:w-44"
      }`}
    >
      <img
        src={christmas ? christmasMascot.url : regularMascot.url}
        alt={christmas ? "Garry wearing a Santa hat and white beard" : "Garry, the VIBERS UG 256 cat"}
        width={384}
        height={384}
        className={`cat-wiggle object-contain ${compact ? "h-9 w-9" : "h-32 w-32 sm:h-36 sm:w-36"}`}
      />
    </div>
  );
}