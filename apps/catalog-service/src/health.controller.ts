import { Body, Controller, Get, Post } from '@nestjs/common';
import { EchoDto } from './echo.dto';
import { MidnightService } from './playground/midnight.service';

@Controller()
export class HealthController 
{
    constructor(private readonly midnight: MidnightService) {}

    @Get('health')
    health()
    {
        return { status: 'ok' };
    }

    @Post('echo')
    echo(@Body() dto: EchoDto) 
    {
        return dto;
    }
}
