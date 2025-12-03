import { Logger } from "@nestjs/common";
import { ICacheAdapter } from "./i-cache-adapter";

export class CacheUtils {
    static readonly log = new Logger(CacheUtils.name);
    private static cacheAdapter: CacheDefinition[] = [];

    /**
     * Trả về CacheAdapter, trường hợp không truyền store, trả về Adapter được khai báo sau cùng
     * @param store 
     * @returns 
     */
    static getCacheAdapter(store?: string): ICacheAdapter | undefined {
        const config: CacheDefinition | undefined = this.cacheAdapter.find(item => item.store === store);
        const adapter: ICacheAdapter | undefined = config?.adapter || this.cacheAdapter.at(-1)?.adapter;
        return adapter;
    }

    static registryCacheAdapter(store: string, adapter: ICacheAdapter, ord?: number) {
        this.log.log(`auto register cache adapter '${store}'...`);

        const config: CacheDefinition | undefined = this.cacheAdapter.find(item => item.store === store);
        if (config) {
            config.adapter = adapter;
        } else {
            this.cacheAdapter.push({ store: store, adapter: adapter, ord: ord ?? 0 });
            this.cacheAdapter.sort((a, b) => a.ord - b.ord);
        }
    }
}

type CacheDefinition = {
    store: string;
    adapter: ICacheAdapter;
    ord: number;
};
