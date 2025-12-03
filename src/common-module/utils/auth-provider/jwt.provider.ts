import { Injectable } from '@nestjs/common'
import * as jwt from 'jsonwebtoken'
import { UserDetail } from 'src/common-module/dto/user/user.dto'
import { IAuthProvider } from './i-auth.provider'
import { ICacheAdapter } from '../cache/i-cache-adapter'
import { CacheUtils } from '../cache/cache.utils'
import { MD5 } from 'crypto-js'
import { randomUUID } from 'crypto'

@Injectable()
export class JwtProvider implements IAuthProvider {
    accessTokenExpireTime: number = parseInt(process.env['jwt.expire-time'] || '3600', 10);

    refreshTokenEnabled: boolean = process.env['jwt.refresh-token.enabled'] === 'true';
    refreshTokenExpireTime: number = parseInt(process.env['jwt.refresh-token.expire-time'] || '', 10) || this.accessTokenExpireTime * 10;

    options = {
        algorithm: (process.env['jwt.algorithm'] || 'HS256') as jwt.Algorithm,
        expireTime: this.accessTokenExpireTime,
        issuer: process.env['jwt.issuer'] || 'xxx',
        secret: process.env['jwt.secret'] || 'tutq@123',
        tokenType: 'Bearer'
    }

    private get cacheAdapter(): ICacheAdapter {
        const adapter = CacheUtils.getCacheAdapter();
        if (!adapter) throw new Error('No cache adapter registered');
        return adapter;
    }

    async createAccessToken(payload: any): Promise<string> {
        // đảm bảo secret không undefined
        const secret = this.options.secret || 'default-secret';
        const accessToken = jwt.sign(payload, secret, {
            algorithm: this.options.algorithm
        });
        return accessToken;
    }

    async createResponsePayload(userDetail: UserDetail, options?: { refreshToken?: string }): Promise<any> {
        options = options || {};
        let __accessToken: string;
        let __refreshToken: string = options.refreshToken || '';
        let __refreshTokenExpireTime: number = 0;
        let __userDetail: UserDetail = userDetail;
        const currentTime = Math.floor(Date.now() / 1000);

        if (__refreshToken) {
            let __obj: any = await this.cacheAdapter.get(this.getValidRefreshTokenKey(__refreshToken)) || {};
            __accessToken = __obj['accessToken'] || '';
            __userDetail = __obj['userDetail'] || __userDetail;
            __refreshTokenExpireTime = this.refreshTokenExpireTime - ((currentTime - (__obj['createdAt'] || currentTime)));

            await this.cacheAdapter.del(this.getValidTokenKey(__accessToken));
        }

        __accessToken = await this.createAccessToken({
            sub: __userDetail?.username,
            roles: __userDetail.authorities,
            iss: this.options.issuer,
            iat: currentTime,
            exp: currentTime + this.options.expireTime,
            payload: __userDetail.payload
        });

        if (!__refreshToken) {
            __refreshToken = randomUUID().toLowerCase();
            __refreshTokenExpireTime = this.refreshTokenExpireTime;

            await this.cacheAdapter.set(this.getValidRefreshTokenKey(__refreshToken), {
                accessToken: this.encryptValue(__accessToken),
                userDetail: __userDetail,
                createdAt: currentTime
            }, this.refreshTokenExpireTime * 1000);
        }

        await this.cacheAdapter.set(this.getValidTokenKey(__accessToken), {
            refreshToken: this.encryptValue(__refreshToken),
            userDetail: __userDetail,
            createdAt: currentTime
        }, this.accessTokenExpireTime * 1000);

        return {
            username: __userDetail?.username,
            roles: __userDetail.authorities,
            token_type: this.options.tokenType,
            expires_in: this.options.expireTime,
            access_token: __accessToken,
            refresh_token: this.refreshTokenEnabled ? __refreshToken : undefined,
            refresh_token_expires_in: this.refreshTokenEnabled ? __refreshTokenExpireTime : undefined
        }
    }

    async verifyAccessToken(accessToken: string): Promise<any> {
        const cached: any = await this.cacheAdapter.get(this.getValidTokenKey(accessToken));
        if (!cached) throw new Error('Token invalid or expired');

        const secret = this.options.secret || 'default-secret';
        return jwt.verify(accessToken, secret, { algorithms: [this.options.algorithm] });
    }

    async getUserDetail(accessToken: string): Promise<UserDetail> {
        const claim: any = await this.verifyAccessToken(accessToken);
        return {
            username: claim.sub?.toString() || '',
            authorities: claim['roles'] || [],
            exp: claim['exp'],
            iat: claim['iat']
        }
    }

    async checkValidToken(accessToken: string, userDetail?: UserDetail): Promise<any> {
        return await this.cacheAdapter.get(this.getValidTokenKey(accessToken));
    }

    async invokeAccessToken(accessToken: string, userDetail?: UserDetail) {
        const data: any = await this.cacheAdapter.get(this.getValidTokenKey(accessToken));
        if (data && data['refreshToken']) {
            await this.cacheAdapter.del(this.getValidRefreshTokenKey(data['refreshToken']));
        }
        await this.cacheAdapter.del(this.getValidTokenKey(accessToken));
        return true;
    }

    private getValidTokenKey(token: string): string {
        return `jwt-provider:valid-tokens:${token.startsWith('{') ? token : this.encryptValue(token)}`;
    }

    private getValidRefreshTokenKey(token: string): string {
        return `jwt-provider:valid-refresh-tokens:${token.startsWith('{') ? token : this.encryptValue(token)}`;
    }

    private encryptValue(value: string, algorithm: string = 'md5'): string {
        switch (algorithm) {
            case 'md5':
            default:
                return `{md5}${MD5(value)}`;
        }
    }
}
