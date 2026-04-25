// pages/index/index.js
const app = getApp()

Page({
  data: {
    userInfo: null,
    healthData: null,
    todayMedications: [],
    communityPosts: [],
    showLoginModal: false
  },

  onLoad() {
    this.checkLoginAndLoadData()
  },

  onShow() {
    this.checkLoginAndLoadData()
  },

  // 检查登录状态并加载数据
  checkLoginAndLoadData() {
    if (app.globalData.token) {
      this.loadHomeData()
    } else {
      this.setData({ showLoginModal: true })
    }
  },

  // 加载首页数据
  loadHomeData() {
    app.showLoading('加载中...')
    
    // 并行加载多个数据
    Promise.all([
      this.loadUserInfo(),
      this.loadHealthData(),
      this.loadMedications(),
      this.loadCommunityPosts()
    ]).then(() => {
      app.hideLoading()
    }).catch(err => {
      app.hideLoading()
      app.showToast('加载失败')
      console.error('加载首页数据失败:', err)
    })
  },

  // 加载用户信息
  loadUserInfo() {
    return app.request({
      url: '/user/profile',
      method: 'GET'
    }).then(res => {
      this.setData({ userInfo: res })
      app.globalData.userInfo = res
      return res
    })
  },

  // 加载健康数据
  loadHealthData() {
    return app.request({
      url: '/health/records',
      method: 'GET',
      data: { page: 1, per_page: 1 }
    }).then(res => {
      if (res.records && res.records.length > 0) {
        const latest = res.records[0]
        this.setData({
          healthData: {
            blood_pressure: latest.blood_pressure,
            blood_sugar: latest.blood_sugar,
            weight: latest.weight
          }
        })
      }
      return res
    })
  },

  // 加载用药提醒
  loadMedications() {
    return app.request({
      url: '/medication/list',
      method: 'GET'
    }).then(res => {
      // 过滤今日需要用药的提醒
      const today = new Date()
      const todayMedications = res.medications.filter(med => {
        if (!med.is_active) return false
        // 简化逻辑，实际应该根据reminder_times判断
        return true
      })
      
      this.setData({ todayMedications })
      return res
    })
  },

  // 加载社群帖子
  loadCommunityPosts() {
    return app.request({
      url: '/community/posts',
      method: 'GET',
      data: { page: 1, per_page: 5 }
    }).then(res => {
      this.setData({
        communityPosts: res.posts.map(post => ({
          ...post,
          created_at: this.formatTime(post.created_at)
        }))
      })
      return res
    })
  },

  // 时间格式化
  formatTime(dateString) {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
    if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
    if (diff < 604800000) return Math.floor(diff / 86400000) + '天前'
    return date.toLocaleDateString()
  },

  // 快速记录健康数据
  quickRecordHealth() {
    wx.navigateTo({
      url: '/pages/health/health?quick=true'
    })
  },

  // 跳转到用药管理
  goToMedication() {
    wx.navigateTo({
      url: '/pages/medication/medication'
    })
  },

  // 跳转到社群
  goToCommunity() {
    wx.navigateTo({
      url: '/pages/community/community'
    })
  },

  // 跳转到个人中心
  goToProfile() {
    wx.navigateTo({
      url: '/pages/profile/profile'
    })
  },

  // 跳转到帖子详情
  goToPostDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/community/post-detail?id=${id}`
    })
  },

  // 跳转到问卷
  goToSurvey() {
    wx.navigateTo({
      url: '/pages/survey/survey'
    })
  },

  // 开始使用
  startUsing() {
    this.checkLoginAndLoadData()
  },

  // 微信登录
  wxLogin(e) {
    if (e.detail.errMsg === 'getPhoneNumber:ok') {
      app.showLoading('登录中...')
      app.wxLogin().then(res => {
        app.hideLoading()
        app.showToast('登录成功', 'success')
        this.setData({ showLoginModal: false })
        this.loadHomeData()
      }).catch(err => {
        app.hideLoading()
        app.showToast('登录失败：' + err)
      })
    } else {
      this.setData({ showLoginModal: false })
    }
  },

  // 隐藏登录弹窗
  hideLogin() {
    this.setData({ showLoginModal: false })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadHomeData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '腹膜透析助手 - 您的健康管理专家',
      path: '/pages/index/index'
    }
  }
})