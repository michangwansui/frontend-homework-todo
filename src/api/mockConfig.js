/* ============================================================
   请求层公共配置：所有 mock 接口共用同一套「模拟延迟 + 失败开关」。
   演示「请求失败 / 发布失败」状态时，在控制台执行：
     localStorage.setItem('campuslink:mock-fail', '1')
   关闭开关：
     localStorage.removeItem('campuslink:mock-fail')
   ============================================================ */
export const MOCK_FAIL_KEY = 'campuslink:mock-fail'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 统一模拟网络往返：先延迟，再检查失败开关，最后返回 payload */
export async function request(payload, { min = 180, max = 380 } = {}) {
  await wait(min + Math.random() * (max - min))
  if (localStorage.getItem(MOCK_FAIL_KEY) === '1') {
    throw new Error('网络连接超时，请稍后重试')
  }
  return payload
}
