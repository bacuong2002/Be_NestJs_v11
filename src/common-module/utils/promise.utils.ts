import * as _ from "lodash";

/**
 * 
 * @param items danh sách đối tượng cần xử lý song song
 * @param handler hàm xử lý đối tượng trong items, trả về Promise
 * @param promiseMaxCount số lượng Promise tối đa chạy song song
 */
export async function limit(
  items: any[],
  handler: (item: any) => Promise<any>,
  promiseMaxCount: number = 10
): Promise<void> {
  const __promiseList: Promise<any>[] = [];
  const __items = _.cloneDeep(items);

  for (let idx = 0; idx < promiseMaxCount; idx++) {
    __promiseList.push(__exec(__items, handler));
  }

  await Promise.allSettled(__promiseList);
}

async function __exec(items: any[], handler: (item: any) => Promise<any>): Promise<void> {
  const item = items.shift();
  if (item) {
    await handler(item);
    await __exec(items, handler);
  }
}
