import type { Rule, RuleObject } from 'ant-design-vue/es/form'
import { PRODUCT_CATALOG, type ProductOption } from '@/config/order'
import type { OrderChannel, OrderPayload, OrderRecord, OrderStatus, PaymentMethod } from '@/types'

/**
 * 订单表单公共逻辑：
 * - 新增 / 编辑弹窗与独立创建页共用同一份表单模型、校验规则与金额计算；
 * - 商品选择联动 SKU / 单价 / 商品名；
 * - 校验口径与 mock 后端 normalizeOrderPayload 保持一致。
 */

export const ORDER_NAME_MIN = 2
export const ORDER_NAME_MAX = 20
export const ORDER_ADDRESS_MIN = 5
export const ORDER_ADDRESS_MAX = 120
export const ORDER_QUANTITY_MIN = 1
export const ORDER_QUANTITY_MAX = 99
export const ORDER_UNIT_PRICE_MAX = 999999
export const ORDER_REMARK_MAX = 200

export const ORDER_PHONE_PATTERN = /^1[3-9]\d{9}$/

export interface OrderFormModel {
  customerName: string
  customerPhone: string
  address: string
  productName?: string
  sku: string
  quantity: number | undefined
  unitPrice: number | undefined
  channel?: OrderChannel
  status: OrderStatus
  paymentMethod?: PaymentMethod
  remark: string
}

/** 新建空白表单（新增订单默认状态 pending）或由订单记录回填（编辑场景） */
export function createOrderFormModel(record?: OrderRecord | null): OrderFormModel {
  if (!record) {
    return {
      customerName: '',
      customerPhone: '',
      address: '',
      productName: undefined,
      sku: '',
      quantity: 1,
      unitPrice: undefined,
      channel: 'online',
      status: 'pending',
      paymentMethod: 'wechat',
      remark: '',
    }
  }
  return {
    customerName: record.customerName || '',
    customerPhone: record.customerPhone || '',
    address: record.address || '',
    productName: record.productName || undefined,
    sku: record.sku || '',
    quantity: record.quantity ?? 1,
    unitPrice: record.unitPrice ?? undefined,
    channel: record.channel,
    status: record.status,
    paymentMethod: record.paymentMethod,
    remark: record.remark || '',
  }
}

export function findProduct(productName?: string | null): ProductOption | undefined {
  if (!productName) return undefined
  return PRODUCT_CATALOG.find((product) => product.value === productName)
}

/**
 * 选择商品后联动 SKU / 单价 / 商品名。
 * 仅由用户主动切换商品时调用，编辑回填时不会覆盖订单原本的成交单价。
 */
export function applyProductToForm(
  form: OrderFormModel,
  productName?: string | null,
): ProductOption | undefined {
  const product = findProduct(productName)
  form.productName = product?.value ?? (productName || undefined)
  if (product) {
    form.sku = product.sku
    form.unitPrice = product.unitPrice
  } else {
    form.sku = ''
    form.unitPrice = undefined
  }
  return product
}

/** 金额小计 = 单价 × 数量，保留两位小数；无效输入返回 0 */
export function calcOrderAmount(
  quantity?: number | null,
  unitPrice?: number | null,
): number {
  const count = Number(quantity ?? 0)
  const price = Number(unitPrice ?? 0)
  if (!Number.isFinite(count) || !Number.isFinite(price) || count <= 0 || price <= 0) return 0
  return Math.round(count * price * 100) / 100
}

function validateCustomerName(_rule: RuleObject, value: unknown): Promise<void> {
  const name = String(value ?? '').trim()
  if (!name) return Promise.reject(new Error('请输入客户姓名'))
  if (name.length < ORDER_NAME_MIN || name.length > ORDER_NAME_MAX) {
    return Promise.reject(
      new Error(`客户姓名长度需为 ${ORDER_NAME_MIN}-${ORDER_NAME_MAX} 个字符`),
    )
  }
  return Promise.resolve()
}

