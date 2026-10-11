import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateProducts1700000000000 implements MigrationInterface
{
    name = 'CreateProducts1700000000000';

    async up(queryRunner: QueryRunner): Promise<void> 
    {
        await queryRunner.query(`
            CREATE TABLE products (
                id             uuid PRIMARY KEY,
                sku            varchar(32)  NOT NULL,
                name           varchar(120) NOT NULL,
                description    text         NOT NULL,
                price_in_cents integer      NOT NULL CHECK (price_in_cents >= 0),
                currency       char(3)      NOT NULL,
                status         varchar(16)  NOT NULL
            )
        `);

        await queryRunner.query(`CREATE UNIQUE INDEX uq_products_sku ON products (sku)`);
    }

    async down(queryRunner: QueryRunner): Promise<void>
    {
        await queryRunner.query(`DROP TABLE products`);
    }
}