
import { Query } from "@nestjs/cqrs";
import type { ProductView } from "../ports/product-read-model";

export class GetProductQuery extends Query<ProductView>
{
    constructor(public readonly productId: string) 
    {
        super();    
    }
}