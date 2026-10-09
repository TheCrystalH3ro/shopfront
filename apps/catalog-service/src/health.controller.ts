import { Body, Controller, Get, Post } from '@nestjs/common';
import { EchoDto } from './echo.dto';
import { MidnightService } from './playground/midnight.service';
import { DomainError } from './shared/domain-error';

@Controller()
export class HealthController 
{
    constructor(private readonly midnight: MidnightService) {}

    @Get('health')
    health()
    {
        return { status: 'ok' };
    }

    @Get('midnight')
    midnightInfo()
    {
        return { hours: this.midnight.hoursUntilMidnight() };
    }

    @Get('boom')
    boom() : never
    {
        throw new DomainError('PRODUCT_NOT_FOUND', 'Product does not exist');
    }

    @Post('echo')
    echo(@Body() dto: EchoDto) 
    {
        return dto;
    }
}
