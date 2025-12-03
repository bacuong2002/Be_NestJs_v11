import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as https from 'https';

@Injectable()
export class RestTemplate {
  static __saveHistHandler: (req: any, res: any, options: any) => any | Promise<any>;

  __logging = true;
  logRequestBody = false;
  logRequestHeader = true;
  logResponseBody = false;
  logResponseHeader = true;

  httpsAgent = new https.Agent({
    rejectUnauthorized: false,
  });

  static setSaveHistHandler(
    handler: (req: any, res: any, options: any) => any | Promise<any>
  ) {
    RestTemplate.__saveHistHandler = handler;
  }

  private __defaultInterceptor(req: any, res: any, options: any = {}) {
    if (this.__logging && RestTemplate.__saveHistHandler) {
      RestTemplate.__saveHistHandler(req, res, options);
    }
  }

  async get(url: string, options: { headers?: any; params?: any } = {}) {
    const __requestTime = new Date();
    const config = {
      headers: options.headers ?? {},
      params: options.params ?? {},
      httpsAgent: this.httpsAgent,
    };

    try {
      const res = await axios.get(url, config);
      this.__defaultInterceptor(config, res, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      return res;
    } catch (e: any) {
      this.__defaultInterceptor(config, e.response, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      throw e;
    }
  }

  async post(url: string, request: { data?: any; headers?: any } = {}) {
    const __requestTime = new Date();
    const config = {
      headers: request.headers ?? {},
      httpsAgent: this.httpsAgent,
    };

    try {
      const res = await axios.post(url, request.data, config);
      this.__defaultInterceptor(config, res, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      return res;
    } catch (e: any) {
      this.__defaultInterceptor(config, e.response, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      throw e;
    }
  }

  async put(url: string, request: { data?: any; headers?: any } = {}) {
    const __requestTime = new Date();
    const config = {
      headers: request.headers ?? {},
      httpsAgent: this.httpsAgent,
    };

    try {
      const res = await axios.put(url, request.data, config);
      this.__defaultInterceptor(config, res, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      return res;
    } catch (e: any) {
      this.__defaultInterceptor(config, e.response, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      throw e;
    }
  }

  async delete(url: string, options: { headers?: any; params?: any } = {}) {
    const __requestTime = new Date();
    const config = {
      headers: options.headers ?? {},
      params: options.params ?? {},
      httpsAgent: this.httpsAgent,
    };

    try {
      const res = await axios.delete(url, config);
      this.__defaultInterceptor(config, res, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      return res;
    } catch (e: any) {
      this.__defaultInterceptor(config, e.response, {
        requestTime: __requestTime,
        responseTime: new Date().getTime() - __requestTime.getTime(),
      });
      throw e;
    }
  }
}
