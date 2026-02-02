// 简单的HTTP压力测试脚本
const http = require('http');
const url = require('url');

// 测试配置
const config = {
  // API基础URL
  baseUrl: 'http://localhost:3001',
  // 测试路径
  testPath: '/api/books/search',
  // 并发请求数
  concurrency: 100,
  // 总请求数
  totalRequests: 1000,
  // 请求间隔（毫秒）
  requestInterval: 0
};

// 测试结果
let results = {
  total: 0,
  successful: 0,
  failed: 0,
  startTime: Date.now(),
  endTime: 0,
  responseTimes: [],
  statusCodes: {}
};

// 发起单个HTTP请求
function sendRequest(id) {
  return new Promise((resolve, reject) => {
    const requestUrl = `${config.baseUrl}${config.testPath}?keyword=test&page=1&limit=10`;
    const parsedUrl = url.parse(requestUrl);
    
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || 80,
      path: parsedUrl.path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    const startTime = Date.now();
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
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
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      // 更新结果
      results.total++;
      results.failed++;
      results.responseTimes.push(responseTime);
      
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

// 批量发送请求
async function runBatch(startId, batchSize) {
  const batchPromises = [];
  
  for (let i = 0; i < batchSize; i++) {
    const requestId = startId + i;
    batchPromises.push(sendRequest(requestId));
    
    // 间隔发送请求
    if (config.requestInterval > 0 && i < batchSize - 1) {
      await new Promise(resolve => setTimeout(resolve, config.requestInterval));
    }
  }
  
  return Promise.all(batchPromises);
}

// 运行压力测试
async function runStressTest() {
  console.log('=== 开始HTTP压力测试 ===');
  console.log(`测试配置:`);
  console.log(`  目标URL: ${config.baseUrl}${config.testPath}`);
  console.log(`  并发请求数: ${config.concurrency}`);
  console.log(`  总请求数: ${config.totalRequests}`);
  console.log(`  请求间隔: ${config.requestInterval}ms`);
  console.log('\n正在执行测试...\n');
  
  results.startTime = Date.now();
  
  let currentRequest = 0;
  
  while (currentRequest < config.totalRequests) {
    const remainingRequests = config.totalRequests - currentRequest;
    const batchSize = Math.min(config.concurrency, remainingRequests);
    
    await runBatch(currentRequest, batchSize);
    currentRequest += batchSize;
    
    // 显示进度
    const progress = Math.round((currentRequest / config.totalRequests) * 100);
    process.stdout.write(`\r进度: ${progress}% | 已完成: ${currentRequest}/${config.totalRequests} 请求`);
  }
  
  results.endTime = Date.now();
  
  console.log('\n\n=== 测试完成 ===');
  printResults();
}

// 打印测试结果
function printResults() {
  const totalTime = results.endTime - results.startTime;
  const avgResponseTime = results.responseTimes.length > 0 
    ? Math.round(results.responseTimes.reduce((sum, time) => sum + time, 0) / results.responseTimes.length)
    : 0;
  
  const minResponseTime = results.responseTimes.length > 0 ? Math.min(...results.responseTimes) : 0;
  const maxResponseTime = results.responseTimes.length > 0 ? Math.max(...results.responseTimes) : 0;
  
  const requestsPerSecond = Math.round((results.total / totalTime) * 1000);
  
  console.log('\n测试结果:');
  console.log(`  总耗时: ${totalTime}ms`);
  console.log(`  总请求数: ${results.total}`);
  console.log(`  成功请求: ${results.successful}`);
  console.log(`  失败请求: ${results.failed}`);
  console.log(`  成功率: ${Math.round((results.successful / results.total) * 100)}%`);
  console.log(`  QPS: ${requestsPerSecond}`);
  
  console.log('\n响应时间统计:');
  console.log(`  平均响应时间: ${avgResponseTime}ms`);
  console.log(`  最小响应时间: ${minResponseTime}ms`);
  console.log(`  最大响应时间: ${maxResponseTime}ms`);
  
  console.log('\n状态码分布:');
  Object.entries(results.statusCodes).forEach(([code, count]) => {
    console.log(`  ${code}: ${count} 次`);
  });
  
  // 显示响应时间分布
  if (results.responseTimes.length > 0) {
    console.log('\n响应时间分布:');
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
  }
}

// 运行测试
runStressTest().catch(error => {
  console.error('测试执行失败:', error);
  process.exit(1);
});

// 处理中断信号
process.on('SIGINT', () => {
  console.log('\n\n测试被中断');
  results.endTime = Date.now();
  printResults();
  process.exit(0);
});