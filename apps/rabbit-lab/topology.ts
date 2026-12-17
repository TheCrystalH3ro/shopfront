import { connect, DLX, EVENTS_EXCHANGE } from './lib.ts';

const { connection, channel } = await connect();

await channel.assertExchange(EVENTS_EXCHANGE, 'topic', { durable: true });
await channel.assertExchange(DLX, 'direct', { durable: true });

const main = 'inventory.catalog-events';
await channel.assertQueue(main, {
  durable: true,
  deadLetterExchange: DLX,
  deadLetterRoutingKey: main,
});

await channel.bindQueue(main, EVENTS_EXCHANGE, 'catalog.product.*');

await channel.assertQueue(`${main}.dlq`, { durable: true });
await channel.bindQueue(`${main}.dlq`, DLX, main);

await channel.assertQueue(`${main}.retry`, {
  durable: true,
  messageTtl: 10_000,
  deadLetterExchange: '',
  deadLetterRoutingKey: main,
});

await channel.assertQueue('audit.all-events', { durable: true });
await channel.bindQueue('audit.all-events', EVENTS_EXCHANGE, 'catalog.#');
await channel.bindQueue('audit.all-events', EVENTS_EXCHANGE, 'ordering.#');
await channel.bindQueue('audit.all-events', EVENTS_EXCHANGE, 'inventory.#');
await channel.bindQueue('audit.all-events', EVENTS_EXCHANGE, 'payment.#');

console.log('topology ready');
await connection.close();
