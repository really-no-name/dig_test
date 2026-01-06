// author: Bolun
// version 1
// Date: 2026.1.6
// 主程序入口



/**
 * 采购问卷系统 - 主程序入口
 * 负责页面加载、路由控制和事件绑定
 */

class ProcurementQuestionnaireApp {
    /**
     * 构造函数
     */
    constructor() {
        // 页面映射关系
        this.pages = {
            'home': { 
                file: 'pages/home.html', 
                title: '采购问卷系统' 
            },
            'open-bid': { 
                file: 'pages/open-bid.html', 
                title: '公开招标问卷' 
            },
            'invitation-bid': { 
                file: 'pages/invitation-bid.html', 
                title: '邀请招标问卷' 
            },
            'negotiation': { 
                file: 'pages/negotiation.html', 
                title: '竞争性谈判问卷' 
            },
            'single-source': { 
                file: 'pages/single-source.html', 
                title: '单一来源采购问卷' 
            }
        };

        // 采购方式与页面对应关系
        this.methodToPage = {
            '公开招标': 'open-bid',
            '邀请招标': 'invitation-bid',
            '竞争性谈判': 'negotiation',
            '单一来源采购': 'single-source'
        };

        // 当前状态
        this.currentPage = 'home';
        this.history = []; // 页面历史记录

        // 初始化组件
        this.questionnaireManager = null;
        this.initComponents();
        this.bindEvents();
        this.initApp();
    }

    /**
     * 初始化组件
     */
    initComponents() {
        // 初始化问卷管理器
        this.questionnaireManager = new QuestionnaireManager({
            autoSave: true,
            saveInterval: 30000
        });
        
        console.log('采购问卷系统组件初始化完成');
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 绑定全局事件
        document.addEventListener('DOMContentLoaded', () => this.onDOMContentLoaded());
        window.addEventListener('popstate', () => this.onPopState());
        
        // 绑定按钮事件（使用事件委托）
        document.addEventListener('click', (e) => {
            const target = e.target;
            
            // 暂存按钮
            if (target.id === 'tempSaveBtn' || target.closest('#tempSaveBtn')) {
                e.preventDefault();
                this.onTempSave();
            }
            
            // 完成按钮
            if (target.id === 'finalSaveBtn' || target.closest('#finalSaveBtn')) {
                e.preventDefault();
                this.onFinalSave();
            }
            
            // 返回按钮
            if (target.id === 'backBtn' || target.closest('#backBtn')) {
                e.preventDefault();
                this.onBack();
            }
        });
        
        // 绑定文件上传事件
        document.addEventListener('change', (e) => {
            if (e.target.id === 'fileInput') {
                this.onFileSelected(e);
            }
        });
    }

    /**
     * 初始化应用程序
     */
    async initApp() {
        console.log('采购问卷系统启动...');
        
        // 显示加载状态
        Utils.showLoading(true);
        
        try {
            // 加载首页
            await this.loadPage('home');
            
            // 检查是否有草稿数据
            const hasDraft = this.questionnaireManager.loadDraftFromLocalStorage();
            if (hasDraft) {
                // 恢复草稿状态
                this.currentPage = this.questionnaireManager.currentPage;
                this.questionnaireManager.currentMethod = this.questionnaireManager.currentMethod;
                
                // 如果当前不在首页，跳转到对应的页面
                if (this.currentPage !== 'home') {
                    await this.loadPage(this.currentPage);
                }
                
                // 恢复表单数据
                await this.restoreFormData();
                
                Utils.showToast('草稿数据已恢复', 'success');
            }
            
            // 更新页面标题
            this.updatePageTitle();
            
            // 更新按钮状态
            this.updateButtonStates();
            
        } catch (error) {
            console.error('应用程序初始化失败:', error);
            Utils.showToast('应用程序初始化失败', 'error');
        } finally {
            Utils.showLoading(false);
        }
    }

    /**
     * DOM加载完成事件
     */
    onDOMContentLoaded() {
        console.log('DOM加载完成');
        
        // 设置默认日期
        this.setDefaultDate();
        
        // 显示底部按钮
        document.getElementById('actionButtons').style.display = 'flex';
    }

    /**
     * 浏览器历史记录变化事件
     */
    onPopState() {
        const page = Utils.getUrlParam('page') || 'home';
        this.loadPage(page);
    }

