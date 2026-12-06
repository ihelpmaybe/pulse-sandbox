# Add a desk module

## Try a local module

Create `src/modules/dev-local/my-guide.desk.ts` with a default shelf row export:

```ts
import { exampleDoor } from "../exampleDoor";

export default exampleDoor("entry-my-guide", "My guide");
```

Run `npm run dev`, open Modules → Plan → Reference, and add **My guide**. Its card opens this guide. Use a unique, stable ID and an existing registered node kind. This folder is Git-ignored and only loaded by the development server. Local TypeScript runs as desk code, so use source you have reviewed.

## Register a module for release

1. Open `src/modules/registryShelf.ts`. Copy the `exampleDoor("entry-module-example", "Example module")` row and give the copy a unique `entry-` ID and label. The prefix supplies the door grade. The factory builds a removable, read-only canvas card.
2. Run `npm run typecheck`, then `npm run dev`. In the desk shelf, expand Plan → Reference and add your module. Check its label, door badge and guide link. Save and reopen the desk to check that the same ID resolves.
3. To supply your own content, copy `src/modules/exampleDoor.tsx`, replace the guide link with your documented destination, and rename its component and factory. Give the new panel a unique kind in `src/modules/registryTypes.ts`, use that kind for both the row and node type, then register the component under that key in `src/desk/nodeTypes.ts`. Import your factory in the shelf row.

Keep the ID stable across releases. Keep the door grade while the module opens a destination. A deeper panel should expose its actual action and report the result before claiming live behavior.
