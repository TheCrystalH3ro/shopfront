import { DomainError } from '../../shared/domain/domain-error';
import { StockItem } from './stock-item';

const stockItem = (onHand: number, reserved = 0): StockItem =>
  StockItem.reconstitute({ productId: 'p1', sku: 'SKU-P1', onHand, reserved, version: 1 });

/** Runs `action` and returns the code of the DomainError it throws (undefined if it does not throw). */
const errorCodeOf = (action: () => unknown): string | undefined => {
  try {
    action();
  } catch (error) {
    return (error as DomainError).code;
  }
  return undefined;
};

describe('StockItem', () => {
  describe('available and canReserve', () => {
    it('computes available as on hand minus reserved', () => {
      expect(stockItem(10, 3).available).toBe(7);
    });

    it('allows reserving up to the available quantity and not more', () => {
      const item = stockItem(10, 3); // available = 7

      expect(item.canReserve(7)).toBe(true);
      expect(item.canReserve(8)).toBe(false);
    });

    it.each([[0], [-1], [1.5]])('refuses to reserve the invalid quantity %s', (quantity) => {
      expect(stockItem(10).canReserve(quantity)).toBe(false);
    });
  });

  describe('reserve', () => {
    it('increases the reserved quantity', () => {
      const item = stockItem(10);

      item.reserve(4);

      expect(item.reserved).toBe(4);
      expect(item.onHand).toBe(10);
      expect(item.available).toBe(6);
    });

    it('allows reserving everything that is available', () => {
      const item = stockItem(5);

      item.reserve(5);

      expect(item.available).toBe(0);
    });

    it('throws INSUFFICIENT_STOCK and keeps the state when there is not enough', () => {
      const item = stockItem(5, 3); // available = 2

      expect(errorCodeOf(() => item.reserve(3))).toBe('INSUFFICIENT_STOCK');
      expect(item.reserved).toBe(3);
    });

    it.each([[0], [-1], [1.5]])('throws QUANTITY_INVALID for %s', (quantity) => {
      expect(errorCodeOf(() => stockItem(10).reserve(quantity))).toBe('QUANTITY_INVALID');
    });

    it('does not touch the version (that is the repository job)', () => {
      const item = stockItem(10);

      item.reserve(1);

      expect(item.version).toBe(1);
    });
  });

  describe('release', () => {
    it('decreases the reserved quantity and makes the units available again', () => {
      const item = stockItem(10, 4);

      item.release(3);

      expect(item.reserved).toBe(1);
      expect(item.available).toBe(9);
    });

    it('allows releasing everything that is reserved', () => {
      const item = stockItem(10, 4);

      item.release(4);

      expect(item.reserved).toBe(0);
    });

    it('throws RELEASE_INVALID when releasing more than is reserved, and keeps the state', () => {
      const item = stockItem(10, 2);

      expect(errorCodeOf(() => item.release(3))).toBe('RELEASE_INVALID');
      expect(item.reserved).toBe(2);
    });

    it.each([[0], [-1], [1.5]])('throws RELEASE_INVALID for %s', (quantity) => {
      expect(errorCodeOf(() => stockItem(10, 5).release(quantity))).toBe('RELEASE_INVALID');
    });
  });

  it('returns to the original state after reserve followed by release', () => {
    const item = stockItem(10, 2);

    item.reserve(5);
    item.release(5);

    expect(item.reserved).toBe(2);
    expect(item.available).toBe(8);
  });
});