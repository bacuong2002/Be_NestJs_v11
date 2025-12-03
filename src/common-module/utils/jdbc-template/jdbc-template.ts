import { DataSource, QueryRunner } from "typeorm";

export class JDBCTemplate {
    /**
     * Thực thi raw query
     * 
     * Trường hợp truy vấn sử dụng con trỏ thì để useQueryRunner = true (oracle)
     */
    static async query(params: { 
        dataSource: DataSource, 
        sqlCommand: string, 
        params: Record<string, any>, 
        queryRunner?: QueryRunner, 
        useQueryRunner?: boolean 
    }): Promise<any> {

        // Lấy các param từ :paramName
        const __paramRegex = /:([\w_]+)/g;
        const __match = [...params.sqlCommand.matchAll(__paramRegex)];
        const __params: any[] = __match.map(item => params.params[item[1]]);

        let __sqlCmd: string = params.sqlCommand;

        // Chuyển :paramName thành ? nếu là MySQL
        if (params.dataSource.options.type === 'mysql') {
            __sqlCmd = params.sqlCommand.replace(__paramRegex, '?');
        }

        // Nếu dùng queryRunner
        if (params.useQueryRunner === true) {
            const qr: QueryRunner = params.dataSource.createQueryRunner();
            await qr.connect();
            try {
                const result = await qr.query(__sqlCmd, __params);
                return result;
            } finally {
                await qr.release();
            }
        } else if (params.queryRunner) {
            // Dùng QueryRunner đã có
            return params.queryRunner.query(__sqlCmd, __params);
        } else {
            // Trực tiếp từ DataSource
            return params.dataSource.query(__sqlCmd, __params);
        }
    }
}
