import { Order } from "./order";
import { OrderId } from "./order-id";

export interface OrderRepository
{
    save(order: Order): Promise<void>;
    findById(id: OrderId): Promise<Order | null>;
    findForUpdate(id: OrderId): Promise<Order | null>;
}

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');