import { LucideProps } from "lucide-react";

export type TToolIcon = React.ForwardRefExoticComponent<
  Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
>;

/** "popup" = compact extension popup, "page" = full website page. */
export type TToolMode = "popup" | "page";

export type TToolProps = {
  mode?: TToolMode;
};

export type TTool = {
  key: string;
  name: string;
  description: string;
  category: string;
  icon: TToolIcon;
  color: string;
  /** Too big for the popup: the popup only offers "Open full view". */
  fullViewOnly?: boolean;
  /**
   * "pure" (default): input -> output, runs anywhere.
   * "page": inspects or captures the active browser tab. Needs the extension
   * (see `PageBridge`); the website shows an install prompt instead.
   */
  runtime?: "pure" | "page";
  /** Extension permissions the tool needs (documentation + store review). */
  permissions?: string[];
  /** Browsers the tool works in. Default: both. */
  browsers?: ("chrome" | "firefox")[];
};
