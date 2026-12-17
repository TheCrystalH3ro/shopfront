import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { Payment } from '../../domain/payment/payment';
import { createTestDataSource } from '../database/test-database';
import { TypeOrmUnitOfWork } from '../database/typeorm-unit-of-work';
import { TypeOrmPaymentRepository } from './typeorm-payment.repository';
import { ConcurrencyError } from '../../shared/domain/concurrency-error';

const NOW = new Date('2026-01-01T10:00:00Z');

const aPayment = (orderId: string = randomUUID()): Payment =>
  Payment.start({ orderId, amountInCents: 5000, currency: 'EUR', now: NOW });

describe('TypeOrmPaymentRepository (integration)', () => {
  let dataSource: DataSource;
  let repository: TypeOrmPaymentRepository;

  const countRows = async (table: string, where = 'true'): Promise<number> => {
    const [row] = await dataSource.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`);
    return row.n;
  };

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    repository = new TypeOrmPaymentRepository(new TypeOrmUnitOfWork(dataSource));
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE payments, outbox_messages');
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  it('adds a payment and finds it by order id', async () => {
    const payment = aPayment();

    expect(await repository.add(payment)).toBe(true);

    const loaded = await repository.findByOrderId(payment.orderId);
    expect(loaded?.id).toBe(payment.id);
    expect(loaded?.status).toBe('PENDING');
    expect(loaded?.amountInCents).toBe(5000);
    expect(loaded?.createdAt).toEqual(NOW);
  });

  it('returns null for an unknown order', async () => {
    expect(await repository.findByOrderId(randomUUID())).toBeNull();
  });

  it('refuses a second payment for the same order and keeps the first one', async () => {
    const orderId = randomUUID();
    const first = aPayment(orderId);
    const second = aPayment(orderId); // iné id, rovnaká objednávka

    expect(await repository.add(first)).toBe(true);
    expect(await repository.add(second)).toBe(false);

    expect(await countRows('payments')).toBe(1);
    expect((await repository.findByOrderId(orderId))?.id).toBe(first.id);
  });

  it('stores a success together with PaymentSucceeded in the outbox and bumps the version', async () => {
    const payment = aPayment();
    await repository.add(payment);
    const loaded = (await repository.findByOrderId(payment.orderId))!;

    loaded.succeed('tx-1', NOW);
    await repository.update(loaded);

    const [row] = await dataSource.query(
      'SELECT status, transaction_id, version FROM payments WHERE order_id = $1',
      [payment.orderId],
    );
    expect(row).toEqual({ status: 'SUCCEEDED', transaction_id: 'tx-1', version: 2 });

    const [message] = await dataSource.query('SELECT routing_key, payload FROM outbox_messages');
    expect(message.routing_key).toBe('payment.payment.succeeded');
    expect(message.payload).toMatchObject({ orderId: payment.orderId, transactionId: 'tx-1' });
  });

  it('stores a failure together with PaymentFailed in the outbox', async () => {
    const payment = aPayment();
    await repository.add(payment);
    const loaded = (await repository.findByOrderId(payment.orderId))!;

    loaded.fail('CARD_DECLINED', NOW);
    await repository.update(loaded);

    const [row] = await dataSource.query(
      'SELECT status, failure_reason FROM payments WHERE order_id = $1',
      [payment.orderId],
    );
    expect(row).toEqual({ status: 'FAILED', failure_reason: 'CARD_DECLINED' });
    expect(await countRows('outbox_messages', `routing_key = 'payment.payment.failed'`)).toBe(1);
  });

  it('refuses a second decision made on a stale copy and writes no extra outbox message', async () => {
    const payment = aPayment();
    await repository.add(payment);
    const copyA = (await repository.findByOrderId(payment.orderId))!;
    const copyB = (await repository.findByOrderId(payment.orderId))!;

    copyA.succeed('tx-1', NOW);
    await repository.update(copyA);
    copyB.fail('CARD_DECLINED', NOW);

    await expect(repository.update(copyB)).rejects.toThrow(ConcurrencyError);

    const [row] = await dataSource.query(
      'SELECT status FROM payments WHERE order_id = $1',
      [payment.orderId],
    );
    expect(row.status).toBe('SUCCEEDED');
    expect(await countRows('outbox_messages')).toBe(1);
  });
});