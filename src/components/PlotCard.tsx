import { Footprints, X } from 'lucide-react';
import type { PlotDef } from '../scene/layoutData';

interface PlotCardProps {
  plot: PlotDef;
  onWalkHere: (plot: PlotDef) => void;
  onClose: () => void;
}

const STATUS_LABEL: Record<PlotDef['status'], string> = {
  available: 'Available',
  reserved: 'Reserved',
  corner: 'Corner Plot',
  amenity: 'Amenity Zone',
  sold: 'Sold',
};

export function PlotCard({ plot, onWalkHere, onClose }: PlotCardProps) {
  const isSold = plot.status === 'sold';
  return (
    <aside
      className="fixed top-4 right-4 z-20 w-64 rounded-xl border border-white/15 shadow-2xl p-4 text-[#edf2f5]"
      style={{ backgroundColor: 'rgba(18, 24, 22, 0.92)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-[#b4c2c9]">
            {plot.sector}
            <span className="mx-1.5 text-white/30">·</span>
            <span className={isSold ? 'text-[#f87171] font-semibold' : ''}>
              {STATUS_LABEL[plot.status]}
            </span>
          </p>
          <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-white">
            Plot {plot.label}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close plot details"
          className="p-1 rounded-md text-[#b4c2c9] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <dl className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs">
        <div>
          <dt className="text-[#9eb0b8]">Area</dt>
          <dd className="mt-0.5 font-mono-nums text-white font-medium">
            {plot.areaSqFt.toLocaleString()} sq ft
          </dd>
        </div>
        <div>
          <dt className="text-[#9eb0b8]">Facing</dt>
          <dd className="mt-0.5 text-white font-medium">{plot.facing}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[#9eb0b8]">Dimensions</dt>
          <dd className="mt-0.5 font-mono-nums text-white font-medium">
            {plot.dimensionsLabel}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => onWalkHere(plot)}
        className="mt-4 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#a3e635] text-[#111812] text-xs font-semibold hover:bg-[#b5ee52] transition-colors cursor-pointer"
      >
        <Footprints className="w-3.5 h-3.5" />
        Walk to Plot
      </button>
    </aside>
  );
}
