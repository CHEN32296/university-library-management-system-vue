const jwt = require('jsonwebtoken');
const logger = require('../config/logger');
require('dotenv').config();

// JWT验证中间件
const authenticate = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.error('未提供认证令牌', 401);
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      logger.warn('认证令牌已过期', { ip: req.ip, path: req.path });
      return res.error('认证令牌已过期', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      logger.warn('无效的认证令牌', { ip: req.ip, path: req.path });
      return res.error('无效的认证令牌', 401);
    }
    logger.error('认证中间件错误', { error: error.message, stack: error.stack });
    return res.error('认证失败', 401);
  }
};

// 权限控制中间件
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.error('未认证', 401);
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('权限不足', { 
        userId: req.user.id, 
        userRole: req.user.role, 
        requiredRoles: allowedRoles,
        path: req.path 
      });
      return res.error('没有访问权限', 403);
    }
    
    next();
  };
};

module.exports = {
  authenticate,
  authorize
};