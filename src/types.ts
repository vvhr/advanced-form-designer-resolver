export interface DesignerFormProps {
    stepValue?: number | null
    disabled?: boolean
    type?: 'form' | 'desc'
    size?: 'small' | 'default' | 'large'
    designable?: boolean
    schemaProps?: FormSchemaProps
    labelWidth?: string | number
    showErrorNotice?: boolean
    autoInitField?: boolean
}

/**
 * 设计器表单 Schema 类型
 */
export interface DesignerFormSchema {
    type?: string
    field?: string
    label?: string
    componentProps?: Recordable
    componentEvent?: Recordable
    formItemProps?: Recordable
    layoutProps?: Recordable
    outsideProps?: Recordable
    insideProps?: {
        renders?: Recordable
        [key: string]: any
    }
    children?: DesignerFormSchema[]
    [key: string]: any
}

/**
 * 解析器值类型
 */
export interface ResolverValue {
    value: string | any
    prop?: string
    resolver?: string
    enable?: boolean
}

export interface FormSchemaProps {
    layoutProps?: {
        span?: number;
        alone?: boolean;
    };
    formItemProps?: {
        noLabel?: boolean;
        labelPosition?: 'left' | 'right' | 'top';
        align?: 'left' | 'right' | 'top';
        labelAlign?: 'left' | 'center' | 'right';
    };
    componentProps?: {
        disabled?: boolean;
        clearable?: boolean;
        autoPlaceholder?: boolean;
        setPlaceholderInDisabled?: string;
    };
    descriptionsProps?: {
        column?: number;
        direction?: 'vertical' | 'horizontal';
        border?: boolean;
    };
    descriptionsItemProps?: {
        span?: number;
        width?: string | number;
        minWidth?: string | number;
        align?: 'left' | 'center' | 'right';
        labelAlign?: 'left' | 'center' | 'right';
        labelWidth?: string | number;
    };
}