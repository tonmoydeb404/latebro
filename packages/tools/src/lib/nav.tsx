import { createContext, useContext } from "react";
import { setPendingInput } from "./site";

type Nav = { openTool: (key: string, input?: string) => void };

/** Lets a tool open another tool inside the current shell (popup or website). */
export const NavContext = createContext<Nav>({ openTool: () => {} });

export const useToolNav = () => {
  const nav = useContext(NavContext);
  return {
    openTool: (key: string, input?: string) => {
      if (input !== undefined) setPendingInput(input);
      nav.openTool(key);
    },
  };
};
