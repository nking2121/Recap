import { useEffect } from "react";

/** Opens the item a link asked for, such as `?shift=123`, once the page's items have loaded */
export function useOpenFromLink<T extends { id: string }>(param: string, items: T[] | undefined, open: (item: T) => void) {
  useEffect(() => {
    if (!items) return;
    const id = new URLSearchParams(window.location.search).get(param);
    if (!id) return;
    // Taken off the address so it doesn't open again after it is closed
    window.history.replaceState(window.history.state, "", window.location.pathname);
    const item = items.find(candidate => candidate.id === id);
    if (item) open(item);
  }, [items]);
}
