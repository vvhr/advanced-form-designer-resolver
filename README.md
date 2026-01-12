# 表单设计器专用解析器

本项目是服务于表单设计器的专用解析器，当您使用表单设计器生成了表单JSON配置后，需要使用本解析器来实现转换为AeForm组件所需的数据结构。

## 开发依赖
1. element plus@2.9.0+
2. advanced-ele-ui@0.2.0+
3. vue@3.2+

## 使用方法
```typescript
import { schemaResolver } from 'advanced-form-designer-resolver'
const designSchema = {...}
const schemas = schemaResolver(designSchema)
```

