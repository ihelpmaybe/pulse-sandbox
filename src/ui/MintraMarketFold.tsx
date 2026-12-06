/** Mintra DirectListings — verified buy/list clear-sign. */
import { useCallback, useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import {
  MINTRA_DEFAULT_ERC20_CURRENCY,
  MINTRA_DIRECT_LISTINGS,
  MINTRA_PLS_CURRENCY,
  digMintraFace,
  formatMintraDigFace,
  mintraTraderWriteSummary,
  prepareMintraBuyListing,
  prepareMintraCancelListing,
  prepareMintraCreateListing,
} from "../chain/mintra";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type Op = "buy" | "list" | "cancel";

export function MintraMarketFold() {
  const flow = useClearSignFlow();
  const { address, chainId } = useDesk();
  const [op, setOp] = useState<Op>("buy");
  const [writeHint, setWriteHint] = useState(mintraTraderWriteSummary());

  const [listingId, setListingId] = useState("");
  const [buyFor, setBuyFor] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [currency, setCurrency] = useState(MINTRA_DEFAULT_ERC20_CURRENCY);
  const [expectedTotalPrice, setExpectedTotalPrice] = useState("");
  const [valueWei, setValueWei] = useState("");
  const [assetContract, setAssetContract] = useState("");
  const [tokenId, setTokenId] = useState("");
  const [pricePerToken, setPricePerToken] = useState("");
  const [startTs, setStartTs] = useState(String(Math.floor(Date.now() / 1000)));
  const [endTs, setEndTs] = useState("0");
  const [reserved, setReserved] = useState("false");

  useEffect(() => {
    if (address && !buyFor) setBuyFor(address);
  }, [address, buyFor]);

  useEffect(() => {
    void (async () => {
      const r = await digMintraFace();
      if ("error" in r) return;
      setWriteHint(formatMintraDigFace(r));
    })();
  }, []);

  const arm = useCallback(() => {
    if (chainId !== 369) {
      flow.setError("Mintra Marketplace V2 requires PulseChain (369).");
      return;
    }
    let plan;
    if (op === "buy") {
      plan = prepareMintraBuyListing({
        listingId,
        buyFor: buyFor || address || "",
        quantity,
        currency,
        expectedTotalPrice,
        valueWei,
      });
    } else if (op === "list") {
      plan = prepareMintraCreateListing({
        assetContract,
        tokenId,
        quantity,
        currency,
        pricePerToken,
        startTimestamp: startTs,
        endTimestamp: endTs,
        reserved,
      });
    } else {
      plan = prepareMintraCancelListing({ listingId });
    }
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    address,
    chainId,
    assetContract,
    buyFor,
    currency,
    endTs,
    expectedTotalPrice,
    flow,
    listingId,
    op,
    pricePerToken,
    quantity,
    reserved,
    startTs,
    tokenId,
    valueWei,
  ]);

  return (
    <details className="mintra-market-fold nodrag">
      <summary>Mintra marketplace</summary>
      <div className="hint law">
        {MINTRA_DIRECT_LISTINGS.slice(0, 10)}…33645 · verified
      </div>
      <div className="hint fine">
        Listing id + price from app · PLS = {MINTRA_PLS_CURRENCY.slice(0, 6)}… ·
        W {writeHint}
      </div>
      <div className="cs-fold-grid nodrag">
        <label>
          Op
          <select
            value={op}
            onChange={(e) => setOp(e.target.value as Op)}
            className="nodrag"
          >
            <option value="buy">bulkBuyFromListing</option>
            <option value="list">createListing</option>
            <option value="cancel">cancelListing</option>
          </select>
        </label>
        {(op === "buy" || op === "cancel") && (
          <label>
            listingId
            <input
              value={listingId}
              onChange={(e) => setListingId(e.target.value)}
              placeholder="uint"
            />
          </label>
        )}
        {op === "buy" ? (
          <>
            <label>
              buyFor
              <input
                value={buyFor}
                onChange={(e) => setBuyFor(e.target.value)}
                placeholder="0x…"
              />
            </label>
            <label>
              quantity
              <input
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="1"
              />
            </label>
            <label>
              currency
              <input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                title={`PLS = ${MINTRA_PLS_CURRENCY}`}
                placeholder="0x… or 0x0 PLS"
              />
            </label>
            <label>
              totalPrice
              <input
                value={expectedTotalPrice}
                onChange={(e) => setExpectedTotalPrice(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              msg.value
              <input
                value={valueWei}
                onChange={(e) => setValueWei(e.target.value)}
                placeholder="override wei"
              />
            </label>
          </>
        ) : null}
        {op === "list" ? (
          <>
            <label>
              assetContract
              <input
                value={assetContract}
                onChange={(e) => setAssetContract(e.target.value)}
                placeholder="0x…"
              />
            </label>
            <label>
              tokenId
              <input
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value)}
                placeholder="uint"
              />
            </label>
            <label>
              quantity
              <input
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="1"
              />
            </label>
            <label>
              currency
              <input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="0x…"
              />
            </label>
            <label>
              pricePerToken
              <input
                value={pricePerToken}
                onChange={(e) => setPricePerToken(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              startTs
              <input
                value={startTs}
                onChange={(e) => setStartTs(e.target.value)}
                placeholder="unix"
              />
            </label>
            <label>
              endTs
              <input
                value={endTs}
                onChange={(e) => setEndTs(e.target.value)}
                placeholder="0 = none"
              />
            </label>
            <label>
              reserved
              <input
                value={reserved}
                onChange={(e) => setReserved(e.target.value)}
                placeholder="true/false"
              />
            </label>
          </>
        ) : null}
      </div>
      <button type="button" className="nodrag" onClick={() => arm()}>
        Preview plan
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {flow.phase === "signing"
                ? flow.signingFace ?? "Signing…"
                : "Confirm"}
            </button>
            <button type="button" onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
    </details>
  );
}
