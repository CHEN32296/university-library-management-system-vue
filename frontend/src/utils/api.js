import axios from 'axios';

// 缓存配置
const CACHE_CONFIG = {
  // 默认缓存过期时间（毫秒）
  DEFAULT_EXPIRE_TIME: 5 * 60 * 1000, // 5分钟
  // 缓存键前缀
  PREFIX: 'library_api_cache:',
  // 禁用缓存的API路径
  NO_CACHE_PATHS: [
    '/users/login',
    '/users/register',
    '/users/change-password',
    '/users/profile',
    '/users/messages',
    '/borrow/borrow',
    '/borrow/return',
    '/borrow/renew',
    '/borrow/reserve',
    '/admin/*' // 管理员操作不缓存
  ],
  // 特殊API的缓存过期时间（毫秒）
  CUSTOM_EXPIRE: {
    '/books/popular': 15 * 60 * 1000, // 15分钟
    '/books/categories': 30 * 60 * 1000, // 30分钟
    '/api/health': 60 * 1000, // 1分钟
    '/books/search': 2 * 60 * 1000, // 2分钟
    '/books/statistics': 10 * 60 * 1000 // 10分钟
  },
  // 最大缓存大小（条目数）
  MAX_CACHE_ITEMS: 100,
  // 自动清理过期缓存的间隔（毫秒）
  CLEANUP_INTERVAL: 30 * 60 * 1000 // 30分钟
};

// 缓存管理工具
const cacheManager = {
  /**
   * 获取缓存
   * @param {string} key - 缓存键
   * @returns {any|null} - 缓存值，不存在或已过期返回null
   */
  get: (key) => {
    const cacheKey = `${CACHE_CONFIG.PREFIX}${key}`;
    const cachedData = localStorage.getItem(cacheKey);
    
    if (!cachedData) {
      return null;
    }
    
    try {
      const parsedData = JSON.parse(cachedData);
      const now = Date.now();
      
      // 检查缓存是否过期
      if (now > parsedData.expireTime) {
        localStorage.removeItem(cacheKey);
        return null;
      }
      
      console.debug(`使用缓存: ${key} (剩余过期时间: ${Math.round((parsedData.expireTime - now) / 1000)}s)`);
      return parsedData.data;
    } catch (error) {
      console.error('缓存解析错误:', error);
      localStorage.removeItem(cacheKey);
      return null;
    }
  },
  
  /**
   * 设置缓存
   * @param {string} key - 缓存键
   * @param {any} data - 缓存数据
   * @param {number} expireTime - 过期时间（毫秒）
   */
  set: (key, data, expireTime) => {
    const cacheKey = `${CACHE_CONFIG.PREFIX}${key}`;
    const now = Date.now();
    const finalExpireTime = now + (expireTime || CACHE_CONFIG.DEFAULT_EXPIRE_TIME);
    
    const cacheData = {
      data,
      expireTime: finalExpireTime,
      timestamp: now
    };
    
    try {
      // 检查缓存大小是否超过限制
      cacheManager.cleanup();
      
      localStorage.setItem(cacheKey, JSON.stringify(cacheData));
      console.debug(`设置缓存: ${key} (过期时间: ${Math.round(expireTime / 1000)}s)`);
    } catch (error) {
      console.error('缓存设置错误:', error);
    }
  },
  
  /**
   * 清除指定缓存
   * @param {string} key - 缓存键
   */
  clear: (key) => {
    const cacheKey = `${CACHE_CONFIG.PREFIX}${key}`;
    localStorage.removeItem(cacheKey);
    console.debug(`清除缓存: ${key}`);
  },
  
  /**
   * 清除所有缓存
   */
  clearAll: () => {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(CACHE_CONFIG.PREFIX)) {
        keysToRemove.push(key);
      }
    }
    
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.debug(`清除所有缓存，共清除 ${keysToRemove.length} 项`);
  },
  
  /**
   * 检查是否需要缓存
   * @param {string} url - 请求URL
   * @param {string} method - 请求方法
   * @returns {boolean} - 是否需要缓存
   */
  shouldCache: (url, method) => {
    // 只缓存GET请求
    if (method.toLowerCase() !== 'get') {
      return false;
    }
    
    // 检查是否在禁用缓存列表中
    return !CACHE_CONFIG.NO_CACHE_PATHS.some(path => url.includes(path));
  },
  
  /**
   * 获取缓存过期时间
   * @param {string} url - 请求URL
   * @returns {number} - 过期时间（毫秒）
   */
  getExpireTime: (url) => {
    // 检查是否有自定义过期时间
    for (const [path, expireTime] of Object.entries(CACHE_CONFIG.CUSTOM_EXPIRE)) {
      if (url.includes(path)) {
        return expireTime;
      }
    }
    
    return CACHE_CONFIG.DEFAULT_EXPIRE_TIME;
  },
  
  /**
   * 清理过期缓存
   */
  cleanup: () => {
    const now = Date.now();
    const cacheKeys = [];
    const expiredKeys = [];
    
    // 收集所有缓存键并清理过期缓存
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(CACHE_CONFIG.PREFIX)) {
        cacheKeys.push(key);
        
        try {
          const cachedData = localStorage.getItem(key);
          const parsedData = JSON.parse(cachedData);
          if (now > parsedData.expireTime) {
            expiredKeys.push(key);
            localStorage.removeItem(key);
          }
        } catch (error) {
          console.error('清理缓存错误:', error);
          localStorage.removeItem(key);
        }
      }
    }
    
    // 如果缓存数量超过限制，按时间顺序删除最早的缓存
    if (cacheKeys.length > CACHE_CONFIG.MAX_CACHE_ITEMS) {
      const cacheItems = cacheKeys
        .filter(key => !expiredKeys.includes(key))
        .map(key => {
          try {
            const cachedData = localStorage.getItem(key);
            const parsedData = JSON.parse(cachedData);
            return {
              key,
              timestamp: parsedData.timestamp
            };
          } catch (error) {
            return null;
          }
        })
        .filter(item => item !== null)
        .sort((a, b) => a.timestamp - b.timestamp);
      
      const keysToRemove = cacheItems.slice(0, cacheItems.length - CACHE_CONFIG.MAX_CACHE_ITEMS);
      keysToRemove.forEach(item => {
        localStorage.removeItem(item.key);
        console.debug(`清理旧缓存: ${item.key}`);
      });
    }
    
    if (expiredKeys.length > 0) {
      console.debug(`清理了 ${expiredKeys.length} 个过期缓存`);
    }
  },
  
  /**
   * 启动自动清理定时器
   */
  startAutoCleanup: () => {
    // 立即执行一次清理
    cacheManager.cleanup();
    
    // 设置定期清理定时器
    setInterval(() => {
      cacheManager.cleanup();
    }, CACHE_CONFIG.CLEANUP_INTERVAL);
    
    console.debug(`启动自动缓存清理，每 ${Math.round(CACHE_CONFIG.CLEANUP_INTERVAL / 1000 / 60)} 分钟执行一次`);
  }
};

