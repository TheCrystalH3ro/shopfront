import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity('stock_items')
export class StockItemOrmEntity
{
    @PrimaryColumn({ name: 'product_id', type: 'uuid' })
    productId!: string;

    @Column({ type: 'varchar', length: 32 })
    sku!: string;

    @Column({ name: 'on_hand', type: 'int' })
    onHand!: number;

    @Column({ type: 'int' })
    reserved!: number;

    @Column({ type: 'int' })
    version!: number;
}