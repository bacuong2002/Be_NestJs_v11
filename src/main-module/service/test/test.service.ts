import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { test } from '../../entity/test/test.entity';
import { BaseEntityService } from 'src/common-module/service/base-entity/base-entity.service';

@Injectable()
export class testService extends BaseEntityService {
    constructor(@InjectRepository(test) public entityRepository: Repository<test>) {
        super(entityRepository);
    }
}