function validateCustomerPhone(_rule: RuleObject, value: unknown): Promise<void> {
  const phone = String(value ?? '').trim()
  if (!phone) return Promise.reject(new Error('请输入客户手机号'))
  if (!ORDER_PHONE_PATTERN.test(phone)) {
    return Promise.reject(new Error('请输入正确的 11 位手机号'))
  }
  return Promise.resolve()
}

function validateAddress(_rule: RuleObject, value: unknown): Promise<void> {
  const address = String(value ?? '').trim()
  if (!address) return Promise.reject(new Error('请输入收货地址'))
  if (address.length < ORDER_ADDRESS_MIN) {
    return Promise.reject(
      new Error(`请输入完整的收货地址（至少 ${ORDER_ADDRESS_MIN} 个字符）`),
    )
  }
  if (address.length > ORDER_ADDRESS_MAX) {
    return Promise.reject(new Error(`收货地址不能超过 ${ORDER_ADDRESS_MAX} 个字符`))
  }
  return Promise.resolve()
}

function validateQuantity(_rule: RuleObject, value: unknown): Promise<void> {
  if (value === null || value === undefined || value === '') {
    return Promise.reject(new Error('请输入商品数量'))
  }
  const quantity = Number(value)
  if (
    !Number.isInteger(quantity) ||
    quantity < ORDER_QUANTITY_MIN ||
    quantity > ORDER_QUANTITY_MAX
  ) {
    return Promise.reject(
      new Error(`商品数量需为 ${ORDER_QUANTITY_MIN}-${ORDER_QUANTITY_MAX} 的整数`),
    )
  }
  return Promise.resolve()
}

function validateUnitPrice(_rule: RuleObject, value: unknown): Promise<void> {
  if (value === null || value === undefined || value === '') {
    return Promise.reject(new Error('请输入商品单价'))
  }
  const price = Number(value)
  if (!Number.isFinite(price) || price <= 0 || price > ORDER_UNIT_PRICE_MAX) {
    return Promise.reject(
      new Error(`商品单价需大于 0 且不超过 ${ORDER_UNIT_PRICE_MAX} 元`),
    )
  }
  if (!/^\d+(\.\d{1,2})?$/.test(String(price))) {
    return Promise.reject(new Error('商品单价最多保留两位小数'))
  }
  return Promise.resolve()
}

/** 与新增 / 编辑弹窗和独立创建页共用，字段名与 OrderFormModel 一一对应 */
export const orderFormRules: Record<string, Rule[]> = {
  customerName: [{ required: true, validator: validateCustomerName, trigger: 'blur' }],
  customerPhone: [{ required: true, validator: validateCustomerPhone, trigger: 'blur' }],
  address: [{ required: true, validator: validateAddress, trigger: 'blur' }],
  productName: [{ required: true, message: '请选择商品', trigger: 'change' }],
  quantity: [{ required: true, validator: validateQuantity, trigger: 'change' }],
  unitPrice: [{ required: true, validator: validateUnitPrice, trigger: 'change' }],
  channel: [{ required: true, message: '请选择销售渠道', trigger: 'change' }],
  status: [{ required: true, message: '请选择订单状态', trigger: 'change' }],
  paymentMethod: [{ required: true, message: '请选择支付方式', trigger: 'change' }],
  remark: [
    { max: ORDER_REMARK_MAX, message: `订单备注不能超过 ${ORDER_REMARK_MAX} 个字符`, trigger: 'blur' },
  ],
}

/** 组装提交给后端的 payload；订单号、金额均由后端生成，不在此处提交 */
export function buildOrderPayload(form: OrderFormModel): OrderPayload {
  const quantity = Number(form.quantity ?? 0)
  const unitPrice = Number(form.unitPrice ?? 0)
  const product = findProduct(form.productName)
  const remark = form.remark.trim()
  return {
    customerName: form.customerName.trim(),
    customerPhone: form.customerPhone.trim(),
    address: form.address.trim(),
    productName: form.productName || '',
    sku: form.sku.trim() || product?.sku || undefined,
    quantity,
    unitPrice: Math.round(unitPrice * 100) / 100,
    channel: form.channel as OrderChannel,
    status: form.status,
    paymentMethod: form.paymentMethod,
    remark: remark || undefined,
  }
}
