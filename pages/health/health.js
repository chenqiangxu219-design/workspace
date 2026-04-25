// pages/health/health.js
const app = getApp()

Page({
  data: {
    todayDate: '',
    stats: {
      bloodPressure: { avg: null, trend: 'stable' },
      bloodSugar: { avg: null, trend: 'stable' },
      weight: { avg: null, trend: 'stable' }
    },
    recentRecords: [],
    showQuickModal: false,
    quickType: '',
    quickModalTitle: '',
    quickForm: {
      systolic: '',
      diastolic: '',
      blood_sugar: '',
      weight: '',
      urine_volume: '',
      notes: ''
    }
  },

  onLoad() {
    this.setData({
      todayDate: this.formatDate(new Date())
    })
    this.loadHealthData()
  },

  onShow() {
    this.loadHealthData()
  },

  // 加载健康数据
  loadHealthData() {
    if (!app.globalData.token) {
      wx.navigateTo({
        url: '/pages/index/index'
      })
      return
    }

    app.showLoading('加载中...')

    Promise.all([
      this.loadHealthStats(),
      this.loadRecentRecords()
    ]).then(() => {
      app.hideLoading()
    }).catch(err => {
      app.hideLoading()
      app.showToast('加载失败')
      console.error('加载健康数据失败:', err)
    })
  },

  // 加载健康统计
  loadHealthStats() {
    return app.request({
      url: '/health/analysis',
      method: 'GET'
    }).then(res => {
      if (res.avg_blood_pressure) {
        this.setData({
          'stats.bloodPressure.avg': res.avg_blood_pressure,
          'stats.bloodPressure.trend': res.blood_pressure_trend
        })
      }
      if (res.avg_blood_sugar) {
        this.setData({
          'stats.bloodSugar.avg': res.avg_blood_sugar,
          'stats.bloodSugar.trend': res.blood_sugar_trend
        })
      }
      // 注意：后端可能需要扩展体重趋势数据
      return res
    }).catch(err => {
      console.error('加载健康统计失败:', err)
      return err
    })
  },

  // 加载最近记录
  loadRecentRecords() {
    return app.request({
      url: '/health/records',
      method: 'GET',
      data: { page: 1, per_page: 10 }
    }).then(res => {
      const formattedRecords = res.records.map(record => ({
        ...record,
        record_date: this.formatDate(record.record_date)
      }))
      this.setData({ recentRecords: formattedRecords })
      return res
    })
  },

  // 日期格式化
  formatDate(dateString) {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    
    if (diff < 86400000 && date.toDateString() === now.toDateString()) {
      return '今天 ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    } else if (diff < 172800000) {
      return '昨天 ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    } else {
      return date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }
  },

  // 快速记录血压
  quickRecordBloodPressure() {
    this.setData({
      showQuickModal: true,
      quickType: 'bloodPressure',
      quickModalTitle: '快速记录血压',
      quickForm: { systolic: '', diastolic: '', notes: '' }
    })
  },

  // 快速记录血糖
  quickRecordBloodSugar() {
    this.setData({
      showQuickModal: true,
      quickType: 'bloodSugar',
      quickModalTitle: '快速记录血糖',
      quickForm: { blood_sugar: '', notes: '' }
    })
  },

  // 快速记录体重
  quickRecordWeight() {
    this.setData({
      showQuickModal: true,
      quickType: 'weight',
      quickModalTitle: '快速记录体重',
      quickForm: { weight: '', notes: '' }
    })
  },

  // 快速记录尿量
  quickRecordUrine() {
    this.setData({
      showQuickModal: true,
      quickType: 'urine',
      quickModalTitle: '快速记录尿量',
      quickForm: { urine_volume: '', notes: '' }
    })
  },

  // 关闭快速记录弹窗
  closeQuickModal() {
    this.setData({
      showQuickModal: false,
      quickForm: {
        systolic: '',
        diastolic: '',
        blood_sugar: '',
        weight: '',
        urine_volume: '',
        notes: ''
      }
    })
  },

  // 更新快速记录表单
  updateQuickForm(e) {
    const { field } = e.currentTarget.dataset
    const value = e.detail.value
    
    this.setData({
      [`quickForm.${field}`]: value
    })
  },

  // 提交快速记录
  submitQuickRecord(e) {
    const formData = e.detail.value
    
    // 构建提交数据
    const submitData = {}
    if (this.data.quickType === 'bloodPressure') {
      submitData.blood_pressure_systolic = parseInt(formData.systolic)
      submitData.blood_pressure_diastolic = parseInt(formData.diastolic)
    } else if (this.data.quickType === 'bloodSugar') {
      submitData.blood_sugar = parseFloat(formData.blood_sugar)
    } else if (this.data.quickType === 'weight') {
      submitData.weight = parseFloat(formData.weight)
    } else if (this.data.quickType === 'urine') {
      submitData.urine_volume = parseInt(formData.urine_volume)
    }
    submitData.notes = formData.notes || ''

    app.showLoading('保存中...')

    app.request({
      url: '/health/record',
      method: 'POST',
      data: submitData
    }).then(res => {
      app.hideLoading()
      app.showToast('记录保存成功', 'success')
      this.closeQuickModal()
      this.loadHealthData() // 重新加载数据
    }).catch(err => {
      app.hideLoading()
      app.showToast('保存失败')
      console.error('保存健康记录失败:', err)
    })
  },

  // 查看记录详情
  viewRecordDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/health/record-detail?id=${id}`
    })
  },

  // 查看所有记录
  viewAllRecords() {
    wx.navigateTo({
      url: '/pages/health/record-list'
    })
  },

  // 跳转到血压详情
  goToBloodPressure() {
    wx.navigateTo({
      url: '/pages/health/blood-pressure'
    })
  },

  // 跳转到血糖详情
  goToBloodSugar() {
    wx.navigateTo({
      url: '/pages/health/blood-sugar'
    })
  },

  // 跳转到体重详情
  goToWeight() {
    wx.navigateTo({
      url: '/pages/health/weight'
    })
  },

  // 开始记录
  startRecording() {
    this.quickRecordBloodPressure()
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadHealthData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '腹膜透析助手 - 健康记录',
      path: '/pages/health/health'
    }
  }
})