import { TIM } from '../../theme/tokens.js';
import SawahPlot from './SawahPlot.jsx';
import TeamBadge from './TeamBadge.jsx';

export default function SawahBoard({ petak = [], timGiliran = null }) {
  return (
    <section className="arena-panel">
      <div className="arena-panel-head">
        <h3>Papan Rebut Sawah 5×5</h3>
        {timGiliran ? (
          <div className="arena-turn-info">
            <span>Giliran:</span>
            <TeamBadge tim={timGiliran} ukuran="sm" />
          </div>
        ) : (
          <span>25 petak</span>
        )}
      </div>

      <div className="sawah-grid">
        {petak.map((item) => (
          <SawahPlot
            key={item.id || `${item.baris}-${item.kolom}`}
            petak={item}
          />
        ))}
      </div>

      <div className="sawah-legend">
        {Object.keys(TIM).map((kode) => (
          <TeamBadge key={kode} tim={kode} ukuran="sm" />
        ))}
      </div>
    </section>
  );
}
