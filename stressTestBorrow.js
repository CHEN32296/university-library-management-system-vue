const http = require('http');
const fs = require('fs');

// 测试配置
const config = {
  baseUrl: 'http://localhost:3001',
  concurrent: 50,  // 并发请求数
  total: 500,      // 总请求数
  timeout: 5000     // 请求超时时间（毫秒）
};

// API路径配置
const apiPaths = [
  '/api/health',
  '/api/books/popular',
  '/api/books?page=1&limit=10',
  '/api/users/profile'
];

// 测试结果
const results = {
  startTime: Date.now(),
  endTime: 0,
  total: config.total,
  successful: 0,
  failed: 0,
  byApi: {},
  errors: {},
  responseTimes: []
};

// 初始化API结果统计
apiPaths.forEach(path => {
  results.byApi[path] = {
    total: 0,
    successful: 0,
    failed: 0,
    responseTimes: []
  };
});

// 随机选择API路径
function getRandomApiPath() {
  return apiPaths[Math.floor(Math.random() * apiPaths.length)];
}

// 发送单个HTTP请求
function sendRequest(callback) {
  const apiPath = getRandomApiPath();
  const url = `${config.baseUrl}${apiPath}`;
  const startTime = Date.now();
  
  // 为API添加结果统计
  results.byApi[apiPath].total++;
  
  const req = http.get(url, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      const responseTime = Date.now() - startTime;
      results.responseTimes.push(responseTime);
      results.byApi[apiPath].responseTimes.push(responseTime);
      
      if (res.statusCode === 200) {
        results.successful++;
        results.byApi[apiPath].successful++;
      } else {
        results.failed++;
        results.byApi[apiPath].failed++;
        
        const errorKey = `status_${res.statusCode}`;
        results.errors[errorKey] = (results.errors[errorKey] || 0) + 1;
      }
      
      callback();
    });
  });
  
  req.on('error', (error) => {
    results.failed++;
    results.byApi[apiPath].failed++;
    
    const errorKey = error.code || 'unknown';
    results.errors[errorKey] = (results.errors[errorKey] || 0) + 1;
    
    callback();
  });
  
  req.setTimeout(config.timeout, () => {
    req.destroy();
    results.failed++;
    results.byApi[apiPath].failed++;
    
    results.errors.timeout = (results.errors.timeout || 0) + 1;
    
    callback();
  });
}

// 并发测试
let completed = 0;
let running = 0;
let sent = 0;

function runTest() {
  while (running < config.concurrent && sent < config.total) {
    running++;
    sent++;
    sendRequest(() => {
      running--;
      completed++;
      
      if (completed < config.total) {
        runTest();
      } else {
        // 测试完成，计算结果
        results.endTime = Date.now();
        printResults();
      }
    });
  }
}

// 计算响应时间统计
function calculateStats(responseTimes) {
  if (responseTimes.length === 0) {
    return {
      avg: 0,
      min: 0,
      max: 0,
      p50: 0,
      p90: 0,
      p95: 0,
      p99: 0
    };
  }
  
  const sorted = responseTimes.sort((a, b) => a - b);
  const avg = sorted.reduce((sum, time) => sum + time, 0) / sorted.length;
  
  return {
    avg: avg.toFixed(2),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    p50: sorted[Math.floor(sorted.length * 0.5)],
    p90: sorted[Math.floor(sorted.length * 0.9)],
    p95: sorted[Math.floor(sorted.length * 0.95)],
    p99: sorted[Math.floor(sorted.length * 0.99)]
  };
}

// 打印测试结果
function printResults() {
  const totalTime = results.endTime - results.startTime;
  const throughput = (results.total / totalTime * 1000).toFixed(2);
  
  // 计算总体响应时间统计
  const overallStats = calculateStats(results.responseTimes);
  
  console.log('=== 多API压力测试结果 ===');
  console.log(`并发数: ${config.concurrent}`);
  console.log(`总请求数: ${config.total}`);
  console.log(`总耗时: ${totalTime}ms`);
  console.log(`吞吐量: ${throughput} 请求/秒`);
  console.log('\n=== 总体请求结果 ===');
  console.log(`成功: ${results.successful} (${((results.successful / results.total) * 100).toFixed(2)}%)`);
  console.log(`失败: ${results.failed} (${((results.failed / results.total) * 100).toFixed(2)}%)`);
  
  console.log('\n=== 总体响应时间统计 ===');
  console.log(`平均响应时间: ${overallStats.avg}ms`);
  console.log(`最小响应时间: ${overallStats.min}ms`);
  console.log(`最大响应时间: ${overallStats.max}ms`);
  console.log(`50%响应时间: ${overallStats.p50}ms`);
  console.log(`90%响应时间: ${overallStats.p90}ms`);
  console.log(`95%响应时间: ${overallStats.p95}ms`);
  console.log(`99%响应时间: ${overallStats.p99}ms`);
  
  console.log('\n=== 错误分布 ===');
  if (Object.keys(results.errors).length === 0) {
    console.log('  无错误');
  } else {
    for (const [error, count] of Object.entries(results.errors)) {
      console.log(`  - ${error}: ${count}次`);
    }
  }
  
  console.log('\n=== 各API性能详情 ===');
  for (const [apiPath, stats] of Object.entries(results.byApi)) {
    const apiStats = calculateStats(stats.responseTimes);
    const successRate = stats.total > 0 ? ((stats.successful / stats.total) * 100).toFixed(2) : '0.00';
    
    console.log(`\nAPI: ${apiPath}`);
    console.log(`  请求数: ${stats.total}`);
    console.log(`  成功率: ${stats.successful}/${stats.total} (${successRate}%)`);
    console.log(`  平均响应时间: ${apiStats.avg}ms`);
    console.log(`  50%响应时间: ${apiStats.p50}ms`);
    console.log(`  90%响应时间: ${apiStats.p90}ms`);
    console.log(`  99%响应时间: ${apiStats.p99}ms`);
  }
  
  // 生成详细报告
  const report = {
    config,
    results,
    overallStats,
    apiStats: {},
    timestamp: new Date().toISOString()
  };
  
  // 计算各API的详细统计
  for (const [apiPath, stats] of Object.entries(results.byApi)) {
    report.apiStats[apiPath] = {
      ...stats,
      ...calculateStats(stats.responseTimes)
    };
  }
  
  // 保存报告到文件
  fs.writeFileSync('stress-test-multi-api-report.json', JSON.stringify(report, null, 2), 'utf8');
  console.log('\n详细报告已保存到 stress-test-multi-api-report.json');
}

// 开始测试
console.log('=== 开始多API压力测试 ===');
console.log(`配置: ${config.concurrent}并发, 共${config.total}请求`);
console.log(`测试API: ${apiPaths.join(', ')}`);
console.log('\n测试进行中...');

runTest();
