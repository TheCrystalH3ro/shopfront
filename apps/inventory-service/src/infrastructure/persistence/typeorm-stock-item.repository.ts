import { Injectable } from "@nestjs/common";
import { StockItemRepository } from "../../domain/stock/stock-item-repository";
import { TypeOrmUnitOfWork } from "../database/typeorm-unit-of-work";
import { StockItem } from "../../domain/stock/stock-item";
import { StockItemOrmEntity } from "./stock-item.orm.entity";
import { In } from "typeorm";
import { ConcurrencyError } from "../../shared/domain/concurrency-error";

@Injectable()
export class TypeOrmStockItemRepository implements StockItemRepository
{
    constructor(private readonly uow: TypeOrmUnitOfWork) {}

    async findByProductIds(productIds: string[]): Promise<StockItem[]>
    {
        if (productIds.length === 0)
            return  [];

        const rows = await this.uow.manager.findBy(StockItemOrmEntity, { productId: In(productIds) });
        return rows.map((row) => StockItem.reconstitute(
        {
            productId: row.productId,
            sku: row.sku,
            onHand: row.onHand,
            reserved: row.reserved,
            version: row.version
        }));
    }

    async save(items: StockItem[]): Promise<void> 
    {
        const ordered = [...items].sort((a, b) => a.productId.localeCompare(b.productId));

        for (const item of ordered)
        {
            const result = await this.uow.manager.update(
                StockItemOrmEntity,
                { productId: item.productId, version: item.version },
                { onHand: item.onHand, reserved: item.reserved, version: () => 'version + 1' },
            );

            if (result.affected !== 1)
            {
                throw new ConcurrencyError(`Stock item ${item.productId} was modified concurrently`);
            }
        }
    }
}