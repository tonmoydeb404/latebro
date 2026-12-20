import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  FIELDS,
  GROUPS,
  TColumn,
  TFieldKey,
  isFieldKey,
} from "@workspace/tools/lib/fake-data";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

export const selectClass =
  "h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground";

/** Grouped checkbox list with select all / none per group. */
export const FieldPicker = ({
  value,
  onChange,
}: {
  value: TFieldKey[];
  onChange: (v: TFieldKey[]) => void;
}) => {
  const setGroup = (keys: TFieldKey[], on: boolean) =>
    onChange(
      on
        ? [...value, ...keys.filter((k) => !value.includes(k))]
        : value.filter((k) => !keys.includes(k))
    );
  return (
    <div className="space-y-1">
      {GROUPS.map((group) => {
        const items = FIELDS.filter((f) => f.group === group);
        const keys = items.map((i) => i.key);
        const selected = keys.filter((k) => value.includes(k)).length;
        return (
          <details
            key={group}
            open={selected > 0}
            className="rounded-md border bg-card px-2 py-1"
          >
            <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium">
              <span>
                {group}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  {selected}/{keys.length}
                </span>
              </span>
              <span className="flex gap-1">
                <button
                  type="button"
                  className="rounded px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  onClick={(e) => {
                    e.preventDefault();
                    setGroup(keys, true);
                  }}
                >
                  all
                </button>
                <button
                  type="button"
                  className="rounded px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  onClick={(e) => {
                    e.preventDefault();
                    setGroup(keys, false);
                  }}
                >
                  none
                </button>
              </span>
            </summary>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 py-1.5">
              {items.map((f) => (
                <label key={f.key} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={value.includes(f.key)}
                    onChange={(e) => setGroup([f.key], e.target.checked)}
                  />
                  {f.label}
                </label>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
};

/** Custom column editor: name + type, reorderable. */
export const SchemaEditor = ({
  columns,
  onChange,
}: {
  columns: TColumn[];
  onChange: (c: TColumn[]) => void;
}) => {
  const update = (i: number, patch: Partial<TColumn>) =>
    onChange(columns.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= columns.length) return;
    const next = [...columns];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-1.5">
      {columns.map((c, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            value={c.name}
            onChange={(e) => update(i, { name: e.target.value })}
            placeholder="column name"
            aria-label="Column name"
            className="h-8 min-w-0 flex-1 text-sm"
          />
          <select
            className={`${selectClass} w-36 min-w-0`}
            value={c.type}
            aria-label="Data type"
            onChange={(e) => {
              if (isFieldKey(e.target.value)) update(i, { type: e.target.value });
            }}
          >
            {GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {FIELDS.filter((f) => f.group === g).map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-7"
            disabled={i === 0}
            onClick={() => move(i, -1)}
            aria-label="Move up"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-7"
            disabled={i === columns.length - 1}
            onClick={() => move(i, 1)}
            aria-label="Move down"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-7"
            onClick={() => onChange(columns.filter((_, idx) => idx !== i))}
            aria-label="Remove column"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() =>
          onChange([...columns, { name: `column_${columns.length + 1}`, type: "name" }])
        }
      >
        <Plus className="mr-1 h-4 w-4" />
        Add column
      </Button>
    </div>
  );
};
