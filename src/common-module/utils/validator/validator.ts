import { GeneralResponse, GeneralResponseErrorDetail, GeneralResponseTemp, ResponseCode } from 'src/common-module/dto/general-response.dto';
import { StringUtils } from '../convert/string.utils';
import { FormField, IOption } from 'src/common-module/dto/form/form-field.dto';
import * as _ from 'lodash';

export class Validator {
  static validate(constraints: FormField[], params: any): GeneralResponse {
    let errorDetail: Record<string, any> = {};
    let errFields: string[] = [];
    let nullObjectFields: string[] = [];
    let tooLongFields: string[] = [];
    let tooShortFields: string[] = [];
    let notInListFields: string[] = [];
    let patternErrorFields: string[] = [];
    let missingKeyFields: string[] = [];

    constraints.forEach((constraint: FormField) => {
      let errorCodeList: string[] = [];
      let errorMessageList: string[] = [];

      let value: any = this.modifyData(constraint, params);

      if (this.checkMissingKey(constraint, params)) {
        errorCodeList.push(ConstraintError.MISSING_KEY.errorCode);
        errorMessageList.push(ConstraintError.MISSING_KEY.message);
      }

      if (this.checkNullObject(constraint, params)) {
        errorCodeList.push(ConstraintError.NULL_OBJECT.errorCode);
        errorMessageList.push(ConstraintError.NULL_OBJECT.message);
      }

      if (this.checkTooLong(constraint, params)) {
        errorCodeList.push(ConstraintError.TOO_LONG.errorCode);
        errorMessageList.push(ConstraintError.TOO_LONG.message);
      }

      if (this.checkTooShort(constraint, params)) {
        errorCodeList.push(ConstraintError.TOO_SHORT.errorCode);
        errorMessageList.push(ConstraintError.TOO_SHORT.message);
      }

      if (this.checkPattern(constraint, params)) {
        errorCodeList.push(ConstraintError.PATTERN_ERROR.errorCode);
        errorMessageList.push(ConstraintError.PATTERN_ERROR.message);
      }

      if (this.checkLessThanMin(constraint, params)) {
        errorCodeList.push(ConstraintError.LESS_THAN_MIN.errorCode);
        errorMessageList.push(ConstraintError.LESS_THAN_MIN.message);
      }

      if (this.checkMoreThanMax(constraint, params)) {
        errorCodeList.push(ConstraintError.MORE_THAN_MAX.errorCode);
        errorMessageList.push(ConstraintError.MORE_THAN_MAX.message);
      }

      if (this.checkNotInList(constraint, params)) {
        errorCodeList.push(ConstraintError.NOT_IN_LIST.errorCode);
        errorMessageList.push(ConstraintError.NOT_IN_LIST.message);
      }

      errorDetail[constraint.code] = {
        value: value,
        errorCodeList: Array.from(new Set(errorCodeList)),
        errorMessageList: Array.from(new Set(errorMessageList)),
      };

      if (errorCodeList.length > 0) errFields.push(constraint.code);
      if (errorCodeList.includes(ConstraintError.NULL_OBJECT.errorCode)) nullObjectFields.push(constraint.code);
      if (errorCodeList.includes(ConstraintError.TOO_LONG.errorCode)) tooLongFields.push(constraint.code);
      if (errorCodeList.includes(ConstraintError.TOO_SHORT.errorCode)) tooShortFields.push(constraint.code);
      if (errorCodeList.includes(ConstraintError.NOT_IN_LIST.errorCode)) notInListFields.push(constraint.code);
      if (errorCodeList.includes(ConstraintError.PATTERN_ERROR.errorCode)) patternErrorFields.push(constraint.code);
      if (errorCodeList.includes(ConstraintError.MISSING_KEY.errorCode)) missingKeyFields.push(constraint.code);
    });

    let generalResponse: GeneralResponse = GeneralResponse.getInstance(GeneralResponseErrorDetail.PARAMS_VALIDATION_ERROR);
    generalResponse.code = errFields.length > 0 ? ResponseCode.ERROR : ResponseCode.SUCCESS;
    generalResponse.value = {
      errorDetail: errorDetail,
      errFields: errFields,
      nullObjectFields: nullObjectFields,
      missingKeyFields: missingKeyFields,
      tooLongFields: tooLongFields,
      tooShortFields: tooShortFields,
      notInListFields: notInListFields,
      patternErrorFields: patternErrorFields,
    };

    return generalResponse;
  }

