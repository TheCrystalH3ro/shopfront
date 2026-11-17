import { DataSource } from "typeorm";
import { dataSourceOptions } from "./data-source";

export async function createTestDataSource(): Promise<DataSource>
{
    const url = process.env.TEST_DATABASE_URL;

    if (!url)
    {
        throw new Error('TEST_DATABASE_URL is not set (see apps/inventory-service/.env)');
    }

    const dataSource = new DataSource({ ...dataSourceOptions, url });
    await dataSource.initialize();

    try {
        await dataSource.runMigrations();
    } catch (error) {
        await dataSource.destroy();
        throw error;
    }
    
    return dataSource;
}