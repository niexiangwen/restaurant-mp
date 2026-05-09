// app.js
const DB_NAME = {
  dishes: 'dishes',
  tables: 'tables',
  orders: 'orders',
  admins: 'admins'
}

App({
  globalData: {
    userInfo: null,
    openid: '',
    isAdmin: false,
    tableId: '',
    shopName: '好味餐厅',
    ENV_ID: 'YOUR_ENV_ID' // 替换为你的云开发环境ID
  },

  onLaunch() {
    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: this.globalData.ENV_ID,
        traceUser: true
      })
    }
    this._login()
  },

  async _login() {
    try {
      // 获取 openid
      const res = await wx.cloud.callFunction({ name: 'getOpenid' })
      const openid = res.result.openid
      this.globalData.openid = openid

      // 查询是否为管理员
      const db = wx.cloud.database()
      const adminRes = await db.collection('admins')
        .where({ openid })
        .get()

      this.globalData.isAdmin = adminRes.data.length > 0

      // 触发回调（页面可能已经 onLoad 了）
      if (this._loginCallback) this._loginCallback()
    } catch (e) {
      console.error('登录失败', e)
    }
  },

  // 提供给页面注册登录完成回调
  onLoginReady(cb) {
    if (this.globalData.openid) {
      cb()
    } else {
      this._loginCallback = cb
    }
  }
})