  private static modifyData(constraint: FormField, params: any): any {
    let value: any = params[constraint.code];
    if (value == null) return value;

    if ((constraint.trim ?? false) && _.isString(value)) {
      value = value.trim();
    }
    if ((constraint.removeAccent ?? false) && value != null) {
      value = StringUtils.normalizeName(value);
    }

    params[constraint.code] = value;
    return value;
  }

  private static checkMissingKey(constraint: FormField, params: any): boolean {
    return !(constraint.code in params) && (constraint.required ?? false);
  }

  private static checkNullObject(constraint: FormField, params: any): boolean {
    let value: any = params[constraint.code];
    return (constraint.required ?? false) && _.isEmpty(value) && !_.isBoolean(value);
  }

  private static checkTooLong(constraint: FormField, params: any): boolean {
    const maxLength = constraint.maxLength ?? -1;
    if (maxLength < 0) return false;

    let value: any = params[constraint.code];
    if (_.isString(value) || _.isArrayLike(value)) return value.length > maxLength;
    if (_.isObjectLike(value)) return Object.keys(value).length > maxLength;
    return false;
  }

  private static checkTooShort(constraint: FormField, params: any): boolean {
    const minLength = constraint.minLength ?? -1;
    if (minLength < 0) return false;

    let value: any = params[constraint.code];
    if (_.isString(value) || _.isArrayLike(value)) return value.length < minLength;
    if (_.isObjectLike(value)) return Object.keys(value).length < minLength;
    return false;
  }

  private static checkPattern(constraint: FormField, params: any): boolean {
    if (!constraint.pattern) return false;
    let value: any = params[constraint.code];
    value = value?.toString() ?? '';

    const pattern: RegExp = (_.isRegExp(constraint.pattern)
      ? constraint.pattern
      : new RegExp(constraint.pattern as string)) as RegExp;

    return !pattern.test(value);
  }

  private static checkLessThanMin(constraint: FormField, params: any): boolean {
    if (constraint.min == null || isNaN(constraint.min)) return false;
    let value: any = params[constraint.code];
    value = parseFloat(value?.toString());
    return isNaN(value) || value < constraint.min;
  }

  private static checkMoreThanMax(constraint: FormField, params: any): boolean {
    if (constraint.max == null || isNaN(constraint.max)) return false;
    let value: any = params[constraint.code];
    value = parseFloat(value?.toString());
    return isNaN(value) || value > constraint.max;
  }

  private static checkNotInList(constraint: FormField, params: any): boolean {
    const options = constraint.options ?? [];
    if (options.length === 0) return false;

    let value: any = params[constraint.code];
    const values: any[] = options.map((item: IOption) => item.value);
    return !values.includes(value);
  }
}

export class ConstraintError {
  static readonly NULL_OBJECT: GeneralResponseTemp = { errorCode: "ERR001", message: "NULL_OBJECT" };
  static readonly TOO_LONG: GeneralResponseTemp = { errorCode: "ERR002", message: "TOO_LONG" };
  static readonly LESS_THAN_MIN: GeneralResponseTemp = { errorCode: "ERR003", message: "LESS_THAN_MIN" };
  static readonly MORE_THAN_MAX: GeneralResponseTemp = { errorCode: "ERR004", message: "MORE_THAN_MAX" };
  static readonly NOT_IN_LIST: GeneralResponseTemp = { errorCode: "ERR005", message: "NOT_IN_LIST" };
  static readonly PATTERN_ERROR: GeneralResponseTemp = { errorCode: "ERR006", message: "PATTERN_ERROR" };
  static readonly MISSING_KEY: GeneralResponseTemp = { errorCode: "ERR007", message: "MISSING_KEY" };
  static readonly TOO_SHORT: GeneralResponseTemp = { errorCode: "ERR008", message: "TOO_SHORT" };
  static readonly FORMAT_ERROR: GeneralResponseTemp = { errorCode: "ERR998", message: "FORMAT_ERROR" };
  static readonly ERR999: GeneralResponseTemp = { errorCode: "ERR999", message: "OTHER_ERROR" };
}
