import { DataSource } from 'typeorm';
import { OutboxMessageOrmEntity } from '../persistence/outbox-message.orm.entity';
import { ReservationOrmEntity } from '../persistence/reservation.orm.entity';
import { StockItemOrmEntity } from '../persistence/stock-item.orm.entity';

try {
  process.loadEnvFile();
} catch {}

export const dataSourceOptions = {
  type: 'postgres' as const,
  url: process.env.DATABASE_URL,
  entities: [ReservationOrmEntity, StockItemOrmEntity, OutboxMessageOrmEntity],
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
};

export default new DataSource(dataSourceOptions);
