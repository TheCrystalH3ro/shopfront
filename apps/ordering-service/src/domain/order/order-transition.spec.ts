import { DomainError } from '../../shared/domain/domain-error';
import { OrderCancelled } from './events/order-cancelled.event';
import { OrderConfirmed } from './events/order-confirmed.event';
import { OrderRejected } from './events/order-rejected.event';
import { Money } from './money';
import { Order } from './order';
import { OrderId } from './order-id';
import { OrderLine } from './order-line';
import { Quantity } from './quantity';

const NOW = new Date('2026-01-01T10:00:00Z');

const aPendingOrder = (): Order => {
  const order = Order.place({
    id: OrderId.generate(),
    customerId: '8b0a3c58-6d3e-4f64-9f3e-5a9f6a0c1b11',
    lines: [
      OrderLine.create({
        productId: 'p1',
        sku: 'SKU-1',
        quantity: Quantity.create(1),
        unitPrice: Money.create(1000, 'EUR'),
      }),
    ],
    placedAt: NOW,
  });
  order.pullEvents(); // zahodíme OrderPlaced, zaujímajú nás nasledujúce udalosti
  return order;
};

describe('Order saga transitions', () => {
  it('follows the happy path PENDING -> AWAITING_PAYMENT -> CONFIRMED', () => {
    const order = aPendingOrder();

    expect(order.markStockReserved()).toBe(true);
    expect(order.status).toBe('AWAITING_PAYMENT');
    expect(order.confirm(NOW)).toBe(true);
    expect(order.status).toBe('CONFIRMED');
    expect(order.pullEvents()[0]).toBeInstanceOf(OrderConfirmed);
  });

  it('rejects the order with a reason when stock is rejected', () => {
    const order = aPendingOrder();

    expect(order.markStockRejected('INSUFFICIENT_STOCK:p1', NOW)).toBe(true);

    expect(order.status).toBe('REJECTED');
    expect(order.failureReason).toBe('INSUFFICIENT_STOCK:p1');
    expect(order.pullEvents()[0]).toBeInstanceOf(OrderRejected);
  });

  it('compensates: AWAITING_PAYMENT -> CANCELLING -> CANCELLED', () => {
    const order = aPendingOrder();
    order.markStockReserved();

    expect(order.startCancellation('PAYMENT_FAILED:CARD_DECLINED')).toBe(true);
    expect(order.status).toBe('CANCELLING');
    expect(order.pullEvents()).toHaveLength(0); // zatiaľ nikto nič nevie
    expect(order.completeCancellation(NOW)).toBe(true);

    expect(order.status).toBe('CANCELLED');
    expect(order.pullEvents()[0]).toBeInstanceOf(OrderCancelled);
  });

  it('treats a repeated message in the same state as a no-op without a second event', () => {
    const order = aPendingOrder();
    order.markStockReserved();

    expect(order.markStockReserved()).toBe(false); // druhé StockReserved za sebou

    order.confirm(NOW);
    order.pullEvents();

    expect(order.confirm(NOW)).toBe(false); // druhé PaymentSucceeded za sebou
    expect(order.pullEvents()).toHaveLength(0);
  });

  it('refuses a stale message that arrives after the process has moved on', () => {
    const order = aPendingOrder();
    order.markStockReserved();
    order.confirm(NOW);

    expect(() => order.markStockReserved()).toThrow(DomainError);
    expect(order.status).toBe('CONFIRMED'); // stav sa nezmenil
  });

  it('refuses a transition that does not fit the process', () => {
    const order = aPendingOrder();

    expect(() => order.confirm(NOW)).toThrow(DomainError); // platba bez rezervácie
    expect(() => order.completeCancellation(NOW)).toThrow(DomainError);
    expect(order.status).toBe('PENDING');
  });

  it('cannot be confirmed after it was rejected', () => {
    const order = aPendingOrder();
    order.markStockRejected('X', NOW);

    expect(() => order.confirm(NOW)).toThrow(DomainError);
  });
});