import { Controller } from '@nestjs/common';
import { TransactionService } from '../../service/transaction/transaction.service';
import { BaseEntityController } from 'src/common-module/controller/base-entity/base-entity.controller';

@Controller('/api/v1/transaction')
export class TransactionController extends BaseEntityController {
    constructor(public entityService: TransactionService) {
        super(entityService)
    }
}
