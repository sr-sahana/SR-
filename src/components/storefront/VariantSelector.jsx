import { Ruler, Check } from 'lucide-react';

export function VariantSelector({
  variants = [],
  selectedColourId,
  selectedSizeId,
  onSelectColour,
  onSelectSize,
  onOpenSizeGuide,
}) {
  const colours = [];
  const seenColours = new Set();
  const sizes = [];
  const seenSizes = new Set();

  for (const v of variants) {
    if (v.colour && !seenColours.has(v.colour.id)) {
      seenColours.add(v.colour.id);
      colours.push(v.colour);
    }
    if (v.size && !seenSizes.has(v.size.id)) {
      seenSizes.add(v.size.id);
      sizes.push(v.size);
    }
  }

  colours.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  sizes.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const selectedColour = colours.find((c) => c.id === selectedColourId);

  const isSizeAvailableForColour = (sizeId) => {
    const match = variants.find(
      (v) =>
        v.size?.id === sizeId &&
        (!selectedColourId || v.colour?.id === selectedColourId)
    );
    return match && match.stock_quantity > 0;
  };

  return (
    <div className="space-y-5">
      {colours.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs uppercase tracking-[0.16em] text-ed-muted">
              Colour:{' '}
              <strong className="text-ed-primary font-medium normal-case tracking-normal">
                {selectedColour?.name || 'Select'}
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Select colour">
            {colours.map((col) => {
              const selected = col.id === selectedColourId;
              return (
                <button
                  key={col.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={col.name}
                  onClick={() => onSelectColour(col.id)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all min-h-[44px] ${
                    selected
                      ? 'border-ed-accent-light bg-ed-surface-raised text-ed-primary shadow-sm'
                      : 'border-ed-border bg-ed-surface text-ed-secondary hover:border-ed-border-strong'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/20 shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: col.hex_code }}
                  >
                    {selected && <Check className="w-2.5 h-2.5 text-white drop-shadow" aria-hidden="true" />}
                  </span>
                  <span>{col.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs uppercase tracking-[0.16em] text-ed-muted">Size</span>
            {onOpenSizeGuide && (
              <button
                type="button"
                onClick={onOpenSizeGuide}
                className="inline-flex items-center gap-1.5 text-xs text-ed-accent-light hover:underline"
              >
                <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                Size Guide
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Select size">
            {sizes.map((sz) => {
              const selected = sz.id === selectedSizeId;
              const available = isSizeAvailableForColour(sz.id);
              return (
                <button
                  key={sz.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-disabled={!available}
                  onClick={() => onSelectSize(sz.id)}
                  className={`min-w-[54px] min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                    selected
                      ? 'border-ed-accent-light bg-ed-accent text-ed-canvas font-semibold'
                      : available
                      ? 'border-ed-border bg-ed-surface text-ed-primary hover:border-ed-border-strong hover:bg-ed-surface-raised'
                      : 'border-ed-border/50 bg-ed-canvas-soft text-ed-muted line-through opacity-70'
                  }`}
                >
                  {sz.code}
                  {!available && <span className="sr-only"> (Out of stock)</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
