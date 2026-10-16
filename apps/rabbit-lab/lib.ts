import amqp from 'amqplib';

export const URL = process.env.RABBITMQ_URL ?? 'amqp://shop:shop@localhost:5672';
export const EVENTS_EXCHANGE = 'shop.events';
export const DLX = 'shop.dlx';

export async function connect() {
  const connection = await amqp.connect(URL);
  const channel = await connection.createConfirmChannel();

  return { connection, channel };
}
