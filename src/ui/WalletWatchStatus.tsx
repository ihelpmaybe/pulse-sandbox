type Props = {
  status: string;
  priceHint: string | null;
};

export function WalletWatchStatus({ status, priceHint }: Props) {
  return (
    <div className="ww-status">
      {status}
      {priceHint ? ` · ${priceHint}` : ""}
      <span className="ww-mcp-note" title="Desk has no MCP wiring">
        {" "}
        · funding tree MCP-only
      </span>
    </div>
  );
}