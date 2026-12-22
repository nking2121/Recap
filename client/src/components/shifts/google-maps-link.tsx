import { ExternalLink } from "lucide-react";

/** Opens an address in Google Maps in a new tab. Shows nothing until there is an address. */
export function GoogleMapsLink({ address, children }: { address?: string | null; children: React.ReactNode }) {
  if (!address?.trim()) return null;
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-sm text-navy-800 hover:underline"
    >
      {children}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
    </a>
  );
}
