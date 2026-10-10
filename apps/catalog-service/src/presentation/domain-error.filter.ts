import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from "@nestjs/common";
import type { Response } from 'express'
import { DomainError } from "../shared/domain/domain-error";
import { NotFoundError } from "../shared/domain/not-found-error";

type ErrorClass = abstract new (...args: never[]) => DomainError;

const STATUS_BY_ERROR: Array<[ErrorClass, HttpStatus]> = 
[
    [NotFoundError, HttpStatus.NOT_FOUND]
];

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter<DomainError>
{
    catch(exception: DomainError, host: ArgumentsHost) : void
    {
        const response = host.switchToHttp().getResponse<Response>();

        const status = STATUS_BY_ERROR.find(([type]) => exception instanceof type)?.[1] ?? HttpStatus.UNPROCESSABLE_ENTITY;

        response.status(status).json(
        {
            code: exception.code,
            message: exception.message
        });
    }
}