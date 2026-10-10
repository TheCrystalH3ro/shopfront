import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { ChangePriceDto, CreateProductDto } from "./product.dto";
import { CreateProductCommand } from "../../application/product/create-product.command";
import { PublishProductCommand } from "../../application/product/publish-product.command";
import { ChangeProductPriceCommand } from "../../application/product/change-product-price.command";
import { GetProductQuery } from "../../application/product/get-product.query";
import { ListProductsQuery } from "../../application/product/list-products.query";

@Controller('products')
export class ProductController
{
    constructor(
        private readonly commands: CommandBus,
        private readonly queries: QueryBus
    ) {}

    @Post()
    create(@Body() dto: CreateProductDto)
    {
        return this.commands.execute(
            new CreateProductCommand(dto.sku, dto.name, dto.description, dto.priceInCents, dto.currency)
        );
    }

    @Post(':id/publish')
    @HttpCode(204)
    publish(@Param('id', ParseUUIDPipe) id: string)
    {
        return this.commands.execute(new PublishProductCommand(id));
    }

    @Patch(':id/price')
    @HttpCode(204)
    changePrice(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ChangePriceDto)
    {
        return this.commands.execute(new ChangeProductPriceCommand(id, dto.priceInCents, dto.currency));
    }

    @Get(':id')
    get(@Param('id', ParseUUIDPipe) id: string)
    {
        return this.queries.execute(new GetProductQuery(id));
    }

    @Get()
    list()
    {
        return this.queries.execute(new ListProductsQuery());
    }
}