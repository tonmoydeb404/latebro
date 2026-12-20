import { FormatterShell, TFormatterConfig } from "@workspace/tools/components/formatter-shell";
import { parseYaml, toJsonText, toXmlText, toYamlText } from "@workspace/tools/lib/converters";
import { TToolProps } from "@workspace/tools/types/tool";

const config: TFormatterConfig = {
  toolKey: "yaml-formatter",
  placeholder: "Paste YAML here...",
  fileName: "formatted.yaml",
  mime: "text/yaml",
  supportsSort: true,
  actions: [
    {
      id: "format",
      label: "Format",
      run: (i, o) => toYamlText(parseYaml(i), o.indent, o.sortKeys),
    },
    {
      id: "to-json",
      label: "To JSON",
      run: (i, o) => toJsonText(parseYaml(i), 2, o.sortKeys),
    },
    {
      id: "to-xml",
      label: "To XML",
      run: (i) => toXmlText(parseYaml(i), 2),
    },
  ],
};

export const YAMLFormatter = (props: TToolProps) => (
  <FormatterShell config={config} {...props} />
);
