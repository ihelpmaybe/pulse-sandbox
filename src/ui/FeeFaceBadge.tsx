/**
 * Fee number on the card title-row — compact, always visible.
 */
type Props = {
  face: string | null | undefined;
  title?: string;
};

export function FeeFaceBadge({ face, title }: Props) {
  if (!face) return null;
  return (
    <span className="fee-face-badge nodrag" title={title ?? face}>
      {face}
    </span>
  );
}
