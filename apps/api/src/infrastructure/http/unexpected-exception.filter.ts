import { GlobalExceptionFilter } from '../../common/filters/global-exception.filter';

/** Never disclose unexpected exception data in HTTP responses. */
export class UnexpectedExceptionFilter extends GlobalExceptionFilter {}
