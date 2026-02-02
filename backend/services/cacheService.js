const { redisClient } = require('../config/redis');

// 缓存键前缀，用于区分不同类型的缓存
const CACHE_PREFIX = {
  BOOK: 'book:',
  BOOKS: 'books:',
  CATEGORY: 'category:',
  CATEGORIES: 'categories:',
  USER: 'user:',
  POPULAR_BOOKS: 'popular_books:',
  BORROW_RECORDS: 'borrow_records:',
  SYSTEM: 'system:'
};

// 默认缓存过期时间（秒）
const DEFAULT_EXPIRE_TIME = 300; // 5分钟

// 内存缓存实现，作为Redis的备选方案
class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.cleanupInterval = null;
    this.startCleanupInterval();
  }
  
  // 启动定期清理过期缓存的定时器
  startCleanupInterval() {
    // 每1分钟清理一次过期缓存
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpired();
    }, 60000);
  }
  
  // 清理过期的缓存项
  cleanupExpired() {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (item.expiresAt < now) {
        this.cache.delete(key);
      }
    }
  }
  
  // 设置缓存
  set(key, value, expireTime = DEFAULT_EXPIRE_TIME) {
    const now = Date.now();
    this.cache.set(key, {
      value,
      expiresAt: now + expireTime * 1000
    });
    return true;
  }
  
  // 获取缓存
  get(key) {
    const item = this.cache.get(key);
    if (!item) {
      return null;
    }
    
    // 检查是否过期
    const now = Date.now();
    if (item.expiresAt < now) {
      this.cache.delete(key);
      return null;
    }
    
    return item.value;
  }
  
  // 删除缓存
  delete(key) {
    return this.cache.delete(key);
  }
  
  // 批量删除缓存（支持模式匹配）
  deleteByPattern(pattern) {
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    let deletedCount = 0;
    
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
        deletedCount++;
      }
    }
    
    return deletedCount;
  }
  
  // 清除所有缓存
  clearAll() {
    this.cache.clear();
    return true;
  }
  
  // 获取缓存剩余时间
  getTTL(key) {
    const item = this.cache.get(key);
    if (!item) {
      return null;
    }
    
    const now = Date.now();
    const remaining = Math.floor((item.expiresAt - now) / 1000);
    return remaining > 0 ? remaining : null;
  }
  
  // 刷新缓存过期时间
  refresh(key, expireTime = DEFAULT_EXPIRE_TIME) {
    const item = this.cache.get(key);
    if (!item) {
      return false;
    }
    
    const now = Date.now();
    item.expiresAt = now + expireTime * 1000;
    this.cache.set(key, item);
    return true;
  }
}

// 初始化内存缓存
const memoryCache = new MemoryCache();

/**
 * 检查Redis是否可用
 * @returns {boolean} - Redis是否可用
 */
const isRedisAvailable = () => {
  try {
    return redisClient && redisClient.isOpen;
  } catch (error) {
    return false;
  }
};

/**
 * 设置缓存
 * @param {string} key - 缓存键
 * @param {any} value - 缓存值
 * @param {number} expireTime - 过期时间（秒），默认5分钟
 * @returns {Promise<boolean>} - 是否设置成功
 */
const setCache = async (key, value, expireTime = DEFAULT_EXPIRE_TIME) => {
  try {
    // 优先使用Redis
    if (isRedisAvailable()) {
      const serializedValue = JSON.stringify(value);
      await redisClient.set(key, serializedValue, {
        EX: expireTime
      });
      return true;
    } else {
      // Redis不可用时使用内存缓存
      console.warn('⚠️ Redis连接不可用，使用内存缓存');
      return memoryCache.set(key, value, expireTime);
    }
  } catch (error) {
    console.error('❌ 设置缓存失败，尝试使用内存缓存:', error.message);
    // Redis设置失败时，使用内存缓存作为备选
    return memoryCache.set(key, value, expireTime);
  }
};

/**
 * 获取缓存
 * @param {string} key - 缓存键
 * @returns {Promise<any|null>} - 缓存值，不存在或出错时返回null
 */
