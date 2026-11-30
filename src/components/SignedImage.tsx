import type React from "react";
import { useEffect, useState } from "react";
import { signedUrl } from "@/lib/media";

export function SignedImage({
  reference,
  alt,
  className,
  fallback,
}: {
  reference: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    signedUrl(reference).then((u) => {
      if (active) { setUrl(u); setFailed(!u); }
    });
    return () => {
      active = false;
    };
  }, [reference]);

  if ((failed || !url) && fallback && failed) return <>{fallback}</>;
  if (!url) return <div className={`bg-muted ${className ?? ""}`} aria-hidden />;
  return <img src={url} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />;
}
