import { StockItem } from "./stock-item";

export interface StockItemRepository
{
    findByProductIds(productIds: string[]): Promise<StockItem[]>;

    save(items: StockItem[]): Promise<void>;
}

export const STOCK_ITEM_REPOSITORY = Symbol('STOCK_ITEM_REPOSITORY');