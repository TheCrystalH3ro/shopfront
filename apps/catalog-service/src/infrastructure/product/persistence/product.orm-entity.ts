import { Column, Entity, Index, PrimaryColumn } from "typeorm";

@Entity('products')
@Index('uq_products_sku', ['sku'], { unique: true })
export class ProductOrmEntity
{
    @PrimaryColumn({ type: 'uuid' })
    id!: string;

    @Column({ type: 'varchar', length: 32 })
    sku!: string;

    @Column({ type: 'varchar', length: 120 })
    name!: string;

    @Column({ type: 'text' })
    description!: string;

    @Column({ name: 'price_in_cents', type: 'int' })
    priceInCents!: number;

    @Column({ type: 'char', length: 3 })
    currency!: string;

    @Column({ type: 'varchar', length: 16 })
    status!: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}