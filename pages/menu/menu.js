// pages/menu/menu.js
const { getDishes, getCategories } = require('../../utils/db')

Page({
  data: {
    shopName: '',
    tableId: '',
    categories: ['全部'],
    currentCat: '全部',
    dishes: [],
    filteredDishes: [],
    cartMap: {},     // { dishId: count }
    cartDishes: {},  // { dishId: dishObj }
    totalCount: 0,
    totalPrice: 0,
    loading: true
  },

  onLoad(options) {
    const app = getApp()
    // 从二维码参数或全局变量获取桌号
    const tableId = options.tableId || app.globalData.tableId || '散客'
    app.globalData.tableId = tableId
    this.setData({
      shopName: app.globalData.shopName,
      tableId
    })
    this._loadDishes()
  },

  onShow() {
    // 从购物车返回时同步数量
    const cart = wx.getStorageSync('cart') || {}
    this._syncCart(cart)
  },

  async _loadDishes() {
    try {
      const dishes = await getDishes()
      const cats = ['全部', ...new Set(dishes.map(d => d.category).filter(Boolean))]
      this.setData({ dishes, categories: cats, loading: false })
      this._filter()
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  _filter() {
    const { dishes, currentCat } = this.data
    const filtered = currentCat === '全部'
      ? dishes
      : dishes.filter(d => d.category === currentCat)
    this.setData({ filteredDishes: filtered })
  },

  switchCat(e) {
    this.setData({ currentCat: e.currentTarget.dataset.cat })
    this._filter()
  },

  increase(e) {
    const dish = e.currentTarget.dataset.dish
    const { cartMap, cartDishes } = this.data
    const id = dish._id
    cartMap[id] = (cartMap[id] || 0) + 1
    cartDishes[id] = dish
    this._updateCart(cartMap, cartDishes)
  },

  decrease(e) {
    const id = e.currentTarget.dataset.id
    const { cartMap, cartDishes } = this.data
    cartMap[id] = Math.max(0, (cartMap[id] || 0) - 1)
    if (cartMap[id] === 0) delete cartDishes[id]
    this._updateCart(cartMap, cartDishes)
  },

  _syncCart(cartMap) {
    const dishes = this.data.dishes
    const cartDishes = {}
    dishes.forEach(d => {
      if (cartMap[d._id]) cartDishes[d._id] = d
    })
    this._updateCart(cartMap, cartDishes)
  },

  _updateCart(cartMap, cartDishes) {
    let totalCount = 0
    let totalPrice = 0
    Object.keys(cartMap).forEach(id => {
      const cnt = cartMap[id]
      if (cnt > 0 && cartDishes[id]) {
        totalCount += cnt
        totalPrice += cnt * cartDishes[id].price
      }
    })
    this.setData({ cartMap, cartDishes, totalCount, totalPrice: totalPrice.toFixed(0) })
    wx.setStorageSync('cart', cartMap)
    wx.setStorageSync('cartDishes', cartDishes)
  },

  goCart() {
    if (this.data.totalCount === 0) return
    wx.navigateTo({ url: '/pages/cart/cart' })
  }
})
