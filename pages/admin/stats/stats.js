// pages/admin/stats/stats.js
Page({
  data: {
    today: '',
    todayCount: 0,
    todayAmount: '0',
    doneCount: 0,
    avgPrice: '0',
    topDishes: []
  },

  onLoad() {
    this._checkAdmin()
    const now = new Date()
    const today = `${now.getMonth()+1}月${now.getDate()}日`
    this.setData({ today })
    this._loadStats()
  },

  onShow() {
    this._loadStats()
  },

  _checkAdmin() {
    const app = getApp()
    app.onLoginReady(() => {
      if (!app.globalData.isAdmin) {
        wx.showToast({ title: '无权限', icon: 'error' })
        wx.navigateBack()
      }
    })
  },

  async _loadStats() {
    const db = wx.cloud.database()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    try {
      const res = await db.collection('orders').get()
      const all = res.data

      // 过滤今日订单
      const todayOrders = all.filter(o => {
        const t = o.createTime ? new Date(o.createTime) : null
        return t && t >= today
      })

      const todayCount = todayOrders.length
      const todayAmount = todayOrders.reduce((s, o) => s + (o.totalPrice || 0), 0)
      const doneCount = todayOrders.filter(o => o.status === 'done').length
      const avgPrice = todayCount > 0 ? (todayAmount / todayCount).toFixed(0) : '0'

      // 统计热门菜品
      const dishMap = {}
      todayOrders.forEach(o => {
        (o.items || []).forEach(d => {
          if (!dishMap[d.name]) dishMap[d.name] = { name: d.name, count: 0, amount: 0 }
          dishMap[d.name].count += d.count
          dishMap[d.name].amount += d.subtotal || 0
        })
      })
      const topDishes = Object.values(dishMap)
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)

      this.setData({
        todayCount,
        todayAmount: todayAmount.toFixed(0),
        doneCount,
        avgPrice,
        topDishes
      })
    } catch (e) {
      console.error('统计失败', e)
    }
  },

  goOrders() { wx.navigateTo({ url: '/pages/admin/orders/orders' }) },
  goMenu()   { wx.navigateTo({ url: '/pages/admin/menu/menu' }) },
  goTables() { wx.navigateTo({ url: '/pages/admin/tables/tables' }) }
})
