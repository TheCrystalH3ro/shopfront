import { randomUUID } from 'node:crypto';
import { connect, EVENTS_EXCHANGE } from './lib.ts';

const routingKey = process.argv[2] ?? 'catalog.product.published';
const { connection, channel } = await connect();

const messageId = randomUUID();
const body = { productId: randomUUID() };

channel.on('return', (msg) => {
  console.log(`UNROUTABLE: ${msg.fields.routingKey} nepasuje do žiadnej fronty`);
});

channel.publish(EVENTS_EXCHANGE, routingKey, Buffer.from(JSON.stringify(body)), {
  persistent: true,
  contentType: 'application/json',
  messageId,
  type: routingKey,
  mandatory: true,
  timestamp: Date.now(),
});

await channel.waitForConfirms();
console.log(`sent ${routingKey} id=${messageId}`);
await connection.close();
