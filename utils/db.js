// utils/db.js - 数据库工具函数

const app = getApp()

function getDB() {
  return wx.cloud.database()
}

function getCollection(name) {
  return getDB().collection(name)
}

// 获取所有菜品（上架的）
async function getDishes(category = '') {
  const db = getDB()
  let query = db.collection('dishes').where({ available: true })
  if (category) {
    query = db.collection('dishes').where({ available: true, category })
  }
  const res = await query.orderBy('sort', 'asc').get()
  return res.data
}

// 获取所有分类
async function getCategories() {
  const db = getDB()
  const res = await db.collection('dishes').field({ category: true }).get()
  const cats = [...new Set(res.data.map(d => d.category).filter(Boolean))]
  return cats
}

// 创建订单
async function createOrder(orderData) {
  const db = getDB()
  const res = await db.collection('orders').add({ data: orderData })
  return res._id
}

// 获取订单（按桌号）
async function getOrdersByTable(tableId, status = '') {
  const db = getDB()
  let where = { tableId }
  if (status) where.status = status
  const res = await db.collection('orders')
    .where(where)
    .orderBy('createTime', 'desc')
    .get()
  return res.data
}

// 获取所有待处理订单（管理员用）
async function getPendingOrders() {
  const db = getDB()
  const res = await db.collection('orders')
    .where({ status: db.command.in(['pending', 'confirmed']) })
    .orderBy('createTime', 'desc')
    .get()
  return res.data
}

// 更新订单状态
async function updateOrderStatus(orderId, status) {
  const db = getDB()
  await db.collection('orders').doc(orderId).update({
    data: { status, updateTime: db.serverDate() }
  })
}

// 监听订单变化（实时推送）
function watchOrders(tableId, onChange) {
  const db = getDB()
  return db.collection('orders')
    .where({ tableId })
    .watch({
      onChange(snapshot) {
        onChange(snapshot.docs)
      },
      onError(err) {
        console.error('watch error', err)
      }
    })
}

// 监听待处理订单（管理员用）
function watchPendingOrders(onChange) {
  const db = getDB()
  return db.collection('orders')
    .where({ status: db.command.in(['pending', 'confirmed']) })
    .watch({
      onChange(snapshot) {
        onChange(snapshot.docs)
      },
      onError(err) {
        console.error('watch error', err)
      }
    })
}

// 格式化时间
function formatTime(date) {
  if (!date) return ''
  const d = new Date(date)
  const pad = n => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 格式化日期
function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  return `${d.getMonth() + 1}月${d.getDate()}日 ${formatTime(date)}`
}

// 生成订单号
function genOrderNo() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}-${String(Date.now()).slice(-6)}`
}

module.exports = {
  getDB,
  getCollection,
  getDishes,
  getCategories,
  createOrder,
  getOrdersByTable,
  getPendingOrders,
  updateOrderStatus,
  watchOrders,
  watchPendingOrders,
  formatTime,
  formatDate,
  genOrderNo
}
