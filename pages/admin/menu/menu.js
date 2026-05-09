// pages/admin/menu/menu.js
Page({
  data: {
    dishes: [],
    showForm: false,
    editingId: '',
    form: {
      name: '',
      price: '',
      category: '',
      description: '',
      imageUrl: '',
      available: true,
      sort: 0
    }
  },

  onLoad() {
    this._checkAdmin()
    this._loadDishes()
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

  async _loadDishes() {
    const db = wx.cloud.database()
    const res = await db.collection('dishes').orderBy('sort', 'asc').get()
    this.setData({ dishes: res.data })
  },

  showAddForm() {
    this.setData({
      showForm: true,
      editingId: '',
      form: { name: '', price: '', category: '', description: '', imageUrl: '', available: true, sort: 0 }
    })
  },

  editDish(e) {
    const dish = e.currentTarget.dataset.dish
    this.setData({
      showForm: true,
      editingId: dish._id,
      form: {
        name: dish.name || '',
        price: String(dish.price || ''),
        category: dish.category || '',
        description: dish.description || '',
        imageUrl: dish.imageUrl || '',
        available: dish.available !== false,
        sort: dish.sort || 0
      }
    })
  },

  hideForm() {
    this.setData({ showForm: false })
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    const form = { ...this.data.form }
    form[field] = e.detail.value
    this.setData({ form })
  },

  async uploadImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: async (res) => {
        const filePath = res.tempFiles[0].tempFilePath
        const ext = filePath.split('.').pop()
        const cloudPath = `dishes/${Date.now()}.${ext}`

        wx.showLoading({ title: '上传中...' })
        try {
          const uploadRes = await wx.cloud.uploadFile({ cloudPath, filePath })
          // 获取临时链接
          const fileRes = await wx.cloud.getTempFileURL({
            fileList: [uploadRes.fileID]
          })
          const url = fileRes.fileList[0].tempFileURL
          const form = { ...this.data.form, imageUrl: url }
          this.setData({ form })
        } catch (e) {
          wx.showToast({ title: '上传失败', icon: 'none' })
        } finally {
          wx.hideLoading()
        }
      }
    })
  },

  async saveDish() {
    const { form, editingId } = this.data
    if (!form.name || !form.price) {
      wx.showToast({ title: '名称和价格必填', icon: 'none' })
      return
    }

    const data = {
      name: form.name,
      price: parseFloat(form.price),
      category: form.category || '其他',
      description: form.description || '',
      imageUrl: form.imageUrl || '',
      available: form.available,
      sort: Number(form.sort) || 0
    }

    const db = wx.cloud.database()
    try {
      if (editingId) {
        await db.collection('dishes').doc(editingId).update({ data })
        wx.showToast({ title: '已更新', icon: 'success' })
      } else {
        await db.collection('dishes').add({ data })
        wx.showToast({ title: '已添加', icon: 'success' })
      }
      this.hideForm()
      this._loadDishes()
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  async toggleAvailable(e) {
    const id = e.currentTarget.dataset.id
    const available = e.detail.value
    const db = wx.cloud.database()
    await db.collection('dishes').doc(id).update({ data: { available } })
    this._loadDishes()
  },

  async deleteDish(e) {
    const { id, name } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: `确定删除「${name}」吗？`,
      success: async (res) => {
        if (res.confirm) {
          const db = wx.cloud.database()
          await db.collection('dishes').doc(id).remove()
          wx.showToast({ title: '已删除', icon: 'success' })
          this._loadDishes()
        }
      }
    })
  }
})
