// 完全独立的高并发压力测试脚本
// 使用Node.js内置模块，无需任何外部依赖

const http = require('http');
const url = require('url');
const cluster = require('cluster');
const os = require('os');

// 配置项
const config = {
  // 测试服务器配置
  server: {
    port: 3001,
    workers: Math.min(os.cpus().length, 4) // 使用多进程，最多4个进程
  },
  // 压力测试配置
  stress: {
    concurrency: 100,    // 并发请求数
    totalRequests: 1000,  // 总请求数
    requestInterval: 0,   // 请求间隔（毫秒）
    testDuration: 30000   // 最大测试持续时间（毫秒）
  }
};

// 模拟图书数据
const mockBooks = [
  {
    id: 1,
    title: 'JavaScript高级程序设计',
    author: 'Nicholas C. Zakas',
    publisher: '人民邮电出版社',
    publishYear: 2020,
    coverImage: '',
    totalCopies: 5,
    availableCopies: 3,
    category: { id: 1, name: '计算机科学' }
  },
  {
    id: 2,
    title: 'Vue.js设计与实现',
    author: '霍春阳',
    publisher: '电子工业出版社',
    publishYear: 2022,
    coverImage: '',
    totalCopies: 3,
    availableCopies: 0,
    category: { id: 1, name: '计算机科学' }
  },
  {
    id: 3,
    title: '深入理解计算机系统',
    author: 'Randal E. Bryant',
    publisher: '机械工业出版社',
    publishYear: 2019,
    coverImage: '',
    totalCopies: 4,
    availableCopies: 2,
    category: { id: 1, name: '计算机科学' }
  }
];

// 测试结果
const results = {
  total: 0,
  successful: 0,
  failed: 0,
  startTime: Date.now(),
  endTime: 0,
  responseTimes: [],
  statusCodes: {},
  requestsPerSecond: 0
};

// 信号量，用于控制并发数
let activeRequests = 0;
let completedRequests = 0;
let startTime = Date.now();

// 创建HTTP服务器
function createServer() {
  return http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const query = parsedUrl.query;
    
    // 设置响应头
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    // 处理OPTIONS请求
    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }
    
    // 处理API请求
    if (pathname === '/api/books/search') {
      // 模拟数据库查询延迟
      setTimeout(() => {
        const { keyword = '', page = 1, limit = 10 } = query;
        const pageNum = parseInt(page) || 1;
        const pageSize = parseInt(limit) || 10;
        
        // 模拟搜索过滤
        let filteredBooks = mockBooks;
        if (keyword) {
          filteredBooks = mockBooks.filter(book => 
            book.title.includes(keyword) || 
            book.author.includes(keyword)
          );
        }
        
        // 模拟分页
        const startIndex = (pageNum - 1) * pageSize;
        const paginatedBooks = filteredBooks.slice(startIndex, startIndex + pageSize);
        
        // 返回响应
        const response = {
          status: 'success',
          message: '搜索成功',
          data: {
            books: paginatedBooks,
            total: filteredBooks.length,
            page: pageNum,
            limit: pageSize,
            totalPages: Math.ceil(filteredBooks.length / pageSize)
          }
        };
        
        res.writeHead(200);
        res.end(JSON.stringify(response));
      }, 50); // 模拟50ms延迟
    } else if (pathname === '/api/health') {
      // 健康检查
      const response = {
        status: 'success',
        message: '服务运行正常',
        data: {
          database: {
            status: 'connected',
            dialect: 'sqlite',
            storage: './library.sqlite'
          },
          system: {
            nodeVersion: process.version,
            memoryUsage: process.memoryUsage(),
            uptime: process.uptime(),
            platform: process.platform,
            architecture: process.arch
          },
          environment: 'development'
        }
      };
      
      res.writeHead(200);
      res.end(JSON.stringify(response));
    } else {
      // 404
      const response = {
        status: 'error',
        message: '请求的资源不存在'
      };
      
      res.writeHead(404);
      res.end(JSON.stringify(response));
    }
  });
}

// 启动服务器
function startServer() {
  if (cluster.isPrimary) {
    console.log(`🚀 主进程 ${process.pid} 启动`);
    console.log(`📦 正在启动 ${config.server.workers} 个工作进程...`);
    
    // 启动工作进程
    for (let i = 0; i < config.server.workers; i++) {
      cluster.fork();
    }
    
    // 监听工作进程退出事件
    cluster.on('exit', (worker, code, signal) => {
      console.log(`⚠️  工作进程 ${worker.process.pid} 退出，状态码: ${code}`);
      // 重启工作进程
      console.log(`🔄 正在重启工作进程...`);
      cluster.fork();
    });
    
    // 工作进程启动完成后，运行压力测试
    setTimeout(() => {
      runStressTest();
    }, 1000);
  } else {
    // 工作进程
    const server = createServer();
    server.listen(config.server.port, () => {
      console.log(`👷 工作进程 ${process.pid} 已启动，监听端口 ${config.server.port}`);
    });
    
    // 处理服务器错误
    server.on('error', (err) => {
      console.error(`❌ 服务器错误: ${err.message}`);
      process.exit(1);
    });
  }
}

