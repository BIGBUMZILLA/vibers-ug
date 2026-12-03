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
      document.documentElement.dataset["season"] = next;
    };
    update();
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <SeasonContext.Provider value={season}>
      {children}
      {season === "christmas" && (
        <div className="seasonal-decor" aria-hidden="true">
          <div className="christmas-lights" />
          <div className="christmas-side-lights christmas-side-lights-left" />
          <div className="christmas-side-lights christmas-side-lights-right" />
          <div className="christmas-corner christmas-corner-left">✦</div>
          <div className="christmas-corner christmas-corner-right">✦</div>
          <div className="christmas-wreath" />
          <div className="christmas-tree">
            <span className="christmas-tree-star">✦</span>
            <span className="christmas-tree-layer christmas-tree-layer-one" />
            <span className="christmas-tree-layer christmas-tree-layer-two" />
            <span className="christmas-tree-layer christmas-tree-layer-three" />
            <span className="christmas-tree-trunk" />
          </div>
          <div className="christmas-presents">
            <span className="christmas-present christmas-present-one" />
            <span className="christmas-present christmas-present-two" />
          </div>
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} className={`christmas-star christmas-star-${index}`}>✦</span>
          ))}
          <div className="seasonal-snow">
            {Array.from({ length: 60 }, (_, index) => (
              <span key={index} className={`snowflake snowflake-${index % 10}`} />
            ))}
          </div>
        </div>
      )}
    </SeasonContext.Provider>
  );
}
