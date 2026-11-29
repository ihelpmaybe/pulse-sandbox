import { useRef, type ChangeEvent, type RefObject } from "react";
import { InstallPwa } from "./InstallPwa";
import { LocalServeBeat } from "./LocalServeBeat";

type Props = {
  onSave: () => void;
  onExport: () => void;
  onOpenImport: () => void;
  importInputRef: RefObject<HTMLInputElement | null>;
  onImportFile: (e: ChangeEvent<HTMLInputElement>) => void;
};

/** Top bar Desk… save / export / import — keeps App.tsx under line budget. */
export function DeskChromeMenu({
  onSave,
  onExport,
  onOpenImport,
  importInputRef,
  onImportFile,
}: Props) {
  const menuRef = useRef<HTMLDetailsElement | null>(null);
  const closeMenu = () => {
    if (menuRef.current) menuRef.current.open = false;
  };

  return (
    <>
      <InstallPwa />
      <LocalServeBeat />
      <button
        type="button"
        className="topbar-save-btn"
        onClick={onSave}
        title="Save desk to this browser (Ctrl/Cmd+S)"
      >
        Save desk
      </button>
      <details ref={menuRef} className="topbar-desk-menu">
        <summary>Desk…</summary>
        <div className="topbar-desk-menu-body">
          <button
            type="button"
            onClick={() => {
              onExport();
              closeMenu();
            }}
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenImport();
              closeMenu();
            }}
          >
            Import
          </button>
        </div>
      </details>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={onImportFile}
      />
    </>
  );
}
