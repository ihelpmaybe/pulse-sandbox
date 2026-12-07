/** Desk node — PulseChain Lite RPC (noted mini box). Not a public-RPC peer. */

import {
  LITE_RPC_COMPOSE_HINT,
  LITE_RPC_GITLAB,
  LITE_RPC_HOSTED,
  LOCAL_RPC_URL,
} from "./rpc-endpoints";

export const LITE_RPC_NODE_ID = "lite-rpc" as const;

export const LITE_RPC_MODULE = {
  id: LITE_RPC_NODE_ID,
  label: "Lite RPC",
  law: "Your mini JSON-RPC · DevJuyoung compose · desk never auto-starts · shared Pi URL is spare only",
} as const;

/** Relative to pulsechain-lite-rpc repo root — not auto-pulled by desk. */
export const LITE_RPC_IMAGE_LOCK = "deploy/lite-rpc.images.lock.yml" as const;

const composeBase = `docker compose -f ${LITE_RPC_COMPOSE_HINT}`;

/** Run once inside the Lite RPC clone to record digests (no silent :latest float). */
export const LITE_RPC_PIN_IMAGES_CMD =
  `${composeBase} config --lock-image-digests -o ${LITE_RPC_IMAGE_LOCK}` as const;

/** Start only pinned images — rebuild only when you intentionally upgrade the lock file. */
export const LITE_RPC_START_PINNED_CMD =
  `${composeBase} -f ${LITE_RPC_IMAGE_LOCK} up -d --no-build` as const;

export {
  LITE_RPC_COMPOSE_HINT,
  LITE_RPC_GITLAB,
  LITE_RPC_HOSTED,
  LOCAL_RPC_URL,
};

export type LiteRpcNodeData = {
  label: string;
  law: string;
  /** Which face last armed the desk RPC. */
  mode: "local" | "hosted" | null;
};

export function defaultLiteRpcNodeData(): LiteRpcNodeData {
  return {
    label: LITE_RPC_MODULE.label,
    law: LITE_RPC_MODULE.law,
    mode: null,
  };
}
