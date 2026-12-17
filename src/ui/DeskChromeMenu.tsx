import { useCallback, useEffect, useRef, useState, type ChangeEvent, type RefObject } from "react";
import { InstallPwa } from "./InstallPwa";
import { LocalServeBeat } from "./LocalServeBeat";
import { TxHistoryBar } from "./TxHistoryBar";
import { LenaViewHost } from "./LenaViewHost";
import { DeskApiKeysFold } from "./DeskApiKeysFold";

type Props = {
  onSave: () => void;
  onExport: () => void;
  onOpenImport: () => void;
  importInputRef: RefObject<HTMLInputElement | null>;
  onImportFile: (e: ChangeEvent<HTMLInputElement>) => void;
  onTidyDesk: () => void;
  onUnlockCards: () => void;
  onAddBlank: () => void;
  onResetDesk: () => void;
  onLoadDesk: () => void;
};

/** Overflow menu — Layout, File, History. */
export function DeskChromeMenu({
  onSave,
  onExport,
  onOpenImport,
  importInputRef,
  onImportFile,
  onTidyDesk,
  onUnlockCards,
  onAddBlank,
  onResetDesk,
  onLoadDesk,
}: Props) {
  const moreRef = useRef<HTMLDetailsElement | null>(null);
  const [open, setOpen] = useState(false);

  const close = useCallback(() => {
    if (moreRef.current) moreRef.current.open = false;
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && moreRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  return (
    <div className="topbar-tools nodrag">
      <details
        ref={moreRef}
        className="topbar-desk-menu topbar-more-menu"
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary title="Layout, save, history" aria-label="More desk actions">⋯</summary>
        <div className="topbar-desk-menu-body topbar-more-body">
          <div className="topbar-more-section" aria-label="Layout">
            <span className="topbar-more-label">Layout · desktop-first canvas</span>
            <button
              type="button"
              onClick={() => {
                onTidyDesk();
                close();
              }}
            >
              Tidy desk
            </button>
            <button
              type="button"
              onClick={() => {
                onUnlockCards();
                close();
              }}
            >
              Unlock cards
            </button>
            <button
              type="button"
              onClick={() => {
                onAddBlank();
                close();
              }}
            >
              Add blank
            </button>
            <button
              type="button"
              onClick={() => {
                onLoadDesk();
                close();
              }}
            >
              Load desk
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDesk();
                close();
              }}
            >
              Reset desk
            </button>
          </div>

          <div className="topbar-more-section" aria-label="File">
            <span className="topbar-more-label">File</span>
            <button
              type="button"
              onClick={() => {
                onSave();
                close();
              }}
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                onExport();
                close();
              }}
            >
              Export
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenImport();
                close();
              }}
            >
              Import
            </button>
          </div>

          <div className="topbar-more-section topbar-more-embed">
            <LenaViewHost />
            <TxHistoryBar />
          </div>

          <div className="topbar-more-section topbar-more-meta">
            <DeskApiKeysFold />
            <InstallPwa />
            <LocalServeBeat />
          </div>
        </div>
      </details>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={onImportFile}
      />
    </div>
  );
}
