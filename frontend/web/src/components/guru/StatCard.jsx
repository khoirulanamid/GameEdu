export default function StatCard({
  label,
  value,
  meta,
  footer,
  progress = 0,
  iconBg = '#EEF2FF',
  iconColor = '#3730A3',
  fillColor = '#4F46E5',
  footerColor = '#3730A3',
  icon,
}) {
  const clampedProgress = Math.max(0, Math.min(100, Number(progress) || 0));

  return (
    <article className="dolan-card dolan-stat-card">
      <div className="dolan-stat-top">
        <div
          className="dolan-stat-icon-box"
          style={{ background: iconBg, color: iconColor }}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div>
          <div className="dolan-stat-label">{label}</div>
          <div className="dolan-stat-value">{value}</div>
        </div>
      </div>

      {meta && <div className="dolan-stat-meta">{meta}</div>}

      <div className="dolan-stat-progress-track">
        <div
          className="dolan-stat-progress-fill"
          style={{ width: `${clampedProgress}%`, background: fillColor }}
        />
      </div>

      {footer && (
        <div className="dolan-stat-footer" style={{ color: footerColor }}>
          {footer}
        </div>
      )}
    </article>
  );
}
