import { Between, FindOptionsRelations, In, Like, Not, Repository, SelectQueryBuilder } from 'typeorm';
import * as _ from "lodash";
import { DataTableFilter, Filter, SortOrder } from 'src/common-module/dto/data-table-filter.dto';
import { plainToInstance } from 'class-transformer';
import { DateTimeConvert } from 'src/common-module/utils/convert/datetime-convert.utils';
import { ObjectUtils } from 'src/common-module/utils/convert/object.utils';
import { UserDetail } from 'src/common-module/dto/user/user.dto';
import { IConvertUtils } from 'src/common-module/utils/convert/i-convert.utils';
import { ColumnMetadata } from 'typeorm/metadata/ColumnMetadata';
import { RelationMetadata } from 'typeorm/metadata/RelationMetadata';

export class BaseEntityService {
    constructor(public entityRepository: Repository<any>) { }

    list(): Promise<any[]> {
        return this.entityRepository.find();
    }

    get<T>(id: any, options: { relations?: FindOptionsRelations<T> } = {}): Promise<T | null> {
        return this.entityRepository.findOne({ where: { id }, relations: options.relations }) ?? Promise.resolve(null);
    }

    save(item: any): Promise<any> {
        const __clazz: any = this.entityRepository.target;
        const __item = plainToInstance(__clazz, item);
        Object.keys(item).forEach((key) => {
            __item[key] = item[key];
        });
        return this.entityRepository.save(__item);
    }

    async update(id: any, item: any, params?: { userDetail?: UserDetail }): Promise<any | null> {
        const __item: any = await this.entityRepository.findOne({ where: { id } });
        if (!__item) return null;

        _.assign(__item, item);
        return this.entityRepository.save(__item);
    }

    async delete(id: any): Promise<any | null> {
        const item = await this.entityRepository.findOne({ where: { id } });
        if (!item) return null;

        await this.entityRepository.remove(item);
        item.id = id;
        return item;
    }

    loadDataTable<T>(dataTableFilter: DataTableFilter, options: LoadDataTableOptions<T> = {}): Promise<[T[], number]> {
        options.mappingFields = options.mappingFields ?? {};

        dataTableFilter.first = dataTableFilter.first ?? 0;
        dataTableFilter.rows = dataTableFilter.rows ?? 10;
        dataTableFilter.filters = dataTableFilter.filters ?? {};
        dataTableFilter.sortField = (dataTableFilter.sortField && dataTableFilter.sortField !== 'undefined') ? dataTableFilter.sortField : 'id';
        dataTableFilter.sortOrder = dataTableFilter.sortOrder ?? SortOrder.DESC;

        const columns: ColumnMetadata[] = this.entityRepository.metadata.columns;

        const __queryClause: any = {};
        const __filters: Filter[] = this.__orderFilter(dataTableFilter.filters);

        __filters.forEach((__filter) => {
            const rawKey = __filter.code ?? '';
            const key: string = options.mappingFields?.[rawKey] ?? rawKey;

            const column: ColumnMetadata | undefined = columns.find(c =>
                key === c.propertyName || key.startsWith(`${c.propertyName}.`)
            );

            __filter.dataType = __filter.dataType ?? 'string';

            let convertUtils: IConvertUtils;

            const safeValue = __filter.value ?? '';

            switch (__filter.matchMode) {
                case "equals":
                    this.__setKey(__queryClause, key, safeValue);
                    break;
                case "not":
                    this.__setKey(__queryClause, key, Not(safeValue));
                    break;
                case "contains":
                    this.__setKey(__queryClause, key, column?.type === 'json' ? Like(`%${safeValue}%`) : Like(`%${safeValue}%`));
                    break;
                case "startsWith":
                    this.__setKey(__queryClause, key, Like(`${safeValue}%`));
                    break;
                case "endsWith":
                    this.__setKey(__queryClause, key, Like(`%${safeValue}`));
                    break;
                case "inList":
                    if (_.isString(__filter.value)) {
                        __filter.value = JSON.parse(__filter.value);
                    }
                    this.__setKey(__queryClause, key, In(__filter.value ?? []));
                    break;
                case "notInList":
                    if (_.isString(__filter.value)) {
                        __filter.value = JSON.parse(__filter.value);
                    }
                    this.__setKey(__queryClause, key, Not(In(__filter.value ?? [])));
                    break;
                case "greaterThan":
                case "greaterThanOrEquals":
                case "lowersThan":
                case "lowersThanOrEquals":
                case "between":
                    switch (__filter.dataType) {
                        case 'string':
                        case 'number':
                        case 'datetime':
                            convertUtils = new DateTimeConvert();
                            __filter.value = [
                                convertUtils.parse((__filter.value ?? [])[0]),
                                convertUtils.parse((__filter.value ?? [])[1])
                            ];
                            break;
                    }
                    this.__setKey(__queryClause, key, Between((__filter.value ?? [])[0], (__filter.value ?? [])[1]));
                    break;
            }
        });

        const __orders: any = {};
        __orders[dataTableFilter.sortField] = dataTableFilter.sortOrder === SortOrder.DESC ? 'DESC' : 'ASC';

        return this.entityRepository.findAndCount({
            where: __queryClause,
            skip: dataTableFilter.first,
            take: dataTableFilter.rows,
            order: __orders,
            relations: options.relations
        });
    }

