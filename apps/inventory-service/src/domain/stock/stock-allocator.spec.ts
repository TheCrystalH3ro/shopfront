import { DomainError } from '../../shared/domain/domain-error';
import { StockRejected } from './events/stock-rejected.event';
import { StockReserved } from './events/stock-reserved.event';
import { allocateStock } from './stock-allocator';
import { StockItem } from './stock-item';

const NOW = new Date('2026-01-01T10:00:00Z');

const item = (productId: string, onHand: number, reserved = 0) =>
  StockItem.reconstitute({ productId, sku: `SKU-${productId}`, onHand, reserved, version: 1 });

const allocate = (
  requested: Array<{ productId: string; quantity: number }>,
  items: StockItem[],
) => allocateStock({ orderId: 'order-1', requested, items, now: NOW });

describe('allocateStock', () => {
  it('makes a reservation when there is enough stock', () => {
    const shirt = item('shirt', 10);

    const { reservation, changed } = allocate([{ productId: 'shirt', quantity: 3 }], [shirt]);

    expect(reservation.status).toBe('RESERVED');
    expect(reservation.orderId).toBe('order-1');
    expect(reservation.createdAt).toEqual(NOW);
    expect(shirt.reserved).toBe(3);
    expect(shirt.available).toBe(7);
    expect(changed).toHaveLength(1);
    expect(changed[0]).toBe(shirt);
    expect(reservation.pullEvents()[0]).toBeInstanceOf(StockReserved);
  });

  it('reserves exactly the last available units', () => {
    const shirt = item('shirt', 5);

    const { reservation } = allocate([{ productId: 'shirt', quantity: 5 }], [shirt]);

    expect(reservation.status).toBe('RESERVED');
    expect(shirt.available).toBe(0);
  });

  it('rejects the allocation when there is not enough stock', () => {
    const shirt = item('shirt', 2);

    const { reservation, changed } = allocate([{ productId: 'shirt', quantity: 5 }], [shirt]);

    expect(reservation.status).toBe('REJECTED');
    expect(reservation.reasons).toEqual([{ productId: 'shirt', reason: 'INSUFFICIENT_STOCK' }]);
    expect(changed).toHaveLength(0);
    expect(shirt.reserved).toBe(0);
    expect(reservation.pullEvents()[0]).toBeInstanceOf(StockRejected);
  });

  it('counts units that are already reserved as unavailable', () => {
    const shirt = item('shirt', 10, 8); // available = 2

    const { reservation } = allocate([{ productId: 'shirt', quantity: 3 }], [shirt]);

    expect(reservation.status).toBe('REJECTED');
    expect(shirt.reserved).toBe(8);
  });

  it('changes no item when at least one line cannot be fulfilled', () => {
    const shirt = item('shirt', 10);
    const mug = item('mug', 1);

    const { reservation, changed } = allocate(
      [
        { productId: 'shirt', quantity: 3 }, // sám by prešiel
        { productId: 'mug', quantity: 2 }, // tento nie
      ],
      [shirt, mug],
    );

    expect(reservation.status).toBe('REJECTED');
    expect(reservation.reasons).toEqual([{ productId: 'mug', reason: 'INSUFFICIENT_STOCK' }]);
    expect(changed).toHaveLength(0);
    expect(shirt.reserved).toBe(0); // all-or-nothing: ani prvý riadok sa nezmenil
    expect(mug.reserved).toBe(0);
  });

  it('rejects an unknown product', () => {
    const shirt = item('shirt', 10);

    const { reservation, changed } = allocate([{ productId: 'ghost', quantity: 1 }], [shirt]);

    expect(reservation.status).toBe('REJECTED');
    expect(reservation.reasons).toEqual([{ productId: 'ghost', reason: 'UNKNOWN_PRODUCT' }]);
    expect(changed).toHaveLength(0);
  });

  it('reports every problem, not just the first one', () => {
    const mug = item('mug', 1);

    const { reservation } = allocate(
      [
        { productId: 'ghost', quantity: 1 },
        { productId: 'mug', quantity: 5 },
      ],
      [mug],
    );

    expect(reservation.reasons).toEqual([
      { productId: 'ghost', reason: 'UNKNOWN_PRODUCT' },
      { productId: 'mug', reason: 'INSUFFICIENT_STOCK' },
    ]);
  });

  it('throws when the same product appears twice', () => {
    const shirt = item('shirt', 10);
    const request = [
      { productId: 'shirt', quantity: 1 },
      { productId: 'shirt', quantity: 2 },
    ];

    expect(() => allocate(request, [shirt])).toThrow(DomainError);
    expect(() => allocate(request, [shirt])).toThrow('Each product may appear only once');
    expect(shirt.reserved).toBe(0);
  });
});