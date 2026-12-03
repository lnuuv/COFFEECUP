import { useState } from 'react';
import { productPhoto } from '../lib/images.js';
import { useLang } from '../strings.js';

const Cup = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className="h-auto w-1/3">
    <path fill="currentColor" d="M10 26h36v12a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z" />
    <path fill="none" stroke="currentColor" strokeWidth="4" d="M46 30h3a6 6 0 0 1 0 12h-5" />
    <path fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" d="M22 8c-4 5 4 7 0 13M32 8c-4 5 4 7 0 13" />
  </svg>
);

// Always the real picture (never an icon in place of one). The icon only appears if the picture fails to load.
export default function ProductImage({ product, small = false, eager = false }) {
  const { pick } = useLang();
  const [broken, setBroken] = useState(false);
  const box = small ? 'h-14 w-14 flex-none rounded-md' : 'aspect-[4/3] w-full';
  return (
    <div className={`relative grid place-items-center overflow-hidden bg-sf2 text-cu ${box}`}>
      {broken ? <Cup /> : (
        <img
          src={productPhoto(product)} alt={small ? '' : pick(product.n)} loading={eager ? 'eager' : 'lazy'} decoding="async"
          width={small ? 56 : 600} height={small ? 56 : 450} onError={() => setBroken(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      )}
    </div>
  );
}
