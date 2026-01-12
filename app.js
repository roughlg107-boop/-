// 數據存儲管理
class DataManager {
    constructor() {
        this.storageKey = 'marketing_accounting_data';
        this.loadData();
    }

    loadData() {
        const data = localStorage.getItem(this.storageKey);
        if (data) {
            try {
                this.data = JSON.parse(data);
            } catch (e) {
                this.data = this.getDefaultData();
            }
        } else {
            this.data = this.getDefaultData();
        }
    }

    getDefaultData() {
        return {
            clients: [],
            costs: [],
            editHistory: []
        };
    }

    saveData() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        // 觸發數據同步事件（可用於未來擴展）
        window.dispatchEvent(new CustomEvent('dataUpdated'));
    }

    // 客戶管理
    addClient(clientData) {
        const client = {
            id: Date.now().toString(),
            ...clientData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            createdBy: clientData.createdBy || '系統',
            editHistory: []
        };
        this.data.clients.push(client);
        this.addEditHistory('client', client.id, 'create', client.createdBy, client);
        this.saveData();
        return client;
    }

    updateClient(id, clientData, updatedBy) {
        const index = this.data.clients.findIndex(c => c.id === id);
        if (index !== -1) {
            const oldData = { ...this.data.clients[index] };
            this.data.clients[index] = {
                ...this.data.clients[index],
                ...clientData,
                updatedAt: new Date().toISOString()
            };
            this.addEditHistory('client', id, 'update', updatedBy, this.data.clients[index], oldData);
            this.saveData();
            return this.data.clients[index];
        }
        return null;
    }

    deleteClient(id, deletedBy) {
        const index = this.data.clients.findIndex(c => c.id === id);
        if (index !== -1) {
            const client = this.data.clients[index];
            this.addEditHistory('client', id, 'delete', deletedBy, null, client);
            this.data.clients.splice(index, 1);
            this.saveData();
            return true;
        }
        return false;
    }

    getClients() {
        return this.data.clients;
    }

    // 成本管理
    addCost(costData) {
        const cost = {
            id: Date.now().toString(),
            ...costData,
            createdAt: new Date().toISOString(),
            createdBy: costData.createdBy || '系統'
        };
        this.data.costs.push(cost);
        this.addEditHistory('cost', cost.id, 'create', cost.createdBy, cost);
        this.saveData();
        return cost;
    }

    updateCost(id, costData, updatedBy) {
        const index = this.data.costs.findIndex(c => c.id === id);
        if (index !== -1) {
            const oldData = { ...this.data.costs[index] };
            this.data.costs[index] = {
                ...this.data.costs[index],
                ...costData,
                updatedAt: new Date().toISOString()
            };
            this.addEditHistory('cost', id, 'update', updatedBy, this.data.costs[index], oldData);
            this.saveData();
            return this.data.costs[index];
        }
        return null;
    }

    deleteCost(id, deletedBy) {
        const index = this.data.costs.findIndex(c => c.id === id);
        if (index !== -1) {
            const cost = this.data.costs[index];
            this.addEditHistory('cost', id, 'delete', deletedBy, null, cost);
            this.data.costs.splice(index, 1);
            this.saveData();
            return true;
        }
        return false;
    }

    getCosts() {
        return this.data.costs;
    }

    // 編輯歷史記錄
    addEditHistory(type, itemId, action, user, newData, oldData = null) {
        const history = {
            id: Date.now().toString(),
            type,
            itemId,
            action,
            user,
            timestamp: new Date().toISOString(),
            newData,
            oldData
        };
        this.data.editHistory.push(history);
    }

    getEditHistory(itemId) {
        return this.data.editHistory.filter(h => h.itemId === itemId);
    }

    // 數據導出（用於備份和多人同步）
    exportData() {
        return JSON.stringify(this.data, null, 2);
    }

    // 數據導入（用於多人同步）
    importData(jsonString) {
        try {
            const imported = JSON.parse(jsonString);
            this.data = imported;
            this.saveData();
            return true;
        } catch (e) {
            console.error('導入數據失敗:', e);
            return false;
        }
    }
}

