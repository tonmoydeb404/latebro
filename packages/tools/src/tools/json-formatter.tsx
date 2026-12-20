import { FormatterShell, TFormatterConfig } from "@workspace/tools/components/formatter-shell";
import {
  parseJson,
  toXmlText,
  toYamlText,
} from "@workspace/tools/lib/converters";
import { sortDeep } from "@workspace/tools/lib/data";
import { TToolProps } from "@workspace/tools/types/tool";

/** Turn a JSON.parse error into "line X, column Y" for both V8 and Firefox. */
const describeError = (input: string, err: unknown): string => {
  const message = err instanceof Error ? err.message : String(err);
  if (/line \d+ column \d+/.test(message)) return message;
  const pos = message.match(/position (\d+)/);
  if (pos) {
    const before = input.slice(0, Number(pos[1])).split("\n");
    return `${message} (line ${before.length}, column ${
      before[before.length - 1].length + 1
    })`;
  }
  return message;
};

const prep = (input: string, sort: boolean) => {
  const data = parseJson(input);
  return sort ? sortDeep(data) : data;
};

const config: TFormatterConfig = {
  toolKey: "json-formatter",
  placeholder: "Paste JSON here...",
  fileName: "formatted.json",
  mime: "application/json",
  supportsSort: true,
  describeError,
  actions: [
    {
      id: "format",
      label: "Format",
      run: (i, o) => JSON.stringify(prep(i, o.sortKeys), null, o.indent),
    },
    {
      id: "minify",
      label: "Minify",
      run: (i, o) => JSON.stringify(prep(i, o.sortKeys)),
    },
    {
      id: "to-yaml",
      label: "To YAML",
      run: (i, o) => toYamlText(prep(i, o.sortKeys), 2, false),
    },
    {
      id: "to-xml",
      label: "To XML",
      run: (i, o) => toXmlText(prep(i, o.sortKeys), 2),
    },
  ],
};

export const JSONFormatter = (props: TToolProps) => (
  <FormatterShell config={config} {...props} />
);
