const winston = require('winston');
require('dotenv').config();

// 日志级别配置
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';
const NODE_ENV = process.env.NODE_ENV || 'development';

// 日志格式
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({
    stack: true
  }),
  winston.format.splat(),
  winston.format.json()
);

// 开发环境日志格式（更易读）
const devLogFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({
    stack: true
  }),
  winston.format.splat(),
  winston.format.colorize(),
  winston.format.printf((info) => {
    return `${info.timestamp} [${info.level}] ${info.message}${info.stack ? '\n' + info.stack : ''}`;
  })
);

// 日志传输配置
const transports = [
  // 控制台输出
  new winston.transports.Console({
    level: LOG_LEVEL,
    format: NODE_ENV === 'development' ? devLogFormat : logFormat
  })
];

// 生产环境添加文件日志
if (NODE_ENV === 'production') {
  // 普通日志文件
  transports.push(
    new winston.transports.File({
      level: 'info',
      filename: 'logs/app.log',
      format: logFormat,
      maxsize: 5 * 1024 * 1024, // 5MB
      maxFiles: 5, // 最多保留5个文件
      zippedArchive: true // 压缩旧日志文件
    })
  );
  
  // 错误日志文件
  transports.push(
    new winston.transports.File({
      level: 'error',
      filename: 'logs/error.log',
      format: logFormat,
      maxsize: 5 * 1024 * 1024, // 5MB
      maxFiles: 5, // 最多保留5个文件
      zippedArchive: true // 压缩旧日志文件
    })
  );
}

// 创建日志目录（如果不存在）
const fs = require('fs');
const logDir = 'logs';
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

// 创建Winston日志实例
const logger = winston.createLogger({
  level: LOG_LEVEL,
  format: logFormat,
  transports: transports,
  exitOnError: false // 不会因为未处理的异常而退出进程
});

// 导出日志实例
module.exports = logger;
