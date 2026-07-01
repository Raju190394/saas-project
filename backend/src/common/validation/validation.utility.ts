import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { ValidationException, ValidationErrorItem } from './validation.exception';

/**
 * Validates a plain object against a Class DTO schema.
 * Automatically transforms plain objects to DTO instances and validates them.
 * Throws a ValidationException if verification fails.
 */
export async function validateDto<T extends object>(
  DtoClass: new (...args: any[]) => T,
  plainObject: any
): Promise<T> {
  const instance = plainToInstance(DtoClass, plainObject || {});
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false },
  });

  if (errors.length > 0) {
    const errorDetails = formatErrors(errors);
    throw new ValidationException(errorDetails);
  }

  return instance;
}

/**
 * Utility to format nested class-validator errors into a flat structure.
 */
function formatErrors(errors: ValidationError[]): ValidationErrorItem[] {
  const result: ValidationErrorItem[] = [];

  const traverse = (error: ValidationError, prefix = '') => {
    const fieldName = prefix ? `${prefix}.${error.property}` : error.property;

    if (error.constraints) {
      result.push({
        field: fieldName,
        errors: Object.values(error.constraints),
      });
    }

    if (error.children && error.children.length > 0) {
      for (const child of error.children) {
        traverse(child, fieldName);
      }
    }
  };

  for (const error of errors) {
    traverse(error);
  }

  return result;
}
