import * as _ from "lodash"

export class ObjectUtils {

    static flatObject(item: any, key: string = 'props') {
        let __item = _.cloneDeep(item)
        if (__item[key]) {
            _.assign(__item, __item[key])
            delete __item[key]
        }
        return __item
    }

    static setKey(obj: any, key: string, value: any) {
        let __keys = key.split(/[\.\>]/g)
        if (__keys.length < 2) {
            obj[__keys[0]] = value
        } else {
            let __key = __keys.shift()
            if (!__key) return
            obj[__key] = {}
            ObjectUtils.setKey(obj[__key], __keys.join('.'), value)
        }
    }

    static getKey(obj: any, key: string): any {
        if (obj === undefined || obj === null) return undefined
        let value: any
        let __keys = key.split(/[\.\>]/g)
        if (__keys.length < 2) {
            value = obj[__keys[0]]
        } else {
            let __key = __keys.shift()
            if (!__key) return undefined
            value = ObjectUtils.getKey(obj[__key], __keys.join('.'))
        }
        return value
    }

    static mergeDataByKey(key: string, data: any[], options?: { labelKey: string, valueKey: string }) {
        let __data: any = {}
        data.forEach((item) => {
            const __key = item[key]?.toString()
            if (!__key) return
            if (!__data[__key]) {
                __data[__key] = {}
                __data[__key][key] = item[key]
            }
            if (options) {
                __data[__key][item[options.labelKey]] = item[options.valueKey]
            } else {
                _.assign(__data[__key], item)
            }
        })
        return Object.values(__data)
    }

    static async serializeObject(value: any): Promise<any> {
        let __value: string = JSON.stringify(value)
        __value = `{${value?.constructor?.name}}${__value}`
        return __value
    }

    static async deSerializeObject<T>(value: string, planToObject?: (value: any) => Promise<T>): Promise<T> {
        let __value: any = value
        let __regex: RegExp = /^\{(\w+)\}(.*)/;
        let __match = __regex.exec(value)
        if (__match) {
            let type = __match[1]
            __value = JSON.parse(__match[2])

            if (planToObject) {
                __value = await planToObject(__value)
            } else if (['Date'].includes(type)) {
                __value = new Date(__value)
            }
        }
        return __value
    }
}
