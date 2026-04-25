// app.js
App({
  globalData: {
    userInfo: null,
    token: null,
    apiBaseUrl: 'http://localhost:5000/api'
  },

  onLaunch() {
    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: 'dialysis-app-12345',
        traceUser: true,
      })
    }

    // 检查登录状态
    this.checkLoginStatus()
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('token')
    if (token) {
      this.globalData.token = token
      // 验证token有效性
      this.validateToken(token)
    }
  },

  validateToken(token) {
    wx.request({
      url: `${this.globalData.apiBaseUrl}/auth/validate`,
      method: 'GET',
      header: {
        'Authorization': token
      },
      success: (res) => {
        if (res.data.valid) {
          this.globalData.userInfo = res.data.user
        } else {
          // token无效，清除存储
          wx.removeStorageSync('token')
          this.globalData.token = null
        }
      }
    })
  },

  // 微信登录
  wxLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            // 发送code到后端换取openid和token
            wx.request({
              url: `${this.globalData.apiBaseUrl}/auth/login`,
              method: 'POST',
              data: {
                code: res.code
              },
              success: (loginRes) => {
                if (loginRes.data.token) {
                  this.globalData.token = loginRes.data.token
                  this.globalData.userInfo = loginRes.data.user
                  wx.setStorageSync('token', loginRes.data.token)
                  resolve(loginRes.data)
                } else {
                  reject(loginRes.data.error || '登录失败')
                }
              },
              fail: (err) => reject(err)
            })
          } else {
            reject('获取code失败')
          }
        },
        fail: (err) => reject(err)
      })
    })
  },

  // 获取用户信息
  getUserInfo() {
    return new Promise((resolve, reject) => {
      wx.getUserProfile({
        desc: '用于完善用户资料',
        success: (res) => {
          this.globalData.userInfo = { ...this.globalData.userInfo, ...res.userInfo }
          resolve(res.userInfo)
        },
        fail: (err) => reject(err)
      })
    })
  },

  // 显示提示信息
  showToast(title, icon = 'none', duration = 2000) {
    wx.showToast({
      title,
      icon,
      duration
    })
  },

  // 显示加载提示
  showLoading(title = '加载中...') {
    wx.showLoading({
      title,
      mask: true
    })
  },

  // 隐藏加载提示
  hideLoading() {
    wx.hideLoading()
  },

  // 请求封装
  request(options) {
    return new Promise((resolve, reject) => {
      const { url, method = 'GET', data = {} } = options
      const header = {
        'Content-Type': 'application/json',
        ...options.header
      }

      if (this.globalData.token) {
        header['Authorization'] = this.globalData.token
      }

      wx.request({
        url: `${this.globalData.apiBaseUrl}${url}`,
        method,
        data,
        header,
        success: (res) => {
          if (res.statusCode === 200) {
            if (res.data.error) {
              this.showToast(res.data.error)
              reject(res.data.error)
            } else {
              resolve(res.data)
            }
          } else if (res.statusCode === 401) {
            // token过期，重新登录
            this wxLogin().then(() => {
              // 重试请求
              this.request(options).then(resolve).catch(reject)
            }).catch(reject)
          } else {
            reject(`请求失败: ${res.statusCode}`)
          }
        },
        fail: (err) => reject(err)
      })
    })
  }
})