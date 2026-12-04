"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type ModelGroupsResponse } from "@/lib/api";

/**
 * Loads available LLM groups from `/models` and keeps `selectedModel` synced to localStorage.
 */
export function useModels() {
  const [modelGroups, setModelGroups] = useState<ModelGroupsResponse | null>(null);
  const [model, setModelState] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    api
      .getModels()
      .then((data) => {
        if (cancelled) return;
        setModelGroups(data);
        const saved =
          typeof window !== "undefined" ? localStorage.getItem("selectedModel") : null;
        setModelState(saved || data.default);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const setModel = useCallback((nextModel: string) => {
    setModelState(nextModel);
    if (typeof window !== "undefined") {
      localStorage.setItem("selectedModel", nextModel);
    }
  }, []);

  return { modelGroups, model, setModel };
}