// 发送单个请求
function sendRequest(id) {
  return new Promise((resolve) => {
    const requestUrl = `http://localhost:${config.server.port}/api/books/search?keyword=test&page=1&limit=10`;
    const parsedUrl = url.parse(requestUrl);
    
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || 80,
      path: parsedUrl.path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'StressTest/1.0'
      }
    };
    
    const startTime = Date.now();
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const responseTime = Date.now() - startTime;
        
        // 更新结果
        results.total++;
        results.responseTimes.push(responseTime);
        
        // 更新状态码统计
        if (!results.statusCodes[res.statusCode]) {
          results.statusCodes[res.statusCode] = 0;
        }
        results.statusCodes[res.statusCode]++;
        
        if (res.statusCode >= 200 && res.statusCode < 300) {
          results.successful++;
        } else {
          results.failed++;
        }
        
        resolve({
          id,
          statusCode: res.statusCode,
          responseTime,
          dataLength: data.length
        });
      });
    });
    
    req.on('error', (error) => {
      const responseTime = Date.now() - startTime;
      
      // 更新结果
      results.total++;
      results.failed++;
      results.responseTimes.push(responseTime);
      
      if (!results.statusCodes[0]) {
        results.statusCodes[0] = 0;
      }
      results.statusCodes[0]++;
      
      resolve({
        id,
        statusCode: 0,
        error: error.message,
        responseTime
      });
    });
    
    req.end();
  });
}

// 运行压力测试
function runStressTest() {
  console.log('\n=== 开始高并发压力测试 ===');
  console.log(`测试配置:`);
  console.log(`  并发请求数: ${config.stress.concurrency}`);
  console.log(`  总请求数: ${config.stress.totalRequests}`);
  console.log(`  测试目标: http://localhost:${config.server.port}/api/books/search`);
  console.log(`  测试时长: 最大 ${Math.round(config.stress.testDuration / 1000)}秒`);
  console.log('\n📊 测试开始...\n');
  
  // 重置测试结果
  results.total = 0;
  results.successful = 0;
  results.failed = 0;
  results.startTime = Date.now();
  results.responseTimes = [];
  results.statusCodes = {};
  
  // 开始发送请求
  startTime = Date.now();
  activeRequests = 0;
  completedRequests = 0;
  
  // 持续发送请求，直到达到总请求数
  function sendNextRequest() {
    if (completedRequests >= config.stress.totalRequests) {
      // 所有请求都已发送，等待响应
      if (activeRequests === 0) {
        finishTest();
      }
      return;
    }
    
    // 控制并发数
    if (activeRequests >= config.stress.concurrency) {
      // 并发数已达上限，等待
      setTimeout(sendNextRequest, config.stress.requestInterval);
      return;
    }
    
    // 发送请求
    activeRequests++;
    completedRequests++;
    
    sendRequest(completedRequests).then(() => {
      activeRequests--;
      
      // 显示进度
      if (completedRequests % 100 === 0 || completedRequests === config.stress.totalRequests) {
        const progress = Math.round((completedRequests / config.stress.totalRequests) * 100);
        const elapsedTime = Date.now() - startTime;
        const currentQps = Math.round((completedRequests / elapsedTime) * 1000);
        
        process.stdout.write(`\r进度: ${progress}% | 已完成: ${completedRequests}/${config.stress.totalRequests} 请求 | 当前QPS: ${currentQps}`);
      }
      
      // 发送下一个请求
      sendNextRequest();
    });
    
    // 继续发送请求，直到达到并发上限
    if (activeRequests < config.stress.concurrency && completedRequests < config.stress.totalRequests) {
      setTimeout(sendNextRequest, config.stress.requestInterval);
    }
  }
  
  // 设置超时，防止测试无限期运行
  setTimeout(() => {
    if (completedRequests < config.stress.totalRequests) {
      console.log('\n\n⏰ 测试超时，已达到最大测试时长');
      finishTest();
    }
  }, config.stress.testDuration);
  
  // 开始发送请求
  sendNextRequest();
}

