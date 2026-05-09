// cloudfunctions/initDB/index.js
// 一键初始化数据库：创建集合 + 插入示例菜品数据
// 上传部署后，在云开发控制台手动触发一次即可

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// 示例菜品数据
const SAMPLE_DISHES = [
  // 招牌菜
  { name: '夫妻肺片', category: '招牌菜', price: 38, description: '麻辣鲜香，入口即化', imageUrl: '', available: true, sort: 1 },
  { name: '红烧肉', category: '招牌菜', price: 48, description: '肥而不腻，软糯可口', imageUrl: '', available: true, sort: 2 },
  { name: '糖醋里脊', category: '招牌菜', price: 42, description: '外酥里嫩，酸甜适中', imageUrl: '', available: true, sort: 3 },

  // 凉菜
  { name: '凉拌黄瓜', category: '凉菜', price: 12, description: '清脆爽口，蒜香浓郁', imageUrl: '', available: true, sort: 10 },
  { name: '皮蛋豆腐', category: '凉菜', price: 16, description: '嫩滑鲜香，开胃爽口', imageUrl: '', available: true, sort: 11 },
  { name: '口水鸡', category: '凉菜', price: 32, description: '鲜嫩多汁，麻辣可口', imageUrl: '', available: true, sort: 12 },

  // 热菜
  { name: '鱼香肉丝', category: '热菜', price: 28, description: '酸甜咸鲜，经典川菜', imageUrl: '', available: true, sort: 20 },
  { name: '宫保鸡丁', category: '热菜', price: 32, description: '香辣可口，花生脆香', imageUrl: '', available: true, sort: 21 },
  { name: '地三鲜', category: '热菜', price: 24, description: '茄子土豆青椒，家常美味', imageUrl: '', available: true, sort: 22 },
  { name: '青椒炒肉', category: '热菜', price: 26, description: '清香微辣，下饭必备', imageUrl: '', available: true, sort: 23 },
  { name: '番茄炒蛋', category: '热菜', price: 18, description: '家常经典，酸甜可口', imageUrl: '', available: true, sort: 24 },

  // 主食
  { name: '米饭', category: '主食', price: 2, description: '东北大米，颗粒饱满', imageUrl: '', available: true, sort: 30 },
  { name: '炒饭', category: '主食', price: 14, description: '蛋炒饭，粒粒分明', imageUrl: '', available: true, sort: 31 },
  { name: '馒头（2个）', category: '主食', price: 4, description: '手工馒头，松软可口', imageUrl: '', available: true, sort: 32 },

  // 饮料
  { name: '可乐', category: '饮料', price: 6, description: '冰爽可口，去油解腻', imageUrl: '', available: true, sort: 40 },
  { name: '雪碧', category: '饮料', price: 6, description: '清爽柠檬味', imageUrl: '', available: true, sort: 41 },
  { name: '矿泉水', category: '饮料', price: 3, description: '天然矿泉水', imageUrl: '', available: true, sort: 42 },
]

// 示例桌位数据
const SAMPLE_TABLES = [
  { tableId: 'T01', name: '1号桌', createTime: new Date() },
  { tableId: 'T02', name: '2号桌', createTime: new Date() },
  { tableId: 'T03', name: '3号桌', createTime: new Date() },
  { tableId: 'T04', name: '4号桌', createTime: new Date() },
  { tableId: 'T05', name: '5号桌', createTime: new Date() },
  { tableId: 'T06', name: '6号桌', createTime: new Date() },
]

exports.main = async (event, context) => {
  const db = cloud.database()
  const result = {
    dishes: { success: 0, error: 0 },
    tables: { success: 0, error: 0 },
    messages: []
  }

  // ---- 插入示例菜品 ----
  result.messages.push('开始插入菜品数据...')
  for (const dish of SAMPLE_DISHES) {
    try {
      await db.collection('dishes').add({ data: { ...dish, createTime: new Date() } })
      result.dishes.success++
    } catch (e) {
      result.dishes.error++
      result.messages.push(`菜品 [${dish.name}] 插入失败: ${e.message}`)
    }
  }
  result.messages.push(`菜品插入完成: ${result.dishes.success} 成功, ${result.dishes.error} 失败`)

  // ---- 插入示例桌位 ----
  result.messages.push('开始插入桌位数据...')
  for (const table of SAMPLE_TABLES) {
    try {
      await db.collection('tables').add({ data: table })
      result.tables.success++
    } catch (e) {
      result.tables.error++
      result.messages.push(`桌位 [${table.name}] 插入失败: ${e.message}`)
    }
  }
  result.messages.push(`桌位插入完成: ${result.tables.success} 成功, ${result.tables.error} 失败`)

  result.messages.push('✅ 初始化完成！请前往数据库控制台确认数据。')
  return result
}
