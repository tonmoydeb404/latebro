import { Upload } from "lucide-react";
import { useRef, useState } from "react";

type Props = {
  accept: string;
  label: string;
  onFile: (file: File) => void;
};

/** Drag-and-drop or click-to-choose file area. Files never leave the browser. */
export const FileDrop = ({ accept, label, onFile }: Props) => {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => e.key === "Enter" && input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onFile(file);
      }}
      className={`flex h-full min-h-[260px] cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
        over ? "border-primary bg-accent" : "hover:bg-accent/50"
      }`}
    >
      <Upload className="h-8 w-8 text-muted-foreground" />
      <div className="font-medium">{label}</div>
      <div className="text-sm text-muted-foreground">
        Drop a file here, or click to choose. It stays on your device.
      </div>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
};
