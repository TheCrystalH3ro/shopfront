import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import type { Clock } from '../../application/ports/clock';
import { ReserveStockCommand } from '../../application/stock/reserve-stock.command';
import { ReserveStockHandler } from '../../application/stock/reserve-stock.handler';
import { createTestDataSource } from '../database/test-database';
import { TypeOrmUnitOfWork } from '../database/typeorm-unit-of-work';
import { TypeOrmReservationRepository } from '../persistence/typeorm-reservation.repository';
import { TypeOrmStockItemRepository } from '../persistence/typeorm-stock-item.repository';
import { InboxProcessor } from './inbox-processor';
import { ReleaseStockCommand } from '../../application/stock/release-stock.command';
import { ReleaseStockHandler } from '../../application/stock/release-stock.handler';

const CONSUMER = 'test-consumer';
const fixedClock: Clock = { now: () => new Date('2026-01-01T10:00:00Z') };

describe('reserve stock pipeline (integration)', () => {
  let dataSource: DataSource;
  let inbox: InboxProcessor;
  let handler: ReserveStockHandler;
  let releaseHandler: ReleaseStockHandler;

  const seedStock = async (productId: string, onHand: number) => {
    await dataSource.query(
      `INSERT INTO stock_items (product_id, sku, on_hand, reserved) VALUES ($1, $2, $3, 0)`,
      [productId, `SKU-${productId.slice(0, 6)}`, onHand],
    );
  };

  const deliver = (messageId: string, orderId: string, productId: string, quantity: number) =>
    inbox.process(CONSUMER, messageId, () =>
      handler.execute(new ReserveStockCommand(orderId, [{ productId, quantity }])),
    );

  const release = (messageId: string, orderId: string) =>
    inbox.process(CONSUMER, messageId, () => releaseHandler.execute(new ReleaseStockCommand(orderId)));

  const reservedOf = async (productId: string): Promise<number> => {
    const [row] = await dataSource.query(
      'SELECT reserved FROM stock_items WHERE product_id = $1',
      [productId],
    );
    return row.reserved;
  };

  const count = async (table: string, where = 'true'): Promise<number> => {
    const [row] = await dataSource.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`);
    return row.n;
  };

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    const uow = new TypeOrmUnitOfWork(dataSource);
    const reservationRepository = new TypeOrmReservationRepository(uow);
    const stockRepository = new TypeOrmStockItemRepository(uow);
    inbox = new InboxProcessor(uow);
    handler = new ReserveStockHandler(
      reservationRepository,
      stockRepository,
      fixedClock,
    );
    releaseHandler = new ReleaseStockHandler(
      reservationRepository,
      stockRepository,
      fixedClock
    );
  });

  beforeEach(async () => {
    await dataSource.query(
      'TRUNCATE TABLE stock_items, reservations, inbox_messages, outbox_messages',
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  it('reserves stock, records the message and writes StockReserved to the outbox', async () => {
    const productId = randomUUID();
    await seedStock(productId, 10);

    const result = await deliver(randomUUID(), randomUUID(), productId, 3);

    expect(result).toBe('processed');
    expect(await reservedOf(productId)).toBe(3);
    expect(await count('inbox_messages')).toBe(1);
    expect(await count('outbox_messages', `routing_key = 'inventory.stock.reserved'`)).toBe(1);
  });

  it('ignores a duplicate delivery of the same message', async () => {
    const productId = randomUUID();
    const messageId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 10);

    await deliver(messageId, orderId, productId, 3);
    const second = await deliver(messageId, orderId, productId, 3);

    expect(second).toBe('duplicate');
    expect(await reservedOf(productId)).toBe(3); // nie 6
    expect(await count('reservations')).toBe(1);
    expect(await count('outbox_messages')).toBe(1);
  });

  it('does not reserve twice for the same order even when the message id differs', async () => {
    const productId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 10);

    await deliver(randomUUID(), orderId, productId, 3);
    const second = await deliver(randomUUID(), orderId, productId, 3);

    expect(second).toBe('processed'); // inbox ju nepoznal...
    expect(await reservedOf(productId)).toBe(3); // ...ale prirodzený kľúč ju zastavil
    expect(await count('outbox_messages')).toBe(1);
  });

  it('turns insufficient stock into a StockRejected event, not an error', async () => {
    const productId = randomUUID();
    await seedStock(productId, 2);

    const result = await deliver(randomUUID(), randomUUID(), productId, 5);

    expect(result).toBe('processed');
    expect(await reservedOf(productId)).toBe(0);
    expect(await count('reservations', `status = 'REJECTED'`)).toBe(1);
    expect(await count('outbox_messages', `routing_key = 'inventory.stock.rejected'`)).toBe(1);
  });

  it('rolls back everything, including the inbox record, when processing fails', async () => {
    const productId = randomUUID();
    const messageId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 10);

    await expect(
      inbox.process(CONSUMER, messageId, async () => {
        await handler.execute(new ReserveStockCommand(orderId, [{ productId, quantity: 3 }]));
        throw new Error('crash before commit');
      }),
    ).rejects.toThrow('crash before commit');

    expect(await reservedOf(productId)).toBe(0);
    expect(await count('inbox_messages')).toBe(0);
    expect(await count('reservations')).toBe(0);
    expect(await count('outbox_messages')).toBe(0);

    // redelivery of the same message must now succeed
    expect(await deliver(messageId, orderId, productId, 3)).toBe('processed');
    expect(await reservedOf(productId)).toBe(3);
  });

  it('processes a message only once when two copies arrive at the same time', async () => {
    const productId = randomUUID();
    const messageId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 10);

    const results = await Promise.all([
      deliver(messageId, orderId, productId, 3),
      deliver(messageId, orderId, productId, 3),
    ]);

    expect([...results].sort()).toEqual(['duplicate', 'processed']);
    expect(await reservedOf(productId)).toBe(3);
  });

  it('never oversells when two orders compete for the last unit', async () => {
    const productId = randomUUID();
    await seedStock(productId, 1);

    await Promise.allSettled([
      deliver(randomUUID(), randomUUID(), productId, 1),
      deliver(randomUUID(), randomUUID(), productId, 1),
    ]);

    expect(await reservedOf(productId)).toBe(1);
    expect(await count('reservations', `status = 'RESERVED'`)).toBe(1);
  });

  it('releases a reservation and returns the units to stock', async () => {
    const productId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 10);
    await deliver(randomUUID(), orderId, productId, 3);

    await release(randomUUID(), orderId);

    expect(await reservedOf(productId)).toBe(0);
    expect(await count('reservations', `status = 'RELEASED'`)).toBe(1);
    expect(await count('outbox_messages', `routing_key = 'inventory.stock.released'`)).toBe(1);
  });

  it('releases only once even if the command arrives twice', async () => {
    const productId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 10);
    await deliver(randomUUID(), orderId, productId, 3);

    await release(randomUUID(), orderId);
    await release(randomUUID(), orderId); // iné messageId, rovnaký účel

    expect(await reservedOf(productId)).toBe(0); // nie -3
    expect(await count('outbox_messages', `routing_key = 'inventory.stock.released'`)).toBe(1);
  });

  it('does nothing when releasing an order that has no reservation', async () => {
    const result = await release(randomUUID(), randomUUID());

    expect(result).toBe('processed');
    expect(await count('outbox_messages')).toBe(0);
  });

  it('does not touch stock when the reservation was rejected', async () => {
    const productId = randomUUID();
    const orderId = randomUUID();
    await seedStock(productId, 2);
    await deliver(randomUUID(), orderId, productId, 5); // REJECTED

    await release(randomUUID(), orderId);

    expect(await reservedOf(productId)).toBe(0);
    expect(await count('reservations', `status = 'REJECTED'`)).toBe(1);
    expect(await count('outbox_messages', `routing_key = 'inventory.stock.released'`)).toBe(0);
  });
});