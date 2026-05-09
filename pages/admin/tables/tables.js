// pages/admin/tables/tables.js
Page({
  data: {
    tables: [],
    showForm: false,
    showQR: false,
    currentTable: {},
    qrCodeImg: '',
    form: { tableId: '', name: '' }
  },

  onLoad() {
    this._checkAdmin()
    this._loadTables()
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

  async _loadTables() {
    const db = wx.cloud.database()
    const res = await db.collection('tables').orderBy('tableId', 'asc').get()
    this.setData({ tables: res.data })
  },

  showAddForm() {
    this.setData({ showForm: true, form: { tableId: '', name: '' } })
  },

  hideForm() {
    this.setData({ showForm: false })
  },

  hideQR() {
    this.setData({ showQR: false, qrCodeImg: '' })
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    const form = { ...this.data.form }
    form[field] = e.detail.value
    this.setData({ form })
  },

  async saveTable() {
    const { form } = this.data
    if (!form.tableId) {
      wx.showToast({ title: '桌号不能为空', icon: 'none' })
      return
    }
    const db = wx.cloud.database()
    try {
      await db.collection('tables').add({
        data: {
          tableId: form.tableId,
          name: form.name || `${form.tableId} 桌`,
          createTime: db.serverDate()
        }
      })
      wx.showToast({ title: '已添加', icon: 'success' })
      this.hideForm()
      this._loadTables()
    } catch (e) {
      wx.showToast({ title: '添加失败', icon: 'none' })
    }
  },

  async deleteTable(e) {
    const { id, name } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: `确定删除 ${name} 桌吗？`,
      success: async (res) => {
        if (res.confirm) {
          const db = wx.cloud.database()
          await db.collection('tables').doc(id).remove()
          wx.showToast({ title: '已删除', icon: 'success' })
          this._loadTables()
        }
      }
    })
  },

  // 生成小程序码（需要调用云函数）
  async generateQR(e) {
    const table = e.currentTarget.dataset.table
    this.setData({ currentTable: table, showQR: true })

    wx.showLoading({ title: '生成中...' })
    try {
      // 调用云函数生成带参数的小程序码
      const res = await wx.cloud.callFunction({
        name: 'generateQRCode',
        data: {
          page: 'pages/menu/menu',
          scene: `tableId=${table.tableId}`
        }
      })

      if (res.result && res.result.codeUrl) {
        this.setData({ qrCodeImg: res.result.codeUrl })
      } else {
        wx.showToast({ title: '生成失败', icon: 'none' })
        this.setData({ showQR: false })
      }
    } catch (err) {
      console.error('生成二维码失败', err)
      wx.showToast({ title: '生成失败', icon: 'none' })
      this.setData({ showQR: false })
    } finally {
      wx.hideLoading()
    }
  }
})
