import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { Edge, Node } from "@xyflow/react";
import {
  buildSnapshot,
  downloadJson,
  ensureLockedCore,
  loadFromLocalStorage,
  takeBlankStart,
  parseImportFile,
  saveToLocalStorage,
  type DeskPersistV1,
} from "./deskPersist";
import { syncBlankCountFromNodes } from "./syncBlankCount";
import { deskNodeTypes } from "./nodeTypes";
import { clearFitNewSchedule } from "./scheduleFitNew";
import { parsePersistedChainId, type AddressSource } from "./DeskContext";
import { mergeCorridorEdges } from "../fees/corridorEdges";
import { discoverEip6963Wallets } from "../wallet/eip6963";
import { setPreferredInjectedProvider } from "../wallet/eip1193";
import { readInjectRdns } from "../wallet/injectSession";
import { buildWalkPackFromDesk } from "./deskWalkAuthor";
import { walkPackDigest } from "../lib/packHash";
import { isAttachedMiniRpc } from "../modules/rpc-endpoints";

/** After reload, rebind EIP-6963 provider from remembered rdns (address alone is not enough). */
function rebindInjectedProvider(): void {
  void discoverEip6963Wallets(500)
    .then((list) => {
      const remembered = readInjectRdns();
      const pick =
        (remembered && list.find((w) => w.rdns === remembered)) || list[0];
      if (pick) setPreferredInjectedProvider(pick.provider);
    })
    .catch(() => {
      /* ignore provider discovery error on reload */
    });
}

type DeskFields = {
  rpcUrl: string;
  coinId: string;
  address: string | null;
  derivationPath: string | null;
  addressSource: AddressSource;
  chainId: number;
};

type Args = DeskFields & {
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  blankCount: React.MutableRefObject<number>;
  setRpcUrl: (url: string) => void;
  setCoinId: (id: string) => void;
  setDeskChain: (chainId: number) => void;
  setAddress: (
    address: string | null,
    derivationPathOrLab?: string | null,
  ) => void;
};

export function useDeskCanvasPersistEffects({
  nodes,
  edges,
  blankCount,
  setNodes,
  setEdges,
  setRpcUrl,
  setCoinId,
  setDeskChain,
  setAddress,
  rpcUrl,
  coinId,
  address,
  derivationPath,
  addressSource,
  chainId,
}: Args) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [saveFlash, setSaveFlash] = useState(false);
  const saveFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const makeSnapshot = useCallback((): DeskPersistV1 => {
    const preferMiniRpcForPackAudit = isAttachedMiniRpc(rpcUrl);
    return buildSnapshot(nodes, edges, {
      rpcUrl,
      coinId,
      address,
      derivationPath,
      addressSource,
      chainId,
      ...(preferMiniRpcForPackAudit ? { preferMiniRpcForPackAudit: true as const } : {}),
    });
  }, [
    nodes,
    edges,
    rpcUrl,
    coinId,
    address,
    derivationPath,
    addressSource,
    chainId,
  ]);

  const applySnapshot = useCallback(
    (snap: DeskPersistV1) => {
      const core =
        snap.nodes.length === 0
          ? { nodes: [] as Node[], edges: [] as Edge[] }
          : ensureLockedCore(snap.nodes, snap.edges);
      const onDesk = new Set(core.nodes.map((n) => n.id));
      setNodes(core.nodes);
      setEdges(
        core.nodes.length === 0 ? [] : mergeCorridorEdges(core.edges, onDesk),
      );
      syncBlankCountFromNodes(core.nodes, blankCount);
      if (snap.desk) {
        const cid = parsePersistedChainId(snap.desk.chainId);
        setDeskChain(cid);
        setRpcUrl(snap.desk.rpcUrl);
        setCoinId(snap.desk.coinId);
        if (snap.desk.addressSource === "lab") {
          setAddress(snap.desk.address, "lab");
        } else if (snap.desk.addressSource === "injected") {
          setAddress(snap.desk.address, "injected");
          rebindInjectedProvider();
        } else {
          setAddress(snap.desk.address, snap.desk.derivationPath ?? "");
        }
      }
    },
    [
      blankCount,
      setAddress,
      setCoinId,
      setDeskChain,
      setEdges,
      setNodes,
      setRpcUrl,
    ],
  );

  const saveDesk = useCallback(() => {
    saveToLocalStorage(makeSnapshot());
    setSaveFlash(true);
    if (saveFlashTimer.current) clearTimeout(saveFlashTimer.current);
    saveFlashTimer.current = setTimeout(() => setSaveFlash(false), 1000);
  }, [makeSnapshot]);

  const loadDesk = useCallback(() => {
    const snap = loadFromLocalStorage();
    if (snap) applySnapshot(snap);
  }, [applySnapshot]);

  const exportDesk = useCallback(() => {
    void downloadJson(makeSnapshot(), undefined, { sources: ["desk-snapshot"] });
  }, [makeSnapshot]);

  const exportDeskWalk = useCallback(() => {
    void (async () => {
      const preferMini = isAttachedMiniRpc(rpcUrl);
      const pack = buildWalkPackFromDesk(nodes, {
        edges,
        deskRpcUrl: rpcUrl,
        preferMiniRpcForPackAudit: preferMini,
      });
      if (!pack.walk.steps.length) return;
      const sha256 = await walkPackDigest(pack);
      const checked = {
        ...pack,
        provenance: { ...pack.provenance, sha256 },
      };
      const fileStem = pack.walk.id.replace(/[^\w-]+/g, "-").slice(0, 48) || "desk-walk";
      await downloadJson(checked, `${fileStem}.json`, {
        sources: ["walk-pack", ...pack.provenance.sources],
        packHash: sha256,
      });
    })();
  }, [edges, nodes, rpcUrl]);

  const openImport = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const onImportFile = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const snap = await parseImportFile(file, deskNodeTypes);
      if (snap) applySnapshot(snap);
    },
    [applySnapshot],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveDesk();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saveDesk]);

  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    if (takeBlankStart()) {
      setNodes([]);
      setEdges([]);
      return;
    }
    loadDesk();
  }, [loadDesk, setEdges, setNodes]);

  useEffect(() => () => clearFitNewSchedule(), []);

  useEffect(
    () => () => {
      if (saveFlashTimer.current) clearTimeout(saveFlashTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!hydrated.current) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      saveToLocalStorage(makeSnapshot());
    }, 750);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [makeSnapshot]);

  return {
    saveFlash,
    saveDesk,
    loadDesk,
    exportDesk,
    exportDeskWalk,
    openImport,
    onImportFile,
    importInputRef,
  };
}
