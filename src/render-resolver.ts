/**
 * renderResolver 工具类
 *
 * 将 RenderDesigner 设计的 JSON 配置解析为 Form 组件实际需要的 render 函数。
 *
 * 非入侵式设计：Form 组件不需要知道 RenderDesigner 的存在，
 * 只需要使用标准的 render 函数即可。
 */

import type { VNode } from 'vue'
import { h } from 'vue'
import type { FormSchema } from 'advanced-ele-ui'
import type {
  RenderComponentConfig,
  ExpressionNode,
  ConditionConfig,
  FieldBindingConfig,
  ComponentPropValue,
  RenderDesignerParams
} from './designer-config'
// 导入 Element Plus 组件
import {
  ElButton,
  ElInput,
  ElSelect,
  ElDatePicker,
  ElSwitch,
  ElRadio,
  ElRadioGroup,
  ElCheckbox,
  ElCheckboxGroup,
  ElTag,
  ElLink,
  ElIcon,
  ElBadge,
  ElInputNumber,
  ElSlider,
  ElRate,
  ElTimePicker,
  ElTimeSelect,
  ElColorPicker,
  ElCascader,
  ElTransfer,
  ElAutocomplete,
  ElDivider,
  ElAlert,
  ElImage,
  ElResult,
  ElSegmented,
  ElMention,
  ElTreeSelect,
  ElInputTag,
  ElCard
} from 'element-plus'

/**
 * renderResolver 的配置选项
 */
export interface RenderResolverOptions {
  /**
   * 是否启用调试模式
   */
  debug?: boolean
}

/**
 * Element Plus 组件映射表
 */
const ELEMENT_PLUS_COMPONENTS: Record<string, any> = {
  'el-button': ElButton,
  'el-input': ElInput,
  'el-select': ElSelect,
  'el-date-picker': ElDatePicker,
  'el-switch': ElSwitch,
  'el-radio': ElRadio,
  'el-radio-group': ElRadioGroup,
  'el-checkbox': ElCheckbox,
  'el-checkbox-group': ElCheckboxGroup,
  'el-tag': ElTag,
  'el-link': ElLink,
  'el-icon': ElIcon,
  'el-badge': ElBadge,
  'el-input-number': ElInputNumber,
  'el-slider': ElSlider,
  'el-rate': ElRate,
  'el-time-picker': ElTimePicker,
  'el-time-select': ElTimeSelect,
  'el-color-picker': ElColorPicker,
  'el-cascader': ElCascader,
  'el-transfer': ElTransfer,
  'el-autocomplete': ElAutocomplete,
  'el-divider': ElDivider,
  'el-alert': ElAlert,
  'el-image': ElImage,
  'el-result': ElResult,
  'el-segmented': ElSegmented,
  'el-mention': ElMention,
  'el-tree-select': ElTreeSelect,
  'el-input-tag': ElInputTag,
  'el-card': ElCard
}

/**
 * renderResolver 类
 */
export class RenderResolver {
  private debug: boolean

  constructor(options: RenderResolverOptions = {}) {
    this.debug = options.debug || false
  }

  /**
   * 将 RenderDesigner 的 JSON 配置解析为 render 函数
   *
   * @param config RenderDesigner 的 JSON 配置
   * @returns Form 组件需要的 render 函数
   */
  resolve(
    config: RenderComponentConfig | false | null
  ): (
    form: Recordable,
    column: FormSchema,
    disabled: boolean,
    excontext: Recordable
  ) => VNode | false {
    if (!config) {
      return () => false
    }

    return (form: Recordable, column: FormSchema, disabled: boolean, excontext: Recordable) => {
      // 构建参数对象
      const params: RenderDesignerParams = {
        value: this.getFieldValue(form, column.field || ''),
        formModel: form,
        column,
        disabled,
        excontext
      }

      // 检查条件渲染
      if (config.condition) {
        if (!this.evaluateCondition(config.condition, params)) {
          return false
        }
      }

      // 解析组件配置为 VNode
      return this.resolveComponent(config, params)
    }
  }

