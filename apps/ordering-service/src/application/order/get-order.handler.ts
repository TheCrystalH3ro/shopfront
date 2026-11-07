import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetOrderQuery } from "./get-order.query";
import { Inject } from "@nestjs/common";
import { ORDER_READ_MODEL } from "../ports/order-read-model";
import type { OrderReadModel, OrderView } from "../ports/order-read-model";
import { NotFoundError } from "../../shared/domain/not-found-error";

@QueryHandler(GetOrderQuery)
export class GetOrderHandler implements IQueryHandler<GetOrderQuery>
{
    constructor(@Inject(ORDER_READ_MODEL) private readonly readModel: OrderReadModel) {}

    async execute(query: GetOrderQuery): Promise<OrderView> 
    {
        const view = await this.readModel.findById(query.orderId);
        
        if (!view)
        {
            throw new NotFoundError('ORDER_NOT_FOUND', 'Order does not exist');
        }

        return view;
    }
}