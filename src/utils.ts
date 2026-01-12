/**
 * 类型名称定义
 */
type TypeName =
    | 'expression'
    | 'string'
    | 'number'
    | 'integer'
    | 'float'
    | 'boolean'
    | 'array'
    | 'object'
    | 'function'
    | 'null'
    | 'undefined'
    | 'date'
    | 'regexp'

/**
 * 类型映射
 */
interface TypeMap {
    expression: string
    string: string
    number: number
    integer: number
    float: number
    boolean: boolean
    array: any[]
    object: Record<string, any>
    function: (...args: any[]) => any
    null: null
    undefined: undefined
    date: Date
    regexp: RegExp
}

export function hasProperty(obj: any, prop: string) {
    if (!obj) return false
    return Reflect.has(obj, prop)
}

// 工具函数-值类型检查
export function isTheType<T extends TypeName>(value: unknown, type: T): value is TypeMap[T] {
    switch (type) {
        case 'expression':
            return typeof value === 'string' && !!value && value.startsWith('{{') && value.endsWith('}}')
        case 'string':
            return typeof value === 'string'
        case 'number':
            return typeof value === 'number' && !isNaN(value)
        case 'integer':
            return Number.isInteger(value)
        case 'float':
            return typeof value === 'number' && !isNaN(value) && !Number.isInteger(value)
        case 'boolean':
            return typeof value === 'boolean'
        case 'array':
            return Array.isArray(value)
        case 'object':
            return typeof value === 'object' && value !== null && !Array.isArray(value)
        case 'function':
            return typeof value === 'function'
        case 'null':
            return value === null
        case 'undefined':
            return value === undefined
        case 'date':
            return value instanceof Date && !isNaN(value.getTime())
        case 'regexp':
            return value instanceof RegExp
        default:
            return false
    }
}

export function getExpCode(exp: string) {
    if (isTheType(exp, 'expression')) {
        // 去除开头的{{ 和 结尾的 }}
        return exp.slice(2, exp.length - 2)
    }
    return "throw new Error('Invalid expression')"
}