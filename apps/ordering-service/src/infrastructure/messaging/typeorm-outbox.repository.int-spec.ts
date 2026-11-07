import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestDataSource } from '../database/test-database';
import type { OutboxMessage } from './outbox-message';
import { TypeOrmOutboxStore } from './typeorm-outbox.store';

describe('TypeOrmOutboxStore (integration)', () => {
  let dataSource: DataSource;
  let store: TypeOrmOutboxStore;

  const insertMessage = async (routingKey: string): Promise<string> => {
    const id = randomUUID();
    await dataSource.query(
      `INSERT INTO outbox_messages (id, routing_key, payload, occurred_at)
       VALUES ($1, $2, $3, now())`,
      [id, routingKey, JSON.stringify({ key: routingKey })],
    );
    return id;
  };

  const publishedIds = async (): Promise<string[]> => {
    const rows = await dataSource.query(
      'SELECT id FROM outbox_messages WHERE published_at IS NOT NULL ORDER BY seq',
    );
    return rows.map((r: { id: string }) => r.id);
  };

  const pendingCount = async (): Promise<number> => {
    const [{ count }] = await dataSource.query(
      'SELECT count(*)::int AS count FROM outbox_messages WHERE published_at IS NULL',
    );
    return count;
  };

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    store = new TypeOrmOutboxStore(dataSource);
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE outbox_messages');
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('delivers pending messages in insertion order and marks them as published', async () => {
    const first = await insertMessage('a.first');
    const second = await insertMessage('a.second');
    const third = await insertMessage('a.third');
    const delivered: string[] = [];

    const count = await store.dispatchPending(10, async (m: OutboxMessage) => {
      delivered.push(m.id);
    });

    expect(count).toBe(3);
    expect(delivered).toEqual([first, second, third]);
    expect(await publishedIds()).toEqual([first, second, third]);
    expect(await pendingCount()).toBe(0);
  });

  it('does not deliver already published messages again', async () => {
    await insertMessage('a.first');
    await store.dispatchPending(10, async () => undefined);

    const deliver = jest.fn().mockResolvedValue(undefined);
    const count = await store.dispatchPending(10, deliver);

    expect(count).toBe(0);
    expect(deliver).not.toHaveBeenCalled();
  });

  it('respects the batch limit', async () => {
    await insertMessage('a.1');
    await insertMessage('a.2');
    await insertMessage('a.3');

    const count = await store.dispatchPending(2, async () => undefined);

    expect(count).toBe(2);
    expect(await pendingCount()).toBe(1);
  });

  it('stops at the first failing delivery and keeps the rest pending', async () => {
    const first = await insertMessage('a.first');
    await insertMessage('a.second');
    await insertMessage('a.third');
    let calls = 0;

    const count = await store.dispatchPending(10, async () => {
      calls++;
      if (calls === 2) throw new Error('broker down');
    });

    expect(count).toBe(1);
    expect(calls).toBe(2); // tretiu správu sme ani nepokúsili
    expect(await publishedIds()).toEqual([first]);
    expect(await pendingCount()).toBe(2);
  });

  it('delivers the failed message again on the next run', async () => {
    await insertMessage('a.first');
    await store.dispatchPending(10, async () => {
      throw new Error('broker down');
    });
    expect(await pendingCount()).toBe(1);

    const count = await store.dispatchPending(10, async () => undefined);

    expect(count).toBe(1);
    expect(await pendingCount()).toBe(0);
  });

  it('lets two concurrent dispatchers share the work without delivering anything twice', async () => {
    for (let i = 1; i <= 4; i++) await insertMessage(`a.${i}`);
    const delivered: string[] = [];
    const slowDeliver = async (m: OutboxMessage) => {
      await new Promise((resolve) => setTimeout(resolve, 150)); // drží zámky
      delivered.push(m.id);
    };

    await Promise.all([
      store.dispatchPending(2, slowDeliver),
      store.dispatchPending(2, slowDeliver),
    ]);

    expect(delivered).toHaveLength(4);
    expect(new Set(delivered).size).toBe(4); // žiadny duplikát
    expect(await pendingCount()).toBe(0);
  });
});