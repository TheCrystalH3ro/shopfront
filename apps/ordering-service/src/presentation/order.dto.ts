import { Type } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsUUID, Max, Min, ValidateNested } from "class-validator";

export class OrderLineDto
{
    @IsUUID() productId!: string;
    @IsInt() @Min(1) @Max(999) quantity!: number;
}

export class PlaceOrderDto
{
    @IsUUID() customerId!: string;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(50)
    @ValidateNested({ each: true })
    @Type(() => OrderLineDto)
    lines!: OrderLineDto[];
}