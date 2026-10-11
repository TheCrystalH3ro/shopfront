import { InjectRepository } from "@nestjs/typeorm";
import { ProductRepository } from "../../domain/product/product-repository";
import { Injectable } from "@nestjs/common";
import { ProductOrmEntity } from "./persistence/product.orm-entity";
import { Repository } from "typeorm";
import { Product } from "../../domain/product/product";
import { toDomain, toOrm } from "./persistence/product.mapper";
import { DomainError } from "../../shared/domain/domain-error";
import { ProductId } from "../../domain/product/product-id";
import { Sku } from "../../domain/product/sku";

const PG_UNIQUE_VIOLATION = '23505';

const isSkuViolation = (error: unknown): boolean =>
{
    const e = error as { code?: string; driverError: { code?: string; constraint?: string } };
    const code = e.driverError?.code ?? e.code;
    const constraint = e.driverError?.constraint;
    return code === PG_UNIQUE_VIOLATION && constraint === 'uq_products_sku';
}

@Injectable()
export class TypeOrmProductRepository implements ProductRepository
{
    constructor(
        @InjectRepository(ProductOrmEntity)
        private readonly rows: Repository<ProductOrmEntity>
    ) {}

    async save(product: Product): Promise<void> 
    {
        try {
            await this.rows.save(toOrm(product));
        } catch (error) 
        {
            if (isSkuViolation(error))
            {
                throw new DomainError('SKU_ALREADY_EXISTS', `SKU ${product.sku.value} already exists`);
            }

            throw error;
        }
    }

    async findById(id: ProductId): Promise<Product | null> 
    {
        const row = await this.rows.findOneBy({ id: id.value });
        return row ? toDomain(row) : null;
    }

    async findBySku(sku: Sku): Promise<Product | null> 
    {
        const row = await this.rows.findOneBy({ sku: sku.value });
        return row ? toDomain(row) : null;
    }
}