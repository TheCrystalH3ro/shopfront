import { IsInt, IsNotEmpty, IsString, Length, Matches, Min } from "class-validator";

export class CreateProductDto
{
    @IsString() @IsNotEmpty() sku!: string;
    @IsString() @IsNotEmpty() name!: string;
    @IsString() description!: string;
    @IsInt() @Min(0) priceInCents!: number;
    @IsString() @Length(3, 3) @Matches(/^[A-Z]{3}$/) currency!: string;
}

export class ChangePriceDto
{
    @IsInt() @Min(0) priceInCents!: number;
    @IsString() @Matches(/^[A-Z]{3}$/) currency!: string;
}