// 完成测试，打印结果
function finishTest() {
  results.endTime = Date.now();
  const totalTime = results.endTime - results.startTime;
  
  // 计算QPS
  results.requestsPerSecond = Math.round((results.total / totalTime) * 1000);
  
  // 计算响应时间统计
  let avgResponseTime = 0;
  let minResponseTime = Infinity;
  let maxResponseTime = 0;
  
  if (results.responseTimes.length > 0) {
    const sum = results.responseTimes.reduce((a, b) => a + b, 0);
    avgResponseTime = Math.round(sum / results.responseTimes.length);
    minResponseTime = Math.min(...results.responseTimes);
    maxResponseTime = Math.max(...results.responseTimes);
  }
  
  // 计算成功率
  const successRate = Math.round((results.successful / results.total) * 100);
  
  console.log('\n\n=== 测试结果 ===\n');
  
  console.log('📋 基本信息:');
  console.log(`  总请求数: ${results.total}`);
  console.log(`  成功请求: ${results.successful}`);
  console.log(`  失败请求: ${results.failed}`);
  console.log(`  成功率: ${successRate}%`);
  console.log(`  总耗时: ${totalTime}ms`);
  console.log(`  QPS: ${results.requestsPerSecond}`);
  console.log('');
  
  console.log('⏱️  响应时间统计:');
  console.log(`  平均响应时间: ${avgResponseTime}ms`);
  console.log(`  最小响应时间: ${minResponseTime}ms`);
  console.log(`  最大响应时间: ${maxResponseTime}ms`);
  console.log('');
  
  console.log('📊 状态码分布:');
  Object.entries(results.statusCodes).sort((a, b) => a[0] - b[0]).forEach(([code, count]) => {
    const percentage = Math.round((count / results.total) * 100);
    console.log(`  ${code}: ${count} 次 (${percentage}%)`);
  });
  console.log('');
  
  // 响应时间分布
  console.log('📈 响应时间分布:');
  const distribution = {
    '0-50ms': 0,
    '51-100ms': 0,
    '101-200ms': 0,
    '201-500ms': 0,
    '501-1000ms': 0,
    '1000ms+': 0
  };
  
  results.responseTimes.forEach(time => {
    if (time <= 50) distribution['0-50ms']++;
    else if (time <= 100) distribution['51-100ms']++;
    else if (time <= 200) distribution['101-200ms']++;
    else if (time <= 500) distribution['201-500ms']++;
    else if (time <= 1000) distribution['501-1000ms']++;
    else distribution['1000ms+']++;
  });
  
  Object.entries(distribution).forEach(([range, count]) => {
    const percentage = Math.round((count / results.responseTimes.length) * 100);
    console.log(`  ${range}: ${count} 次 (${percentage}%)`);
  });
  console.log('');
  
  // 性能评估
  console.log('🏆 性能评估:');
  let qpsRating = '优秀';
  if (results.requestsPerSecond < 100) qpsRating = '较差';
  else if (results.requestsPerSecond < 500) qpsRating = '一般';
  else if (results.requestsPerSecond < 1000) qpsRating = '良好';
  
  let responseRating = '优秀';
  if (avgResponseTime > 500) responseRating = '较差';
  else if (avgResponseTime > 200) responseRating = '一般';
  else if (avgResponseTime > 100) responseRating = '良好';
  
  let successRating = '优秀';
  if (successRate < 99) successRating = '较差';
  else if (successRate < 99.5) successRating = '一般';
  else if (successRate < 99.9) successRating = '良好';
  
  console.log(`  QPS: ${results.requestsPerSecond} - ${qpsRating}`);
  console.log(`  平均响应时间: ${avgResponseTime}ms - ${responseRating}`);
  console.log(`  成功率: ${successRate}% - ${successRating}`);
  console.log('');
  
  // 优化建议
  console.log('💡 优化建议:');
  if (results.requestsPerSecond < 500) {
    console.log('  - 考虑优化数据库查询，添加索引');
    console.log('  - 启用缓存机制，减少数据库访问');
    console.log('  - 考虑使用集群模式，增加服务器资源');
  }
  
  if (avgResponseTime > 200) {
    console.log('  - 优化API响应，减少不必要的数据传输');
    console.log('  - 启用Gzip压缩，减少响应大小');
    console.log('  - 考虑使用CDN加速静态资源');
  }
  
  if (successRate < 99.9) {
    console.log('  - 优化异常处理，提高系统稳定性');
    console.log('  - 检查系统资源使用情况，增加服务器资源');
    console.log('  - 考虑使用负载均衡，分散请求压力');
  }
  
  console.log('');
  console.log('✅ 压力测试完成！');
  
  // 关闭所有工作进程
  if (cluster.isPrimary) {
    console.log('\n🔌 正在关闭服务器...');
    process.exit(0);
  }
}

// 启动服务器并运行压力测试
startServer();

// 处理中断信号
process.on('SIGINT', () => {
  console.log('\n\n⚠️  测试被中断');
  finishTest();
  process.exit(0);
});

// 处理未捕获的异常
process.on('uncaughtException', (err) => {
  console.error('\n\n❌ 未捕获的异常:', err.message);
  console.error(err.stack);
  finishTest();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n\n❌ 未处理的Promise拒绝:', reason);
  finishTest();
  process.exit(1);
});