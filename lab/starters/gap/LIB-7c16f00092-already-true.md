# LIB-7c16f00092 — Never auto-sign from a shared view

`src/main.tsx` mounts the shared walk route outside `DeskProvider`. Opening a link or changing its fragment calls `readWalkPreview` in `src/ui/SharedWalkPreview.tsx`. The reader validates the pack and the poster renders step parameters as text. Neither event dispatches a signing request.
