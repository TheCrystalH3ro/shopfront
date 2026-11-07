import { DomainError } from '../../shared/domain/domain-error';
import { OrderPlaced } from './events/order-placed.event';
import { Money } from './money';
import { Order } from './order';
import { OrderId } from './order-id';
import { OrderLine } from './order-line';
import { Quantity } from './quantity';

const line = (productId: string, qty: number, cents: number, currency = 'EUR') =>
  OrderLine.create({
    productId,
    sku: `SKU-${productId}`,
    quantity: Quantity.create(qty),
    unitPrice: Money.create(cents, currency),
  });

const place = (lines: OrderLine[]) =>
  Order.place({
    id: OrderId.generate(),
    customerId: '8b0a3c58-6d3e-4f64-9f3e-5a9f6a0c1b11',
    lines,
    placedAt: new Date('2026-01-01T10:00:00Z'),
  });

describe('Order', () => {
  it('starts PENDING, computes total and records OrderPlaced', () => {
    const order = place([line('a', 2, 1000), line('b', 1, 500)]);

    expect(order.status).toBe('PENDING');
    expect(order.total.amountInCents).toBe(2500);

    const [event] = order.pullEvents() as OrderPlaced[];
    expect(event).toBeInstanceOf(OrderPlaced);
    expect(event.totalInCents).toBe(2500);
    expect(event.occurredAt).toEqual(new Date('2026-01-01T10:00:00Z'));
  });

  it('rejects an empty order', () => {
    expect(() => place([])).toThrow(DomainError);
  });

  it('rejects duplicate products and mixed currencies', () => {
    expect(() => place([line('a', 1, 100), line('a', 2, 100)])).toThrow(DomainError);
    expect(() => place([line('a', 1, 100), line('b', 1, 100, 'USD')])).toThrow(DomainError);
  });
});