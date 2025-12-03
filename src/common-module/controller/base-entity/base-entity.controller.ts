import {
  Body,
  Delete,
  Get,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
  Res,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { BaseEntityService } from 'src/common-module/service/base-entity/base-entity.service';
import {
  GeneralResponse,
  GeneralResponseErrorDetail,
  ResponseCode,
} from 'src/common-module/dto/general-response.dto';
import { DataTableFilter } from 'src/common-module/dto/data-table-filter.dto';
import { plainToClass } from 'class-transformer';
import { DataTableResponse } from 'src/common-module/dto/data-table-response.dto';
import { UserDetail } from 'src/common-module/dto/user/user.dto';
import { FormField } from 'src/common-module/dto/form/form-field.dto';
import { Validator } from 'src/common-module/utils/validator/validator';

export abstract class BaseEntityController {
  __getExcludeKeys: string[] = [
    'createdBy',
    'updatedBy',
    'updatedAt',
    'deleted',
    'deletedAt',
    'deletedBy',
    'log',
    'fieldsToSign',
    'sign',
  ];

  __updateExcludeFields: string[] = [
    'id',
    'uuid',
    'createdBy',
    'createdAt',
    'updatedBy',
    'updatedAt',
    'deleted',
    'deletedAt',
    'deletedBy',
    'version',
    'log',
    'fieldsToSign',
    'sign',
  ];

  __updateDtoContraints: FormField[] = [];

  __createExcludeFields: string[] = [
    'id',
    'uuid',
    'createdBy',
    'createdAt',
    'updatedBy',
    'updatedAt',
    'deleted',
    'deletedAt',
    'deletedBy',
    'version',
    'log',
    'fieldsToSign',
    'sign',
  ];

  __createDtoContraints: FormField[] = [];

  constructor(public entityService: BaseEntityService) {}

  // ---------------------------------------------------------
  // GET ALL
  // ---------------------------------------------------------
  @Get()
  async index(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<any> {
    try {
      const items: any[] = await this.entityService.list();
      const __items = items.map((item: any) =>
        this.entityService.modifyData(item, this.__getExcludeKeys),
      );
      return __items;
    } catch (e: any) {
      const generalResponse = GeneralResponse.getInstance(
        GeneralResponseErrorDetail.INTERNAL_SERVER_ERROR,
        { message: e.message },
      );
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return generalResponse;
    }
  }

  // ---------------------------------------------------------
  // GET ONE
  // ---------------------------------------------------------
  @Get('/:id')
  async get(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<any> {
    try {
      const item: any = await this.entityService.get(id);
      if (item) {
        return this.entityService.modifyData(item, this.__getExcludeKeys);
      }
      res.status(HttpStatus.NOT_FOUND);
      return GeneralResponse.getInstance(
        GeneralResponseErrorDetail.NOT_FOUND_ERROR,
      );
    } catch (e: any) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return GeneralResponse.getInstance(
        GeneralResponseErrorDetail.INTERNAL_SERVER_ERROR,
        { message: e.message },
      );
    }
  }

  async onBeforeSave(item: any): Promise<GeneralResponse> {
    const __gr: GeneralResponse = Validator.validate(
      this.__createDtoContraints,
      item,
    );
    return Promise.resolve(__gr);
  }

  onAfterSave(item?: any) {}

  // ---------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------
  @Post()
  async save(
    @Body() body: any,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<GeneralResponse> {
    body = this.entityService.modifyData(body, this.__createExcludeFields);
    const __userDetail: UserDetail = req['userDetail'];
    if (__userDetail) {
      body['createdBy'] = __userDetail?.username;
    }

    const __gr = await this.onBeforeSave(body);
    if (__gr.code !== ResponseCode.SUCCESS) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return __gr;
    }

    try {
      const item = await this.entityService.save(body);
      if (item == null) {
        res.status(HttpStatus.NOT_FOUND);
        return GeneralResponse.getInstance(
          GeneralResponseErrorDetail.NOT_FOUND_ERROR,
        );
      }
      this.onAfterSave(item);
      return this.entityService.modifyData(item, this.__getExcludeKeys);
    } catch (e: any) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return GeneralResponse.getInstance(
        GeneralResponseErrorDetail.INTERNAL_SERVER_ERROR,
        { message: e.message },
      );
    }
  }

  async onBeforeUpdate(item: any): Promise<GeneralResponse> {
    const __gr: GeneralResponse = Validator.validate(
      this.__updateDtoContraints,
      item,
    );
    return Promise.resolve(__gr);
  }

  onAfterUpdate() {}

  // ---------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------
  @Put('/:id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: any,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<any> {
    body = this.entityService.modifyData(body, this.__updateExcludeFields);
    const __userDetail: UserDetail = req['userDetail'];
    if (__userDetail) {
      body['updatedBy'] = __userDetail?.username;
    }

    const __gr = await this.onBeforeUpdate(body);
    if (__gr.code !== ResponseCode.SUCCESS) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return __gr;
    }

    try {
      const item: any = await this.entityService.update(id, body);
      if (!item) {
        res.status(HttpStatus.NOT_FOUND);
        return GeneralResponse.getInstance(
          GeneralResponseErrorDetail.NOT_FOUND_ERROR,
        );
      }
      this.onAfterUpdate();
      return this.entityService.modifyData(item, this.__getExcludeKeys);
    } catch (e: any) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return GeneralResponse.getInstance(
        GeneralResponseErrorDetail.INTERNAL_SERVER_ERROR,
        { message: e.message },
      );
    }
  }

  onAfterDelete() {}

  // ---------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------
  @Delete('/:id')
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<any> {
    try {
      const item: any = await this.entityService.delete(id);
      if (!item) {
        res.status(HttpStatus.NOT_FOUND);
        return GeneralResponse.getInstance(
          GeneralResponseErrorDetail.NOT_FOUND_ERROR,
        );
      }
      this.onAfterDelete();
      return this.entityService.modifyData(item, this.__getExcludeKeys);
    } catch (e: any) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return GeneralResponse.getInstance(
        GeneralResponseErrorDetail.INTERNAL_SERVER_ERROR,
        { message: e.message },
      );
    }
  }

  // ---------------------------------------------------------
  // LOAD DATA TABLE
  // ---------------------------------------------------------
  @Get(['/load-data-table', '/loadDataTable'])
  async loadDataTable(
    @Req() request: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<any> {
    if (request.query.filters) {
      request.query.filters = JSON.parse(request.query.filters.toString());
    }
    const dataTableFilter = plainToClass(DataTableFilter, request.query, {
      enableImplicitConversion: true,
    });

    let loadDataTableMethod: Promise<[any[], number]>;
    if (request.query['mt'] === 'qb') {
      loadDataTableMethod =
        this.entityService.loadDataTableUsingQueryBuilder(dataTableFilter);
    } else {
      loadDataTableMethod = this.entityService.loadDataTable(dataTableFilter);
    }

    try {
      const data: any = await loadDataTableMethod;
      const dataTableResponse = new DataTableResponse();
      dataTableResponse.first = dataTableFilter.first!;
      dataTableResponse.rows = dataTableFilter.rows!;
      dataTableResponse.items = data[0].map((item: any) =>
        this.entityService.modifyData(item, this.__getExcludeKeys),
      );
      dataTableResponse.totalRows = data[1];
      return dataTableResponse;
    } catch (e: any) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR);
      return GeneralResponse.getInstance(
        GeneralResponseErrorDetail.EXECEPTION_ERROR,
        { message: e.message },
      );
    }
  }

  // ---------------------------------------------------------
  // CHECK SIGN
  // ---------------------------------------------------------
  @Get('/:id/check-sign')
  async checkSign(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const item: any = await this.entityService.get(id);
    return item?.isValidSign();
  }
}