    /**
     * 设置默认日期
     */
    setDefaultDate() {
        const today = Utils.formatDate(new Date());
        const dateInput = document.querySelector('input[name="fillDate"]');
        if (dateInput && !dateInput.value) {
            dateInput.value = today;
        }
    }

    /**
     * 加载页面
     * @param {string} pageId - 页面ID
     */
    async loadPage(pageId) {
        // 验证页面ID
        if (!this.pages[pageId]) {
            console.error(`页面 ${pageId} 不存在`);
            return;
        }
        
        // 如果正在加载，则返回
        if (this.isLoading) return;
        this.isLoading = true;
        
        // 保存当前页面数据（如果有表单的话）
        if (this.currentPage !== pageId) {
            await this.saveCurrentPageData();
        }
        
        // 显示加载状态
        Utils.showLoading(true);
        
        try {
            // 加载页面内容
            const pageConfig = this.pages[pageId];
            const response = await fetch(pageConfig.file);
            
            if (!response.ok) {
                throw new Error(`加载页面失败: ${response.status} ${response.statusText}`);
            }
            
            const html = await response.text();
            
            // 更新页面容器
            const container = document.getElementById('pageContainer');
            container.innerHTML = html;
            
            // 更新当前页面
            const previousPage = this.currentPage;
            this.currentPage = pageId;
            
            // 添加到历史记录
            if (previousPage !== pageId) {
                this.history.push(previousPage);
            }
            
            // 更新问卷管理器状态
            this.questionnaireManager.setCurrentPage(pageId);
            
            // 更新URL
            Utils.setUrlParam('page', pageId);
            
            // 更新页面标题
            this.updatePageTitle();
            
            // 更新按钮状态
            this.updateButtonStates();
            
            // 恢复页面数据
            await this.restoreFormData();
            
            // 绑定页面特定事件
            this.bindPageEvents();
            
            console.log(`页面加载成功: ${pageId}`);
            
        } catch (error) {
            console.error(`加载页面 ${pageId} 失败:`, error);
            Utils.showToast(`加载页面失败: ${error.message}`, 'error');
            
            // 回退到首页
            if (pageId !== 'home') {
                await this.loadPage('home');
            }
        } finally {
            this.isLoading = false;
            Utils.showLoading(false);
        }
    }

    /**
     * 保存当前页面数据
     */
    async saveCurrentPageData() {
        if (this.currentPage === 'home') {
            // 保存基本信息
            const form = document.getElementById('basicInfoForm');
            if (form) {
                const isValid = this.questionnaireManager.validateForm(form);
                if (isValid) {
                    const formData = this.questionnaireManager.collectFormData(form);
                    this.questionnaireManager.savePageData('basicInfo', formData);
                }
            }
        } else {
            // 保存问卷页面数据
            const form = document.querySelector('.page.active form');
            if (form) {
                const formData = this.questionnaireManager.collectFormData(form);
                this.questionnaireManager.savePageData(this.currentPage, formData);
            }
        }
    }

    /**
     * 恢复表单数据
     */
    async restoreFormData() {
        const pageData = this.questionnaireManager.getPageData(this.currentPage);
        
        if (Object.keys(pageData).length === 0) {
            return;
        }
        
        // 遍历页面数据，填充表单
        Object.keys(pageData).forEach(fieldName => {
            const value = pageData[fieldName];
            const element = document.querySelector(`[name="${fieldName}"]`);
            
            if (element) {
                this.setElementValue(element, value);
            }
        });
        
        console.log(`页面 ${this.currentPage} 数据已恢复`);
    }

    /**
     * 设置表单元素的值
     * @param {HTMLElement} element - 表单元素
     * @param {any} value - 值
     */
    setElementValue(element, value) {
        const type = element.type.toLowerCase();
        
        switch (type) {
            case 'checkbox':
                // 处理多选框
                const checkboxes = document.querySelectorAll(`input[name="${element.name}"]`);
                const values = value.split('、');
                checkboxes.forEach(cb => {
                    cb.checked = values.includes(cb.value);
                });
                break;
                
            case 'radio':
                // 处理单选框
                const radio = document.querySelector(`input[name="${element.name}"][value="${value}"]`);
                if (radio) {
                    radio.checked = true;
                }
                break;
                
            case 'select-one':
            case 'select-multiple':
                // 处理下拉选择
                element.value = value;
                break;
                
            default:
                // 处理文本输入
                element.value = value;
        }
    }

