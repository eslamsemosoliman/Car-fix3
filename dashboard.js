// Car Fix Dashboard JavaScript
class Dashboard {
  constructor() {
    this.token = null;
    this.currentPage = 1;
    this.currentLimit = 10;
    this.searchTerm = '';
    this.statusFilter = '';
    
    this.init();
  }

  init() {
    this.bindEvents();
    this.showLogin();
  }

  bindEvents() {
    // Login
    document.getElementById('loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });

    // Dashboard controls
    document.getElementById('searchBtn').addEventListener('click', () => this.loadContacts());
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.loadContacts();
    });
    document.getElementById('statusFilter').addEventListener('change', () => this.loadContacts());
    document.getElementById('exportBtn').addEventListener('click', () => this.exportCSV());
    document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
  }

  async handleLogin() {
    const password = document.getElementById('password').value;
    if (password !== 'Car fix') {
      document.getElementById('loginError').textContent = 'كلمة المرور غير صحيحة';
      return;
    }

    this.token = 'carfix2024';
    document.getElementById('loginModal').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    
    this.loadContacts();
    this.startAutoRefresh();
  }

  logout() {
    this.token = null;
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('loginModal').style.display = 'flex';
    document.getElementById('password').value = '';
    document.getElementById('loginError').textContent = '';
  }

  showLogin() {
    document.getElementById('loginModal').style.display = 'flex';
    document.getElementById('dashboard').style.display = 'none';
  }

  async loadContacts(page = 1) {
    this.showLoading(true);
    this.currentPage = page;

    try {
      const params = new URLSearchParams({
        page: page,
        limit: this.currentLimit,
        search: this.searchTerm,
        status: this.statusFilter
      });

      const response = await fetch(`/api/admin/contacts?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (response.status === 401) {
        this.logout();
        return;
      }

      const data = await response.json();
      this.renderContacts(data.contacts);
      this.renderPagination(data.pagination);
      this.updateStats(data.contacts);
      
    } catch (error) {
      console.error('Error loading contacts:', error);
      this.showAlert('خطأ في تحميل البيانات');
    } finally {
      this.showLoading(false);
    }
  }

  renderContacts(contacts) {
    const tbody = document.getElementById('contactsBody');
    
    if (contacts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="no-data">لا توجد طلبات مطابقة للبحث</td></tr>';
      return;
    }

    tbody.innerHTML = contacts.map(contact => `
      <tr>
        <td data-label="التاريخ">${new Date(contact.timestamp).toLocaleDateString('ar-EG')}</td>
        <td data-label="الاسم" class="name-cell">${contact.name}</td>
        <td data-label="الهاتف"><a href="tel:${contact.phone}">${contact.phone}</a></td>
        <td data-label="الخدمة">${contact.service}</td>
        <td data-label="الحالة">
          <span class="status ${contact.status || 'pending'}">${this.getStatusText(contact.status)}</span>
        </td>
        <td data-label="الرسالة" style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          ${contact.message || '-'}
        </td>
        <td data-label="الإجراءات" class="actions">
          ${this.renderStatusButtons(contact)}
          <button class="btn-sm btn-delete" onclick="dashboard.deleteContact(${contact.id})">حذف</button>
        </td>
      </tr>
    `).join('');
  }

  renderStatusButtons(contact) {
    const status = contact.status || 'pending';
    let buttons = '';
    
    if (status === 'pending') {
      buttons = `<button class="btn-sm btn-progress" onclick="dashboard.updateStatus(${contact.id}, 'in-progress')">جاري العمل</button>`;
    } else if (status === 'in-progress') {
      buttons = `
        <button class="btn-sm btn-progress" onclick="dashboard.updateStatus(${contact.id}, 'in-progress')">جاري العمل</button>
        <button class="btn-sm btn-done" onclick="dashboard.updateStatus(${contact.id}, 'done')">مكتمل</button>
      `;
    }
    
    return buttons;
  }

  getStatusText(status) {
    const texts = {
      pending: 'قيد الانتظار',
      'in-progress': 'جاري العمل',
      done: 'مكتمل'
    };
    return texts[status] || 'قيد الانتظار';
  }

  async updateStatus(id, status) {
    if (!confirm(`هل تريد تحديث حالة الطلب إلى "${this.getStatusText(status)}"?`)) return;

    try {
      const response = await fetch(`/api/admin/contacts/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        this.showAlert('تم تحديث الحالة بنجاح');
        this.loadContacts(this.currentPage);
      }
    } catch (error) {
      this.showAlert('خطأ في التحديث');
    }
  }

  async deleteContact(id) {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return;

    try {
      const response = await fetch(`/api/admin/contacts/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (response.ok) {
        this.showAlert('تم الحذف بنجاح');
        this.loadContacts(this.currentPage);
      }
    } catch (error) {
      this.showAlert('خطأ في الحذف');
    }
  }

  async exportCSV() {
    try {
      const response = await fetch('/api/admin/contacts/export', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      
      if (response.ok) {
        const csv = await response.text();
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `contacts-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
      }
    } catch (error) {
      this.showAlert('خطأ في التصدير');
    }
  }

  renderPagination(pagination) {
    const container = document.getElementById('pagination');
    
    if (pagination.totalPages <= 1) {
      container.innerHTML = '';
      return;
    }

    let pages = '';
    const maxVisible = 5;
    let startPage = Math.max(1, this.currentPage - 2);
    let endPage = Math.min(pagination.totalPages, startPage + maxVisible - 1);

    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    if (startPage > 1) {
      pages += `<button class="page-btn" onclick="dashboard.loadContacts(1)">1</button>`;
      if (startPage > 2) pages += '<span>...</span>';
    }

    for (let i = startPage; i <= endPage; i++) {
      pages += `<button class="page-btn ${i === this.currentPage ? 'active' : ''}" onclick="dashboard.loadContacts(${i})">${i}</button>`;
    }

    if (endPage < pagination.totalPages) {
      if (endPage < pagination.totalPages - 1) pages += '<span>...</span>';
      pages += `<button class="page-btn" onclick="dashboard.loadContacts(${pagination.totalPages})">${pagination.totalPages}</button>`;
    }

    container.innerHTML = pages;
  }

  updateStats(contacts) {
    const stats = { pending: 0, 'in-progress': 0, done: 0 };
    contacts.forEach(c => stats[c.status || 'pending']++);
    
    document.getElementById('pendingCount').textContent = stats.pending;
    document.getElementById('progressCount').textContent = stats['in-progress'];
    document.getElementById('doneCount').textContent = stats.done;
    document.getElementById('totalCount').textContent = contacts.length;
  }

  showLoading(show) {
    document.getElementById('loading').classList.toggle('active', show);
  }

  showAlert(message) {
    // Simple toast notification
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed; top: 20px; right: 20px; background: #27ae60; 
      color: white; padding: 1rem 1.5rem; border-radius: 10px; 
      z-index: 10000; font-weight: 600;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 3000);
  }

  startAutoRefresh() {
    setInterval(() => {
      this.loadContacts(this.currentPage);
    }, 30000); // Refresh every 30 seconds
  }

  // Search handlers
  setSearchTerm(term) {
    this.searchTerm = term;
    this.currentPage = 1;
    this.loadContacts();
  }

  setStatusFilter(status) {
    this.statusFilter = status;
    this.currentPage = 1;
    this.loadContacts();
  }
}

// Global dashboard instance
const dashboard = new Dashboard();

// Search input handler
document.getElementById('searchInput').addEventListener('input', (e) => {
  clearTimeout(window.searchTimeout);
  window.searchTimeout = setTimeout(() => {
    dashboard.setSearchTerm(e.target.value);
  }, 500);
});

document.getElementById('statusFilter').addEventListener('change', (e) => {
  dashboard.setStatusFilter(e.target.value);
});
