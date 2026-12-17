import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { DomainError } from '../../shared/domain/domain-error';
import { OrderSaga } from '../../application/order/order-saga';
import type { Clock } from '../../application/ports/clock';
import { Money } from '../../domain/order/money';
import { Order } from '../../domain/order/order';
import { OrderId } from '../../domain/order/order-id';
import { OrderLine } from '../../domain/order/order-line';
import { Quantity } from '../../domain/order/quantity';
import { createTestDataSource } from '../database/test-database';
import { TypeOrmUnitOfWork } from '../database/typeorm-unit-of-work';
import { InboxProcessor } from '../messaging/inbox-processor';
import { TypeOrmMessageOutbox } from '../messaging/typeorm-message-outbox';
import { TypeOrmOrderRepository } from './typeorm-order.repository';

const CONSUMER = 'test-consumer';
const clock: Clock = { now: () => new Date('2026-01-01T10:00:00Z') };

describe('OrderSaga (integration)', () => {
  let dataSource: DataSource;
  let orders: TypeOrmOrderRepository;
  let saga: OrderSaga;
  let inbox: InboxProcessor;

  const placeOrder = async (): Promise<string> => {
    const order = Order.place({
      id: OrderId.generate(),
      customerId: randomUUID(),
      lines: [
        OrderLine.create({
          productId: randomUUID(),
          sku: 'SKU-1',
          quantity: Quantity.create(2),
          unitPrice: Money.create(1000, 'EUR'),
        }),
      ],
      placedAt: clock.now(),
    });
    await orders.save(order);
    return order.id.value;
  };

  const statusOf = async (id: string): Promise<string> => {
    const [row] = await dataSource.query('SELECT status FROM orders WHERE id = $1', [id]);
    return row.status;
  };

  const countOutbox = async (routingKey: string): Promise<number> => {
    const [row] = await dataSource.query(
      'SELECT count(*)::int AS n FROM outbox_messages WHERE routing_key = $1',
      [routingKey],
    );
    return row.n;
  };

  const countInbox = async (): Promise<number> => {
    const [row] = await dataSource.query('SELECT count(*)::int AS n FROM inbox_messages');
    return row.n;
  };

  const handle = (messageId: string, work: () => Promise<void>) =>
    inbox.process(CONSUMER, messageId, work);

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    const uow = new TypeOrmUnitOfWork(dataSource);
    orders = new TypeOrmOrderRepository(uow);
    saga = new OrderSaga(orders, new TypeOrmMessageOutbox(uow), clock);
    inbox = new InboxProcessor(uow);
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE orders, outbox_messages, inbox_messages');
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  it('changes the state, queues the next command and records the message in one transaction', async () => {
    const id = await placeOrder();

    const result = await handle(randomUUID(), () => saga.onStockReserved(id));

    expect(result).toBe('processed');
    expect(await statusOf(id)).toBe('AWAITING_PAYMENT');
    expect(await countOutbox('payment.command.process')).toBe(1);
    expect(await countInbox()).toBe(1);
  });

  it('ignores a duplicate delivery of the same message', async () => {
    const id = await placeOrder();
    const messageId = randomUUID();

    await handle(messageId, () => saga.onStockReserved(id));
    const second = await handle(messageId, () => saga.onStockReserved(id));

    expect(second).toBe('duplicate');
    expect(await countOutbox('payment.command.process')).toBe(1);
  });

  it('is protected by the state machine even when the message id differs', async () => {
    const id = await placeOrder();

    await handle(randomUUID(), () => saga.onStockReserved(id));
    await handle(randomUUID(), () => saga.onStockReserved(id)); // iný messageId, rovnaký fakt

    expect(await statusOf(id)).toBe('AWAITING_PAYMENT');
    expect(await countOutbox('payment.command.process')).toBe(1);
    expect(await countInbox()).toBe(2);
  });

  it('rolls back the state change, the command and the inbox record when processing fails', async () => {
    const id = await placeOrder();

    await expect(
      handle(randomUUID(), async () => {
        await saga.onStockReserved(id);
        throw new Error('crash before commit');
      }),
    ).rejects.toThrow('crash before commit');

    expect(await statusOf(id)).toBe('PENDING');
    expect(await countOutbox('payment.command.process')).toBe(0);
    expect(await countInbox()).toBe(0);
  });

  it('runs the whole compensation path and ends with a published OrderCancelled', async () => {
    const id = await placeOrder();

    await handle(randomUUID(), () => saga.onStockReserved(id));
    await handle(randomUUID(), () => saga.onPaymentFailed(id, 'CARD_DECLINED'));
    expect(await statusOf(id)).toBe('CANCELLING');
    expect(await countOutbox('inventory.command.release-stock')).toBe(1);

    await handle(randomUUID(), () => saga.onStockReleased(id));

    expect(await statusOf(id)).toBe('CANCELLED');
    expect(await countOutbox('ordering.order.cancelled')).toBe(1);
  });

  it('lets only one of two contradicting replies win thanks to the row lock', async () => {
    const id = await placeOrder();
    await handle(randomUUID(), () => saga.onStockReserved(id));

    const results = await Promise.allSettled([
      handle(randomUUID(), () => saga.onPaymentSucceeded(id)),
      handle(randomUUID(), () => saga.onPaymentFailed(id, 'CARD_DECLINED')),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(DomainError); // porazený vidí už zmenený stav

    const status = await statusOf(id);
    expect(['CONFIRMED', 'CANCELLING']).toContain(status);
    // príkaz na uvoľnenie skladu existuje práve vtedy, keď vyhrala vetva "platba zlyhala"
    expect(await countOutbox('inventory.command.release-stock')).toBe(status === 'CANCELLING' ? 1 : 0);
  });
});