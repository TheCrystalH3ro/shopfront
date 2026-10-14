import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetProductQuery } from "./get-product.query";
import { Inject } from "@nestjs/common";
import { PRODUCT_READ_MODEL } from "../ports/product-read-model";
import type { ProductReadModel, ProductView } from "../ports/product-read-model";
import { NotFoundError } from "../../shared/domain/not-found-error";

@QueryHandler(GetProductQuery)
export class GetProductHandler implements IQueryHandler<GetProductQuery>
{
    constructor(@Inject(PRODUCT_READ_MODEL) private readonly readModel: ProductReadModel) {}

    async execute(query: GetProductQuery): Promise<ProductView> 
    {
        const view = await this.readModel.findPublishedById(query.productId);

        if (!view)
        {
            throw new NotFoundError('PRODUCT_NOT_FOUND', 'Product does not exist');
        }

        return view;
    }
}