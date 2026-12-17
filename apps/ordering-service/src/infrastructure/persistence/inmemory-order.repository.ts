import { Order } from "../../domain/order/order";
import { OrderId } from "../../domain/order/order-id";
import { OrderRepository } from "../../domain/order/order-repository";
import { DomainEvent } from "../../shared/domain/domain-event";

class InMemoryOrderRepository implements OrderRepository
{
    readonly store = new Map<string, Order>();
    readonly events: DomainEvent[] = [];

    async save(order: Order): Promise<void> 
    {
        this.events.push(...order.pullEvents());
        this.store.set(order.id.value, order);
    }

    async findById(id: OrderId): Promise<Order | null> 
    {
        return this.store.get(id.value) ?? null;
    }

    async findForUpdate(id: OrderId): Promise<Order | null> 
    {
        return this.findById(id);
    }
}