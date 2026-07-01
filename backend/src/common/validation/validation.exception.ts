export interface ValidationErrorItem {
  field: string;
  errors: string[];
}

export class ValidationException extends Error {
  public readonly status = 400;
  public readonly details: ValidationErrorItem[];

  constructor(details: ValidationErrorItem[]) {
    super('Validation Failed');
    this.name = 'ValidationException';
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
