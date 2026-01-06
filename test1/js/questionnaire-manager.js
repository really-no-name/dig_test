// author: Bolun
// version 1
// Date: 2026.1.6
// 问卷管理器



/**
 * 采购问卷系统 - 问卷管理器
 * 负责问卷数据的收集、保存、加载和导出
 */

class QuestionnaireManager {
    /**
     * 构造函数
     * @param {Object} config - 配置选项
     */
    constructor(config = {}) {
        // 默认配置
        this.config = {
            autoSave: true,
            saveInterval: 30000, // 30秒自动保存
            maxFileSize: 5 * 1024 * 1024, // 5MB
            ...config
        };

        // 问卷数据
        this.data = {
            basicInfo: {},     // 基本信息
            openBid: {},       // 公开招标问卷数据
            invitationBid: {}, // 邀请招标问卷数据
            negotiation: {},   // 竞争性谈判问卷数据
            singleSource: {}   // 单一来源采购问卷数据
        };

        // 当前状态
        this.currentPage = 'home';
        this.currentMethod = '';
        this.isLoading = false;

        // 初始化
        this.init();
    }

    /**
     * 初始化问卷管理器
     */
    init() {
        console.log('问卷管理器初始化...');
        
        // 尝试从本地存储加载草稿
        this.loadDraftFromLocalStorage();
        
        // 设置自动保存
        if (this.config.autoSave) {
            this.setupAutoSave();
        }
    }

    /**
     * 设置自动保存
     */
    setupAutoSave() {
        setInterval(() => {
            if (this.hasUnsavedChanges()) {
                this.saveDraftToLocalStorage();
                console.log('自动保存草稿');
            }
        }, this.config.saveInterval);
    }

    /**
     * 检查是否有未保存的更改
     * @returns {boolean}
     */
    hasUnsavedChanges() {
        // 检查每个页面是否有数据
        return Object.values(this.data).some(pageData => 
            Object.keys(pageData).length > 0
        );
    }

    /**
     * 保存草稿到本地存储
     */
    saveDraftToLocalStorage() {
        try {
            const saveData = {
                data: this.data,
                currentPage: this.currentPage,
                currentMethod: this.currentMethod,
                timestamp: new Date().toISOString()
            };
            
            localStorage.setItem('procurement_questionnaire_draft', JSON.stringify(saveData));
            Utils.showToast('草稿已自动保存', 'success', 2000);
        } catch (error) {
            console.error('保存草稿失败:', error);
            Utils.showToast('保存草稿失败', 'error');
        }
    }

    /**
     * 从本地存储加载草稿
     */
    loadDraftFromLocalStorage() {
        try {
            const draft = localStorage.getItem('procurement_questionnaire_draft');
            if (draft) {
                const parsed = JSON.parse(draft);
                
                // 检查数据是否过期（7天）
                const draftDate = new Date(parsed.timestamp);
                const now = new Date();
                const daysDiff = (now - draftDate) / (1000 * 60 * 60 * 24);
                
                if (daysDiff < 7) {
                    this.data = parsed.data || this.data;
                    this.currentPage = parsed.currentPage || 'home';
                    this.currentMethod = parsed.currentMethod || '';
                    console.log('草稿数据已加载');
                    return true;
                } else {
                    console.log('草稿数据已过期，自动清除');
                    localStorage.removeItem('procurement_questionnaire_draft');
                }
            }
        } catch (error) {
            console.error('加载草稿失败:', error);
        }
        return false;
    }

    /**
     * 清除本地存储的草稿
     */
    clearDraftFromLocalStorage() {
        localStorage.removeItem('procurement_questionnaire_draft');
        Utils.showToast('草稿已清除', 'info');
    }

    /**
     * 保存当前页面数据
     * @param {string} pageId - 页面ID
     * @param {Object} pageData - 页面数据
     */
    savePageData(pageId, pageData) {
        if (!pageId || !pageData) return;
        
        this.data[pageId] = { ...this.data[pageId], ...pageData };
        
        // 如果启用了自动保存，则保存到本地存储
        if (this.config.autoSave) {
            this.saveDraftToLocalStorage();
        }
        
        console.log(`页面 ${pageId} 数据已保存:`, pageData);
    }

