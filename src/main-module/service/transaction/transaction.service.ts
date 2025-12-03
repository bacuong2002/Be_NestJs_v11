import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../entity/transaction/transaction.entity';
import { BaseEntityService } from 'src/common-module/service/base-entity/base-entity.service';

@Injectable()
export class TransactionService extends BaseEntityService {
    constructor(@InjectRepository(Transaction) public entityRepository: Repository<Transaction>) {
        super(entityRepository);
    }
}
