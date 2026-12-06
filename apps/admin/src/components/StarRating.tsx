import React from 'react';
import { Star } from 'lucide-react';

export function StarRating({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${
            n <= rating ? 'fill-amberBrand-500 text-amberBrand-500' : 'text-line'
          }`}
        />
      ))}
    </div>
  );
}

