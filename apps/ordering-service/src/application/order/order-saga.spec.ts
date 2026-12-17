import { PROCESS_PAYMENT, RELEASE_STOCK } from '@shopfront/contracts';
import { DomainError } from '../../shared/domain/domain-error';
import type { DomainEvent } from '../../shared/domain/domain-event';
import { NotFoundError } from '../../shared/domain/not-found-error';
import { OrderCancelled } from '../../domain/order/events/order-cancelled.event';
import { OrderConfirmed } from '../../domain/order/events/order-confirmed.event';
import { OrderRejected } from '../../domain/order/events/order-rejected.event';
import { Money } from '../../domain/order/money';
import { Order } from '../../domain/order/order';
import { OrderId } from '../../domain/order/order-id';
import { OrderLine } from '../../domain/order/order-line';
import type { OrderRepository } from '../../domain/order/order-repository';
import { Quantity } from '../../domain/order/quantity';
import type { Clock } from '../ports/clock';
import type { MessageOutbox, OutgoingMessage } from '../ports/message-outbox';
import { OrderSaga } from './order-saga';

const NOW = new Date('2026-01-01T10:00:00Z');
const clock: Clock = { now: () => NOW };

class InMemoryOrderRepository implements OrderRepository {
  readonly store = new Map<string, Order>();
  readonly events: DomainEvent[] = [];

  async save(order: Order): Promise<void> {
    this.events.push(...order.pullEvents()); // udalosti vzniknú až pri save()
    this.store.set(order.id.value, order);
  }
  async findById(id: OrderId): Promise<Order | null> {
    return this.store.get(id.value) ?? null;
  }
  async findForUpdate(id: OrderId): Promise<Order | null> {
    return this.findById(id);
  }
}

class FakeOutbox implements MessageOutbox {
  readonly messages: OutgoingMessage[] = [];

  async add(message: OutgoingMessage): Promise<void> {
    this.messages.push(message);
  }
  ofType(type: string): OutgoingMessage[] {
    return this.messages.filter((m) => m.type === type);
  }
}

