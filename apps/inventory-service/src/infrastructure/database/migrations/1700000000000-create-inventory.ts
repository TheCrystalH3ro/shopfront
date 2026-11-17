import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateInventory1700000000000 implements MigrationInterface
{
    name = 'CreateInventory1700000000000';

    async up(queryRunner: QueryRunner): Promise<void> 
    {
        await queryRunner.query(`
            CREATE TABLE stock_items (
                product_id  uuid PRIMARY KEY,
                sku         varchar(32) NOT NULL,
                on_hand     integer     NOT NULL CHECK (on_hand >= 0),
                reserved    integer     NOT NULL CHECK (reserved >= 0),
                version     integer     NOT NULL DEFAULT 1,
                CONSTRAINT ck_stock_reserved_le_on_hand CHECK (reserved <= on_hand)
            )
        `);

        await queryRunner.query(`
            CREATE TABLE reservations (
                order_id    uuid PRIMARY KEY,
                status      varchar(16) NOT NULL,
                lines       jsonb       NOT NULL,
                reasons     jsonb       NOT NULL,
                created_at  timestamptz NOT NULL
            )    
        `);

        await queryRunner.query(`
            CREATE TABLE inbox_messages (
                consumer    varchar(100)    NOT NULL,
                message_id  uuid            NOT NULL,
                received_at timestamptz     NOT NULL,
                PRIMARY KEY (consumer, message_id)
            )    
        `);

        await queryRunner.query(`
            CREATE TABLE outbox_messages (
                id              uuid PRIMARY KEY,
                seq             bigint GENERATED ALWAYS AS IDENTITY,
                routing_key     varchar(200)    NOT NULL,
                payload         jsonb           NOT NULL,
                occurred_at     timestamptz     NOT NULL,
                published_at    timestamptz
            )
        `);

        await queryRunner.query(`
            CREATE INDEX ix_outbox_pending ON outbox_messages (seq) WHERE published_at IS NULL    
        `);
    }

    async down(queryRunner: QueryRunner): Promise<void> 
    {
        await queryRunner.query(`DROP TABLE outbox_messages`);
        await queryRunner.query('DROP TABLE inbox_messages');
        await queryRunner.query('DROP TABLE reservations');
        await queryRunner.query('DROP TABLE stock_items');   
    }
}