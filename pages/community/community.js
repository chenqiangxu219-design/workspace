// pages/community/community.js
const app = getApp()

Page({
  data: {
    activeTab: 'feed',
    tabNames: {
      feed: '动态',
      posts: '帖子',
      qa: '问答',
      support: '支持'
    },
    userInfo: null,
    feedList: [],
    postList: [],
    qaList: [],
    supportList: [],
    currentList: []
  },

  onLoad() {
    this.loadCommunityData()
  },

  onShow() {
    this.loadCommunityData()
  },

  // 加载社群数据
  loadCommunityData() {
    if (!app.globalData.token) {
      wx.navigateTo({
        url: '/pages/index/index'
      })
      return
    }

    app.showLoading('加载中...')

    // 并行加载所有数据
    Promise.all([
      this.loadFeedData(),
      this.loadPostData(),
      this.loadQaData(),
      this.loadSupportData()
    ]).then(() => {
      app.hideLoading()
      this.updateCurrentList()
    }).catch(err => {
      app.hideLoading()
      app.showToast('加载失败')
      console.error('加载社群数据失败:', err)
    })
  },

  // 加载动态数据
  loadFeedData() {
    return app.request({
      url: '/community/feed',
      method: 'GET',
      data: { page: 1, per_page: 20 }
    }).then(res => {
      const feedList = res.posts.map(post => ({
        ...post,
        post_time: this.formatTime(post.created_at),
        is_liked: post.is_liked || false,
        likes: post.likes || 0,
        comments: post.comments || 0
      }))
      this.setData({ feedList })
      return res
    }).catch(err => {
      console.error('加载动态数据失败:', err)
      return { posts: [] }
    })
  },

  // 加载帖子数据
  loadPostData() {
    return app.request({
      url: '/community/posts',
      method: 'GET',
      data: { page: 1, per_page: 20 }
    }).then(res => {
      const postList = res.posts.map(post => ({
        ...post,
        post_time: this.formatTime(post.created_at),
        views: post.views || 0,
        likes: post.likes || 0,
        comments: post.comments || 0
      }))
      this.setData({ postList })
      return res
    }).catch(err => {
      console.error('加载帖子数据失败:', err)
      return { posts: [] }
    })
  },

  // 加载问答数据
  loadQaData() {
    return app.request({
      url: '/community/qa',
      method: 'GET',
      data: { page: 1, per_page: 20 }
    }).then(res => {
      const qaList = res.questions.map(qa => ({
        ...qa,
        status: qa.status || 'unsolved',
        answers: qa.answers || 0
      }))
      this.setData({ qaList })
      return res
    }).catch(err => {
      console.error('加载问答数据失败:', err)
      return { questions: [] }
    })
  },

  // 加载支持数据
  loadSupportData() {
    // 支持数据可能是静态的或从接口获取
    return app.request({
      url: '/community/support',
      method: 'GET'
    }).then(res => {
      this.setData({ supportList: res.support || [] })
      return res
    }).catch(err => {
      console.error('加载支持数据失败:', err)
      // 使用默认数据
      const defaultSupport = [
        {
          id: '1',
          title: '使用指南',
          desc: '查看腹膜透析助手使用教程',
          action_text: '查看'
        },
        {
          id: '2',
          title: '常见问题',
          desc: '查看常见问题解答',
          action_text: '查看'
        },
        {
          id: '3',
          title: '联系我们',
          desc: '获取专业医疗支持',
          action_text: '联系'
        }
      ]
      this.setData({ supportList: defaultSupport })
      return { support: defaultSupport }
    })
  },

  // 更新当前列表
  updateCurrentList() {
    const { activeTab, feedList, postList, qaList, supportList } = this.data
    let currentList = []
    
    switch (activeTab) {
      case 'feed':
        currentList = feedList
        break
      case 'posts':
        currentList = postList
        break
      case 'qa':
        currentList = qaList
        break
      case 'support':
        currentList = supportList
        break
    }
    
    this.setData({ currentList })
  },

  // 切换标签
  switchTab(e) {
    const { tab } = e.currentTarget.dataset
    this.setData({ 
      activeTab: tab,
      currentList: [] // 清空当前列表，等待数据加载
    })
    this.updateCurrentList()
  },

  // 创建时间帖子
  createPost() {
    wx.navigateTo({
      url: '/pages/community/create-post?type=' + this.data.activeTab
    })
  },

  // 创建第一个内容
  createFirstPost() {
    this.createPost()
  },

  // 查看帖子详情
  viewPostDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/community/post-detail?id=${id}`
    })
  },

  // 查看问答详情
  viewQaDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/community/qa-detail?id=${id}`
    })
  },

  // 查看支持详情
  viewSupportDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/community/support-detail?id=${id}`
    })
  },

  // 点赞帖子
  likePost(e) {
    const { id } = e.currentTarget.dataset
    const { feedList, activeTab } = this.data
    
    // 找到对应的帖子
    let targetPost = null
    let listName = ''
    
    if (activeTab === 'feed') {
      targetPost = feedList.find(item => item.id === id)
      listName = 'feedList'
    }
    
    if (!targetPost) return
    
    // 切换点赞状态
    targetPost.is_liked = !targetPost.is_liked
    targetPost.likes += targetPost.is_liked ? 1 : -1
    
    // 更新数据
    this.setData({ [listName]: feedList })
    
    // 发送请求到后端
    app.request({
      url: '/community/like',
      method: 'POST',
      data: { post_id: id }
    }).catch(err => {
      console.error('点赞失败:', err)
      // 失败时恢复状态
      targetPost.is_liked = !targetPost.is_liked
      targetPost.likes += targetPost.is_liked ? 1 : -1
      this.setData({ [listName]: feedList })
    })
  },

  // 评论帖子
  commentPost(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/community/comment?post_id=${id}`
    })
  },

  // 分享帖子
  sharePost(e) {
    const { id } = e.currentTarget.dataset
    // 调用微信分享功能
    wx.showActionSheet({
      itemList: ['分享给微信好友', '分享到朋友圈'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 分享给好友
          wx.shareAppMessage({
            title: '腹膜透析助手 - 病友分享',
            path: `/pages/community/post-detail?id=${id}`
          })
        } else if (res.tapIndex === 1) {
          // 分享到朋友圈
          wx.shareTimeline({
            title: '腹膜透析助手 - 病友分享',
            path: `/pages/community/post-detail?id=${id}`
          })
        }
      }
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
    return date.toLocaleDateString('zh-CN')
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadCommunityData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '腹膜透析助手 - 病友圈',
      path: '/pages/community/community'
    }
  }
})