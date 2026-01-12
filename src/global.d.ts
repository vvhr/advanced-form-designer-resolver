// 组件库全局类型定义
// 用户可以在项目中引用此文件来获得全局类型支持

declare global {
  type Recordable<T = any, K extends PropertyKey = string> = Record<K, T>
}

export {}
