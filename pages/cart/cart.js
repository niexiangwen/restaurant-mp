// pages/cart/cart.js
const { createOrder, genOrderNo } = require('../../utils/db')

Page({
  data: {
    tableId: '',
    cartItems: [],
    totalCount: 0,
    totalPrice: '0',
    remark: '',
    submitting: false
  },

  onLoad() {
    const app = getApp()
    this.setData({ tableId: app.globalData.tableId || '散客' })
    this._loadCart()
  },

  _loadCart() {
    const cartMap = wx.getStorageSync('cart') || {}
    const cartDishes = wx.getStorageSync('cartDishes') || {}
    const cartItems = []
    let totalCount = 0
    let totalPrice = 0

    Object.keys(cartMap).forEach(id => {
      const cnt = cartMap[id]
      const dish = cartDishes[id]
      if (cnt > 0 && dish) {
        const subtotal = (cnt * dish.price).toFixed(0)
        cartItems.push({
          id,
          name: dish.name,
          price: dish.price,
          count: cnt,
          subtotal
        })
        totalCount += cnt
        totalPrice += cnt * dish.price
      }
    })

    this.setData({
      cartItems,
      totalCount,
      totalPrice: totalPrice.toFixed(0)
    })
  },

  increase(e) {
    const id = e.currentTarget.dataset.id
    const cartMap = wx.getStorageSync('cart') || {}
    cartMap[id] = (cartMap[id] || 0) + 1
    wx.setStorageSync('cart', cartMap)
    this._loadCart()
  },

  decrease(e) {
    const id = e.currentTarget.dataset.id
    const cartMap = wx.getStorageSync('cart') || {}
    cartMap[id] = Math.max(0, (cartMap[id] || 0) - 1)
    if (cartMap[id] === 0) delete cartMap[id]
    wx.setStorageSync('cart', cartMap)
    this._loadCart()
    if (Object.keys(cartMap).length === 0) {
      wx.navigateBack()
    }
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  async submitOrder() {
    const { cartItems, totalPrice, remark, submitting } = this.data
    if (submitting) return
    if (cartItems.length === 0) {
      wx.showToast({ title: '购物车是空的', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    const app = getApp()

    try {
      const orderNo = genOrderNo()
      const orderData = {
        orderNo,
        tableId: app.globalData.tableId || '散客',
        openid: app.globalData.openid,
        items: cartItems.map(i => ({
          dishId: i.id,
          name: i.name,
          price: i.price,
          count: i.count,
          subtotal: Number(i.subtotal)
        })),
        totalPrice: Number(totalPrice),
        remark,
        status: 'pending',  // pending | confirmed | done | rejected
        createTime: wx.cloud.database().serverDate()
      }

      const orderId = await createOrder(orderData)

      // 清空购物车
      wx.removeStorageSync('cart')
      wx.removeStorageSync('cartDishes')

      // 跳转到付款页
      wx.redirectTo({
        url: `/pages/pay/pay?orderId=${orderId}&orderNo=${orderNo}&totalPrice=${totalPrice}`
      })
    } catch (e) {
      console.error('提交订单失败', e)
      wx.showToast({ title: '提交失败，请重试', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