describe('OrderSaga', () => {
  let repo: InMemoryOrderRepository;
  let outbox: FakeOutbox;
  let saga: OrderSaga;

  beforeEach(() => {
    repo = new InMemoryOrderRepository();
    outbox = new FakeOutbox();
    saga = new OrderSaga(repo, outbox, clock);
  });

  /** A PENDING order (2 x 1000 + 1 x 500 = 2500 EUR), as if OrderPlaced had been published already. */
  const aPendingOrder = (): string => {
    const order = Order.place({
      id: OrderId.generate(),
      customerId: '8b0a3c58-6d3e-4f64-9f3e-5a9f6a0c1b11',
      lines: [
        OrderLine.create({
          productId: 'p1',
          sku: 'SKU-1',
          quantity: Quantity.create(2),
          unitPrice: Money.create(1000, 'EUR'),
        }),
        OrderLine.create({
          productId: 'p2',
          sku: 'SKU-2',
          quantity: Quantity.create(1),
          unitPrice: Money.create(500, 'EUR'),
        }),
      ],
      placedAt: NOW,
    });
    order.pullEvents();
    repo.store.set(order.id.value, order);
    return order.id.value;
  };

  const statusOf = (id: string) => repo.store.get(id)?.status;

  describe('onStockReserved', () => {
    it('awaits payment and queues exactly one ProcessPayment command with the order total', async () => {
      const id = aPendingOrder();

      await saga.onStockReserved(id);

      expect(statusOf(id)).toBe('AWAITING_PAYMENT');
      expect(outbox.ofType(PROCESS_PAYMENT)).toHaveLength(1);
      expect(outbox.ofType(PROCESS_PAYMENT)[0].payload).toEqual({
        orderId: id,
        amountInCents: 2500,
        currency: 'EUR',
      });
    });

    it('does not queue a second command when the same reply is handled twice', async () => {
      const id = aPendingOrder();

      await saga.onStockReserved(id);
      await saga.onStockReserved(id);

      expect(outbox.ofType(PROCESS_PAYMENT)).toHaveLength(1);
    });
  });

  describe('onStockRejected', () => {
    it('rejects the order with a reason and compensates nothing', async () => {
      const id = aPendingOrder();

      await saga.onStockRejected(id, [{ productId: 'p1', reason: 'INSUFFICIENT_STOCK' }]);

      expect(statusOf(id)).toBe('REJECTED');
      expect(repo.store.get(id)?.failureReason).toBe('INSUFFICIENT_STOCK:p1');
      expect(outbox.messages).toHaveLength(0); // sklad sa nezmenil, nie je čo vracať
      expect(repo.events[0]).toBeInstanceOf(OrderRejected);
    });

    it('joins several reasons into one failure reason', async () => {
      const id = aPendingOrder();

      await saga.onStockRejected(id, [
        { productId: 'p1', reason: 'INSUFFICIENT_STOCK' },
        { productId: 'p2', reason: 'UNKNOWN_PRODUCT' },
      ]);

      expect(repo.store.get(id)?.failureReason).toBe('INSUFFICIENT_STOCK:p1,UNKNOWN_PRODUCT:p2');
    });
  });

  describe('onPaymentSucceeded', () => {
    it('confirms an order that awaits payment', async () => {
      const id = aPendingOrder();
      await saga.onStockReserved(id);

      await saga.onPaymentSucceeded(id);

      expect(statusOf(id)).toBe('CONFIRMED');
      expect(repo.events[0]).toBeInstanceOf(OrderConfirmed);
    });

    it('refuses a payment result for an order that has no reserved stock yet', async () => {
      const id = aPendingOrder();

      await expect(saga.onPaymentSucceeded(id)).rejects.toThrow(DomainError);

      expect(statusOf(id)).toBe('PENDING');
      expect(repo.events).toHaveLength(0);
    });
  });

  describe('compensation after a failed payment', () => {
    it('starts cancelling and queues exactly one ReleaseStock command', async () => {
      const id = aPendingOrder();
      await saga.onStockReserved(id);

      await saga.onPaymentFailed(id, 'CARD_DECLINED');

      expect(statusOf(id)).toBe('CANCELLING');
      expect(repo.store.get(id)?.failureReason).toBe('PAYMENT_FAILED:CARD_DECLINED');
      expect(outbox.ofType(RELEASE_STOCK)).toHaveLength(1);
      expect(outbox.ofType(RELEASE_STOCK)[0].payload).toEqual({ orderId: id });
      expect(repo.events).toHaveLength(0); // zákazník sa zatiaľ nič nedozvedel
    });

    it('does not queue a second ReleaseStock when the failure is handled twice', async () => {
      const id = aPendingOrder();
      await saga.onStockReserved(id);

      await saga.onPaymentFailed(id, 'CARD_DECLINED');
      await saga.onPaymentFailed(id, 'CARD_DECLINED');

      expect(outbox.ofType(RELEASE_STOCK)).toHaveLength(1);
    });

    it('completes the cancellation once the stock is released', async () => {
      const id = aPendingOrder();
      await saga.onStockReserved(id);
      await saga.onPaymentFailed(id, 'CARD_DECLINED');

      await saga.onStockReleased(id);

      expect(statusOf(id)).toBe('CANCELLED');
      const [event] = repo.events as OrderCancelled[];
      expect(event).toBeInstanceOf(OrderCancelled);
      expect(event.reason).toBe('PAYMENT_FAILED:CARD_DECLINED');
    });

    it('refuses StockReleased when no cancellation was started', async () => {
      const id = aPendingOrder();
      await saga.onStockReserved(id);

      await expect(saga.onStockReleased(id)).rejects.toThrow(DomainError);

      expect(statusOf(id)).toBe('AWAITING_PAYMENT');
    });

    it('refuses a late successful payment once the cancellation started', async () => {
      // Známa medzera: peniaze by sa stiahli, ale objednávka je už zrušená. Tu by bol potrebný refund.
      const id = aPendingOrder();
      await saga.onStockReserved(id);
      await saga.onPaymentFailed(id, 'TIMEOUT');

      await expect(saga.onPaymentSucceeded(id)).rejects.toThrow(DomainError);

      expect(statusOf(id)).toBe('CANCELLING');
    });
  });

  it('fails with NotFoundError for an unknown order', async () => {
    await expect(saga.onStockReserved(OrderId.generate().value)).rejects.toThrow(NotFoundError);
  });
});