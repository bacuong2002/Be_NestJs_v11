import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from 'src/common-module/common.module';
import { thucTapController } from './controller/thuc-tap/thuc-tap.controller';
import { thucTapService } from './service/thuc-tap/thuc-tap.service';
import { thucTap } from './entity/thuc-tap/thuc-tap.entity';
import { testController } from './controller/test/test.controller';
import { testService } from './service/test/test.service';
import { test } from './entity/test/test.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([thucTap, test]),
    CommonModule,
    MainModule,
  ],
  controllers: [thucTapController, testController],
  providers: [thucTapService, testService],
  exports: [TypeOrmModule],
})
export class MainModule {}
