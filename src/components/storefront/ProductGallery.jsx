import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';

export function ProductGallery({ images = [], productName = 'Garment', activeColourId = null }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!activeColourId || !images.length) return;
    const matchIdx = images.findIndex((img) => img.colour_id === activeColourId);
    if (matchIdx >= 0) {
      setActiveIndex(matchIdx);
    }
  }, [activeColourId, images]);

  useEffect(() => {
    if (activeIndex >= images.length) {
      setActiveIndex(0);
    }
  }, [images.length, activeIndex]);

  if (!images.length) {
    return (
      <div className="aspect-[3/4] rounded-2xl bg-ed-surface border border-ed-border flex flex-col items-center justify-center text-ed-muted">
        <ShoppingBag className="w-12 h-12 mb-3 opacity-40" aria-hidden="true" />
        <span className="text-xs uppercase tracking-[0.2em]">SR Clothing Studio</span>
      </div>
    );
  }

  const current = images[activeIndex] || images[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-ed-surface border border-ed-border shadow-ed">
        <img
          src={current.image_url}
          alt={current.alt_text || `${productName} view ${activeIndex + 1}`}
          className="w-full h-full object-cover"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous product image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-ed-canvas/75 border border-ed-border text-ed-primary hover:border-ed-accent-light flex items-center justify-center backdrop-blur-sm"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next product image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-ed-canvas/75 border border-ed-border text-ed-primary hover:border-ed-accent-light flex items-center justify-center backdrop-blur-sm"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-ed-canvas/80 border border-ed-border text-xs text-ed-secondary tabular-nums">
              {activeIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              className={`w-16 h-20 rounded-xl overflow-hidden border shrink-0 transition-all ${
                idx === activeIndex
                  ? 'border-ed-accent-light ring-1 ring-ed-accent-light'
                  : 'border-ed-border opacity-70 hover:opacity-100'
              }`}
            >
              <img src={img.image_url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