// 應用主類
class AccountingApp {
    constructor() {
        this.dataManager = new DataManager();
        this.currentEditingClient = null;
        this.currentEditingCost = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderDashboard();
        this.renderClients();
        this.renderCosts();
        this.setupFormCalculations();
    }

    setupEventListeners() {
        // 導航
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = e.target.dataset.page;
                this.switchPage(page);
            });
        });

        // 客戶管理
        document.getElementById('new-client-btn').addEventListener('click', () => {
            this.openClientModal();
        });

        document.getElementById('client-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveClient();
        });

        document.getElementById('cancel-client-btn').addEventListener('click', () => {
            this.closeClientModal();
        });

        // 成本管理
        document.getElementById('new-cost-btn').addEventListener('click', () => {
            this.openCostModal();
        });

        document.getElementById('cost-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCost();
        });

        document.getElementById('cancel-cost-btn').addEventListener('click', () => {
            this.closeCostModal();
        });

        // 搜尋和篩選
        document.getElementById('client-search').addEventListener('input', () => {
            this.renderClients();
        });

        document.getElementById('project-type-filter').addEventListener('change', () => {
            this.renderClients();
        });

        // 模態框關閉
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.classList.remove('active');
                }
            });
        });

        // 點擊模態框外部關閉
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });

        // 報表生成
        document.getElementById('generate-report-btn').addEventListener('click', () => {
            this.generateReport();
        });

        // 數據匯出/匯入
        document.getElementById('export-data-btn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('import-data-btn').addEventListener('click', () => {
            this.showImportArea();
        });

        document.getElementById('confirm-import-btn').addEventListener('click', () => {
            this.importData();
        });

        document.getElementById('cancel-import-btn').addEventListener('click', () => {
            this.hideImportArea();
        });

        // 數據更新監聽
        window.addEventListener('dataUpdated', () => {
            this.renderDashboard();
            this.renderClients();
            this.renderCosts();
        });
    }

    setupFormCalculations() {
        const totalAmountInput = document.getElementById('total-amount');
        const taxAmountInput = document.getElementById('tax-amount');
        const adBudgetInput = document.getElementById('ad-budget');
        const actualReceivedInput = document.getElementById('actual-received');

        const calculateValues = () => {
            const totalAmount = parseFloat(totalAmountInput.value) || 0;
            const taxAmount = totalAmount * 0.05;
            const adBudget = parseFloat(adBudgetInput.value) || 0;
            const actualReceived = totalAmount - taxAmount - adBudget;

            taxAmountInput.value = taxAmount.toFixed(2);
            actualReceivedInput.value = actualReceived.toFixed(2);
        };

        totalAmountInput.addEventListener('input', calculateValues);
        adBudgetInput.addEventListener('input', calculateValues);
    }

    switchPage(pageName) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        document.getElementById(pageName).classList.add('active');
        document.querySelector(`[data-page="${pageName}"]`).classList.add('active');

        if (pageName === 'reports') {
            this.generateReport();
        }
    }

    // 儀表板
    renderDashboard() {
        const clients = this.dataManager.getClients();
        const costs = this.dataManager.getCosts();
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        // 計算本月收入
        const monthlyIncome = clients
            .filter(c => {
                const paymentDate = new Date(c.paymentDate);
                return paymentDate.getMonth() === currentMonth && 
                       paymentDate.getFullYear() === currentYear;
            })
            .reduce((sum, c) => sum + (parseFloat(c.actualReceived) || 0), 0);

        // 計算本月支出
        const monthlyExpense = costs
            .filter(c => {
                const costDate = new Date(c.date);
                return costDate.getMonth() === currentMonth && 
                       costDate.getFullYear() === currentYear;
            })
            .reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

        const monthlyProfit = monthlyIncome - monthlyExpense;

        // 進行中專案
        const activeProjects = clients.filter(c => {
            const endDate = new Date(c.contractEnd);
            return endDate >= now;
        }).length;

        // 更新統計
        document.getElementById('monthly-income').textContent = 
            this.formatCurrency(monthlyIncome);
        document.getElementById('monthly-expense').textContent = 
            this.formatCurrency(monthlyExpense);
        document.getElementById('monthly-profit').textContent = 
            this.formatCurrency(monthlyProfit);
        document.getElementById('active-projects').textContent = activeProjects;

        // 最近交易
        const recentTransactions = [...clients]
            .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
            .slice(0, 5);

        const transactionsHtml = recentTransactions.length > 0
            ? recentTransactions.map(c => `
                <div class="transaction-item">
                    <div>
                        <strong>${c.clientName}</strong> - ${c.serviceType}
                        <div style="font-size: 0.85em; color: #666; margin-top: 5px;">
                            ${new Date(c.paymentDate).toLocaleDateString('zh-TW')}
                        </div>
                    </div>
                    <div style="font-weight: bold; color: #4caf50;">
                        ${this.formatCurrency(c.actualReceived)}
                    </div>
                </div>
            `).join('')
            : '<div class="empty-state">尚無交易記錄</div>';

        document.getElementById('recent-transactions').innerHTML = transactionsHtml;
    }

    // 客戶列表
    renderClients() {
        const clients = this.dataManager.getClients();
        const searchTerm = document.getElementById('client-search').value.toLowerCase();
        const filterType = document.getElementById('project-type-filter').value;

        let filteredClients = clients.filter(c => {
            const matchesSearch = c.clientName.toLowerCase().includes(searchTerm);
            const matchesType = !filterType || c.serviceType === filterType;
            return matchesSearch && matchesType;
        });

        if (filteredClients.length === 0) {
            document.getElementById('clients-list').innerHTML = 
                '<div class="empty-state">找不到符合條件的客戶</div>';
            return;
        }

        const clientsHtml = filteredClients.map(client => {
            const contractEnd = new Date(client.contractEnd);
            const now = new Date();
            const daysRemaining = Math.ceil((contractEnd - now) / (1000 * 60 * 60 * 24));
            const isExpiring = daysRemaining <= 30 && daysRemaining > 0;
            const isExpired = daysRemaining < 0;

            return `
                <div class="client-card">
                    <div class="client-header">
                        <div>
                            <div class="client-name">${client.clientName}</div>
                            <div class="client-badges" style="margin-top: 10px;">
                                <span class="badge badge-primary">${client.serviceType}</span>
                                <span class="badge badge-success">${client.projectType}</span>
                                ${isExpiring ? '<span class="badge badge-warning">即將到期</span>' : ''}
                                ${isExpired ? '<span class="badge" style="background: #f44336; color: white;">已到期</span>' : ''}
                            </div>
                        </div>
                    </div>
                    <div class="client-details">
                        <div class="detail-item">
                            <span class="detail-label">期程類型</span>
                            <span class="detail-value">${client.periodType}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">合約期間</span>
                            <span class="detail-value">${new Date(client.contractStart).toLocaleDateString('zh-TW')} - ${new Date(client.contractEnd).toLocaleDateString('zh-TW')}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">總金額</span>
                            <span class="detail-value">${this.formatCurrency(client.totalAmount)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">實收額</span>
                            <span class="detail-value" style="color: #4caf50; font-weight: bold;">${this.formatCurrency(client.actualReceived)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">收款日期</span>
                            <span class="detail-value">${new Date(client.paymentDate).toLocaleDateString('zh-TW')}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">業務人員</span>
                            <span class="detail-value">${client.salesPerson}</span>
                        </div>
                    </div>
                    ${isExpiring ? `
                        <div class="alert alert-warning" style="margin-top: 15px;">
                            ⚠️ 合約將在 ${daysRemaining} 天後到期，請注意續約！
                        </div>
                    ` : ''}
                    <div class="client-actions">
                        <button class="btn btn-primary" onclick="app.editClient('${client.id}')">編輯</button>
                        <button class="btn btn-danger" onclick="app.deleteClient('${client.id}')">刪除</button>
                    </div>
                </div>
            `;
        }).join('');

        document.getElementById('clients-list').innerHTML = clientsHtml;
    }

    // 成本列表
    renderCosts() {
        const costs = this.dataManager.getCosts();
        const categories = {
            fixed: { title: '固定成本', list: document.getElementById('fixed-costs-list') },
            exception: { title: '例外成本', list: document.getElementById('exception-costs-list') },
            salary: { title: '薪資', list: document.getElementById('salary-costs-list') },
            insurance: { title: '勞健保', list: document.getElementById('insurance-costs-list') },
            subscription: { title: '軟體訂閱', list: document.getElementById('subscription-costs-list') }
        };

        Object.keys(categories).forEach(category => {
            const categoryCosts = costs.filter(c => c.category === category);
            const total = categoryCosts.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

            if (categoryCosts.length === 0) {
                categories[category].list.innerHTML = '<div class="empty-state" style="padding: 20px;">尚無記錄</div>';
            } else {
                categories[category].list.innerHTML = categoryCosts.map(cost => `
                    <div class="cost-item">
                        <div class="cost-item-info">
                            <div class="cost-item-name">${cost.name}</div>
                            <div class="cost-item-date">${new Date(cost.date).toLocaleDateString('zh-TW')} | ${cost.creator || '系統'}</div>
                            ${cost.notes ? `<div style="font-size: 0.85em; color: #666; margin-top: 5px;">${cost.notes}</div>` : ''}
                        </div>
                        <div class="cost-item-amount">${this.formatCurrency(cost.amount)}</div>
                    </div>
                `).join('') + `
                    <div style="margin-top: 15px; padding-top: 15px; border-top: 2px solid #e0e0e0;">
                        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 1.2em;">
                            <span>小計：</span>
                            <span style="color: #f44336;">${this.formatCurrency(total)}</span>
                        </div>
                    </div>
                `;
            }
        });
    }

    // 客戶表單
    openClientModal(clientId = null) {
        this.currentEditingClient = clientId;
        const modal = document.getElementById('client-modal');
        const form = document.getElementById('client-form');
        const title = document.getElementById('modal-title');

        if (clientId) {
            const client = this.dataManager.getClients().find(c => c.id === clientId);
            if (client) {
                title.textContent = '編輯客戶/專案';
                Object.keys(client).forEach(key => {
                    const input = document.getElementById(key.replace(/([A-Z])/g, '-$1').toLowerCase());
                    if (input && key !== 'id' && key !== 'createdAt' && key !== 'updatedAt' && key !== 'editHistory') {
                        if (input.type === 'date') {
                            input.value = client[key].split('T')[0];
                        } else {
                            input.value = client[key];
                        }
                    }
                });
            }
        } else {
            title.textContent = '新增客戶/專案';
            form.reset();
            document.getElementById('tax-amount').value = '';
            document.getElementById('actual-received').value = '';
        }

        modal.classList.add('active');
    }

    closeClientModal() {
        document.getElementById('client-modal').classList.remove('active');
        this.currentEditingClient = null;
        document.getElementById('client-form').reset();
    }

    saveClient() {
        const form = document.getElementById('client-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const totalAmount = parseFloat(document.getElementById('total-amount').value);
        const taxAmount = totalAmount * 0.05;
        const adBudget = parseFloat(document.getElementById('ad-budget').value) || 0;
        const actualReceived = totalAmount - taxAmount - adBudget;

        const clientData = {
            clientName: document.getElementById('client-name').value,
            serviceType: document.getElementById('service-type').value,
            projectType: document.getElementById('project-type').value,
            periodType: document.getElementById('period-type').value,
            contractStart: document.getElementById('contract-start').value,
            contractEnd: document.getElementById('contract-end').value,
            totalAmount: totalAmount,
            taxAmount: taxAmount,
            adBudget: adBudget,
            actualReceived: actualReceived,
            paymentDate: document.getElementById('payment-date').value,
            taxId: document.getElementById('tax-id').value,
            paymentMethod: document.getElementById('payment-method').value,
            invoiceType: document.getElementById('invoice-type').value,
            salesPerson: document.getElementById('sales-person').value,
            createdBy: prompt('請輸入您的姓名（用於記錄）:') || '系統'
        };

        if (this.currentEditingClient) {
            this.dataManager.updateClient(this.currentEditingClient, clientData, clientData.createdBy);
        } else {
            this.dataManager.addClient(clientData);
        }

        this.closeClientModal();
        this.renderClients();
        this.renderDashboard();
        alert('儲存成功！');
    }

    editClient(id) {
        this.openClientModal(id);
    }

    deleteClient(id) {
        if (confirm('確定要刪除此客戶記錄嗎？此操作無法復原。')) {
            const deletedBy = prompt('請輸入您的姓名（用於記錄）:') || '系統';
            this.dataManager.deleteClient(id, deletedBy);
            this.renderClients();
            this.renderDashboard();
            alert('已刪除！');
        }
    }

    // 成本表單
    openCostModal(costId = null) {
        this.currentEditingCost = costId;
        const modal = document.getElementById('cost-modal');
        const form = document.getElementById('cost-form');
        const title = document.getElementById('cost-modal-title');

        if (costId) {
            const cost = this.dataManager.getCosts().find(c => c.id === costId);
            if (cost) {
                title.textContent = '編輯支出';
                document.getElementById('cost-category').value = cost.category;
                document.getElementById('cost-name').value = cost.name;
                document.getElementById('cost-amount').value = cost.amount;
                document.getElementById('cost-date').value = cost.date.split('T')[0];
                document.getElementById('cost-notes').value = cost.notes || '';
                document.getElementById('cost-creator').value = cost.creator || '';
            }
        } else {
            title.textContent = '新增支出';
            form.reset();
            document.getElementById('cost-date').value = new Date().toISOString().split('T')[0];
        }

        modal.classList.add('active');
    }

    closeCostModal() {
        document.getElementById('cost-modal').classList.remove('active');
        this.currentEditingCost = null;
        document.getElementById('cost-form').reset();
    }

    saveCost() {
        const form = document.getElementById('cost-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const costData = {
            category: document.getElementById('cost-category').value,
            name: document.getElementById('cost-name').value,
            amount: parseFloat(document.getElementById('cost-amount').value),
            date: document.getElementById('cost-date').value,
            notes: document.getElementById('cost-notes').value,
            creator: document.getElementById('cost-creator').value
        };

        if (this.currentEditingCost) {
            this.dataManager.updateCost(this.currentEditingCost, costData, costData.creator);
        } else {
            this.dataManager.addCost(costData);
        }

        this.closeCostModal();
        this.renderCosts();
        this.renderDashboard();
        alert('儲存成功！');
    }

    // 報表生成
    generateReport() {
        const startDate = document.getElementById('report-start-date').value;
        const endDate = document.getElementById('report-end-date').value;

        if (!startDate || !endDate) {
            const now = new Date();
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            document.getElementById('report-start-date').value = firstDay.toISOString().split('T')[0];
            document.getElementById('report-end-date').value = now.toISOString().split('T')[0];
            return this.generateReport();
        }

        const clients = this.dataManager.getClients();
        const costs = this.dataManager.getCosts();

        const filteredClients = clients.filter(c => {
            const paymentDate = new Date(c.paymentDate);
            return paymentDate >= new Date(startDate) && paymentDate <= new Date(endDate);
        });

        const filteredCosts = costs.filter(c => {
            const costDate = new Date(c.date);
            return costDate >= new Date(startDate) && costDate <= new Date(endDate);
        });

        const totalIncome = filteredClients.reduce((sum, c) => sum + (parseFloat(c.actualReceived) || 0), 0);
        const totalExpense = filteredCosts.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
        const netProfit = totalIncome - totalExpense;

        // 按業務人員統計
        const salesStats = {};
        filteredClients.forEach(c => {
            if (!salesStats[c.salesPerson]) {
                salesStats[c.salesPerson] = 0;
            }
            salesStats[c.salesPerson] += parseFloat(c.actualReceived) || 0;
        });

        const reportHtml = `
            <div style="margin-bottom: 30px;">
                <h3>總覽統計</h3>
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>總收入</h3>
                        <p class="stat-value">${this.formatCurrency(totalIncome)}</p>
                    </div>
                    <div class="stat-card">
                        <h3>總支出</h3>
                        <p class="stat-value">${this.formatCurrency(totalExpense)}</p>
                    </div>
                    <div class="stat-card">
                        <h3>淨利</h3>
                        <p class="stat-value">${this.formatCurrency(netProfit)}</p>
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 30px;">
                <h3>業務人員業績統計</h3>
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>業務人員</th>
                            <th>專案數量</th>
                            <th>總業績</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.keys(salesStats).map(person => {
                            const count = filteredClients.filter(c => c.salesPerson === person).length;
                            return `
                                <tr>
                                    <td>${person}</td>
                                    <td>${count}</td>
                                    <td>${this.formatCurrency(salesStats[person])}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>

            <div>
                <h3>詳細收入記錄</h3>
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>客戶名稱</th>
                            <th>方案類型</th>
                            <th>總金額</th>
                            <th>實收額</th>
                            <th>收款日期</th>
                            <th>業務人員</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredClients.length > 0 ? filteredClients.map(c => `
                            <tr>
                                <td>${c.clientName}</td>
                                <td>${c.serviceType}</td>
                                <td>${this.formatCurrency(c.totalAmount)}</td>
                                <td>${this.formatCurrency(c.actualReceived)}</td>
                                <td>${new Date(c.paymentDate).toLocaleDateString('zh-TW')}</td>
                                <td>${c.salesPerson}</td>
                            </tr>
                        `).join('') : '<tr><td colspan="6" style="text-align: center;">無記錄</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;

        document.getElementById('report-content').innerHTML = reportHtml;
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('zh-TW', {
            style: 'currency',
            currency: 'TWD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    // 數據匯出
    exportData() {
        const data = this.dataManager.exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `記帳系統備份_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        alert('數據已匯出！請妥善保存此檔案。');
    }

    // 顯示匯入區域
    showImportArea() {
        document.getElementById('import-area').style.display = 'block';
        document.getElementById('import-textarea').value = '';
    }

    // 隱藏匯入區域
    hideImportArea() {
        document.getElementById('import-area').style.display = 'none';
        document.getElementById('import-textarea').value = '';
    }

    // 數據匯入
    importData() {
        const dataText = document.getElementById('import-textarea').value.trim();
        if (!dataText) {
            alert('請輸入要匯入的數據！');
            return;
        }

        if (!confirm('匯入數據會覆蓋現有數據，確定要繼續嗎？建議先匯出備份。')) {
            return;
        }

        if (this.dataManager.importData(dataText)) {
            alert('數據匯入成功！');
            this.hideImportArea();
            this.renderDashboard();
            this.renderClients();
            this.renderCosts();
        } else {
            alert('數據匯入失敗！請檢查數據格式是否正確。');
        }
    }
}

// 初始化應用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new AccountingApp();
});
