import { createApp, h } from 'vue';
import Modal from '../components/Modal.vue';

// 弹窗服务类
class ModalService {
  constructor() {
    this.modalContainer = null;
    this.currentModal = null;
    this.modalApp = null;
  }

  // 初始化弹窗容器
  init() {
    // 如果容器已存在，直接返回
    if (this.modalContainer) {
      return;
    }

    // 创建容器元素
    this.modalContainer = document.createElement('div');
    this.modalContainer.id = 'modal-container';
    document.body.appendChild(this.modalContainer);
  }

  /**
   * 显示确认弹窗
   * @param {string} message - 弹窗消息
   * @param {Object} options - 弹窗选项
   * @returns {Promise<boolean>} - 返回Promise，resolve(true)表示确认，resolve(false)表示取消
   */
  confirm(message, options = {}) {
    return this.showModal({
      title: '确认',
      message,
      showCancelButton: true,
      showConfirmButton: true,
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      ...options
    });
  }

  /**
   * 显示提示弹窗
   * @param {string} message - 弹窗消息
   * @param {Object} options - 弹窗选项
   * @returns {Promise<void>} - 返回Promise，表示弹窗关闭
   */
  alert(message, options = {}) {
    return this.showModal({
      title: '提示',
      message,
      showCancelButton: false,
      showConfirmButton: true,
      confirmButtonText: '确定',
      ...options
    });
  }

  /**
   * 显示成功弹窗
   * @param {string} message - 弹窗消息
   * @param {Object} options - 弹窗选项
   * @returns {Promise<void>} - 返回Promise，表示弹窗关闭
   */
  success(message, options = {}) {
    return this.showModal({
      title: '成功',
      message,
      showCancelButton: false,
      showConfirmButton: true,
      confirmButtonText: '确定',
      ...options
    });
  }

  /**
   * 显示错误弹窗
   * @param {string} message - 弹窗消息
   * @param {Object} options - 弹窗选项
   * @returns {Promise<void>} - 返回Promise，表示弹窗关闭
   */
  error(message, options = {}) {
    return this.showModal({
      title: '错误',
      message,
      showCancelButton: false,
      showConfirmButton: true,
      confirmButtonText: '确定',
      ...options
    });
  }

  /**
   * 显示模态框
   * @param {Object} modalOptions - 模态框选项
   * @returns {Promise<boolean>} - 返回Promise，resolve(true)表示确认，resolve(false)表示取消或关闭
   */
  showModal(modalOptions) {
    return new Promise((resolve) => {
      // 初始化弹窗容器
      this.init();

      // 销毁之前的弹窗
      if (this.modalApp) {
        this.modalApp.unmount();
      }

      // 创建弹窗组件
      const { message, ...options } = modalOptions;
      const ModalComponent = {
        render() {
          return h(Modal, {
            show: true,
            ...options,
            onClose: () => {
              resolve(false);
              this.unmount();
            },
            onCancel: () => {
              resolve(false);
              this.unmount();
            },
            onConfirm: () => {
              resolve(true);
              this.unmount();
            }
          }, message);
        },
        methods: {
          unmount() {
            if (this.$.appContext.app) {
              this.$.appContext.app.unmount();
              this.$.appContext.app = null;
            }
          }
        }
      };

      // 挂载弹窗组件
      this.modalApp = createApp(ModalComponent);
      this.modalApp.mount(this.modalContainer);
    });
  }

  /**
   * 关闭当前弹窗
   */
  close() {
    if (this.modalApp) {
      this.modalApp.unmount();
      this.modalApp = null;
    }
  }

  /**
   * 销毁弹窗服务
   */
  destroy() {
    this.close();
    if (this.modalContainer && this.modalContainer.parentNode) {
      this.modalContainer.parentNode.removeChild(this.modalContainer);
      this.modalContainer = null;
    }
  }
}

// 导出单例实例
const modalService = new ModalService();

// 替换全局alert和confirm函数
if (typeof window !== 'undefined') {
  window.modalService = modalService;
  
  // 保存原始的alert和confirm函数
  window.originalAlert = window.alert;
  window.originalConfirm = window.confirm;
  
  // 替换为自定义的弹窗服务
  window.alert = (message, options) => modalService.alert(message, options);
  window.confirm = (message, options) => modalService.confirm(message, options);
}

export default modalService;