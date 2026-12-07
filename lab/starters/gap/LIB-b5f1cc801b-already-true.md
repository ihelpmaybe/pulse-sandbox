# LIB-b5f1cc801b already true

An on-map module's shelf row exposes “Remove … from desk” and passes its ID to the removal handler (`src/ui/shelfTree.tsx`). For an unlocked module, `removeModule` in `src/desk/useDeskCanvas.ts` drops the node and every edge whose source or target matches the ID. This path works even when the module destination is offline.