const getCache = async (key) => {
  try {
    // 优先使用Redis
    if (isRedisAvailable()) {
      const serializedValue = await redisClient.get(key);
      if (serializedValue === null) {
        return null;
      }
      return JSON.parse(serializedValue);
    } else {
      // Redis不可用时使用内存缓存
      console.warn('⚠️ Redis连接不可用，使用内存缓存');
      return memoryCache.get(key);
    }
  } catch (error) {
    console.error('❌ 获取缓存失败，尝试使用内存缓存:', error.message);
    // Redis获取失败时，使用内存缓存作为备选
    return memoryCache.get(key);
  }
};

/**
 * 删除缓存
 * @param {string} key - 缓存键
 * @returns {Promise<boolean>} - 是否删除成功
 */
const deleteCache = async (key) => {
  try {
    let redisResult = true;
    // 优先使用Redis
    if (isRedisAvailable()) {
      await redisClient.del(key);
    } else {
      redisResult = false;
    }
    
    // 同时删除内存缓存
    const memoryResult = memoryCache.delete(key);
    return redisResult || memoryResult;
  } catch (error) {
    console.error('❌ 删除缓存失败，尝试使用内存缓存:', error.message);
    // Redis删除失败时，使用内存缓存作为备选
    return memoryCache.delete(key);
  }
};

/**
 * 批量删除缓存（支持模式匹配）
 * @param {string} pattern - 缓存键模式，如 'book:*'
 * @returns {Promise<number>} - 删除的键数量
 */
const deleteCacheByPattern = async (pattern) => {
  try {
    let redisDeleted = 0;
    // 优先使用Redis
    if (isRedisAvailable()) {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        redisDeleted = await redisClient.del(keys);
      }
    }
    
    // 同时删除内存缓存
    const memoryDeleted = memoryCache.deleteByPattern(pattern);
    return redisDeleted + memoryDeleted;
  } catch (error) {
    console.error('❌ 批量删除缓存失败，尝试使用内存缓存:', error.message);
    // Redis删除失败时，使用内存缓存作为备选
    return memoryCache.deleteByPattern(pattern);
  }
};

/**
 * 清除所有缓存
 * @returns {Promise<boolean>} - 是否清除成功
 */
const clearAllCache = async () => {
  try {
    let redisResult = true;
    // 优先使用Redis
    if (isRedisAvailable()) {
      await redisClient.flushAll();
    } else {
      redisResult = false;
    }
    
    // 同时清除内存缓存
    const memoryResult = memoryCache.clearAll();
    return redisResult || memoryResult;
  } catch (error) {
    console.error('❌ 清除所有缓存失败，尝试使用内存缓存:', error.message);
    // Redis清除失败时，使用内存缓存作为备选
    return memoryCache.clearAll();
  }
};

/**
 * 获取缓存剩余时间
 * @param {string} key - 缓存键
 * @returns {Promise<number|null>} - 剩余时间（秒），-1表示永不过期，-2表示不存在
 */
const getCacheTTL = async (key) => {
  try {
    // 优先使用Redis
    if (isRedisAvailable()) {
      return await redisClient.ttl(key);
    } else {
      // Redis不可用时使用内存缓存
      console.warn('⚠️ Redis连接不可用，使用内存缓存');
      return memoryCache.getTTL(key);
    }
  } catch (error) {
    console.error('❌ 获取缓存TTL失败，尝试使用内存缓存:', error.message);
    // Redis获取失败时，使用内存缓存作为备选
    return memoryCache.getTTL(key);
  }
};

/**
 * 刷新缓存过期时间
 * @param {string} key - 缓存键
 * @param {number} expireTime - 新的过期时间（秒）
 * @returns {Promise<boolean>} - 是否刷新成功
 */
const refreshCache = async (key, expireTime = DEFAULT_EXPIRE_TIME) => {
  try {
    let redisResult = true;
    // 优先使用Redis
    if (isRedisAvailable()) {
      await redisClient.expire(key, expireTime);
    } else {
      redisResult = false;
    }
    
    // 同时刷新内存缓存
    const memoryResult = memoryCache.refresh(key, expireTime);
    return redisResult || memoryResult;
  } catch (error) {
    console.error('❌ 刷新缓存失败，尝试使用内存缓存:', error.message);
    // Redis刷新失败时，使用内存缓存作为备选
    return memoryCache.refresh(key, expireTime);
  }
};

// 导出缓存服务
module.exports = {
  CACHE_PREFIX,
  setCache,
  getCache,
  deleteCache,
  deleteCacheByPattern,
  clearAllCache,
  getCacheTTL,
  refreshCache
};
