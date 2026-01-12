import { hasProperty } from './utils'

/**
 * 解析器-将设计器中的表单属性配置解析为安全的表单属性配置
 */
function propsResolver(designerData: any): any {
  // 特殊处理: null 转 undefined
  if (
      hasProperty(designerData?.schemaProps?.componentProps, 'setPlaceholderInDisabled') &&
    designerData?.schemaProps?.componentProps?.setPlaceholderInDisabled === null
  ) {
      designerData.schemaProps.componentProps.setPlaceholderInDisabled = undefined
  }
  return designerData
}

export { propsResolver }