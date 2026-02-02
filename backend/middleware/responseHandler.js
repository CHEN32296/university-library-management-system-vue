/**
 * 统一响应处理中间件
 * 提供标准化的API响应格式
 */

/**
 * 成功响应
 * @param {Object} res - Express响应对象
 * @param {*} data - 响应数据
 * @param {string} message - 响应消息
 * @param {number} statusCode - HTTP状态码
 */
const successResponse = (res, data = null, message = '操作成功', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
    status: statusCode
  });
};

/**
 * 错误响应
 * @param {Object} res - Express响应对象
 * @param {string} message - 错误消息
 * @param {number} statusCode - HTTP状态码
 * @param {*} errors - 错误详情
 */
const errorResponse = (res, message = '操作失败', statusCode = 500, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
    timestamp: new Date().toISOString(),
    status: statusCode
  });
};

/**
 * 分页响应
 * @param {Object} res - Express响应对象
 * @param {Array} data - 分页数据列表
 * @param {number} total - 总数据量
 * @param {number} page - 当前页码
 * @param {number} limit - 每页数据量
 * @param {string} message - 响应消息
 */
const paginatedResponse = (res, data = [], total = 0, page = 1, limit = 10, message = '查询成功') => {
  const pages = Math.ceil(total / limit);
  
  return res.status(200).json({
    success: true,
    message,
    data: {
      items: data,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages
      }
    },
    timestamp: new Date().toISOString(),
    status: 200
  });
};

/**
 * 响应处理中间件
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express中间件函数
 */
const responseHandler = (req, res, next) => {
  // 将响应方法添加到res对象
  res.success = successResponse.bind(null, res);
  res.error = errorResponse.bind(null, res);
  res.paginated = paginatedResponse.bind(null, res);
  
  next();
};

module.exports = {
  responseHandler,
  successResponse,
  errorResponse,
  paginatedResponse
};
