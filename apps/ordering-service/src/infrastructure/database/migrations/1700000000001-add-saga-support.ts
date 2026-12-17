import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSagaSupport1700000000001 implements MigrationInterface
{
    name = 'AddSagaSupport1700000000001';

    async up(queryRunner: QueryRunner): Promise<any> 
    {
        await queryRunner.query(`ALTER TABLE orders ADD COLUMN failure_reason varchar(200)`);
        await queryRunner.query(`
            CREATE TABLE inbox_messages (
                consumer    varchar(100) NOT NULL,
                message_id  uuid         NOT NULL,
                received_at timestamptz  NOT NULL,
                PRIMARY KEY (consumer, message_id)
            )
        `);
    }

    async down(queryRunner: QueryRunner): Promise<any> 
    {
       await queryRunner.query(`DROP TABLE inbox_messages`);
       await queryRunner.query(`ALTER TABLE orders DROP COLUMN failure_reason`);
    }
}