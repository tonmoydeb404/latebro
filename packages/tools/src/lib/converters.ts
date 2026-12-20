import { XMLBuilder, XMLParser, XMLValidator } from "fast-xml-parser";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { sortDeep } from "./data";

export const parseJson = (input: string) => JSON.parse(input);
export { parseYaml };

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
});

export const parseXmlToData = (input: string) => {
  assertValidXml(input);
  return xmlParser.parse(input);
};

export const assertValidXml = (input: string) => {
  const res = XMLValidator.validate(input);
  if (res !== true) {
    throw new Error(`${res.err.msg} (line ${res.err.line}, column ${res.err.col})`);
  }
};

export const toJsonText = (data: unknown, indent: number, sort: boolean) =>
  JSON.stringify(sort ? sortDeep(data) : data, null, indent);

export const toYamlText = (data: unknown, indent: number, sort: boolean) =>
  stringifyYaml(sort ? sortDeep(data) : data, { indent });

/** XML needs exactly one root element; wrap otherwise. */
export const toXmlText = (data: unknown, indent: number, pretty = true) => {
  let root: unknown = data;
  const isSingleRoot =
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    Object.keys(data as object).length === 1;
  if (!isSingleRoot) root = { root: data };
  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    format: pretty,
    indentBy: " ".repeat(indent),
    suppressEmptyNode: false,
  });
  return builder.build(root).trim();
};

/** Pretty-print or minify XML while keeping element order. */
export const reformatXml = (input: string, indent: number, pretty: boolean) => {
  assertValidXml(input);
  const opts = { ignoreAttributes: false, attributeNamePrefix: "@_", preserveOrder: true };
  const tree = new XMLParser(opts).parse(input);
  return new XMLBuilder({
    ...opts,
    format: pretty,
    indentBy: " ".repeat(indent),
  })
    .build(tree)
    .trim();
};
