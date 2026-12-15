"use client";

import { useEffect } from "react";
import { useUiStore } from "@/shared/store/ui-store";

export function useKeyboardShortcuts() {
  const closeAllDrawers = useUiStore((s) => s.closeAllDrawers);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        if (e.key === "Escape") {
          closeAllDrawers();
          target.blur();
        }
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        closeAllDrawers();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeAllDrawers]);
}
