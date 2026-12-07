/**
 * Lite mini compose — pinned digests, no silent docker pull float.
 */
import {
  LITE_RPC_COMPOSE_HINT,
  LITE_RPC_IMAGE_LOCK,
  LITE_RPC_PIN_IMAGES_CMD,
  LITE_RPC_START_PINNED_CMD,
} from "../src/modules/lite-rpc.ts";

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

ok(LITE_RPC_COMPOSE_HINT.includes("docker-compose"), "compose hint points at docker-compose.yml");
ok(
  LITE_RPC_PIN_IMAGES_CMD.includes("--lock-image-digests"),
  "pin command locks image digests",
);
ok(
  LITE_RPC_PIN_IMAGES_CMD.includes(LITE_RPC_IMAGE_LOCK),
  "pin command writes lock file",
);
ok(
  LITE_RPC_START_PINNED_CMD.includes("--no-build"),
  "start pinned forbids silent rebuild",
);
ok(
  LITE_RPC_START_PINNED_CMD.includes(LITE_RPC_IMAGE_LOCK),
  "start pinned merges lock override file",
);
ok(
  !LITE_RPC_START_PINNED_CMD.includes("pull"),
  "start pinned does not auto-pull latest",
);

if (fail) {
  console.error(`smoke-lite-compose-pin: ${fail} fail(s)`);
  process.exit(1);
}
console.log("smoke-lite-compose-pin: pass");