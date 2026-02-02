import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'
import './utils/modalService' // 引入模态框服务，替换全局alert和confirm

const app = createApp(App)

// 重写控制台方法，过滤掉特殊格式的日志
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;
const originalConsoleDebug = console.debug;
const originalConsoleInfo = console.info;

// 正则表达式匹配十六进制内存地址格式
const hexMemoryPattern = /(0x[a-f0-9]+(\s+0x[a-f0-9]+)*)|\[0x[a-f0-9]+(\s+0x[a-f0-9]+)*\]|\[0x[a-f0-9]+\s+0x[a-f0-9]+\]/i;

// 检查参数是否包含十六进制内存地址
function containsHexMemory(args) {
  // 将所有参数转换为字符串并拼接，然后检查是否匹配模式
  const combinedArgs = args.map(arg => {
    if (typeof arg === 'string') {
      return arg;
    } else if (arg && typeof arg === 'object') {
      return JSON.stringify(arg);
    }
    return String(arg);
  }).join(' ');
  
  return hexMemoryPattern.test(combinedArgs);
}

// 重写所有console方法
const consoleMethods = ['log', 'error', 'warn', 'debug', 'info'];
consoleMethods.forEach(method => {
  const originalMethod = console[method];
  console[method] = (...args) => {
    // 检查是否包含十六进制内存地址格式
    if (containsHexMemory(args)) {
      return; // 过滤掉此类日志
    }
    originalMethod.apply(console, args);
  };
});

// 全局错误处理
app.config.errorHandler = (err, instance, info) => {
  // 检查错误是否包含十六进制内存地址
  if (containsHexMemory([err, info])) {
    return; // 过滤掉此类错误
  }
  
  console.error('全局错误捕获:', {
    error: err,
    component: instance?.$options.name,
    info: info
  })
  
  // 发出全局错误事件，供ErrorLog组件使用
  window.dispatchEvent(new CustomEvent('globalError', {
    detail: {
      error: err,
      component: instance?.$options.name,
      info: info
    }
  }))
  
  // 可以在这里添加错误上报逻辑
}

// 全局未捕获的 promise 错误处理
window.addEventListener('unhandledrejection', (event) => {
  // 检查错误是否包含十六进制内存地址
  if (containsHexMemory([event.reason, event.promise])) {
    return; // 过滤掉此类错误
  }
  
  console.error('未处理的 Promise 错误:', {
    reason: event.reason,
    promise: event.promise
  })
  
  // 发出全局Promise错误事件
  window.dispatchEvent(new CustomEvent('globalError', {
    detail: {
      error: event.reason,
      type: 'unhandledrejection',
      promise: event.promise
    }
  }))
  
  // 可以在这里添加错误上报逻辑
})

app.use(router)
app.mount('#app')