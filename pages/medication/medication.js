// pages/medication/medication.js
const app = getApp()

Page({
  data: {
    todayMedications: [],
    activeMedications: [],
    stats: {
      totalMedications: 0,
      todayMedications: 0,
      complianceRate: 0
    },
    showAddModal: false,
    modalTitle: '添加药品',
    formData: {
      name: '',
      dosage: '',
      frequency: '',
      reminder_times: [],
      time_of_day: '',
      start_date: '',
      end_date: '',
      notes: ''
    },
    frequencyOptions: ['每日一次', '每日两次', '每日三次', '每日四次', '每周一次', '每月一次', '按需服用'],
    frequencyIndex: 0,
    timeOfDayOptions: ['餐前', '餐后', '饭中', '睡前', '空腹', '任意时间'],
    timeOfDayIndex: 0,
    reminderTimes: [
      { label: '07:00', value: '07:00', checked: false },
      { label: '08:00', value: '08:00', checked: false },
      { label: '12:00', value: '12:00', checked: false },
      { label: '18:00', value: '18:00', checked: false },
      { label: '22:00', value: '22:00', checked: false }
    ],
    startDate: '',
    endDate: ''
  },

  onLoad() {
    this.loadMedicationData()
  },

  onShow() {
    this.loadMedicationData()
  },

  // 加载用药数据
  loadMedicationData() {
    if (!app.globalData.token) {
      wx.navigateTo({
        url: '/pages/index/index'
      })
      return
    }

    app.showLoading('加载中...')

    Promise.all([
      this.loadTodayMedications(),
      this.loadActiveMedications(),
      this.loadMedicationStats()
    ]).then(() => {
      app.hideLoading()
    }).catch(err => {
      app.hideLoading()
      app.showToast('加载失败')
      console.error('加载用药数据失败:', err)
    })
  },

  // 加载今日用药
  loadTodayMedications() {
    return app.request({
      url: '/medication/today',
      method: 'GET'
    }).then(res => {
      this.setData({ todayMedications: res.medications || [] })
      return res
    }).catch(err => {
      console.error('加载今日用药失败:', err)
      return { medications: [] }
    })
  },

  // 加载活跃药品
  loadActiveMedications() {
    return app.request({
      url: '/medication/list',
      method: 'GET',
      data: { is_active: true, limit: 10 }
    }).then(res => {
      this.setData({ activeMedications: res.medications || [] })
      return res
    }).catch(err => {
      console.error('加载活跃药品失败:', err)
      return { medications: [] }
    })
  },

  // 加载用药统计
  loadMedicationStats() {
    return app.request({
      url: '/medication/stats',
      method: 'GET'
    }).then(res => {
      this.setData({ stats: res })
      return res
    }).catch(err => {
      console.error('加载用药统计失败:', err)
      return { totalMedications: 0, todayMedications: 0, complianceRate: 0 }
    })
  },

  // 添加药品
  addMedication() {
    this.setData({
      showAddModal: true,
      modalTitle: '添加药品',
      formData: {
        name: '',
        dosage: '',
        frequency: '',
        reminder_times: [],
        time_of_day: '',
        start_date: '',
        end_date: '',
        notes: ''
      },
      startDate: this.formatDate(new Date())
    })
  },

  // 关闭添加药品弹窗
  closeAddModal() {
    this.setData({ showAddModal: false })
  },

  // 更新表单数据
  updateForm(e) {
    const { field } = e.currentTarget.dataset
    const value = e.detail.value
    
    this.setData({
      [`formData.${field}`]: value
    })
  },

  // 切换提醒时间
  toggleReminderTime(e) {
    const { index } = e.currentTarget.dataset
    const reminderTimes = this.data.reminderTimes
    
    reminderTimes[index].checked = !reminderTimes[index].checked
    
    // 更新选中的提醒时间
    const selectedTimes = reminderTimes.filter(item => item.checked).map(item => item.value)
    
    this.setData({
      reminderTimes,
      'formData.reminder_times': selectedTimes
    })
  },

  // 频率选择改变
  onFrequencyChange(e) {
    const frequencyIndex = e.detail.value
    const frequency = this.data.frequencyOptions[frequencyIndex]
    
    this.setData({
      frequencyIndex,
      'formData.frequency': frequency
    })
  },

  // 用药时间选择改变
  onTimeOfDayChange(e) {
    const timeOfDayIndex = e.detail.value
    const time_of_day = this.data.timeOfDayOptions[timeOfDayIndex]
    
    this.setData({
      timeOfDayIndex,
      'formData.time_of_day': time_of_day
    })
  },

  // 开始日期改变
  onStartDateChange(e) {
    const startDate = e.detail.value
    
    this.setData({
      startDate,
      'formData.start_date': startDate
    })
  },

  // 结束日期改变
  onEndDateChange(e) {
    const endDate = e.detail.value
    
    this.setData({
      endDate,
      'formData.end_date': endDate
    })
  },

  // 提交药品信息
  submitMedication(e) {
    const formData = e.detail.value
    
    // 验证必填字段
    if (!formData.name) {
      app.showToast('请输入药品名称')
      return
    }
    
    if (!formData.frequency) {
      app.showToast('请选择服用频率')
      return
    }
    
    // 构建提交数据
    const submitData = {
      name: formData.name,
      dosage: formData.dosage || '',
      frequency: formData.frequency,
      reminder_times: JSON.stringify(this.data.formData.reminder_times),
      time_of_day: formData.time_of_day || '',
      start_date: formData.start_date || this.formatDate(new Date()),
      end_date: formData.end_date || null,
      notes: formData.notes || '',
      is_active: true
    }
    
    app.showLoading('保存中...')
    
    app.request({
      url: '/medication/add',
      method: 'POST',
      data: submitData
    }).then(res => {
      app.hideLoading()
      app.showToast('药品添加成功', 'success')
      this.closeAddModal()
      this.loadMedicationData() // 重新加载数据
    }).catch(err => {
      app.hideLoading()
      app.showToast('保存失败')
      console.error('添加药品失败:', err)
    })
  },

  // 查看药品详情
  viewMedicationDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/medication/medication-detail?id=${id}`
    })
  },

  // 查看所有药品
  viewAllMedications() {
    wx.navigateTo({
      url: '/pages/medication/medication-list'
    })
  },

  // 查看用药历史
  viewMedicationHistory() {
    wx.navigateTo({
      url: '/pages/medication/history'
    })
  },

  // 查看提醒设置
  viewReminderSettings() {
    wx.navigateTo({
      url: '/pages/medication/reminder-settings'
    })
  },

  // 添加第一种药品
  addFirstMedication() {
    this.addMedication()
  },

  // 日期格式化
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadMedicationData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '腹膜透析助手 - 用药管理',
      path: '/pages/medication/medication'
    }
  }
})