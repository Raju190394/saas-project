import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

/**
 * Custom validator for validating Indian GSTIN (Goods and Services Tax Identification Number).
 * Pattern: 2 digits (State code), 5 letters, 4 digits, 1 letter (PAN owner), 1 digit/letter (entity code), 
 * 'Z' character, 1 check digit/letter.
 * Total characters: 15. Example: 22AAAAA1111A1Z5
 */
export function IsIndianGSTIN(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isIndianGSTIN',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          if (typeof value !== 'string') return false;
          const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
          return gstinRegex.test(value.toUpperCase());
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid 15-character Indian GSTIN format (e.g. 22AAAAA1111A1Z5)`;
        },
      },
    });
  };
}

/**
 * Custom validator for validating Indian Permanent Account Number (PAN).
 * Pattern: 5 letters, 4 digits, 1 letter.
 * Total characters: 10. Example: ABCDE1234F
 */
export function IsPAN(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isPAN',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          if (typeof value !== 'string') return false;
          const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
          return panRegex.test(value.toUpperCase());
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid 10-character Indian PAN number (e.g. ABCDE1234F)`;
        },
      },
    });
  };
}

/**
 * Custom validator for checking if a value is a valid decimal representation 
 * (as a float/int number or string formatted number).
 */
export function IsDecimalString(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isDecimalString',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          if (typeof value !== 'string' && typeof value !== 'number') return false;
          const numValue = Number(value);
          return !isNaN(numValue) && isFinite(numValue);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid decimal string or number`;
        },
      },
    });
  };
}
