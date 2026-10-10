import { Query } from "@nestjs/cqrs";
import type { ProductView } from "../ports/product-read-model";

export class ListProductsQuery extends Query<ProductView[]>
{
}