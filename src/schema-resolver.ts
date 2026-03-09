import type { DesignerFormSchema, ResolverValue } from './types'
import { getExpCode, hasProperty, isTheType } from './utils'
import type { FormSchema } from 'advanced-ele-ui'
import { resolveRender } from './render-resolver'

/**
 * 解析器配置表
 * 定义每种解析器类型的函数参数和是否立即执行
 */
const RESOLVER_CONFIG: Record<
  string,
  { args: string[]; immediate?: boolean; allowEmpty?: boolean }
> = {
  IMMEDIATE_EXECUTE: { args: [], immediate: true },
  FORM_SCHEMA_FN: { args: ['formModel', 'column', 'disabled', 'excontext'], allowEmpty: true },
  COMPONENT_EVENT_FN: {
    args: ['event', 'formModel', 'column', 'disabled', 'excontext'],
    allowEmpty: true
  },
  FORM_SCHEMA_DOM_FN: {
    args: ['formModel', 'column', 'disabled', 'excontext', 'tools'],
    allowEmpty: true
  }
}

/**
 * 需要递归处理子组件的容器类型
 */
const CONTAINER_TYPES = new Set(['Container', 'Step', 'Descriptions'])

/**
 * 需要解析 _d_ 字段的属性路径
 */
const RESOLVABLE_PROPS = [
  'componentProps',
  'componentEvent',
  'formItemProps',
  'layoutProps',
  'outsideProps'
] as const

/**
 * 解析单个 _d_ 前缀字段的值
 */
export function handleResolveValue(dKey: string, parent: Recordable): void {
  const dData = parent[dKey]

  // 验证数据结构
  if (!isTheType(dData, 'object') || !hasProperty(dData, 'value')) {
    logResolveError(dKey, '不是有效的可解析对象')
    return
  }

  const {
    value: dValue,
    prop,
    resolver = 'FORM_SCHEMA_FN',
    enable = false
  } = dData as ResolverValue
  const trueProp = prop || dKey.replace('_d_', '')
  const config = RESOLVER_CONFIG[resolver]
  if (!enable) {
    delete parent[dKey]
    return
  }
  // 验证解析器类型
  if (!config) {
    console.error(`Invalid resolver type: ${resolver} in ${dKey}`)
    delete parent[dKey]
    return
  }

  // 空值处理
  if (!dValue) {
    if (config.allowEmpty) {
      delete parent[dKey]
    } else {
      console.error(`Empty value not allowed for ${resolver} in ${dKey}`)
    }
    return
  }
  if (resolver === 'FORM_SCHEMA_DOM_FN') {
    try {
      parent[trueProp] = resolveRender(dValue as any)
      delete parent[dKey]
    } catch (e) {
      console.error(`Failed to resolve ${dKey} with ${resolver}:`, e)
      delete parent[dKey]
    }
  } else {
    // 验证表达式格式
    if (!isTheType(dValue, 'expression')) {
      console.error(`Invalid expression format in ${dKey}: ${dValue}`)
      delete parent[dKey]
      return
    }
    // 执行解析
    try {
      const code = getExpCode(dValue)
      const fn = config.args.length > 0 ? new Function(...config.args, code) : new Function(code)
      parent[trueProp] = config.immediate ? fn() : fn
      delete parent[dKey]
    } catch (e) {
      console.error(`Failed to resolve ${dKey} with ${resolver}:`, e)
      delete parent[dKey]
    }
  }
}

/**
 * 解析不含_d_前缀的字段
 */
function handleResolveNormalValue(key: string, parent: Recordable): void {
  // 删除所有值为null或undefined的字段
  const value = parent[key]
  if (value === null || value === undefined) {
    delete parent[key]
  }
  // 特殊字段即便是空字符串也需要删除
  const specialFields = [
    'placeholder',
    'startPlaceholder',
    'endPlaceholder',
    'max',
    'min',
    'maxlength',
    'minlength'
  ]
  if (specialFields.includes(key) && value === '') {
    delete parent[key]
  }
}

/**
 * 记录解析错误日志
 */
function logResolveError(dKey: string, message: string): void {
  console.error(`Resolver error [${dKey}]: ${message}`)
}

/**
 * 解析对象中所有 _d_ 前缀的字段
 */
function handleResolveProperty(obj: Recordable): void {
  // 处理不含_d_前缀的字段
  Object.keys(obj)
    .filter(key => !key.startsWith('_d_'))
    .forEach(dKey => handleResolveNormalValue(dKey, obj))

  // 处理_d_前缀的字段
  Object.keys(obj)
    .filter(key => key.startsWith('_d_'))
    .forEach(dKey => handleResolveValue(dKey, obj))
}

/**
 * 解析单个组件的所有属性
 */
function resolveItem(item: DesignerFormSchema): FormSchema {
  // 解析组件根级 _d_ 字段
  handleResolveProperty(item)

  // 解析各属性对象中的 _d_ 字段
  RESOLVABLE_PROPS.forEach(prop => {
    if (item[prop]) {
      handleResolveProperty(item[prop] as Recordable)
    }
  })

  // 特殊处理 componentProps.columns
  if (item.componentProps?.columns && item.component === 'Table') {
    // 使用 tablecolumnresolver 解析 columns
    tableColumnsResolver(item.componentProps.columns)
  }


  // 特殊处理 insideProps.renders
  if (item.insideProps?.renders) {
    handleResolveProperty(item.insideProps.renders)
  }

  // 递归处理子组件
  if (CONTAINER_TYPES.has(item.type || 'Inputer') && item.children?.length) {
    item.children.forEach(resolveItem)
  }

  return item as unknown as FormSchema
}

const TABLE_COLUMN_D_FIELDS = ['hidden', 'disabled', 'editable', 'formatter', 'copyable', 'clickable'] as const

function tableColumnsResolver(columns: any[]): void {
  const fnParams = ['row', 'index', 'column', 'form', 'excontext', 'editable']
  columns.forEach(column => {
    for (const field of TABLE_COLUMN_D_FIELDS) {
      const dKey = `_d_${field}` as keyof typeof column
      if (column[dKey]) {
        let code = getExpCode(column[dKey] as string)
        if (!code.includes('return')) {
          code = 'return ' + code
        }
        column[field] = new Function(...fnParams, code)
      }
    }
  })
}

/**
 * 将 DesignerFormSchema 数组解析为 FormSchema 数组
 */
function schemaResolver(data: DesignerFormSchema[]): FormSchema[] {
  if (!data || data.length === 0) {
    return []
  }
  const designerData = JSON.parse(JSON.stringify(data))
  return designerData.map((item: any) => resolveItem(item))
}

export { schemaResolver }