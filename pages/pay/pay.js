// pages/pay/pay.js
const { watchOrders } = require('../../utils/db')

Page({
  data: {
    orderId: '',
    orderNo: '',
    totalPrice: '',
    tableId: '',
    // ⚠️ 替换为你自己的微信收款码图片URL（上传到云存储后替换）
    qrCodeUrl: 'https://your-env.tcb.qcloud.la/pay-qrcode.jpg',
    statusText: '等待付款',
    statusColor: 'dot-warning',
    status: 'pending'
  },

  _watcher: null,

  onLoad(options) {
    const app = getApp()
    this.setData({
      orderId: options.orderId || '',
      orderNo: options.orderNo || '',
      totalPrice: options.totalPrice || '0',
      tableId: app.globalData.tableId || '散客'
    })

    if (options.orderId) {
      this._watchStatus(options.orderId)
    }
  },

  _watchStatus(orderId) {
    const db = wx.cloud.database()
    this._watcher = db.collection('orders').doc(orderId).watch({
      onChange: (snapshot) => {
        const doc = snapshot.docs[0]
        if (!doc) return
        this._updateStatus(doc.status)
      },
      onError: (err) => console.error('监听失败', err)
    })
  },

  _updateStatus(status) {
    const map = {
      pending:   { text: '等待商家确认', color: 'dot-warning' },
      confirmed: { text: '商家已接单，正在备餐', color: 'dot-success' },
      done:      { text: '订单已完成', color: 'dot-info' },
      rejected:  { text: '订单已被拒绝', color: 'dot-danger' }
    }
    const info = map[status] || { text: '未知状态', color: 'dot-warning' }
    this.setData({ status, statusText: info.text, statusColor: info.color })

    if (status === 'confirmed') {
      wx.showToast({ title: '商家已接单！', icon: 'success', duration: 2000 })
    }
    if (status === 'rejected') {
      wx.showModal({
        title: '订单被拒绝',
        content: '商家暂时无法处理您的订单，请联系工作人员',
        showCancel: false
      })
    }
  },

  goOrder() {
    wx.switchTab({ url: '/pages/order/order' })
  },

  goMenu() {
    wx.switchTab({ url: '/pages/menu/menu' })
  },

  onUnload() {
    if (this._watcher) this._watcher.close()
  }
})