    /**
     * 获取指定页面的数据
     * @param {string} pageId - 页面ID
     * @returns {Object} 页面数据
     */
    getPageData(pageId) {
        return this.data[pageId] || {};
    }

    /**
     * 获取所有问卷数据
     * @returns {Object} 所有问卷数据
     */
    getAllData() {
        return Utils.deepClone(this.data);
    }

    /**
     * 设置当前页面
     * @param {string} pageId - 页面ID
     */
    setCurrentPage(pageId) {
        this.currentPage = pageId;
    }

    /**
     * 设置当前采购方式
     * @param {string} method - 采购方式
     */
    setCurrentMethod(method) {
        this.currentMethod = method;
    }

    /**
     * 收集表单数据
     * @param {HTMLElement} formElement - 表单元素
     * @returns {Object} 表单数据
     */
    collectFormData(formElement) {
        if (!formElement) return {};
        
        const data = {};
        
        // 获取所有表单元素
        const formElements = formElement.querySelectorAll('input, select, textarea');
        
        formElements.forEach(element => {
            if (element.name && !element.disabled) {
                const value = this.getElementValue(element);
                if (value !== null && value !== undefined && value !== '') {
                    data[element.name] = value;
                }
            }
        });
        
        return data;
    }

    /**
     * 获取表单元素的值
     * @param {HTMLElement} element - 表单元素
     * @returns {any} 元素值
     */
    getElementValue(element) {
        const type = element.type.toLowerCase();
        
        switch (type) {
            case 'checkbox':
                // 处理多选框组
                const checkboxes = document.querySelectorAll(`input[name="${element.name}"]`);
                const checkedValues = Array.from(checkboxes)
                    .filter(cb => cb.checked)
                    .map(cb => cb.value);
                return checkedValues.length > 0 ? checkedValues.join('、') : '';
                
            case 'radio':
                // 处理单选框组
                const selectedRadio = document.querySelector(`input[name="${element.name}"]:checked`);
                return selectedRadio ? selectedRadio.value : '';
                
            case 'file':
                // 文件输入暂不处理
                return '';
                
            default:
                return element.value.trim();
        }
    }

    /**
     * 验证表单必填项
     * @param {HTMLElement} formElement - 表单元素
     * @returns {boolean} 验证是否通过
     */
    validateForm(formElement) {
        if (!formElement) return false;
        
        let isValid = true;
        const requiredElements = formElement.querySelectorAll('[required]');
        
        // 先清除所有现有的错误状态
        requiredElements.forEach(element => {
            element.classList.remove('is-invalid');
            const feedback = element.nextElementSibling;
            if (feedback && feedback.classList.contains('invalid-feedback')) {
                feedback.remove();
            }
        });
        
        // 检查每个必填项
        requiredElements.forEach(element => {
            const value = this.getElementValue(element);
            if (!value || value === '') {
                element.classList.add('is-invalid');
                isValid = false;
                
                // 添加错误提示
                const feedback = document.createElement('div');
                feedback.className = 'invalid-feedback d-block';
                
                // 根据字段类型显示不同的错误信息
                let fieldName = element.previousElementSibling 
                    ? element.previousElementSibling.textContent 
                    : '此字段';
                
                // 清理字段名（去掉星号）
                fieldName = fieldName.replace('*', '').trim();
                
                feedback.textContent = `请填写${fieldName}`;
                
                // 找到合适的插入位置
                const parent = element.parentNode;
                if (parent.querySelector('.form-text')) {
                    parent.insertBefore(feedback, parent.querySelector('.form-text'));
                } else {
                    parent.appendChild(feedback);
                }
            }
        });
        
        return isValid;
    }

