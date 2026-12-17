import { DataSource } from 'typeorm';
import { Order } from '../../domain/order/order';
import { OrderId } from '../../domain/order/order-id';
import { OrderLine } from '../../domain/order/order-line';
import { Quantity } from '../../domain/order/quantity';
import { Money } from '../../domain/order/money';
import { TypeOrmOrderRepository } from './typeorm-order.repository';
import { DomainEvent } from '../../shared/domain/domain-event';
import { createTestDataSource } from '../database/test-database';
import { TypeOrmUnitOfWork } from '../database/typeorm-unit-of-work';

const anOrder = (): Order =>
  Order.place({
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
    placedAt: new Date('2026-01-01T10:00:00Z'),
  });

describe('TypeOrmOrderRepository (integration)', () => {
  let dataSource: DataSource;
  let repository: TypeOrmOrderRepository;

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    repository = new TypeOrmOrderRepository(new TypeOrmUnitOfWork(dataSource));
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE orders, outbox_messages');
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('saves and loads an order with its lines', async () => {
    const order = anOrder();
    await repository.save(order);

    const loaded = await repository.findById(order.id);

    expect(loaded).not.toBeNull();
    expect(loaded?.status).toBe('PENDING');
    expect(loaded?.customerId).toBe(order.customerId);
    expect(loaded?.lines).toHaveLength(2);
    expect(loaded?.total.equals(Money.create(2500, 'EUR'))).toBe(true);
    expect(loaded?.placedAt).toEqual(new Date('2026-01-01T10:00:00Z'));
  });

  it('returns null for an unknown id', async () => {
    expect(await repository.findById(OrderId.generate())).toBeNull();
  });

  it('stores the order and its OrderPlaced message together', async () => {
    const order = anOrder();
    await repository.save(order);

    const messages = await dataSource.query(
      'SELECT routing_key, payload, published_at FROM outbox_messages',
    );

    expect(messages).toHaveLength(1);
    expect(messages[0].routing_key).toBe('ordering.order.placed');
    expect(messages[0].published_at).toBeNull();
    expect(messages[0].payload.orderId).toBe(order.id.value);
    expect(messages[0].payload.totalInCents).toBe(2500);
  });

  it('does not store the same event twice when the aggregate is saved again', async () => {
    const order = anOrder();
    await repository.save(order);
    await repository.save(order); // pullEvents() už vyprázdnil zoznam

    const [{ count }] = await dataSource.query('SELECT count(*)::int AS count FROM outbox_messages');
    expect(count).toBe(1);
  });

  it('rolls back the order when the outbox write fails', async () => {
    const order = anOrder();
    // vynútená chyba: routing_key má limit 200 znakov
    (order as unknown as { addEvent(event: DomainEvent): void }).addEvent({
      type: 'x'.repeat(300),
      occurredAt: new Date(),
    });

    await expect(repository.save(order)).rejects.toThrow();

    expect(await repository.findById(order.id)).toBeNull();
    expect(await dataSource.query('SELECT 1 FROM outbox_messages')).toHaveLength(0);
  });

});
