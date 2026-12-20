import type TurndownService from "turndown";
// The plugin ships no types.
// @ts-expect-error TS7016
import { gfm as untypedGfm } from "turndown-plugin-gfm";

export const gfm = untypedGfm as TurndownService.Plugin;
