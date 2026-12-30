/**
 * 与后端 OpenAPI（knife4j: http://localhost:8080/api/v3/api-docs）保持一致的类型定义。
 * 后端接口变化后可执行 `npm run gen:api` 重新生成 src/api/schema.d.ts 进行对照。
 */

export interface BaseResponse<T> {
  code: number
  data: T
  message: string
}

/** 后端 JsonConfig 将 Long 序列化为字符串，这里同时兼容数字 */
export type EntityId = string | number

export interface User {
  id: EntityId
  username: string
}

export interface BlogVO {
  id: EntityId
  title: string
  coverImg: string | null
  content: string | null
  thumbCount: number
  /** 后端 java.util.Date 默认序列化为毫秒时间戳，兼容 ISO 字符串 */
  createTime: number | string
  hasThumb: boolean | null
}

export interface DoThumbRequest {
  blogId: EntityId
}

export const ErrorCode = {
  SUCCESS: 0,
  PARAMS_ERROR: 40000,
  NOT_LOGIN_ERROR: 40100,
  NO_AUTH_ERROR: 40101,
  NOT_FOUND_ERROR: 40400,
  FORBIDDEN_ERROR: 40300,
  OPERATION_ERROR: 50001,
} as const

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode]