// 启动自动缓存清理
cacheManager.startAutoCleanup();

// 创建axios实例
const api = axios.create({
  baseURL: '/api',
  timeout: 15000, // 延长超时时间，适应不同网络环境
  headers: {
    'Content-Type': 'application/json',
    // 启用HTTP/2
    'Accept-Encoding': 'gzip, deflate, br',
    // 启用Keep-Alive
    'Connection': 'keep-alive'
  },
  // 启用重试机制
  retry: 3,
  retryDelay: (retryCount) => {
    // 指数退避策略
    return Math.min(1000 * Math.pow(2, retryCount), 5000);
  },
  // 关闭自动携带credentials，避免跨域问题
  withCredentials: false
});

// 请求拦截器
api.interceptors.request.use(
  config => {
    // 从会话存储获取token
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // 添加请求开始时间
    config.metadata = {
      startTime: Date.now(),
      retryCount: config.retryCount || 0
    };
    
    // 添加缓存控制头
    if (cacheManager.shouldCache(config.url, config.method)) {
      config.headers['Cache-Control'] = 'max-age=300'; // 5分钟
    } else {
      config.headers['Cache-Control'] = 'no-cache';
    }
    
    return config;
  },
  error => {
    console.error('请求配置错误:', {
      error: error,
      config: error.config
    });
    return Promise.reject(error);
  }
);

// 缓存装饰器：包装axios实例，添加缓存功能
const cachedApi = {
  get: async (url, config = {}) => {
    // 检查是否需要缓存
    if (cacheManager.shouldCache(url, 'get')) {
      // 生成缓存键，包括URL和参数
      const cacheKey = `${url}_${JSON.stringify(config.params || {})}`;
      
      // 检查缓存
      const cachedData = cacheManager.get(cacheKey);
      if (cachedData) {
        // 直接返回缓存的数据，因为axios响应拦截器已经处理了解包
        return Promise.resolve(cachedData);
      }
      
      // 没有缓存，发送请求
      return api.get(url, config).then(data => {
        // 设置缓存，保存解包后的数据
        const expireTime = cacheManager.getExpireTime(url);
        cacheManager.set(cacheKey, data, expireTime);
        return data;
      });
    }
    
    // 不需要缓存，直接发送请求
    return api.get(url, config);
  },
  
  // 其他HTTP方法：执行操作后清除相关缓存
  post: (url, data, config) => {
    return api.post(url, data, config);
  },
  
  put: (url, data, config) => {
    return api.put(url, data, config);
  },
  
  delete: (url, config) => {
    return api.delete(url, config);
  },
  
  patch: (url, data, config) => {
    return api.patch(url, data, config);
  },
  
  // 提供缓存管理方法
  cache: cacheManager
};

