// pages/order/order.js
const { getOrdersByTable, formatDate } = require('../../utils/db')

Page({
  data: {
    tableId: '',
    orders: [],
    loading: true,
    statusText: {
      pending:   '等待确认',
      confirmed: '已接单',
      done:      '已完成',
      rejected:  '已拒绝'
    },
    statusBadge: {
      pending:   'badge badge-warning',
      confirmed: 'badge badge-success',
      done:      'badge badge-info',
      rejected:  'badge badge-danger'
    }
  },

  _watcher: null,

  onLoad() {
    const app = getApp()
    const tableId = app.globalData.tableId || '散客'
    this.setData({ tableId })
    this._loadOrders(tableId)
    this._startWatch(tableId)
  },

  async _loadOrders(tableId) {
    try {
      const orders = await getOrdersByTable(tableId)
      this._formatOrders(orders)
    } catch (e) {
      console.error('获取订单失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  _formatOrders(orders) {
    const formatted = orders.map(o => ({
      ...o,
      createTimeStr: formatDate(o.createTime)
    }))
    this.setData({ orders: formatted })
  },

  _startWatch(tableId) {
    const db = wx.cloud.database()
    this._watcher = db.collection('orders')
      .where({ tableId })
      .watch({
        onChange: (snapshot) => {
          this._formatOrders(snapshot.docs)
        },
        onError: err => console.error('watch error', err)
      })
  },

  goMenu() {
    wx.switchTab({ url: '/pages/menu/menu' })
  },

  onUnload() {
    if (this._watcher) this._watcher.close()
  }
})
