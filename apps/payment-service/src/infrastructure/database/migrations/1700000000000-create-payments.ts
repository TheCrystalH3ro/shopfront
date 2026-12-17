import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePayments1700000000000 implements MigrationInterface
{
    name = 'CreatePayments1700000000000';

    async up(queryRunner: QueryRunner): Promise<any> 
    {
        await queryRunner.query(`
            CREATE TABLE payments (
                id              uuid PRIMARY KEY,
                order_id        uuid         NOT NULL,
                amount_in_cents integer      NOT NULL CHECK (amount_in_cents > 0),
                currency        char(3)      NOT NULL,
                status          varchar(16)  NOT NULL,
                transaction_id  varchar(100),
                failure_reason  varchar(200),
                version         integer      NOT NULL DEFAULT 1,
                created_at      timestamptz  NOT NULL,
                CONSTRAINT uq_payments_order UNIQUE (order_id)
            )    
        `);

        await queryRunner.query(`
            CREATE TABLE outbox_messages (
                id           uuid PRIMARY KEY,
                seq          bigint GENERATED ALWAYS AS IDENTITY,
                routing_key  varchar(200) NOT NULL,
                payload      jsonb        NOT NULL,
                occurred_at  timestamptz  NOT NULL,
                published_at timestamptz
            )
        `);

        await queryRunner.query(`
            CREATE INDEX ix_outbox_pending ON outbox_messages (seq) WHERE published_at IS NULL
        `);
    }

    async down(queryRunner: QueryRunner): Promise<any> 
    {
        await queryRunner.query(`DROP TABLE outbox_messages`);
        await queryRunner.query(`DROP TABLE payments`);
    }
}