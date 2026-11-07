import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { PlaceOrderDto } from "./order.dto";
import { PlaceOrderCommand } from "../application/order/place-order.command";
import { GetOrderQuery } from "../application/order/get-order.query";

@Controller('orders')
export class OrderController
{
    constructor(
        private readonly commands: CommandBus,
        private readonly queries: QueryBus,
    ) {}

    @Post()
    @HttpCode(202)
    place(@Body() dto: PlaceOrderDto)
    {
        return this.commands.execute(new PlaceOrderCommand(dto.customerId, dto.lines));
    }

    @Get(':id')
    get(@Param('id', ParseUUIDPipe) id: string)
    {
        return this.queries.execute(new GetOrderQuery(id));
    }
}