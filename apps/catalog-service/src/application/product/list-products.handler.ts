import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { ListProductsQuery } from "./list-products.query";
import { Inject } from "@nestjs/common";
import { PRODUCT_READ_MODEL } from "../ports/product-read-model";
import type { ProductReadModel, ProductView } from "../ports/product-read-model";

@QueryHandler(ListProductsQuery)
export class ListProductsHandler implements IQueryHandler<ListProductsQuery>
{
    constructor(@Inject(PRODUCT_READ_MODEL) private readonly readModel: ProductReadModel) {}

    async execute(_query: ListProductsQuery): Promise<ProductView[]> 
    {
        return this.readModel.listPublished();
    }
}