  /**
   * 解析组件配置为 VNode
   */
  private resolveComponent(config: RenderComponentConfig, params: RenderDesignerParams): VNode {
    const { type, props = {}, children, slots, style, className, events, vModel } = config

    // 处理 props
    const processedProps: Record<string, any> = {}
    for (const [key, value] of Object.entries(props)) {
      processedProps[key] = this.resolvePropValue(value, params)
    }

    // 处理样式
    if (style) {
      const processedStyle: Record<string, any> = {}
      for (const [key, value] of Object.entries(style)) {
        processedStyle[key] = this.resolvePropValue(value, params)
      }
      processedProps.style = processedStyle
    }

    // 处理类名
    if (className) {
      const classNameValue = this.resolvePropValue(className, params)
      if (classNameValue) {
        processedProps.class = classNameValue
      }
    }

    // 处理 v-model 绑定（需要在事件处理之前，因为 v-model 使用 update:modelValue 事件）
    if (vModel) {
      const fieldValue = this.getFieldValue(params.formModel, vModel)
      processedProps.modelValue = fieldValue
      // 如果已经有 update:modelValue 事件，则合并处理
      const existingUpdateHandler = processedProps['onUpdate:modelValue']
      processedProps['onUpdate:modelValue'] = (val: any) => {
        this.setFieldValue(params.formModel, vModel.replace('formModel.', ''), val)
        // 如果存在自定义的 update:modelValue 事件处理，也执行它
        if (existingUpdateHandler) {
          existingUpdateHandler(val)
        }
      }
    }

    // 处理事件（新格式：事件名为键，代码字符串为值）
    if (events) {
      for (const [eventName, code] of Object.entries(events)) {
        if (typeof code === 'string') {
          const propName = `on${eventName.charAt(0).toUpperCase()}${eventName.slice(1)}`
          // 如果事件名是 update:modelValue 且已有 v-model 绑定，则合并处理
          if (eventName === 'update:modelValue' && vModel && processedProps[propName]) {
            const existingHandler = processedProps[propName]
            processedProps[propName] = (...args: any[]) => {
              existingHandler(...args)
              this.executeEventCode(code, params, args)
            }
          } else {
            processedProps[propName] = (...args: any[]) => {
              this.executeEventCode(code, params, args)
            }
          }
        }
      }
    }

    // 处理 children
    let processedChildren: any = undefined
    if (children !== undefined) {
      processedChildren = this.resolveChildren(children, params)
    }

    // 处理 slots
    const processedSlots: Record<string, () => VNode | VNode[] | string> = {}
    if (slots) {
      for (const [slotName, slotConfig] of Object.entries(slots)) {
        if (Array.isArray(slotConfig)) {
          processedSlots[slotName] = () =>
            slotConfig.map(config => this.resolveComponent(config, params))
        } else {
          processedSlots[slotName] = () => this.resolveComponent(slotConfig, params)
        }
      }
    }

    // 如果 children 是字符串，需要通过 default slot 传递（Vue 3 要求 slot 必须是函数）
    if (typeof processedChildren === 'string') {
      // 立即捕获字符串值，避免闭包引用问题
      const childrenString = processedChildren
      processedSlots.default = () => childrenString
      processedChildren = undefined
    }

    // 获取组件定义
    const component = this.getComponent(type)

    // 使用 h 函数创建 VNode
    // 如果有 slots，使用 slots 参数；否则使用 children 参数
    if (Object.keys(processedSlots).length > 0) {
      return h(component, processedProps, processedSlots)
    }
    return h(component, processedProps, processedChildren)
  }

  /**
   * 解析属性值
   */
  private resolvePropValue(value: ComponentPropValue, params: RenderDesignerParams): any {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return value
    }

    if (!value || typeof value !== 'object') {
      return value
    }

    // ExpressionNode
    if ('type' in value && 'field' in value) {
      return this.evaluateExpression(value as ExpressionNode, params)
    }

    // FieldBindingConfig
    if ('type' in value && (value as any).type === 'fieldBinding') {
      const binding = value as FieldBindingConfig
      return this.getFieldValue(params.formModel, binding.field)
    }

    // RenderComponentConfig（递归解析）
    if ('type' in value && !('field' in value)) {
      return this.resolveComponent(value as RenderComponentConfig, params)
    }

