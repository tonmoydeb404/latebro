import { FormatterShell, TFormatterConfig } from "@workspace/tools/components/formatter-shell";
import { parseXmlToData, toJsonText } from "@workspace/tools/lib/converters";
import { formatXml } from "@workspace/tools/lib/xml-format";
import { TToolProps } from "@workspace/tools/types/tool";

const config: TFormatterConfig = {
  toolKey: "xml-formatter",
  placeholder: "Paste XML here...",
  fileName: "formatted.xml",
  mime: "application/xml",
  actions: [
    {
      id: "format",
      label: "Format",
      run: (i, o) => formatXml(i, " ".repeat(o.indent)),
    },
    { id: "minify", label: "Minify", run: (i) => formatXml(i, "") },
    {
      id: "to-json",
      label: "To JSON",
      run: (i) => toJsonText(parseXmlToData(i), 2, false),
    },
  ],
};

export const XMLFormatter = (props: TToolProps) => (
  <FormatterShell config={config} {...props} />
);
