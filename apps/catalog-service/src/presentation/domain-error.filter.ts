import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from "@nestjs/common";
import type { Response } from 'express'
import { DomainError } from "../shared/domain/domain-error";

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter<DomainError>
{
    catch(exception: DomainError, host: ArgumentsHost) : void
    {
        const response = host.switchToHttp().getResponse<Response>();

        response.status(HttpStatus.UNPROCESSABLE_ENTITY).json(
        {
            code: exception.code,
            message: exception.message
        });
    }
}