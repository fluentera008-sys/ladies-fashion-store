import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

interface Props {
  product: Product;
  wished?: boolean;
  onToggleWish?: (productId: string) => void;
}

export default function ProductCard({ product, wished, onToggleWish }: Props) {
  const { addLine } = useCart();
  const { user } = useAuth();
  const [added, setAdded] = useState(false);
  const image = product.product_images?.[0]?.url ?? null;
  const effectivePrice = product.discount_price ?? product.price;
  const onSale = product.discount_price != null && product.discount_price < product.price;
  const soldOut = product.stock <= 0;

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (soldOut) return;
    addLine({
      product_id: product.id,
      name: product.name,
      slug: product.slug,
      image,
      price: effectivePrice,
      quantity: 1,
      size: product.sizes[0] ?? null,
      color: product.colors[0] ?? null,
      stock: product.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  async function toggleWish(e: React.MouseEvent) {
    e.preventDefault();
    if (!user || !onToggleWish) return;
    onToggleWish(product.id);
  }

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-xl bg-neutral-100 aspect-[3/4]">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-neutral-500 text-sm">Maison Adan Belle</div>
        )}

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {onSale && (
            <span className="rounded-full bg-red-900/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white">
              Sale
            </span>
          )}
          {product.is_new && (
            <span className="rounded-full bg-neutral-900/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white">
              New
            </span>
          )}
          {soldOut && (
            <span className="rounded-full bg-neutral-700/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white">
              Sold Out
            </span>
          )}
        </div>

        {user && (
          <button
            onClick={toggleWish}
            aria-label="Toggle wishlist"
            className={`absolute right-3 top-3 rounded-full p-2 bg-neutral-900/80 backdrop-blur shadow transition-all hover:scale-110 ${wished ? 'text-red-400' : 'text-neutral-300'}`}
          >
            <Heart className="w-4 h-4" fill={wished ? 'currentColor' : 'none'} />
          </button>
        )}

        <button
          onClick={quickAdd}
          disabled={soldOut}
          className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-lg bg-cream-50 py-2.5 text-xs uppercase tracking-widest text-neutral-900 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-amber-600 hover:text-white disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-400"
        >
          {soldOut ? 'Sold Out' : added ? <><ShoppingBag className="w-3.5 h-3.5" /> Added</> : 'Quick Add'}
        </button>
      </div>

      <div className="mt-3.5 space-y-1">
        {product.categories && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">{product.categories.name}</p>
        )}
        <h3 className="text-sm font-medium text-cream-50 leading-snug group-hover:text-amber-500 transition-colors">
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <span className={`text-sm ${onSale ? 'text-amber-500 font-medium' : 'text-cream-50'}`}>
            {formatPrice(effectivePrice)}
          </span>
          {onSale && (
            <span className="text-xs text-neutral-500 line-through">{formatPrice(product.price)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
