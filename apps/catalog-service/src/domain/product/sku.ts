import { DomainError } from "../../shared/domain/domain-error";

const SKU_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

export class Sku
{
    private constructor(public readonly value: string) {}

    static create(raw: string) : Sku
    {
        const value = raw.trim().toUpperCase();

        if (!SKU_PATTERN.test(value))
        {
            throw new DomainError('SKU_INVALID', 'SKU must have 3-32 characters: letters, digits and hyphens')
        }

        return new Sku(value);
    }

    equals(other: Sku) : boolean
    {
        return this.value === other.value;
    }
}