    return value
  }

  /**
   * 解析 children
   */
  private resolveChildren(
    children: string | { type: 'code', code: string } | RenderComponentConfig | RenderComponentConfig[],
    params: RenderDesignerParams
  ): any {
    if (typeof children === 'string') {
      return children
    }

    if (Array.isArray(children)) {
      return children.map(child => {
        if (typeof child === 'string') {
          return child
        }
        if ('type' in child && child.type === 'code') {
          return this.executeCode((child as any).code, params)
        }
        return this.resolveComponent(child as RenderComponentConfig, params)
      })
    }

    if ('type' in children && children.type === 'code') {
      return this.executeCode((children as any).code, params)
    }

    return this.resolveComponent(children as RenderComponentConfig, params)
  }

  /**
   * 评估表达式
   */
  private evaluateExpression(node: ExpressionNode, params: RenderDesignerParams): any {
    switch (node.type) {
      case 'field':
        return this.getFieldValue(params.formModel, node.field || '')

      case 'value':
        return node.value

      case 'operator':
        return this.evaluateOperator(node, params)

      case 'function':
        return this.evaluateFunction(node, params)

      case 'group':
        if (node.children && node.children.length > 0) {
          return this.evaluateExpression(node.children[0], params)
        }
        return undefined

      default:
        return undefined
    }
  }

  /**
   * 评估操作符表达式
   */
  private evaluateOperator(node: ExpressionNode, params: RenderDesignerParams): any {
    if (!node.children || node.children.length < 2) {
      return undefined
    }

    const left = this.evaluateExpression(node.children[0], params)
    const right = this.evaluateExpression(node.children[1], params)
    const operator = node.operator || 'eq'

    switch (operator) {
      case 'eq':
        return left === right
      case 'ne':
        return left !== right
      case 'gt':
        return left > right
      case 'gte':
        return left >= right
      case 'lt':
        return left < right
      case 'lte':
        return left <= right
      case 'and':
        return left && right
      case 'or':
        return left || right
      case 'contains':
        if (Array.isArray(left)) {
          return left.includes(right)
        }
        if (typeof left === 'string') {
          return left.includes(String(right))
        }
        return false
      default:
        return undefined
    }
  }

  /**
   * 评估函数调用
   */
  private evaluateFunction(node: ExpressionNode, params: RenderDesignerParams): any {
    if (!node.functionName) {
      return undefined
    }

    const args = (node.functionArgs || []).map(arg => this.evaluateExpression(arg, params))

    // 内置函数
    switch (node.functionName) {
      case 'length':
        return args[0]?.length || 0
      case 'isEmpty':
        return !args[0] || (Array.isArray(args[0]) && args[0].length === 0)
      case 'isNotEmpty':
        return args[0] && (!Array.isArray(args[0]) || args[0].length > 0)
      default:
        return undefined
    }
  }

  /**
   * 评估条件配置
   */
  private evaluateCondition(condition: ConditionConfig, params: RenderDesignerParams): boolean {
    try {
      const result = this.executeCode(condition.code, params)
      return condition.not ? !result : Boolean(result)
    } catch (error) {
      if (this.debug) {
        console.error('条件评估错误:', error)
      }
      return false
    }
  }

  /**
   * 执行事件代码
   */
  private executeEventCode(code: string, params: RenderDesignerParams, eventArgs: any[]): void {
    if (!code || !code.trim()) {
      return
    }

    try {
      const func = new Function(
        'formModel',
        'value',
        'column',
        'disabled',
        'excontext',
        'event',
        'setFieldValue',
        code
      )
      
      // 提供 setFieldValue 辅助函数
      const setFieldValue = (path: string, val: any) => {
        this.setFieldValue(params.formModel, path.replace('formModel.', ''), val)
      }
      
      func(
        params.formModel,
        params.value,
        params.column,
        params.disabled,
        params.excontext,
        eventArgs[0],
        setFieldValue
      )
    } catch (error) {
      console.error('执行事件代码错误:', error)
      if (this.debug) {
        console.error('事件代码:', code)
      }
    }
  }

  /**
   * 执行代码字符串
   */
  private executeCode(code: string, params: RenderDesignerParams): any {
    if (!code || !code.trim()) {
      return undefined
    }

    try {
      const func = new Function(
        'formModel',
        'value',
        'column',
        'disabled',
        'excontext',
        'return ' + code
      )
      return func(
        params.formModel,
        params.value,
        params.column,
        params.disabled,
        params.excontext
      )
    } catch (error) {
      console.error('执行代码错误:', error)
      if (this.debug) {
        console.error('代码:', code)
      }
      return undefined
    }
  }

  /**
   * 获取组件定义
   */
  private getComponent(type: string): any {
    // Element Plus 组件
    if (type.startsWith('el-')) {
      const component = ELEMENT_PLUS_COMPONENTS[type]
      if (component) {
        return component
      }
      // 如果找不到对应的组件，输出警告并返回类型字符串（Vue 会尝试作为 HTML 标签处理）
      if (this.debug) {
        console.warn(`未找到 Element Plus 组件: ${type}，将作为 HTML 标签处理`)
      }
      return type
    }

    // 原生 HTML 标签
    return type
  }

  /**
   * 获取字段值
   */
  private getFieldValue(obj: Recordable, path: string): any {
    if (!path) return undefined
    const keys = path.replace('formModel.', '').split('.')
    let value = obj
    for (const key of keys) {
      if (value == null) return undefined
      value = value[key]
    }
    return value
  }

  /**
   * 设置字段值
   */
  private setFieldValue(obj: Recordable, path: string, value: any): void {
    const keys = path.split('.')
    const lastKey = keys.pop()!
    let target = obj
    for (const key of keys) {
      if (target[key] == null) {
        target[key] = {}
      }
      target = target[key]
    }
    target[lastKey] = value
  }
}

/**
 * 创建默认的 renderResolver 实例
 */
export function createRenderResolver(options?: RenderResolverOptions): RenderResolver {
  return new RenderResolver(options)
}

/**
 * 便捷函数：直接将 JSON 配置解析为 render 函数
 */
export function resolveRender(
  config: RenderComponentConfig | false | null,
  options?: RenderResolverOptions
): (
  form: Recordable,
  column: FormSchema,
  disabled: boolean,
  excontext: Recordable
) => VNode | false {
  const resolver = createRenderResolver(options)
  return resolver.resolve(config)
}
