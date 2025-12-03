import moment from 'moment';
import { ConvertHandler, IConvertUtils } from "./i-convert.utils";

export class DateTimeConvert implements IConvertUtils {
    static patterns: ConvertHandler[] = [
        {
            regex: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
            handler: (data) => moment(data).toDate()
        },
        {
            regex: /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})[ +](\d{2}):(\d{2})$/,
            handler: (data) => {
                const normalized = data.replace(
                    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})[ +](\d{2}):(\d{2})$/,
                    '$1-$2-$3T$4:$5:$6+$7:$8'
                );
                return moment(normalized).toDate();
            }
        },
        {
            regex: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}[ +]\d{2}:\d{2}$/,
            handler: (data) => moment(data).toDate()
        },
        {
            regex: /^(\d)+$/,
            handler: (data: string) => new Date(parseInt(data, 10) * 1000)
        }
    ];

    parse(data: any, patterns?: ConvertHandler[]): Date {
        patterns = patterns || DateTimeConvert.patterns;
        let __value: Date | undefined;

        for (const pattern of patterns) {
            if (pattern.regex.test(data)) {
                __value = pattern.handler(data);
                break; // dừng ngay khi tìm được match
            }
        }

        if (!__value) {
            throw new Error(`Cannot parse datetime: ${data}`);
        }

        return __value;
    }
}