    /**
     * 导出数据到Excel
     * @param {Object} data - 要导出的数据
     * @param {string} fileName - 文件名
     */
    exportToExcel(data, fileName = '采购问卷数据') {
        try {
            // 创建工作簿
            const wb = XLSX.utils.book_new();
            
            // 创建转置的工作表数据
            const transposedData = [
                ['字段名称', '数据值', '字段说明'], // 表头
            ];
            
            // 添加数据行
            Object.keys(data).forEach(key => {
                const value = data[key];
                const description = this.getFieldDescription(key);
                transposedData.push([key, value, description]);
            });
            
            // 创建工作表
            const ws = XLSX.utils.aoa_to_sheet(transposedData);
            
            // 设置列宽
            ws['!cols'] = [
                { wch: 25 }, // 字段名称列
                { wch: 40 }, // 数据值列
                { wch: 30 }, // 字段说明列
            ];
            
            // 设置表头样式
            const headerRange = XLSX.utils.decode_range(ws['!ref']);
            for (let C = headerRange.s.c; C <= headerRange.e.c; ++C) {
                const headerCell = XLSX.utils.encode_cell({ r: 0, c: C });
                if (ws[headerCell]) {
                    ws[headerCell].s = {
                        font: { bold: true, color: { rgb: "FFFFFF" } },
                        fill: { fgColor: { rgb: "4F81BD" } },
                        alignment: { horizontal: "center" }
                    };
                }
            }
            
            // 添加工作表到工作簿
            XLSX.utils.book_append_sheet(wb, ws, '问卷数据');
            
            // 生成文件名
            const timestamp = new Date().toISOString().split('T')[0];
            const finalFileName = `${fileName}_${timestamp}.xlsx`;
            
            // 导出Excel文件
            XLSX.writeFile(wb, finalFileName);
            
            // 清除草稿
            this.clearDraftFromLocalStorage();
            
            return finalFileName;
        } catch (error) {
            console.error('导出Excel失败:', error);
            throw new Error('导出Excel文件失败：' + error.message);
        }
    }

    /**
     * 获取字段描述
     * @param {string} fieldName - 字段名
     * @returns {string} 字段描述
     */
    getFieldDescription(fieldName) {
        const descriptions = {
            'projectName': '项目名称',
            'procurementMethod': '采购方式',
            'filler': '填写人员',
            'fillDate': '填写日期',
            'docComplete': '招标文件完整性',
            'docQualityScore': '招标文件质量评分',
            'docContents': '招标文件包含内容',
            'techAbility': '技术能力评估',
            'financialStatus': '财务状况评估',
            'projectExp': '项目经验评估',
            'coopHistoryScore': '合作历史评分',
            'techStrengthScore': '技术实力评分',
            'invitationRange': '邀请范围合理性',
            'negotiationPoints': '谈判要点',
            'negotiationStrategies': '谈判策略',
            'singleSourceReason': '单一来源理由',
            'marketPrice': '市场参考价格',
            'negotiatedPrice': '谈判价格',
            'priceRationale': '价格合理性说明'
        };
        
        return descriptions[fieldName] || '';
    }

    /**
     * 加载Excel文件
     * @param {File} file - Excel文件
     * @returns {Promise<Object>} 解析后的数据
     */
    async loadExcelFile(file) {
        return new Promise((resolve, reject) => {
            try {
                // 检查文件大小
                if (file.size > this.config.maxFileSize) {
                    reject(new Error(`文件大小不能超过 ${this.config.maxFileSize / 1024 / 1024}MB`));
                    return;
                }
                
                // 检查文件类型
                const validTypes = [
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'application/vnd.ms-excel'
                ];
                if (!validTypes.includes(file.type)) {
                    reject(new Error('请选择有效的Excel文件 (.xlsx 或 .xls)'));
                    return;
                }
                
                const reader = new FileReader();
                
                reader.onload = (e) => {
                    try {
                        const data = new Uint8Array(e.target.result);
                        const workbook = XLSX.read(data, { type: 'array' });
                        
                        // 获取第一个工作表
                        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
                        
                        // 转换为对象格式
                        const result = {};
                        jsonData.forEach(row => {
                            if (row && row[0]) {
                                result[row[0]] = row[1];
                            }
                        });
                        
                        resolve(result);
                    } catch (parseError) {
                        reject(new Error('解析Excel文件失败：' + parseError.message));
                    }
                };
                
                reader.onerror = () => {
                    reject(new Error('读取文件失败'));
                };
                
                reader.readAsArrayBuffer(file);
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * 重置所有数据
     */
    resetAllData() {
        this.data = {
            basicInfo: {},
            openBid: {},
            invitationBid: {},
            negotiation: {},
            singleSource: {}
        };
        
        this.currentPage = 'home';
        this.currentMethod = '';
        
        this.clearDraftFromLocalStorage();
        
        console.log('所有数据已重置');
    }
}

// 导出QuestionnaireManager类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = QuestionnaireManager;
}