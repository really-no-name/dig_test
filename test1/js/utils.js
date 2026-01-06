// author: Bolun
// version 1
// Date: 2026.1.6
// 工具函数

/**
 * 采购问卷系统 - 工具函数模块
 * 提供通用的工具函数，包括数据格式化、验证、DOM操作等
 */

class Utils {
    /**
     * HTML转义函数，防止XSS攻击
     * @param {string} text - 需要转义的文本
     * @returns {string} 转义后的安全文本
     */
    static escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 格式化日期为YYYY-MM-DD格式
     * @param {Date} date - 日期对象
     * @returns {string} 格式化后的日期字符串
     */
    static formatDate(date) {
        if (!date) date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * 生成唯一标识符
     * @returns {string} 唯一标识符
     */
    static generateUniqueId() {
        return 'ID_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 验证邮箱格式
     * @param {string} email - 邮箱地址
     * @returns {boolean} 是否有效
     */
    static isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    /**
     * 验证手机号格式
     * @param {string} phone - 手机号码
     * @returns {boolean} 是否有效
     */
    static isValidPhone(phone) {
        const re = /^1[3-9]\d{9}$/;
        return re.test(phone);
    }

    /**
     * 显示加载指示器
     * @param {boolean} show - 是否显示
     */
    static showLoading(show = true) {
        const loadingEl = document.getElementById('loadingIndicator');
        if (loadingEl) {
            loadingEl.style.display = show ? 'block' : 'none';
        }
    }

    /**
     * 显示提示消息
     * @param {string} message - 消息内容
     * @param {string} type - 消息类型：success, error, warning, info
     * @param {number} duration - 显示时长（毫秒）
     */
    static showToast(message, type = 'info', duration = 3000) {
        // 创建toast元素
        const toastId = 'toast_' + Date.now();
        const toastHtml = `
            <div id="${toastId}" class="position-fixed top-0 end-0 p-3" style="z-index: 1100">
                <div class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                    <div class="d-flex">
                        <div class="toast-body">
                            ${this.escapeHtml(message)}
                        </div>
                        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                    </div>
                </div>
            </div>
        `;
        
        // 添加到页面
        document.body.insertAdjacentHTML('beforeend', toastHtml);
        
        // 显示toast
        const toastEl = document.getElementById(toastId).querySelector('.toast');
        const toast = new bootstrap.Toast(toastEl, {
            autohide: true,
            delay: duration
        });
        toast.show();
        
        // 移除toast元素
        toastEl.addEventListener('hidden.bs.toast', function () {
            document.getElementById(toastId).remove();
        });
    }

    /**
     * 深拷贝对象
     * @param {Object} obj - 要拷贝的对象
     * @returns {Object} 拷贝后的对象
     */
    static deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    /**
     * 防抖函数
     * @param {Function} func - 要执行的函数
     * @param {number} wait - 等待时间（毫秒）
     * @returns {Function} 防抖处理后的函数
     */
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * 节流函数
     * @param {Function} func - 要执行的函数
     * @param {number} limit - 限制时间（毫秒）
     * @returns {Function} 节流处理后的函数
     */
    static throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    /**
     * 获取URL参数
     * @param {string} name - 参数名
     * @returns {string|null} 参数值
     */
    static getUrlParam(name) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(name);
    }

    /**
     * 设置URL参数
     * @param {string} name - 参数名
     * @param {string} value - 参数值
     */
    static setUrlParam(name, value) {
        const url = new URL(window.location);
        url.searchParams.set(name, value);
        window.history.replaceState({}, '', url);
    }
}

// 导出Utils类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
}