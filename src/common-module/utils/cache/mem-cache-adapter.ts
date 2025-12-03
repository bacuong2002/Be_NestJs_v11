import { Inject, Injectable } from "@nestjs/common";
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from "cache-manager";
import { ACacheAdapter } from "./a-cache.adapter";

@Injectable()
export class MemCacheAdapter extends ACacheAdapter {

    constructor(@Inject(CACHE_MANAGER) cacheManager: Cache) {
        // set name cho store nếu có
        const store = (cacheManager as any).stores?.[0];
        if (store) store.name = 'mem-cache';

        super(cacheManager);
    }
}
