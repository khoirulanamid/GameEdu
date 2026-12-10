export default function BloomBadge({ bloom }) {
  const level = String(bloom || 'C1').toUpperCase();
  let variantClass = 'dolan-badge-bloom-c1c2';

  if (level === 'C3') {
    variantClass = 'dolan-badge-bloom-c3';
  } else if (level === 'C4' || level === 'C5' || level === 'C6') {
    variantClass = 'dolan-badge-bloom-c4c6';
  }

  return <span className={`dolan-badge ${variantClass}`}>{level}</span>;
}
