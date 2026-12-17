import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartLine } from '@/lib/types';

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  addLine: (line: CartLine) => void;
  updateQuantity: (productId: string, size: string | null, color: string | null, quantity: number) => void;
  removeLine: (productId: string, size: string | null, color: string | null) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const STORAGE_KEY = 'maison-adan-belle-cart-v1';

function sameLine(a: Pick<CartLine, 'product_id' | 'size' | 'color'>, b: CartLine) {
  return a.product_id === b.product_id && (a.size ?? null) === (b.size ?? null) && (a.color ?? null) === (b.color ?? null);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const addLine = useCallback((line: CartLine) => {
    setLines((prev) => {
      const existing = prev.find((l) => sameLine(line, l));
      if (existing) {
        return prev.map((l) =>
          sameLine(line, l)
            ? { ...l, quantity: Math.min(l.quantity + line.quantity, Math.max(l.stock, 1)) }
            : l
        );
      }
      return [...prev, line];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, size: string | null, color: string | null, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => !sameLine({ product_id: productId, size, color }, l))
        : prev.map((l) => (sameLine({ product_id: productId, size, color }, l) ? { ...l, quantity } : l))
    );
  }, []);

  const removeLine = useCallback((productId: string, size: string | null, color: string | null) => {
    setLines((prev) => prev.filter((l) => !sameLine({ product_id: productId, size, color }, l)));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((n, l) => n + l.price * l.quantity, 0),
      addLine,
      updateQuantity,
      removeLine,
      clear,
    }),
    [lines, addLine, updateQuantity, removeLine, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
