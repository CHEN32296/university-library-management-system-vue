const axios = require('axios');

async function testResetPassword() {
  try {
    // 1. 登录获取JWT令牌
    console.log('1. 正在登录...');
    const loginResponse = await axios.post('http://localhost:3001/api/users/login', {
      username: 'chenchen',
      password: 'chenchen'
    });
    
    const token = loginResponse.data.token;
    console.log('登录成功，获取到令牌:', token);
    
    // 2. 测试重置密码API
    console.log('\n2. 正在测试重置密码API...');
    const resetResponse = await axios.put(
      'http://localhost:3001/api/admin/users/ea6c6a1e-d3fa-466e-a003-0f724835bee5/reset-password',
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
    
    console.log('重置密码成功:', resetResponse.data);
    
    // 3. 验证密码是否重置成功
    console.log('\n3. 正在验证密码是否重置成功...');
    const testLoginResponse = await axios.post('http://localhost:3001/api/users/login', {
      username: '2106430121',
      password: '123456'
    });
    
    if (testLoginResponse.status === 200) {
      console.log('✅ 密码重置成功，用户可以使用新密码登录');
    } else {
      console.error('❌ 密码重置失败，用户无法使用新密码登录');
    }
    
  } catch (error) {
    console.error('测试重置密码API失败:', error.response?.data || error.message);
  }
}

testResetPassword();
