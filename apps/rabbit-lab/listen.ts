import z from 'zod';
import { connect } from './lib.ts';
import type { ConsumeMessage } from 'amqplib';

const queue = process.argv[2] ?? 'inventory.catalog-events';
const mode = z.enum(['ok', 'fail', 'hang']).default('ok').parse(process.env.MODE);
const onFail = z.enum(['requeue', 'dlq', 'retry']).default('dlq').parse(process.env.ON_FAIL);
const MAX_ATTEMPTS = 3;

const { channel } = await connect();
await channel.prefetch(1);

async function handle(msg: ConsumeMessage | null): Promise<void> {
  if (!msg) return;

  const attempt = Number(msg.properties.headers?.['x-attempt'] ?? 1);
  console.log(
    `[${queue}] key=${msg.fields.routingKey} id=${msg.properties.messageId} attempt=${attempt} redelivered=${msg.fields.redelivered}`,
  );

  if (mode === 'hang') return;

  if (mode === 'ok') {
    channel.ack(msg);
    return;
  }

  if (onFail === 'requeue') {
    channel.nack(msg, false, true);
    return;
  }

  if (onFail === 'retry' && attempt < MAX_ATTEMPTS) {
    channel.sendToQueue(`${queue}.retry`, msg.content, {
      persistent: true,
      contentType: msg.properties.contentType,
      messageId: msg.properties.messageId,
      type: msg.properties.type,
      headers: { ...msg.properties.headers, 'x-attempt': attempt + 1 },
    });
    await channel.waitForConfirms();
    channel.ack(msg);
    return;
  }
  channel.nack(msg, false, false);
}

await channel.consume(queue, handle);
console.log(`listening on ${queue} (mode=${mode}, onFail=${onFail})`);
