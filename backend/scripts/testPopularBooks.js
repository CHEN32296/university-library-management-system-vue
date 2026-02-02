const { sequelize } = require('../config/database');
const { Book } = require('../models');

async function testPopularBooks() {
  try {
    console.log('=== 测试热门图书API ===');
    
    // 直接从数据库查询热门图书
    console.log('1. 直接从数据库查询热门图书:');
    const books = await Book.findAll({
      limit: 4,
      include: [{ 
        model: require('../models').BookCategory, 
        as: 'category',
        required: false,
        attributes: ['id', 'name']
      }],
      attributes: ['id', 'title', 'author', 'publisher', 'publishYear', 'coverImage', 'availableCopies'],
      order: [['createdAt', 'DESC']]
    });
    
    books.forEach(book => {
      console.log(`- ${book.title} by ${book.author} (Publisher: ${book.publisher}, Year: ${book.publishYear})`);
    });
    
    // 测试API端点
    console.log('\n2. 测试热门图书API:');
    const https = require('https');
    const http = require('http');
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/books/popular',
      method: 'GET'
    };
    
    const req = http.request(options, res => {
      let data = '';
      
      res.on('data', chunk => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const popularBooks = JSON.parse(data);
          console.log('API返回:');
          console.log(JSON.stringify(popularBooks, null, 2));
          
          // 检查每本书是否有出版社和年份信息
          if (popularBooks.data && Array.isArray(popularBooks.data)) {
            console.log('\n3. 检查每本书的出版社和年份信息:');
            popularBooks.data.forEach(book => {
              console.log(`- ${book.title}:`);
              console.log(`  Publisher: ${book.publisher || '缺失'}`);
              console.log(`  Year: ${book.publishYear || '缺失'}`);
            });
          }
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

testPopularBooks();