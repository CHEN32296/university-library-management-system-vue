const http = require('http');

function verifyAPI() {
  console.log('=== 验证API数据同步 ===');
  
  // 验证图书列表API
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/books',
    method: 'GET'
  };
  
  const req = http.request(options, res => {
    console.log(`状态码: ${res.statusCode}`);
    
    let data = '';
    
    res.on('data', chunk => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const response = JSON.parse(data);
        console.log('API返回数据结构:', typeof response);
        console.log('API返回数据 keys:', Object.keys(response));
        
        // 检查返回数据结构，图书列表在data.items字段下
        let books;
        if (response.data && response.data.items && Array.isArray(response.data.items)) {
          books = response.data.items;
        } else {
          console.error('❌ API返回数据结构不符合预期');
          console.error('完整响应结构:', JSON.stringify(response, null, 2));
          return;
        }
        
        console.log(`图书列表API返回 ${books.length} 种图书`);
        
        if (books.length === 8) {
          console.log('✅ API数据已同步，返回了8种图书');
        } else {
          console.log(`⚠️ API数据与预期不一致，预期8种图书，但API返回了${books.length}种`);
        }
        
        // 检查每本图书的副本数量
        console.log('\n检查每本图书的副本数量:');
        let allCorrect = true;
        books.forEach(book => {
          const isCorrect = book.totalCopies === 5 && book.availableCopies === 5;
          if (isCorrect) {
            console.log(`   ✅ ${book.title}: 总馆藏 ${book.totalCopies} 本, 可借 ${book.availableCopies} 本`);
          } else {
            console.log(`   ❌ ${book.title}: 总馆藏 ${book.totalCopies} 本, 可借 ${book.availableCopies} 本 (应为5本)`);
            allCorrect = false;
          }
        });
        
        if (allCorrect) {
          console.log('\n✅ 所有图书的副本数量都正确设置为5本');
        } else {
          console.log('\n❌ 部分图书的副本数量不正确');
        }
        
      } catch (error) {
        console.error('❌ 解析API响应失败:', error.message);
        console.error('原始响应数据:', data.substring(0, 500) + '...'); // 只显示前500个字符
      }
      
      console.log('\n=== API验证完成 ===');
    });
  });
  
  req.on('error', error => {
    console.error('❌ 请求API失败:', error.message);
    console.error('错误码:', error.code);
  });
  
  req.end();
}

verifyAPI();