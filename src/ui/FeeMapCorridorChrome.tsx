import type { SavedCorridor } from "../fees/corridorStorage";
import type { Corridor } from "../fees/types";

type Props = {
  saveName: string;
  onSaveNameChange: (name: string) => void;
  saved: SavedCorridor[];
  onSave: () => void;
  onExport: () => void;
  onImport?: () => void;
  onLoad: (corridor: Corridor) => void;
  onDeleteSave: () => void;
  onRenameSave?: () => void;
};

export function FeeMapCorridorChrome({
  saveName,
  onSaveNameChange,
  saved,
  onSave,
  onExport,
  onImport,
  onLoad,
  onDeleteSave,
  onRenameSave,
}: Props) {
  return (
    <div className="fee-map-corridor-chrome">
      <input
        value={saveName}
        onChange={(e) => onSaveNameChange(e.target.value)}
        placeholder="Save corridor name"
        aria-label="corridor save name"
      />
      <button type="button" onClick={onSave}>
        Save
      </button>
      <button type="button" onClick={onExport} title="Download corridor JSON">
        Export
      </button>
      {onImport ? (
        <button
          type="button"
          onClick={onImport}
          title="Import corridor JSON (export inverse)"
        >
          Import
        </button>
      ) : null}
      {saved.length ? (
        <select
          aria-label="load saved corridor"
          defaultValue=""
          onChange={(e) => {
            const name = e.target.value;
            if (!name) return;
            const row = saved.find((s) => s.name === name);
            if (row) onLoad(row.corridor);
            e.target.value = "";
          }}
        >
          <option value="">Load…</option>
          {saved.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
      ) : null}
      {saved.length && onRenameSave ? (
        <button
          type="button"
          onClick={onRenameSave}
          title="Rename saved corridor for current name field"
        >
          Rename
        </button>
      ) : null}
      {saved.length ? (
        <button
          type="button"
          onClick={onDeleteSave}
          title="Delete saved name"
        >
          Del save
        </button>
      ) : null}
    </div>
  );
}