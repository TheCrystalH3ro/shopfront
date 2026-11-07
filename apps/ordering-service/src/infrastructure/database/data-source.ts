import { DataSource } from 'typeorm';
import { OrderOrmEntity } from '../persistence/order.orm-entity';
import { OutboxMessageOrmEntity } from '../persistence/outbox-message.orm.entity';

try {
  process.loadEnvFile();
} catch {}

export const dataSourceOptions = {
  type: 'postgres' as const,
  url: process.env.DATABASE_URL,
  entities: [OrderOrmEntity, OutboxMessageOrmEntity],
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
};

export default new DataSource(dataSourceOptions);
