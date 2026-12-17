import { DomainError } from "../../shared/domain/domain-error";

export interface StockItemState
{
    productId: string;
    sku: string;
    onHand: number;
    reserved: number;
    version: number;
}

export class StockItem
{
    private constructor(private state: StockItemState) {}

    static reconstitute(state: StockItemState): StockItem
    {
        return new StockItem(state);
    }

    get productId(): string
    {
        return this.state.productId;
    }

    get sku(): string
    {
        return this.state.sku;
    }

    get onHand(): number
    {
        return this.state.onHand;
    }

    get reserved(): number
    {
        return this.state.reserved;
    }

    get version(): number
    {
        return this.state.version;
    }

    get available(): number
    {
        return this.state.onHand - this.state.reserved;
    }

    canReserve(quantity: number): boolean
    {
        return Number.isInteger(quantity) && quantity >= 1 && quantity <= this.available;
    }

    reserve(quantity: number): void
    {
        if (!Number.isInteger(quantity) || quantity < 1)
        {
            throw new DomainError('QUANTITY_INVALID', 'Quantity must be a positive integer');
        }

        if (quantity > this.available)
        {
            throw new DomainError('INSUFFICIENT_STOCK', `Only ${this.available} left for ${this.sku}`);
        }

        this.state = { ...this.state, reserved: this.state.reserved + quantity };
    }

    release(quantity: number): void
    {
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > this.state.reserved)
        {
            throw new DomainError('RELEASE_INVALID', `Cannot releae ${quantity} of ${this.sku}`);
        }

        this.state = { ...this.state, reserved: this.state.reserved - quantity };
    }
}