import { randomUUID } from 'crypto';
import { CryptoHandler } from '../../utils/crypto/crypto-handler';
import { ICryptoHandler } from '../../utils/crypto/i-crypto.handler';
import { BeforeInsert, BeforeUpdate, Column } from 'typeorm';
import { Logger } from '@nestjs/common';
import { BaseEntity } from './base.entity';

export abstract class SignedBaseEntity extends BaseEntity {
    log = new Logger(SignedBaseEntity.name);

    @Column({ nullable: true, length: 256 })
    sign: string;

    /**
     * Các trường dữ liệu dùng để sinh chữ ký
     */
    fieldsToSign: string[] = [];

    /**
     * Sinh chữ ký
     */
    private async genSign(): Promise<string> {
        const __fieldsToSignal: string[] = Reflect.getMetadata('fields-to-sign', this) || this.fieldsToSign;

        const cryptoHandler: ICryptoHandler = new CryptoHandler();
        const uuid: string = randomUUID().toLowerCase();
        let signData: string = __fieldsToSignal.map((field: string) => `${this[field]}`).join('|');
        signData = `${uuid}|${signData}`;

        const sign: string = await cryptoHandler.encrypt(signData, { algorithm: 'aes' });
        // this.log.debug(`${signData} --> ${sign}`);

        return `${uuid}|${sign}`;
    }

    /**
     * Trả về chữ ký có hợp lệ không
     */
    async isValidSign(): Promise<boolean> {
        const __fieldsToSignal: string[] = Reflect.getMetadata('fields-to-sign', this) || this.fieldsToSign;

        const cryptoHandler: ICryptoHandler = new CryptoHandler();
        const __signParts: string[] = (this.sign || '').split('|');
        if (__signParts.length < 2) return false;

        // Non-null assertion vì đã check length
        const uuid: string = __signParts.at(0)!;
        const sign: string = __signParts.at(1)!;

        let signData: string = __fieldsToSignal.map((field: string) => `${this[field]}`).join('|');
        signData = `${uuid}|${signData}`;

        const calcSign: string = await cryptoHandler.decrypt(sign, { algorithm: 'aes' });
        // this.log.debug(`${sign} --> ${calcSign}`);

        return signData === calcSign;
    }

    @BeforeInsert()
    async beforeInsert() {
        this.sign = await this.genSign();
    }

    @BeforeUpdate()
    async beforeUpdate() {
        this.sign = await this.genSign();
    }
}
