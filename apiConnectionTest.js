const http = require('http');

// API健康检查测试
function testApiConnection() {
  console.log('=== API连接测试 ===');
  console.log('正在测试大学图书馆管理系统API连接...\n');
  
  // 健康检查API端点
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/health',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  const req = http.request(options, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log(`📡 API响应状态: ${res.statusCode}`);
      
      if (res.statusCode === 200) {
        console.log('✅ API连接测试成功！');
        
        try {
          const result = JSON.parse(data);
          console.log('\n📊 API健康检查结果:');
          console.log(`   状态: ${result.status}`);
          console.log(`   消息: ${result.message}`);
          
          if (result.data) {
            console.log('\n🗄️  数据库状态:');
            console.log(`   状态: ${result.data.database.status}`);
            console.log(`   方言: ${result.data.database.dialect}`);
            
            if (result.data.database.status === 'connected') {
              console.log('   ✅ 数据库连接正常');
            } else {
              console.log('   ❌ 数据库连接失败:', result.data.database.error);
            }
            
            console.log('\n🔄 Redis状态:');
            console.log(`   状态: ${result.data.redis.status}`);
            if (result.data.redis.status === 'connected') {
              console.log('   ✅ Redis连接正常');
            } else {
              console.log('   ⚠️ Redis连接状态:', result.data.redis.error || '未连接');
            }
            
            console.log('\n🖥️  系统信息:');
            console.log(`   Node版本: ${result.data.system.nodeVersion}`);
            console.log(`   平台: ${result.data.system.platform}`);
            console.log(`   环境: ${result.data.environment}`);
          }
          
          process.exit(0);
        } catch (parseError) {
          console.error('❌ 解析API响应失败:', parseError.message);
          process.exit(1);
        }
      } else {
        console.error('❌ API连接测试失败，状态码:', res.statusCode);
        console.error('响应内容:', data);
        process.exit(1);
      }
    });
  });
  
  req.on('error', (error) => {
    console.error('❌ API连接测试失败:');
    console.error(`   错误类型: ${error.code}`);
    console.error(`   错误信息: ${error.message}`);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 可能的解决方案:');
      console.log('   1. 确保后端服务器已启动');
      console.log('   2. 检查后端服务器是否运行在3001端口');
      console.log('   3. 检查防火墙设置，确保端口3001开放');
      console.log('   4. 尝试重新启动后端服务器');
    }
    
    process.exit(1);
  });
  
  req.end();
}

// 执行API连接测试
testApiConnection();