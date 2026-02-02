/**
 * 请求合并中间件
 * 用于合并相同的请求，避免重复查询，提高系统在高并发下的性能
 */

class RequestBatcher {
  constructor() {
    // 存储待处理的请求，key为请求标识，value为Promise
    this.pendingRequests = new Map();
  }
  
  /**
   * 生成请求标识
   * @param {Object} req - Express请求对象
   * @returns {string} - 请求标识
   */
  generateRequestKey(req) {
    return `${req.method}_${req.path}_${JSON.stringify(req.query)}_${JSON.stringify(req.params)}`;
  }
  
  /**
   * 获取或创建请求Promise
   * @param {Object} req - Express请求对象
   * @param {Function} handler - 请求处理函数
   * @returns {Promise} - 请求处理Promise
   */
  getOrCreateRequestPromise(req, handler) {
    const key = this.generateRequestKey(req);
    
    // 如果请求已经存在，返回现有Promise
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key);
    }
    
    // 创建新的请求Promise
    const promise = new Promise(async (resolve, reject) => {
      try {
        // 执行请求处理
        const result = await handler();
        resolve(result);
      } catch (error) {
        reject(error);
      } finally {
        // 请求完成后，从pendingRequests中移除
        this.pendingRequests.delete(key);
      }
    });
    
    // 存储请求Promise
    this.pendingRequests.set(key, promise);
    
    return promise;
  }
}

// 创建请求合并器实例
const requestBatcher = new RequestBatcher();

/**
 * 请求合并中间件
 * @returns {Function} - Express中间件函数
 */
const requestBatchingMiddleware = () => {
  return (req, res, next) => {
    // 只对GET请求进行合并（POST、PUT、DELETE等请求通常需要单独处理）
    if (req.method !== 'GET') {
      return next();
    }
    
    // 执行请求处理
    const handleRequest = async () => {
      return new Promise((resolve, reject) => {
        // 保存原始的res.json和res.send方法
        const originalJson = res.json;
        const originalSend = res.send;
        
        // 重写res.json和res.send方法，捕获响应结果
        res.json = (data) => {
          resolve({ data, statusCode: res.statusCode });
          return originalJson.call(res, data);
        };
        
        res.send = (data) => {
          resolve({ data, statusCode: res.statusCode });
          return originalSend.call(res, data);
        };
        
        // 继续处理请求
        next();
      });
    };
    
    // 使用请求合并器处理请求
    requestBatcher.getOrCreateRequestPromise(req, handleRequest)
      .catch((error) => {
        // 处理请求过程中的异常
        console.error('请求合并处理失败:', error.message);
        // 确保响应被发送
        if (!res.headersSent) {
          res.status(500).json({
            success: false,
            message: '服务器内部错误'
          });
        }
      });
  };
};

module.exports = requestBatchingMiddleware;