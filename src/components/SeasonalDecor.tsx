import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { seasonForDate, type Season } from "@/lib/season";

const SeasonContext = createContext<Season>("everyday");
export const useSeason = () => useContext(SeasonContext);

export function SeasonalProvider({ children }: { children: ReactNode }) {
  const [season, setSeason] = useState<Season>("everyday");
  useEffect(() => {
    const update = () => {
      const next = seasonForDate(new Date());
      setSeason(next);
      document.documentElement.dataset['season'] = next;
    };
    update();
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, []);
  return <SeasonContext.Provider value={season}>{children}{season === "christmas" && <div className="seasonal-decor" aria-hidden="true"><div className="christmas-lights"/><div className="christmas-corner christmas-corner-left">✦</div><div className="christmas-corner christmas-corner-right">✦</div><div className="seasonal-snow">{Array.from({ length: 20 }, (_, i) => <span key={i} className={`snowflake snowflake-${i % 10}`} />)}</div></div>}</SeasonContext.Provider>;
}