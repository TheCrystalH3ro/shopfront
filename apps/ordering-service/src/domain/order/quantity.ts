import { DomainError } from "../../shared/domain/domain-error";

export class Quantity
{
    static readonly MAX = 999;
    
    private constructor(public readonly value: number) {}

    static create(raw: number): Quantity
    {
        if (!Number.isInteger(raw) || raw < 1 || raw > Quantity.MAX)
        {
            throw new DomainError('QUANTITY_INVALID', `Quantity must be an integer between 1 and ${Quantity.MAX}`);
        }

        return new Quantity(raw);
    }

    equals(other: Quantity): boolean
    {
        return this.value === other.value;
    }
}