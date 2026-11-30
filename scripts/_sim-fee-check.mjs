/** One-shot live fee drift check for sim pass — delete after. */
const cnUrl =
  "https://vip-api.changenow.io/v3/exchange/estimate?" +
  "fromCurrency=eth&fromNetwork=eth&toCurrency=pls&toNetwork=pulse&fromAmount=0.01&flow=standard";

const cn = await fetch(cnUrl).then((r) => r.json());
console.log("ChangeNOW", {
  fromAmount: cn.fromAmount,
  toAmount: cn.toAmount,
  networkFee: cn.networkFee,
  depositFee: cn.depositFee,
  rateId: cn.rateId ? "yes" : "no",
});

const libertySmoke = await fetch(
  "https://api.libertyswap.finance/v3/quote?" +
    new URLSearchParams({
      // fallback probe — smoke uses vite proxy shape
      amount: "100000000",
    }),
).then(async (r) => ({ status: r.status, text: (await r.text()).slice(0, 200) }))
  .catch((e) => ({ error: String(e) }));
console.log("Liberty direct probe", libertySmoke);

const rubic = await fetch("https://api-v2.rubic.exchange/api/routes/quoteBest", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    srcTokenAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    srcTokenAmount: "100000000",
    srcTokenBlockchain: "ETH",
    dstTokenAddress: "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07",
    dstTokenBlockchain: "PULSECHAIN",
    fromAddress: "0xeaEAcA6cB7806e815CF7D75A637EC96159519230",
  }),
})
  .then(async (r) => ({ status: r.status, body: (await r.text()).slice(0, 400) }))
  .catch((e) => ({ error: String(e) }));
console.log("Rubic quoteBest", rubic);
