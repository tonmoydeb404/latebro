import {
  FieldPicker,
  SchemaEditor,
  selectClass,
} from "@workspace/tools/components/fake-data-fields";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  CARD_ISSUERS,
  COUNTRIES,
  DEFAULT_OPTIONS,
  MAX_COUNT,
  RESERVED_COUNTRIES,
  RESERVED_KINDS,
  TCardIssuer,
  TColumn,
  TFieldKey,
  TOptions,
  TPhoneFormat,
  TPhoneKind,
  TPhoneMode,
  TRow,
  columnsFromFields,
  generateRows,
  uniqueColumns,
} from "@workspace/tools/lib/fake-data";
import {
  OUTPUT_FORMATS,
  TOutputFormat,
  TSqlDialect,
  formatRows,
} from "@workspace/tools/lib/fake-data-export";
import {
  BUILTIN_SCHEMAS,
  TSchema,
  loadSavedSchemas,
  saveSchemas,
} from "@workspace/tools/lib/fake-data-schemas";
import { openFullView } from "@workspace/tools/lib/site";
import { TToolProps } from "@workspace/tools/types/tool";
import type { CountryCode } from "libphonenumber-js";
import {
  Check,
  Copy,
  Dices,
  Download,
  ExternalLink,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type TSource = "fields" | "schema";
const PREVIEW_ROWS = 100;

export const FakeDataGenerator = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";

  // What to generate
  const [source, setSource] = useState<TSource>("fields");
  const [fields, setFields] = useState<TFieldKey[]>(["name", "email", "phone"]);
  const [schemaCols, setSchemaCols] = useState<TColumn[]>(
    BUILTIN_SCHEMAS[0].columns
  );
  const [saved, setSaved] = useState<TSchema[]>(() => loadSavedSchemas());
  const [schemaName, setSchemaName] = useState("");
  const [presetName, setPresetName] = useState(BUILTIN_SCHEMAS[0].name);

  // Options
  const [country, setCountry] = useState<CountryCode>("US");
  const [count, setCount] = useState(isPage ? 20 : 5);
  const [seedText, setSeedText] = useState("");
  const [phoneFormat, setPhoneFormat] = useState<TPhoneFormat>("INTERNATIONAL");
  const [phoneMode, setPhoneMode] = useState<TPhoneMode>("valid");
  const [phoneKind, setPhoneKind] = useState<TPhoneKind>("mobile");
  const [cardIssuer, setCardIssuer] = useState<TCardIssuer>("any");
  const [dateFrom, setDateFrom] = useState(DEFAULT_OPTIONS.dateFrom);
  const [dateTo, setDateTo] = useState(DEFAULT_OPTIONS.dateTo);

  // Output
  const [format, setFormat] = useState<TOutputFormat>("text");
  const [table, setTable] = useState("fake_data");
  const [dialect, setDialect] = useState<TSqlDialect>("ansi");
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState(false);

  const columns = useMemo<TColumn[]>(
    () => (source === "fields" ? columnsFromFields(fields) : schemaCols),
    [source, fields, schemaCols]
  );
  const types = new Set(columns.map((c) => c.type));
  const hasPhone = types.has("phone");

  const reservedAvailable = RESERVED_COUNTRIES.includes(country);
  const effectiveMode: TPhoneMode = reservedAvailable ? phoneMode : "valid";
  const reservedKinds = RESERVED_KINDS[country] ?? [];
  const kindFallsBack =
    effectiveMode === "reserved" &&
    phoneKind !== "any" &&
    !reservedKinds.includes(phoneKind);

  const seed = useMemo(() => {
    const t = seedText.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isInteger(n) && n >= 0 ? n : null;
  }, [seedText]);
  const seedInvalid = seedText.trim() !== "" && seed === null;
  const safeCount = Math.min(Math.max(Math.floor(count) || 1, 1), MAX_COUNT);

  // Generation (async: locales and the phone library load on demand)
  const [rows, setRows] = useState<TRow[]>([]);
  const [outCols, setOutCols] = useState<TColumn[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const run = useRef(0);

  useEffect(() => {
    const id = ++run.current;
    if (!columns.length) {
      setRows([]);
      setError("");
      return;
    }
    setLoading(true);
    const opts: TOptions = {
      country,
      count: safeCount,
      seed: seedInvalid ? null : seed,
      phoneFormat,
      phoneMode: effectiveMode,
      phoneKind,
      cardIssuer,
      dateFrom,
      dateTo,
    };
    const t = setTimeout(() => {
      generateRows(columns, opts)
        .then((r) => {
          if (id !== run.current) return;
          setRows(r);
          setOutCols(uniqueColumns(columns));
          setError("");
        })
        .catch((e: unknown) => {
          if (id !== run.current) return;
          setRows([]);
          setError(e instanceof Error ? e.message : "Could not generate data.");
        })
        .finally(() => id === run.current && setLoading(false));
    }, 150);
    return () => clearTimeout(t);
  }, [
    columns,
    country,
    safeCount,
    seed,
    seedInvalid,
    phoneFormat,
    effectiveMode,
    phoneKind,
    cardIssuer,
    dateFrom,
    dateTo,
    nonce,
  ]);

  const output = useMemo(
    () => formatRows(rows, outCols, format, { table, dialect }),
    [rows, outCols, format, table, dialect]
  );
  const fmtMeta = OUTPUT_FORMATS.find((f) => f.value === format)!;

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: fmtMeta.mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `fake-data.${fmtMeta.ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Schema presets
  const allSchemas = [...BUILTIN_SCHEMAS, ...saved];
  const loadPreset = (name: string) => {
    setPresetName(name);
    const s = allSchemas.find((x) => x.name === name);
    if (s) {
      setSchemaCols(s.columns.map((c) => ({ ...c })));
      setSchemaName(s.builtin ? "" : s.name);
    }
  };
  const nameTaken = BUILTIN_SCHEMAS.some(
    (s) => s.name.toLowerCase() === schemaName.trim().toLowerCase()
  );
  const saveSchema = () => {
    const name = schemaName.trim();
    if (!name || nameTaken || !schemaCols.length) return;
    const next = [
      ...saved.filter((s) => s.name !== name),
      { name, columns: schemaCols.map((c) => ({ ...c })) },
    ];
    setSaved(next);
    saveSchemas(next);
    setPresetName(name);
  };
  const deleteSchema = () => {
    const next = saved.filter((s) => s.name !== presetName);
    setSaved(next);
    saveSchemas(next);
    setPresetName("");
  };
  const presetIsSaved = saved.some((s) => s.name === presetName);

  const label = "text-xs";

  const controls = (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2 space-y-1">
          <Label className={label}>Country / locale</Label>
          <select
            className={`${selectClass} w-full`}
            value={country}
            onChange={(e) => setCountry(e.target.value as CountryCode)}
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className={label}>Count (max {MAX_COUNT})</Label>
          <Input
            type="number"
            min={1}
            max={MAX_COUNT}
            value={count}
            onChange={(e) => setCount(Number(e.target.value) || 1)}
            className="h-8 text-sm"
          />
        </div>
      </div>
      {safeCount > 200 && (
        <p className="text-xs text-muted-foreground">
          Large output: rendering and copying may take a moment.
        </p>
      )}

      <div className="space-y-1">
        <Label className={label}>Seed (optional)</Label>
        <div className="flex gap-1">
          <Input
            value={seedText}
            inputMode="numeric"
            placeholder="empty = random each time"
            aria-invalid={seedInvalid}
            onChange={(e) => setSeedText(e.target.value)}
            className="h-8 text-sm"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setSeedText(String(Math.floor(Math.random() * 1_000_000_000)))
            }
          >
            <Dices className="mr-1 h-4 w-4" />
            Random
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {seedInvalid
            ? "Use a whole number, or leave empty."
            : "Same seed and same options give the same data."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1 text-sm">
        {(["fields", "schema"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSource(s)}
            className={`rounded px-2 py-1 ${
              source === s
                ? "bg-background font-medium shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            {s === "fields" ? "Pick fields" : "Custom schema"}
          </button>
        ))}
      </div>

      {source === "fields" ? (
        <FieldPicker value={fields} onChange={setFields} />
      ) : (
        <div className="space-y-2">
          <div className="flex gap-1">
            <select
              className={`${selectClass} min-w-0 flex-1`}
              value={presetName}
              onChange={(e) => loadPreset(e.target.value)}
              aria-label="Schema preset"
            >
              <option value="" disabled>
                Choose a preset
              </option>
              <optgroup label="Built-in">
                {BUILTIN_SCHEMAS.map((s) => (
                  <option key={s.name}>{s.name}</option>
                ))}
              </optgroup>
              {saved.length > 0 && (
                <optgroup label="Saved">
                  {saved.map((s) => (
                    <option key={s.name}>{s.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
            {presetIsSaved && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={deleteSchema}
                aria-label="Delete saved schema"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          <SchemaEditor columns={schemaCols} onChange={setSchemaCols} />
          <div className="flex gap-1">
            <Input
              value={schemaName}
              onChange={(e) => setSchemaName(e.target.value)}
              placeholder="Save as..."
              className="h-8 text-sm"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!schemaName.trim() || nameTaken || !schemaCols.length}
              onClick={saveSchema}
            >
              <Save className="mr-1 h-4 w-4" />
              Save
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {nameTaken
              ? "That name is a built-in preset. Pick another."
              : "Schemas are saved in this browser only."}
          </p>
        </div>
      )}

      {hasPhone && (
        <div className="space-y-2 rounded-md border p-2">
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <Label className={label}>Phone format</Label>
              <select
                className={`${selectClass} w-full`}
                value={phoneFormat}
                onChange={(e) => setPhoneFormat(e.target.value as TPhoneFormat)}
              >
                <option value="INTERNATIONAL">International</option>
                <option value="E.164">E.164</option>
                <option value="NATIONAL">National</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className={label}>Line type</Label>
              <select
                className={`${selectClass} w-full`}
                value={phoneKind}
                onChange={(e) => setPhoneKind(e.target.value as TPhoneKind)}
              >
                <option value="mobile">Mobile</option>
                <option value="landline">Landline</option>
                <option value="any">Any</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className={label}>Numbers</Label>
              <select
                className={`${selectClass} w-full`}
                value={effectiveMode}
                disabled={!reservedAvailable}
                onChange={(e) => setPhoneMode(e.target.value as TPhoneMode)}
              >
                <option value="valid">Valid pattern</option>
                <option value="reserved">Reserved fictional</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {effectiveMode === "reserved"
              ? `Reserved fictional ranges are never assigned to real people. Strict validators may reject them.${
                  kindFallsBack
                    ? ` No reserved ${phoneKind} range here, using ${reservedKinds[0]}.`
                    : ""
                }`
              : "Random numbers pass libphonenumber validation but may belong to real people. Never call or text them."}
            {!reservedAvailable &&
              " Reserved ranges: US, UK, AU, FR, DE, IE, SE."}
          </p>
        </div>
      )}

      {types.has("card") && (
        <div className="space-y-1 rounded-md border p-2">
          <Label className={label}>Card issuer</Label>
          <select
            className={`${selectClass} w-full`}
            value={cardIssuer}
            onChange={(e) => setCardIssuer(e.target.value as TCardIssuer)}
          >
            {CARD_ISSUERS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Luhn-valid TEST data only. These are not issued cards; never use
            them to pay.
          </p>
        </div>
      )}

      {types.has("date") && (
        <div className="grid grid-cols-2 gap-2 rounded-md border p-2">
          <div className="space-y-1">
            <Label className={label}>Date from</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label className={label}>Date to</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );

  const toolbar = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className={label}>Output</Label>
          <select
            className={`${selectClass} block`}
            value={format}
            onChange={(e) => setFormat(e.target.value as TOutputFormat)}
          >
            {OUTPUT_FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        {format === "sql" && (
          <>
            <div className="space-y-1">
              <Label className={label}>Table name</Label>
              <Input
                value={table}
                onChange={(e) => setTable(e.target.value)}
                className="h-8 w-32 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className={label}>Quoting</Label>
              <select
                className={`${selectClass} block`}
                value={dialect}
                onChange={(e) => setDialect(e.target.value as TSqlDialect)}
              >
                <option value="ansi">"Standard"</option>
                <option value="mysql">`MySQL`</option>
              </select>
            </div>
          </>
        )}
        <div className="ml-auto flex gap-2">
          <Button size="sm" onClick={() => setNonce((n) => n + 1)}>
            <RefreshCw className="mr-1 h-4 w-4" />
            Generate
          </Button>
          <Button size="sm" variant="outline" onClick={copy} disabled={!output}>
            {copied ? (
              <Check className="mr-1 h-4 w-4" />
            ) : (
              <Copy className="mr-1 h-4 w-4" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
          {isPage && (
            <Button
              size="sm"
              variant="outline"
              onClick={download}
              disabled={!output}
            >
              <Download className="mr-1 h-4 w-4" />
              Download
            </Button>
          )}
          {!isPage && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openFullView("fake-data-generator")}
            >
              <ExternalLink className="mr-1 h-4 w-4" />
              Open full view
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  const status = error ? (
    <p className="text-sm text-destructive">{error}</p>
  ) : !columns.length ? (
    <p className="text-sm text-muted-foreground">
      Pick at least one field or add a column.
    </p>
  ) : (
    <p className="text-xs text-muted-foreground">
      {loading ? "Generating..." : `${rows.length} rows, ${outCols.length} columns.`}
    </p>
  );

  const outputArea = (
    <Textarea
      value={output}
      readOnly
      spellCheck={false}
      wrap="off"
      placeholder="Output appears here."
      className={`font-mono ${
        isPage ? "min-h-[220px] flex-1 text-xs" : "min-h-[160px] text-xs"
      }`}
    />
  );

  const footnote = (
    <p className="text-xs text-muted-foreground">
      Everything is generated locally. For testing and validation only: never
      use phone numbers to call or text, or card numbers to pay.
    </p>
  );

  if (!isPage) {
    return (
      <div className="space-y-3">
        {controls}
        {toolbar}
        {status}
        {outputArea}
        {footnote}
      </div>
    );
  }

  return (
    <div className="grid h-full min-h-0 gap-4 lg:grid-cols-[360px_1fr]">
      <div className="min-h-0 overflow-y-auto pr-1">{controls}</div>
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
        {toolbar}
        {status}
        {outputArea}
        {rows.length > 0 && (
          <div className="space-y-1">
            <Label className={label}>
              Preview (first {Math.min(rows.length, PREVIEW_ROWS)} rows)
            </Label>
            <div className="max-h-72 overflow-auto rounded-md border">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    {Object.keys(rows[0]).map((h) => (
                      <th key={h} className="whitespace-nowrap px-2 py-1 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, PREVIEW_ROWS).map((r, i) => (
                    <tr key={i} className="border-t">
                      {Object.values(r).map((v, j) => (
                        <td key={j} className="max-w-64 truncate px-2 py-1">
                          {String(v)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {footnote}
      </div>
    </div>
  );
};
