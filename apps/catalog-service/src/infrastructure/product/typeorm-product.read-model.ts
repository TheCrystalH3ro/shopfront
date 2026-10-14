import { Injectable } from "@nestjs/common";
import { ProductReadModel, ProductView } from "../../application/ports/product-read-model";
import { ProductOrmEntity } from "./persistence/product.orm-entity";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

const toView = (row: ProductOrmEntity): ProductView => (
{
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    priceInCents: row.priceInCents,
    currency: row.currency,
    status: row.status
});

@Injectable()
export class TypeOrmProductReadModel implements ProductReadModel
{
    constructor(
        @InjectRepository(ProductOrmEntity)
        private readonly rows: Repository<ProductOrmEntity>,
    ) {}

    async findPublishedById(id: string): Promise<ProductView | null> 
    {
        const row = await this.rows.findOneBy({ id, status: 'PUBLISHED' });
        return row ? toView(row) : null;
    }

    async listPublished(): Promise<ProductView[]> 
    {
        const rows = await this.rows.find({ where: { status: 'PUBLISHED' }, order: { name: 'ASC' } });
        return rows.map(toView);
    }
}