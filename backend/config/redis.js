const redis = require('redis');
require('dotenv').config();

// 检查是否在开发环境
const isDevelopment = process.env.NODE_ENV === 'development';

// Redis客户端配置 - 添加更灵活的容错机制
const redisConfig = {
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  password: process.env.REDIS_PASSWORD || undefined,
  socket: {
    connectTimeout: 3000, // 缩短连接超时时间
    // 禁用自动重连，避免日志刷屏
    reconnectStrategy: false,
    // 禁用自动连接，改为手动控制
    autoConnect: false
  },
  // 添加全局错误处理
  disableOfflineQueue: true // 禁用离线队列，避免Redis不可用时积累大量操作
};

// 创建Redis客户端
const redisClient = redis.createClient(redisConfig);

// Redis客户端事件监听
redisClient.on('error', (err) => {
  console.error('❌ Redis连接错误:', err.message);
  console.warn('⚠️ Redis缓存不可用，系统将继续运行但不使用缓存');
});

redisClient.on('connect', () => {
  console.log('✅ Redis连接成功');
});

redisClient.on('reconnecting', () => {
  console.log('🔄 Redis正在重连...');
});

redisClient.on('end', () => {
  console.log('🔌 Redis连接已关闭');
});

// 连接Redis - 添加更优雅的容错处理
const connectRedis = async () => {
  try {
    // 在所有环境下都尝试连接Redis
    await redisClient.connect();
    if (isDevelopment) {
      console.log('✅ Redis客户端已连接');
    }
    return true;
  } catch (error) {
    // 只在开发环境输出连接失败信息
    if (isDevelopment) {
      console.error('❌ Redis连接失败:', error.message);
      console.warn('⚠️ Redis缓存不可用，系统将继续运行但不使用缓存');
    }
    return false;
  }
};

// 缓存管理工具
const cacheManager = {
  /**
   * 设置缓存
   * @param {string} key - 缓存键
   * @param {any} data - 缓存数据
   * @param {number} expireTime - 过期时间（秒）
   */
  set: async (key, data, expireTime = 300) => {
    try {
      if (!redisClient.isOpen) {
        return false;
      }
      
      const serializedData = JSON.stringify(data);
      await redisClient.set(key, serializedData, { EX: expireTime });
      return true;
    } catch (error) {
      console.error('❌ 设置缓存失败:', error.message);
      return false;
    }
  },
  
  /**
   * 获取缓存
   * @param {string} key - 缓存键
   * @returns {any|null} - 缓存数据，不存在或已过期返回null
   */
  get: async (key) => {
    try {
      if (!redisClient.isOpen) {
        return null;
      }
      
      const data = await redisClient.get(key);
      if (!data) {
        return null;
      }
      
      return JSON.parse(data);
    } catch (error) {
      console.error('❌ 获取缓存失败:', error.message);
      return null;
    }
  },
  
  /**
   * 删除缓存
   * @param {string} key - 缓存键
   */
  del: async (key) => {
    try {
      if (!redisClient.isOpen) {
        return;
      }
      
      await redisClient.del(key);
    } catch (error) {
      console.error('❌ 删除缓存失败:', error.message);
    }
  },
  
  /**
   * 删除多个缓存
   * @param {Array<string>} keys - 缓存键数组
   */
  delMany: async (keys) => {
    try {
      if (!redisClient.isOpen) {
        return;
      }
      
      await redisClient.del(keys);
    } catch (error) {
      console.error('❌ 批量删除缓存失败:', error.message);
    }
  },
  
  /**
   * 设置缓存过期时间
   * @param {string} key - 缓存键
   * @param {number} expireTime - 过期时间（秒）
   */
  expire: async (key, expireTime) => {
    try {
      if (!redisClient.isOpen) {
        return false;
      }
      
      await redisClient.expire(key, expireTime);
      return true;
    } catch (error) {
      console.error('❌ 设置缓存过期时间失败:', error.message);
      return false;
    }
  },
  
  /**
   * 缓存预热 - 预加载热点数据
   */
  warmup: async () => {
    try {
      if (!redisClient.isOpen) {
        return false;
      }
      
      console.log('🔄 开始缓存预热...');
      
      // 这里可以添加缓存预热逻辑，比如预加载热门图书、分类等
      // 例如：
      // const popularBooks = await Book.findAll({ limit: 20, order: [['borrowCount', 'DESC']] });
      // await cacheManager.set('popular_books', popularBooks, 3600);
      
      console.log('✅ 缓存预热完成');
      return true;
    } catch (error) {
      console.error('❌ 缓存预热失败:', error.message);
      return false;
    }
  },
  
  /**
   * 清除所有缓存
   */
  clearAll: async () => {
    try {
      if (!redisClient.isOpen) {
        return false;
      }
      
      await redisClient.flushAll();
      console.log('✅ 所有缓存已清除');
      return true;
    } catch (error) {
      console.error('❌ 清除所有缓存失败:', error.message);
      return false;
    }
  }
};

// 关闭Redis连接
const closeRedis = async () => {
  try {
    await redisClient.quit();
    console.log('✅ Redis连接已关闭');
    return true;
  } catch (error) {
    console.error('❌ Redis关闭失败:', error.message);
    return false;
  }
};

module.exports = {
  redisClient,
  connectRedis,
  closeRedis,
  cacheManager
};
