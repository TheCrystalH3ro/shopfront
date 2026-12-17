import { Injectable } from "@nestjs/common";
import { InjectRepository } from '@nestjs/typeorm';
import { OrderReadModel, OrderView } from "../../application/ports/order-read-model";
import { OrderOrmEntity } from "./order.orm-entity";
import { Repository } from "typeorm";

const toView = (row: OrderOrmEntity): OrderView => (
{
    id: row.id,
    customerId: row.customerId,
    status: row.status,
    totalInCents: row.totalInCents,
    currency: row.currency,
    failureReason: row.failureReason,
    placedAt: row.placedAt.toISOString(),
    lines: row.lines
});

@Injectable()
export class TypeOrmOrderReadModel implements OrderReadModel
{
    constructor(
        @InjectRepository(OrderOrmEntity)
        private readonly rows: Repository<OrderOrmEntity>
    ) {}

    async findById(id: string): Promise<OrderView | null> 
    {
        const row = await this.rows.findOneBy({ id });
        return row ? toView(row) : null;  
    }
}