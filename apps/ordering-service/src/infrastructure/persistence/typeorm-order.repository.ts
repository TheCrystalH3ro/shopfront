import { randomUUID } from "node:crypto";
import { DomainEvent } from "../../shared/domain/domain-event";
import { OutboxMessageOrmEntity } from "./outbox-message.orm.entity";
import { OrderRepository } from "../../domain/order/order-repository";
import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { Order } from "../../domain/order/order";
import { OrderOrmEntity } from "./order.orm-entity";
import { toDomain, toOrm } from "./order.mapper";
import { OrderId } from "../../domain/order/order-id";

const toOutboxRow = (event: DomainEvent): OutboxMessageOrmEntity => 
    {
        const { type, occurredAt, ...payload } = event as DomainEvent & Record<string, unknown>;
        const row = new OutboxMessageOrmEntity();
        row.id = randomUUID();
        row.routingKey = type;
        row.payload = payload;
        row.occurredAt = occurredAt;
        row.publishedAt = null;
        return row;
    }

@Injectable()
export class TypeOrmOrderRepository implements OrderRepository
{
    constructor(private readonly dataSource: DataSource) {}

    async save(order: Order): Promise<void> 
    {
        const events = order.pullEvents();

        await this.dataSource.transaction(async (manager) => 
        {
            await manager.save(OrderOrmEntity, toOrm(order));
            if (events.length > 0)
            {
                await manager.save(OutboxMessageOrmEntity, events.map(toOutboxRow));
            }
        })
    }

    async findById(id: OrderId): Promise<Order | null> 
    {
        const row = await this.dataSource.getRepository(OrderOrmEntity).findOneBy({ id: id.value });
        return row ? toDomain(row) : null;
    }
}