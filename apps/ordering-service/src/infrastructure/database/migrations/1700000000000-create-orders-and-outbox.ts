import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrdersAndOutbox1700000000000 implements MigrationInterface
{
    name = 'CreateOrdersAndOutbox1700000000000';

    async up(queryRunner: QueryRunner): Promise<void>
    {
        await queryRunner.query(`
            CREATE TABLE orders (
                id             uuid PRIMARY KEY,
                customer_id    uuid        NOT NULL, 
                status         varchar(16) NOT NULL,
                currency       char(3)     NOT NULL,
                total_in_cents integer     NOT NULL CHECK (total_in_cents >= 0),
                lines          jsonb       NOT NULL,
                placed_at      timestamptz NOT NULL
            )
        `);

        await queryRunner.query(`
            CREATE TABLE outbox_messages (
                id           uuid PRIMARY KEY,
                seq          bigint GENERATED ALWAYS AS IDENTITY,
                routing_key  varchar(200) NOT NULL,
                payload      jsonb        NOT NULL,
                occurred_at  timestamptz   NOT NULL,
                published_at timestamptz
            )
        `);

        await queryRunner.query(`
            CREATE INDEX ix_outbox_pending ON outbox_messages (seq) WHERE published_at IS NULL    
        `);
    }

    async down(queryRunner: QueryRunner): Promise<void>
    {
        await queryRunner.query('DROP TABLE outbox_messages');
        await queryRunner.query('DROP TABLE orders');
    }
}