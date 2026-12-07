# Lite mini RPC — pinned compose (desk companion)

The desk does **not** clone or start this stack. Clone [pulsechain-lite-rpc](https://gitlab.com/DevJuyoung/pulsechain-lite-rpc) separately, then from that repo root:

1. **Pin once** (records image digests — no silent `:latest` float):

   ```text
   docker compose -f deploy/docker-compose.yml config --lock-image-digests -o deploy/lite-rpc.images.lock.yml
   ```

2. **Start** with only those digests:

   ```text
   docker compose -f deploy/docker-compose.yml -f deploy/lite-rpc.images.lock.yml up -d --no-build
   ```

3. **Upgrade** only when you choose: re-run step 1 after updating the compose file, review the lock diff, then step 2.

Desk constants live in `src/modules/lite-rpc.ts` (`LITE_RPC_PIN_IMAGES_CMD`, `LITE_RPC_START_PINNED_CMD`). The Lite RPC node panel copies the same commands.

**Port:** default JSON-RPC is `http://127.0.0.1:8545`. Anvil lab fork uses the same socket — only one listener at a time.