const { sequelize } = require('../config/database');
const { Book } = require('../models');

async function testStats() {
  try {
    console.log('=== 测试图书统计数据 ===');
    
    // 计算图书种类数
    const bookTypes = await Book.count();
    console.log(`图书种类数: ${bookTypes}`);
    
    // 计算总副本数
    const totalCopies = await Book.sum('totalCopies');
    console.log(`总副本数: ${totalCopies}`);
    
    // 计算可借副本数
    const availableCopies = await Book.sum('availableCopies');
    console.log(`可借副本数: ${availableCopies}`);
    
    // 测试完整的统计API
    console.log('\n=== 测试完整统计API ===');
    const https = require('https');
    const http = require('http');
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/books/statistics',
      method: 'GET'
    };
    
    const req = http.request(options, res => {
      let data = '';
      
      res.on('data', chunk => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const stats = JSON.parse(data);
          console.log('API返回的统计数据:');
          console.log(JSON.stringify(stats, null, 2));
        } catch (error) {
          console.error('解析API响应失败:', error.message);
          console.error('原始响应:', data);
        }
      });
    });
    
    req.on('error', error => {
      console.error('请求API失败:', error.message);
    });
    
    req.end();
    
  } catch (error) {
    console.error('测试出错:', error.message);
    console.error('错误堆栈:', error.stack);
  }
}

testStats();