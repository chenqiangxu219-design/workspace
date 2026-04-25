// pages/profile/profile.js
const app = getApp()

Page({
  data: {
    userInfo: null,
    stats: {
      recordCount: 0,
      medicationCount: 0,
      postCount: 0,
      days: 0
    },
    showModal: false,
    modalTitle: '',
    modalMessage: ''
  },

  onLoad() {
    this.loadProfileData()
  },

  onShow() {
    this.loadProfileData()
  },

  // 加载个人中心数据
  loadProfileData() {
    if (!app.globalData.token) {
      wx.navigateTo({
        url: '/pages/index/index'
      })
      return
    }

    app.showLoading('加载中...')

    Promise.all([
      this.loadUserInfo(),
      this.loadStatistics()
    ]).then(() => {
      app.hideLoading()
    }).catch(err => {
      app.hideLoading()
      app.showToast('加载失败')
      console.error('加载个人中心数据失败:', err)
    })
  },

  // 加载用户信息
  loadUserInfo() {
    return app.request({
      url: '/user/profile',
      method: 'GET'
    }).then(res => {
      this.setData({ userInfo: res })
      return res
    })
  },

  // 加载统计数据
  loadStatistics() {
    return app.request({
      url: '/user/statistics',
      method: 'GET'
    }).then(res => {
      this.setData({ stats: res })
      return res
    }).catch(err => {
      // 如果接口不存在，使用默认数据
      const defaultStats = {
        recordCount: 0,
        medicationCount: 0,
        postCount: 0,
        days: 1
      }
      this.setData({ stats: defaultStats })
      return defaultStats
    })
  },

  // 编辑资料
  editProfile() {
    wx.navigateTo({
      url: '/pages/profile/edit-profile'
    })
  },

  // 跳转到健康记录
  goToHealth() {
    wx.navigateTo({
      url: '/pages/health/health'
    })
  },

  // 跳转到用药管理
  goToMedication() {
    wx.navigateTo({
      url: '/pages/medication/medication'
    })
  },

  // 跳转到问卷
  goToSurvey() {
    wx.navigateTo({
      url: '/pages/survey/survey'
    })
  },

  // 跳转到设置
  goToSettings() {
    this.showModal('提示', '设置功能开发中...')
  },

  // 显示帮助
  showHelp() {
    this.showModal('帮助中心', '使用指南和常见问题正在准备中...')
  },

  // 显示反馈
  showFeedback() {
    this.showModal('意见反馈', '感谢您的关注！请通过问卷功能提供反馈。')
  },

  // 显示弹窗
  showModal(title, message) {
    this.setData({
      showModal: true,
      modalTitle: title,
      modalMessage: message
    })
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({ showModal: false })
  },

  // 确认操作
  confirmModal() {
    this.hideModal()
  },

  // 退出登录
  logout() {
    this.showModal('确认退出', '您确定要退出登录吗？')
    // 等待用户确认
    setTimeout(() => {
      if (this.data.showModal) {
        // 用户点击了确认
        wx.removeStorageSync('token')
        app.globalData.token = null
        app.globalData.userInfo = null
        
        wx.showToast({
          title: '已退出登录',
          icon: 'success'
        })
        
        setTimeout(() => {
          wx.reLaunch({
            url: '/pages/index/index'
          })
        }, 1500)
      }
    }, 100)
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadProfileData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '腹膜透析助手 - 个人中心',
      path: '/pages/profile/profile'
    }
  }
})