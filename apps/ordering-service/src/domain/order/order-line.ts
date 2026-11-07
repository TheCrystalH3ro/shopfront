import { DomainError } from "../../shared/domain/domain-error";
import { Money } from "./money";
import { Quantity } from "./quantity";

export class OrderLine
{
    private constructor(
        public readonly productId: string,
        public readonly sku: string,
        public readonly quantity: Quantity,
        public readonly unitPrice: Money
    ) {}

    static create(input: { productId: string; sku: string; quantity: Quantity; unitPrice: Money }): OrderLine
    {
        if (input.productId.trim() === '' || input.sku.trim() === '')
        {
            throw new DomainError('ORDER_LINE_INVALID', 'Order line needs a product id and a SKU');
        }

        return new OrderLine(input.productId, input.sku, input.quantity, input.unitPrice);
    }

    total(): Money
    {
        return this.unitPrice.multiply(this.quantity.value);
    }
}