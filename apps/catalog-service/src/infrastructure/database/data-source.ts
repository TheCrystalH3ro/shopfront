import { DataSource } from "typeorm";
import { ProductOrmEntity } from "../product/persistence/product.orm-entity";

try {
    process.loadEnvFile();
} catch {

}

export const dataSourceOptions = 
{
    type: 'postgres' as const,
    url: process.env.DATABASE_URL,
    entities: [ProductOrmEntity],
    migrations: [`${__dirname}/migrations/*.{ts,js}`],
};

export default new DataSource(dataSourceOptions);