// 响应拦截器
api.interceptors.response.use(
  response => {
    // 计算请求耗时
    if (response.config.metadata) {
      const requestTime = Date.now() - response.config.metadata.startTime;
      console.debug(`API请求成功: ${response.config.url} (${requestTime}ms)`, {
        method: response.config.method,
        url: response.config.url,
        status: response.status,
        requestTime: requestTime
      });
    }
    
    // 处理后端返回的响应格式
    // 如果响应包含 success 和 data 字段，直接返回 data 部分
    if (response.data && typeof response.data === 'object' && 'success' in response.data && 'data' in response.data) {
      return response.data.data;
    }
    
    return response.data;
  },
  async error => {
    // 计算请求耗时
    const requestTime = error.config?.metadata ? Date.now() - error.config.metadata.startTime : 0;
    
    // 详细的错误日志
    console.error('API请求失败:', {
      method: error.config?.method,
      url: error.config?.url,
      status: error.response?.status,
      requestTime: requestTime,
      requestData: error.config?.data,
      responseData: error.response?.data,
      error: error.message
    });
    
    // 重试逻辑
    const originalRequest = error.config;
    if (originalRequest) {
      // 只对GET请求和网络错误进行重试
      const shouldRetry = (
        originalRequest.method.toLowerCase() === 'get' &&
        !error.response &&
        originalRequest.metadata.retryCount < (originalRequest.retry || 3)
      );
      
      if (shouldRetry) {
        // 增加重试计数
        originalRequest.metadata.retryCount += 1;
        
        // 计算重试延迟
        const retryDelay = originalRequest.retryDelay 
          ? originalRequest.retryDelay(originalRequest.metadata.retryCount)
          : Math.min(1000 * Math.pow(2, originalRequest.metadata.retryCount), 5000);
        
        console.debug(`API请求重试: ${originalRequest.url} (第${originalRequest.metadata.retryCount}次重试，延迟${retryDelay}ms)`);
        
        // 延迟重试
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        
        // 重新发送请求
        return api(originalRequest);
      }
    }
    
    if (error.response) {
      // 处理HTTP错误
      const responseData = error.response.data;
      const errorMessage = responseData?.message || '请求失败';
      const errorDetails = responseData?.errors || null;
      
      switch (error.response.status) {
        case 401:
          // 未授权，清除token并跳转到登录页
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('user');
          sessionStorage.removeItem('role');
          // 使用模态框服务显示错误信息
          if (window.showModal) {
            window.showModal('登录已过期', '您的登录已过期，请重新登录', () => {
              window.location.href = '/login';
            });
          } else {
            alert('登录已过期，请重新登录');
            window.location.href = '/login';
          }
          break;
        case 403:
          // 禁止访问
          if (window.showModal) {
            window.showModal('访问被拒绝', errorMessage);
          } else {
            alert(errorMessage || '没有访问权限');
          }
          break;
        case 404:
          // 资源不存在
          if (window.showModal) {
            window.showModal('资源不存在', errorMessage);
          } else {
            alert(errorMessage || '请求的资源不存在');
          }
          break;
        case 400:
          // 请求参数错误
          if (window.showModal) {
            const detailMsg = errorDetails ? (Array.isArray(errorDetails) ? errorDetails.map(e => e.message || e).join('\n') : String(errorDetails)) : '';
            window.showModal('请求错误', errorMessage + (detailMsg ? '\n' + detailMsg : ''));
          } else {
            alert(errorMessage + (errorDetails ? '\n详情: ' + JSON.stringify(errorDetails) : ''));
          }
          break;
        case 500:
          // 服务器错误
          if (window.showModal) {
            window.showModal('服务器错误', errorMessage || '服务器内部错误，请稍后重试');
          } else {
            alert(errorMessage || '服务器内部错误');
          }
          break;
        case 502:
        case 503:
        case 504:
          // 服务器暂时不可用
          if (window.showModal) {
            window.showModal('服务不可用', '服务器暂时不可用，请稍后重试');
          } else {
            alert('服务器暂时不可用，请稍后重试');
          }
          break;
        default:
          if (window.showModal) {
            window.showModal('请求错误', errorMessage || '未知错误');
          } else {
            alert(`请求错误: ${errorMessage || '未知错误'}`);
          }
      }
    } else if (error.request) {
      // 请求已发出但没有收到响应
      console.error('网络请求超时或无响应:', {
        url: error.config?.url,
        timeout: error.config?.timeout
      });
      if (window.showModal) {
        window.showModal('网络错误', '网络连接异常，请检查网络连接后重试');
      } else {
        alert('网络错误，请检查网络连接');
      }
    } else {
      // 请求配置错误
      console.error('请求配置错误:', {
        error: error,
        config: error.config
      });
      if (window.showModal) {
        window.showModal('请求错误', '请求配置错误，请稍后重试');
      } else {
        alert('请求配置错误');
      }
    }
    
    return Promise.reject(error);
  }
);

// 导出带缓存功能的API请求方法
export default cachedApi;