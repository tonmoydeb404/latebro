import { Button } from "@workspace/ui/components/button";
import { openFullView } from "@workspace/tools/lib/site";
import { ExternalLink } from "lucide-react";

type Props = { toolKey: string; text: string };

/** Popup stand-in for tools that only work as a full page. */
export const FullViewLauncher = ({ toolKey, text }: Props) => (
  <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-8 text-center">
    <p className="text-sm text-muted-foreground">{text}</p>
    <Button onClick={() => openFullView(toolKey)}>
      <ExternalLink className="mr-2 h-4 w-4" />
      Open full view
    </Button>
  </div>
);