    loadDataTableUsingQueryBuilder<T>(dataTableFilter: DataTableFilter, options: LoadDataTableOptions<T> = {}): Promise<[T[], number]> {
        options.mappingFields = options.mappingFields ?? {};

        dataTableFilter.first = dataTableFilter.first ?? 0;
        dataTableFilter.rows = dataTableFilter.rows ?? 10;
        dataTableFilter.filters = dataTableFilter.filters ?? {};
        dataTableFilter.sortField = (dataTableFilter.sortField && dataTableFilter.sortField !== 'undefined') ? dataTableFilter.sortField : 'id';
        dataTableFilter.sortOrder = dataTableFilter.sortOrder ?? SortOrder.DESC;

        const columns: ColumnMetadata[] = this.entityRepository.metadata.columns;
        const __whereClause: string[] = [];
        const __whereParams: Record<string, any> = {};

        const __filters: Filter[] = this.__orderFilter(dataTableFilter.filters);
        __filters.forEach((__filter) => {
            const rawKey = __filter.code ?? '';
            const key: string = options.mappingFields?.[rawKey] ?? rawKey;

            const column: ColumnMetadata | undefined = columns.find(c =>
                key === c.propertyName || key.startsWith(`${c.propertyName}.`)
            );

            __filter.dataType = __filter.dataType ?? 'string';

            let convertUtils: IConvertUtils;
            let __leftOp: string | undefined;

            if (!column) {
                const relation: RelationMetadata | undefined = this.entityRepository.metadata.relations.find(r =>
                    key.startsWith(`${r.propertyName}.`)
                );
                if (relation) __leftOp = relation.propertyPath;
            } else if (column.type === 'json') {
                __leftOp = `JSON_EXTRACT(${this.entityRepository.metadata.name}.${column.propertyName}, "$${key.substring(column.propertyName.length)}")`;
            } else {
                __leftOp = `${this.entityRepository.metadata.name}.${key}`;
            }

            if (!__leftOp) return;

            const safeValue = __filter.value ?? '';

            switch (__filter.matchMode) {
                case "equals":
                    __whereClause.push(`${__leftOp} = :${key}`);
                    __whereParams[key] = safeValue;
                    break;
                case "not":
                    __whereClause.push(`${__leftOp} <> :${key}`);
                    __whereParams[key] = safeValue;
                    break;
                case "contains":
                    __whereClause.push(`${__leftOp} LIKE :${key}`);
                    __whereParams[key] = `%${safeValue}%`;
                    break;
                case "startsWith":
                    __whereClause.push(`${__leftOp} LIKE :${key}`);
                    __whereParams[key] = `${safeValue}%`;
                    break;
                case "endsWith":
                    __whereClause.push(`${__leftOp} LIKE :${key}`);
                    __whereParams[key] = `%${safeValue}`;
                    break;
                case "inList":
                    if (_.isString(__filter.value)) __filter.value = JSON.parse(__filter.value);
                    __whereClause.push(`${__leftOp} IN (:${key})`);
                    __whereParams[key] = __filter.value ?? [];
                    break;
                case "notInList":
                    if (_.isString(__filter.value)) __filter.value = JSON.parse(__filter.value);
                    __whereClause.push(`${__leftOp} NOT IN (:${key})`);
                    __whereParams[key] = __filter.value ?? [];
                    break;
                case "greaterThan":
                case "greaterThanOrEquals":
                case "lowersThan":
                case "lowersThanOrEquals":
                case "between":
                    switch (__filter.dataType) {
                        case 'string':
                        case 'number':
                        case 'datetime':
                            convertUtils = new DateTimeConvert();
                            __filter.value = [
                                convertUtils.parse((__filter.value ?? [])[0]),
                                convertUtils.parse((__filter.value ?? [])[1])
                            ];
                            break;
                    }
                    __whereClause.push(`${__leftOp} BETWEEN :${key}_From AND :${key}_To`);
                    __whereParams[`${key}_From`] = (__filter.value ?? [])[0];
                    __whereParams[`${key}_To`] = (__filter.value ?? [])[1];
                    break;
            }
        });

        const __orders: any = {};
        __orders[dataTableFilter.sortField] = dataTableFilter.sortOrder === SortOrder.DESC ? 'DESC' : 'ASC';

        const qb: SelectQueryBuilder<any> = this.entityRepository.createQueryBuilder(this.entityRepository.metadata.name);
        qb.where(__whereClause.join(' AND '), __whereParams)
            .skip(dataTableFilter.first)
            .take(dataTableFilter.rows)
            .orderBy(__orders);

        return qb.getManyAndCount();
    }

    modifyData(item: any, excludeKeys: string[] = [], params?: { depthModify?: boolean }) {
        if (_.isEmpty(item)) return item;
        const __item = _.cloneDeep(item);
        excludeKeys.forEach((key) => delete __item[key]);
        return __item;
    }

    flatObject(item: any) {
        return ObjectUtils.flatObject(item);
    }

    __setKey(obj: any, key: string, value: any) {
        ObjectUtils.setKey(obj, key, value);
    }

    __orderFilter(filters: Record<string, Filter>): Filter[] {
        const __filters: Filter[] = [];
        Object.keys(filters).forEach((key) => {
            const f = filters[key];
            f.code = key;
            __filters.push(f);
        });

        return __filters.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
}

export type LoadDataTableOptions<T> = {
    relations?: FindOptionsRelations<T>
    mappingFields?: Record<string, string>
    fields?: string[]
    userDetail?: UserDetail
}