    /**
     * 绑定页面特定事件
     */
    bindPageEvents() {
        // 范围选择器实时显示
        const rangeInputs = document.querySelectorAll('input[type="range"]');
        rangeInputs.forEach(input => {
            const displayId = input.id + 'Value';
            const displayEl = document.getElementById(displayId);
            
            if (displayEl) {
                displayEl.textContent = input.value + '分';
                input.addEventListener('input', function() {
                    displayEl.textContent = this.value + '分';
                });
            }
        });
        
        // 表单输入时实时保存（防抖处理）
        const saveFormData = Utils.debounce(() => {
            this.saveCurrentPageData();
        }, 1000);
        
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            form.addEventListener('input', saveFormData);
            form.addEventListener('change', saveFormData);
        });
    }

    /**
     * 更新页面标题
     */
    updatePageTitle() {
        const pageConfig = this.pages[this.currentPage];
        if (pageConfig) {
            document.title = pageConfig.title + ' - 采购问卷系统';
        }
    }

    /**
     * 更新按钮状态
     */
    updateButtonStates() {
        const backBtn = document.getElementById('backBtn');
        const tempSaveBtn = document.getElementById('tempSaveBtn');
        const finalSaveBtn = document.getElementById('finalSaveBtn');
        
        if (backBtn) {
            // 首页不显示返回按钮
            backBtn.style.display = this.currentPage === 'home' ? 'none' : 'flex';
        }
        
        if (tempSaveBtn) {
            // 设置按钮文本
            tempSaveBtn.innerHTML = this.currentPage === 'home' 
                ? '<span class="me-2">➡️</span>继续填写' 
                : '<span class="me-2">💾</span>暂存数据';
        }
        
        if (finalSaveBtn) {
            // 设置按钮文本
            finalSaveBtn.innerHTML = this.currentPage === 'home' 
                ? '<span class="me-2">✅</span>完成并导出' 
                : '<span class="me-2">✅</span>完成问卷';
        }
    }

    /**
     * 暂存按钮点击事件
     */
    async onTempSave() {
        try {
            if (this.currentPage === 'home') {
                // 验证并保存基本信息，然后跳转到对应问卷页面
                const form = document.getElementById('basicInfoForm');
                if (!form) {
                    Utils.showToast('未找到基本信息表单', 'error');
                    return;
                }
                
                // 验证表单
                const isValid = this.questionnaireManager.validateForm(form);
                if (!isValid) {
                    Utils.showToast('请填写所有必填字段', 'error');
                    return;
                }
                
                // 收集表单数据
                const formData = this.questionnaireManager.collectFormData(form);
                
                // 保存数据
                this.questionnaireManager.savePageData('basicInfo', formData);
                
                // 获取采购方式
                const method = formData.procurementMethod;
                if (!method) {
                    Utils.showToast('请选择采购方式', 'error');
                    return;
                }
                
                // 设置当前采购方式
                this.questionnaireManager.setCurrentMethod(method);
                
                // 跳转到对应问卷页面
                const targetPage = this.methodToPage[method];
                if (targetPage) {
                    // 添加跳转提示
                    Utils.showToast(`正在跳转到${method}问卷...`, 'info', 1500);
                    
                    // 延迟跳转，让用户看到提示
                    setTimeout(async () => {
                        await this.loadPage(targetPage);
                    }, 500);
                    
                } else {
                    Utils.showToast('未知的采购方式', 'error');
                }
                
            } else {
                // 保存当前问卷页面数据
                await this.saveCurrentPageData();
                Utils.showToast('数据已暂存', 'success');
            }
            
        } catch (error) {
            console.error('暂存数据失败:', error);
            Utils.showToast('暂存数据失败: ' + error.message, 'error');
        }
    }

    /**
     * 完成按钮点击事件
     */
    async onFinalSave() {
        try {
            // 保存当前页面数据
            await this.saveCurrentPageData();
            
            // 验证必要数据
            if (this.currentPage === 'home') {
                // 首页需要验证基本信息
                const basicInfo = this.questionnaireManager.getPageData('basicInfo');
                if (!basicInfo.procurementMethod) {
                    Utils.showToast('请先填写基本信息并选择采购方式', 'error');
                    return;
                }
            }
            
            // 合并所有数据
            const allData = this.questionnaireManager.getAllData();
            
            // 生成导出数据
            const exportData = {};
            
            // 添加基本信息
            Object.assign(exportData, allData.basicInfo);
            
            // 添加当前问卷数据
            if (this.currentPage !== 'home') {
                Object.assign(exportData, allData[this.currentPage]);
            }
            
            // 添加元数据
            exportData['导出时间'] = new Date().toLocaleString();
            exportData['问卷完成状态'] = this.currentPage === 'home' ? '仅基本信息' : '完整问卷';
            exportData['数据版本'] = '1.0';
            
            // 导出Excel
            const fileName = `采购问卷_${exportData.projectName || '未命名项目'}`;
            const savedFileName = this.questionnaireManager.exportToExcel(exportData, fileName);
            
            Utils.showToast(`问卷数据已导出: ${savedFileName}`, 'success', 5000);
            
            // 重置数据（可选）
            // this.questionnaireManager.resetAllData();
            // await this.loadPage('home');
            
        } catch (error) {
            console.error('导出数据失败:', error);
            Utils.showToast('导出数据失败: ' + error.message, 'error');
        }
    }

    /**
     * 返回按钮点击事件
     */
    async onBack() {
        try {
            // 保存当前页面数据
            await this.saveCurrentPageData();
            
            // 从历史记录中获取上一页
            if (this.history.length > 0) {
                const previousPage = this.history.pop();
                await this.loadPage(previousPage);
            } else {
                // 如果没有历史记录，返回首页
                await this.loadPage('home');
            }
            
        } catch (error) {
            console.error('返回失败:', error);
            Utils.showToast('返回失败: ' + error.message, 'error');
        }
    }

    /**
     * 文件选择事件
     * @param {Event} e - 事件对象
     */
    async onFileSelected(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            Utils.showLoading(true);
            
            // 加载Excel文件
            const excelData = await this.questionnaireManager.loadExcelFile(file);
            
            // 填充基本信息表单
            if (excelData['项目名称']) {
                document.querySelector('input[name="projectName"]').value = excelData['项目名称'];
            }
            if (excelData['采购方式']) {
                document.querySelector('select[name="procurementMethod"]').value = excelData['采购方式'];
            }
            if (excelData['填写人员']) {
                document.querySelector('input[name="filler"]').value = excelData['填写人员'];
            }
            if (excelData['填写日期']) {
                document.querySelector('input[name="fillDate"]').value = excelData['填写日期'];
            }
            
            // 保存到问卷管理器
            const basicInfo = {
                projectName: excelData['项目名称'] || '',
                procurementMethod: excelData['采购方式'] || '',
                filler: excelData['填写人员'] || '',
                fillDate: excelData['填写日期'] || ''
            };
            
            this.questionnaireManager.savePageData('basicInfo', basicInfo);
            
            Utils.showToast('Excel文件加载成功', 'success');
            
        } catch (error) {
            console.error('加载Excel文件失败:', error);
            Utils.showToast('加载Excel文件失败: ' + error.message, 'error');
        } finally {
            Utils.showLoading(false);
        }
    }

    /**
     * 获取应用程序状态信息
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            currentPage: this.currentPage,
            history: [...this.history],
            hasUnsavedChanges: this.questionnaireManager.hasUnsavedChanges(),
            dataSummary: Object.keys(this.questionnaireManager.data)
                .reduce((summary, key) => {
                    summary[key] = Object.keys(this.questionnaireManager.data[key]).length;
                    return summary;
                }, {})
        };
    }
}

// 应用程序全局实例
let appInstance = null;

// 当DOM加载完成后启动应用程序
document.addEventListener('DOMContentLoaded', () => {
    appInstance = new ProcurementQuestionnaireApp();
    
    // 将应用程序实例暴露给全局作用域（用于调试）
    window.app = appInstance;
    
    console.log('采购问卷系统启动完成！');
});

// 导出应用程序类（如果使用模块系统）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ProcurementQuestionnaireApp;
}