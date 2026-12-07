import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useStoreSettings } from '../../context/StoreSettingsContext';

export function SizeGuideModal({ open, onClose, department, notes }) {
  const { sizes } = useStoreSettings();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const filteredSizes = sizes.filter(
    (s) => s.department === 'all' || !department || department === 'unisex' || s.department === department
  );

  const measurementKeys = Array.from(
    new Set(
      filteredSizes.flatMap((s) => (s.measurements && typeof s.measurements === 'object' ? Object.keys(s.measurements) : []))
    )
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide"
    >
      <div className="w-full max-w-xl rounded-2xl bg-ed-surface border border-ed-border shadow-ed overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-ed-border">
          <div>
            <h2 className="font-serif text-xl text-ed-primary">SR Clothing Size Guide</h2>
            <p className="text-xs text-ed-muted mt-0.5 capitalize">{department || 'All'} Apparel Sizing</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-ed-secondary hover:bg-ed-surface-raised hover:text-ed-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-sm text-ed-secondary">
          {notes && (
            <div className="p-3.5 rounded-xl bg-ed-surface-raised border border-ed-border-strong/50 text-ed-primary text-xs leading-relaxed">
              <strong className="text-ed-accent-light block mb-1">Fit & Garment Note</strong>
              {notes}
            </div>
          )}

          {filteredSizes.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-ed-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-ed-surface-raised text-ed-muted uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Label</th>
                    {measurementKeys.map((key) => (
                      <th key={key} className="px-4 py-3 capitalize">
                        {key.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ed-border/60">
                  {filteredSizes.map((sz) => (
                    <tr key={sz.id} className="hover:bg-ed-surface-raised/50">
                      <td className="px-4 py-3 font-semibold text-ed-primary">{sz.code}</td>
                      <td className="px-4 py-3">{sz.label}</td>
                      {measurementKeys.map((key) => (
                        <td key={key} className="px-4 py-3 tabular-nums">
                          {sz.measurements?.[key] || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-ed-muted text-xs">
              Size measurements are configured by the store team in the Admin catalogue.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
