import { useEffect, useState } from "react";

/** Shows a stored picture; the address it needs for that only lives as long as it is on screen. */
export function PhotoImage({ image, alt }: { image: Blob; alt: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(image);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [image]);
  return <img className="photos__image" src={url} alt={alt} decoding="async" />;
}
