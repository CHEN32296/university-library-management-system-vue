/**
 * 参数验证中间件
 * 提供标准化的API参数验证和错误处理
 */

/**
 * 参数验证错误类
 */
class ValidationError extends Error {
  constructor(message, statusCode = 400, errors = []) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

/**
 * 验证请求参数
 * @param {Object} schema - 验证规则对象
 * @returns {Function} - Express中间件函数
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    try {
      // 合并所有参数源（查询参数、路径参数、请求体）
      const allParams = {
        ...req.query,
        ...req.params,
        ...req.body
      };
      
      // 验证结果
      const validationErrors = [];
      
      // 遍历验证规则
      for (const [field, rules] of Object.entries(schema)) {
        let value = allParams[field];
        
        // 设置默认值
        if (value === undefined || value === null || value === '') {
          if (rules.default !== undefined) {
            value = rules.default;
            // 将默认值设置回原始参数位置
            if (field in req.query) {
              req.query[field] = value;
            } else if (field in req.params) {
              req.params[field] = value;
            } else if (field in req.body) {
              req.body[field] = value;
            }
          } else if (!rules.required) {
            // 如果值为空且不是必填项，跳过其他验证
            continue;
          }
        }
        
        // 必填项验证
        if (rules.required && (value === undefined || value === null || value === '')) {
          validationErrors.push({
            field,
            message: `${field} 是必填项`
          });
          continue;
        }
        
        // 类型验证
        if (rules.type && typeof value !== rules.type) {
          // 特殊处理：字符串类型的数字可以转换为数字类型
          if (rules.type === 'number' && !isNaN(value)) {
            // 将字符串转换为数字
            const numericValue = Number(value);
            value = numericValue;
            // 将转换后的值设置回原始参数位置
            if (field in req.query) {
              req.query[field] = numericValue;
            } else if (field in req.params) {
              req.params[field] = numericValue;
            } else if (field in req.body) {
              req.body[field] = numericValue;
            }
          } else {
            validationErrors.push({
              field,
              message: `${field} 必须是 ${rules.type} 类型`
            });
            continue;
          }
        }
        
        // 最小值验证
        if (rules.min !== undefined && value < rules.min) {
          validationErrors.push({
            field,
            message: `${field} 不能小于 ${rules.min}`
          });
          continue;
        }
        
        // 最大值验证
        if (rules.max !== undefined && value > rules.max) {
          validationErrors.push({
            field,
            message: `${field} 不能大于 ${rules.max}`
          });
          continue;
        }
        
        // 最小长度验证
        if (rules.minLength !== undefined && typeof value === 'string' && value.length < rules.minLength) {
          validationErrors.push({
            field,
            message: `${field} 长度不能小于 ${rules.minLength}`
          });
          continue;
        }
        
        // 最大长度验证
        if (rules.maxLength !== undefined && typeof value === 'string' && value.length > rules.maxLength) {
          validationErrors.push({
            field,
            message: `${field} 长度不能大于 ${rules.maxLength}`
          });
          continue;
        }
        
        // 正则表达式验证
        if (rules.pattern && !rules.pattern.test(value)) {
          validationErrors.push({
            field,
            message: `${field} 格式不正确`
          });
          continue;
        }
        
        // 枚举值验证
        if (rules.enum && !rules.enum.includes(value)) {
          validationErrors.push({
            field,
            message: `${field} 必须是 ${rules.enum.join(', ')} 中的一个`
          });
          continue;
        }
      }
      
      // 如果有验证错误，返回400错误响应
      if (validationErrors.length > 0) {
        return res.error('参数验证失败', 400, validationErrors);
      }
      
      // 验证通过，继续处理请求
      next();
    } catch (error) {
      // 处理验证过程中的异常
      return res.error('参数验证异常', 400, error.message);
    }
  };
};

/**
 * 验证图书搜索参数
 */
const validateBookSearch = validateParams({
  keyword: { type: 'string' },
  category: { type: 'string' },
  publisher: { type: 'string' },
  year: { type: 'number', min: 1800, max: new Date().getFullYear() + 1 },
  page: { type: 'number', min: 1, default: 1 },
  limit: { type: 'number', min: 1, max: 100, default: 10 },
  sortBy: { type: 'string', enum: ['newest', 'oldest', 'popular', 'available'], default: 'newest' },
  availability: { type: 'string', enum: ['', 'available', 'borrowed'], default: '' }
});

/**
 * 验证图书创建参数
 */
const validateBookCreate = validateParams({
  title: { type: 'string', required: true, minLength: 1, maxLength: 200 },
  author: { type: 'string', required: true, minLength: 1, maxLength: 100 },
  isbn: { type: 'string', required: true, minLength: 10, maxLength: 13, pattern: /^\d{10,13}$/ },
  publisher: { type: 'string', required: true, minLength: 1, maxLength: 100 },
  publishYear: { type: 'number', required: true, min: 1800, max: new Date().getFullYear() + 1 },
  totalCopies: { type: 'number', required: true, min: 1, max: 1000 },
  categoryId: { type: 'string', required: true }
});

/**
 * 验证图书更新参数
 */
const validateBookUpdate = validateParams({
  title: { type: 'string', minLength: 1, maxLength: 200 },
  author: { type: 'string', minLength: 1, maxLength: 100 },
  isbn: { type: 'string', minLength: 10, maxLength: 13, pattern: /^\d{10,13}$/ },
  publisher: { type: 'string', minLength: 1, maxLength: 100 },
  publishYear: { type: 'number', min: 1800, max: new Date().getFullYear() + 1 },
  totalCopies: { type: 'number', min: 1, max: 1000 },
  categoryId: { type: 'string' }
});

/**
 * 验证分页参数
 */
const validatePagination = validateParams({
  page: { type: 'number', min: 1, default: 1 },
  limit: { type: 'number', min: 1, max: 100, default: 10 }
});

/**
 * 验证用户注册参数
 */
const validateUserRegister = validateParams({
  username: { type: 'string', required: true, minLength: 3, maxLength: 20 },
  password: { type: 'string', required: true, minLength: 6, maxLength: 50 },
  realName: { type: 'string', required: true, minLength: 1, maxLength: 50 },
  email: { type: 'string', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { type: 'string', pattern: /^1[3-9]\d{9}$/ },
  role: { type: 'string', enum: ['student', 'teacher'], default: 'student' }
});

/**
 * 验证用户登录参数
 */
const validateUserLogin = validateParams({
  username: { type: 'string', required: true, minLength: 1 },
  password: { type: 'string', required: true, minLength: 1 }
});

/**
 * 验证修改密码参数
 */
const validateChangePassword = validateParams({
  oldPassword: { type: 'string', required: true, minLength: 1 },
  newPassword: { type: 'string', required: true, minLength: 6, maxLength: 50 }
});

module.exports = {
  ValidationError,
  validateParams,
  validateBookSearch,
  validateBookCreate,
  validateBookUpdate,
  validatePagination,
  validateUserRegister,
  validateUserLogin,
  validateChangePassword
};
