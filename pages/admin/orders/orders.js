// pages/admin/orders/orders.js
const { updateOrderStatus, formatDate } = require('../../../utils/db')

Page({
  data: {
    activeTab: 'pending',
    tabs: [
      { key: 'pending',   label: '待确认', count: 0 },
      { key: 'confirmed', label: '备餐中', count: 0 },
      { key: 'done',      label: '已完成', count: 0 }
    ],
    allOrders: [],
    filteredOrders: [],
    todayCount: 0,
    todayAmount: 0,
    statusText: {
      pending:   '待确认',
      confirmed: '备餐中',
      done:      '已完成',
      rejected:  '已拒绝'
    },
    statusBadge: {
      done:     'badge badge-info',
      rejected: 'badge badge-danger'
    }
  },

  _watcher: null,

  onLoad() {
    this._checkAdmin()
    this._startWatch()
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

  _startWatch() {
    const db = wx.cloud.database()
    // 监听所有订单（按创建时间倒序）
    this._watcher = db.collection('orders')
      .orderBy('createTime', 'desc')
      .watch({
        onChange: (snapshot) => {
          const orders = snapshot.docs.map(o => ({
            ...o,
            createTimeStr: formatDate(o.createTime)
          }))
          this._processOrders(orders)
        },
        onError: err => console.error('watch error', err)
      })
  },

  _processOrders(orders) {
    // 统计今日
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayOrders = orders.filter(o => {
      const t = o.createTime ? new Date(o.createTime) : null
      return t && t >= today
    })
    const todayAmount = todayOrders.reduce((s, o) => s + (o.totalPrice || 0), 0)

    // Tab 计数
    const tabs = this.data.tabs.map(t => ({
      ...t,
      count: orders.filter(o => o.status === t.key).length
    }))

    this.setData({
      allOrders: orders,
      tabs,
      todayCount: todayOrders.length,
      todayAmount: todayAmount.toFixed(0)
    })
    this._filter()
  },

  _filter() {
    const { allOrders, activeTab } = this.data
    const filtered = allOrders.filter(o => o.status === activeTab)
    this.setData({ filteredOrders: filtered })
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key })
    this._filter()
  },

  async confirmOrder(e) {
    const id = e.currentTarget.dataset.id
    try {
      await updateOrderStatus(id, 'confirmed')
      wx.showToast({ title: '已接单', icon: 'success' })
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async rejectOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认拒绝',
      content: '确定要拒绝这个订单吗？',
      success: async (res) => {
        if (res.confirm) {
          await updateOrderStatus(id, 'rejected')
        }
      }
    })
  },

  async doneOrder(e) {
    const id = e.currentTarget.dataset.id
    try {
      await updateOrderStatus(id, 'done')
      wx.showToast({ title: '已完成', icon: 'success' })
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  onUnload() {
    if (this._watcher) this._watcher.close()
  }
})
