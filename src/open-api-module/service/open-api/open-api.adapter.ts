import { RestTemplate } from "src/common-module/utils/rest-template/rest-template.utils";

export class OpenAPIAdapter {
  url: string = process.env['open-api.url']!;

  private getRestTemplate() {
    return new RestTemplate();
  }

  async getAccountInfo(accessToken: string): Promise<any> {
    try {
      const restTemplate = this.getRestTemplate();

      // Lấy thông tin user
      const resp = await restTemplate.get(`${this.url}/user/info`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-VIA': 'B',
          'x-lang': 'en',
        },
      });
      const __data: any = (resp as any).data.d;

      // Lấy danh sách accounts
      const accountsResp = await this.accounts(accessToken);
      __data.accountNumbers = (accountsResp as any).d.map((acc: any) => acc.id);

      // Lấy thông tin afacctnoInfor của account đầu tiên
      if (__data.accountNumbers.length > 0) {
        const afacctno = await this.afacctnoInfor(accessToken, __data.accountNumbers[0]);
        __data.idCode = (afacctno as any).d.idCode;
      }

      return __data;
    } catch (e) {
      throw e;
    }
  }

  async accounts(accessToken: string): Promise<any> {
    try {
      const restTemplate = this.getRestTemplate();
      const resp = await restTemplate.get(`${this.url}/accounts`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-VIA': 'B',
          'x-lang': 'en',
        },
      });
      return (resp as any).data;
    } catch (e) {
      throw e;
    }
  }

  async afacctnoInfor(accessToken: string, accountId: string): Promise<any> {
    try {
      const restTemplate = this.getRestTemplate();
      const resp = await restTemplate.get(`${this.url}/inq/accounts/${accountId}/afacctnoInfor`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-VIA': 'B',
          'x-lang': 'en',
        },
      });
      return (resp as any).data;
    } catch (e) {
      throw e;
    }
  }
}
