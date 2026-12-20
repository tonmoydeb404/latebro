import type { TPageBridge } from "@workspace/tools/types/page-bridge";
import { createContext, useContext, type ReactNode } from "react";

const PageBridgeContext = createContext<TPageBridge | null>(null);

/** Wrap the app with the host's bridge (the extension popup does this). */
export function PageBridgeProvider({
  bridge,
  children,
}: {
  bridge: TPageBridge;
  children: ReactNode;
}) {
  return (
    <PageBridgeContext.Provider value={bridge}>
      {children}
    </PageBridgeContext.Provider>
  );
}

/** The bridge, or null where tools can't reach a tab (the website). */
export function usePageBridge(): TPageBridge | null {
  return useContext(PageBridgeContext);
}
