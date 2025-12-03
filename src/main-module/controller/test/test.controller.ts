import { Controller } from '@nestjs/common';
import { testService } from '../../service/test/test.service';
import { BaseEntityController } from 'src/common-module/controller/base-entity/base-entity.controller';

@Controller('/api/v1/test')
export class testController extends BaseEntityController {
    constructor(public entityService: testService) {
        super(entityService)
    }
}
