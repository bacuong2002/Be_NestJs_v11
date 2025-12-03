import { Inject, Injectable } from "@nestjs/common";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { ICacheAdapter } from "./i-cache-adapter";
import type { Cache } from "cache-manager";
import { CacheUtils } from "./cache.utils";
import { NodeModulesUtils } from "../node-modules.utils";

@Injectable()
export abstract class ACacheAdapter implements ICacheAdapter {
    private static CACHE_MANAGER_VERSION: string;

    constructor(@Inject(CACHE_MANAGER) public cacheManager: Cache, name?: string) {
        NodeModulesUtils.loadVersions();
        ACacheAdapter.CACHE_MANAGER_VERSION = NodeModulesUtils.versions['cache-manager'] || '';
        ACacheAdapter.CACHE_MANAGER_VERSION = ACacheAdapter.CACHE_MANAGER_VERSION.startsWith('4') ? '4' : ACacheAdapter.CACHE_MANAGER_VERSION;
        CacheUtils.registryCacheAdapter(name || (cacheManager && (cacheManager as any).stores?.[0]?.name) || 'unknown', this);
    }

    async incr(key: string, ttl?: number): Promise<number> {
        if (!this.cacheManager) throw new Error('Cache manager is not defined');
        // Cache-manager v5+ supports `incr` natively
        if (typeof (this.cacheManager as any).incr === 'function') {
            return (this.cacheManager as any).incr(key, ttl);
        }
        throw new Error("Increment method not implemented for this cache manager version.");
    }

    async get<T>(key: string): Promise<T> {
        if (!this.cacheManager) throw new Error('Cache manager is not defined');
        const val = await this.cacheManager.get<T>(key);
        if (val === undefined) throw new Error(`Key ${key} not found in cache`);
        return val;
    }

    async set(key: string, value: any, ttl?: number): Promise<void> {
        if (!this.cacheManager) throw new Error('Cache manager is not defined');
        ttl = ttl || 60000;
        let __ttl: any;
        let __version: string = ACacheAdapter.CACHE_MANAGER_VERSION.split('.').at(0) || '5';
        switch (__version) {
            case '4':
                __ttl = { ttl: ttl / 1000 };
                break;
            case '5':
            default:
                __ttl = ttl;
                break;
        }
        await this.cacheManager.set(key, value, __ttl);
    }

    async del(key: string): Promise<void> {
        if (!this.cacheManager) throw new Error('Cache manager is not defined');
        await this.cacheManager.del(key);
    }

    async reset(): Promise<void> {
        if (!this.cacheManager) throw new Error('Cache manager is not defined');
        // reset() exists in cache-manager v5+, fallback nếu không có
        if (typeof (this.cacheManager as any).reset === 'function') {
            await (this.cacheManager as any).reset();
        }
    }

    async wrap<T>(key: string, closure: () => Promise<T>, ttl?: number): Promise<T> {
        if (!this.cacheManager) throw new Error('Cache manager is not defined');
        ttl = ttl || 60000;
        const __version: string = ACacheAdapter.CACHE_MANAGER_VERSION.split('.').at(0) || '5';
        const __ttl: any = __version === '4' ? { ttl: ttl / 1000 } : ttl;
        return this.cacheManager.wrap<T>(key, closure, __ttl);
    }
}
