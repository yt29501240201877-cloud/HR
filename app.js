/* =====================================================
   HR & Payroll Management System — JavaScript
   ===================================================== */

function switchPage(page, el) {
    // Hide all panels
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + page).classList.add('active');

    // Update nav
    if (el) {
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      el.classList.add('active');
    }

    // Update header
    const titles = {
      dashboard: ['Dashboard','Overview'],
      employees: ['Employees','Employee Directory'],
      attendance: ['Attendance','Daily Tracking'],
      leave: ['Leave','Leave Management'],
      payroll: ['Payroll','Salary & Payslips'],
      reports: ['Reports','Analytics'],
      api: ['API Docs','REST Reference'],
      settings: ['Settings','System Config'],
      'add-employee': ['Add Employee','New Onboarding'],
      'employee-profile': ['Employee Profile','Sara Ahmed'],
      'add-leave':         ['Add Leave',       'New Leave Request'],
      'add-attendance':    ['Log Attendance',  'Manual Entry'],
      'add-payroll':       ['Add Payroll',     'New Payroll Entry']
    };
    const t = titles[page] || ['—','—'];
    document.getElementById('pageTitle').textContent = t[0];
    document.getElementById('breadcrumb').textContent = t[1];

    // Page-specific init hooks
    if (page === 'leave')       { try { renderLeaveTable();   } catch(e){} }
    if (page === 'attendance')  { try { renderAttTable(); buildAttMiniChart(); } catch(e){} }
    if (page === 'payroll')     { try { renderPayrollTable();  } catch(e){} }
    if (page === 'reports')     { setTimeout(function(){ try { renderReportsChart(); } catch(e){} }, 50); }
    if (page === 'employees')   { try { renderEmpTable();      } catch(e){} }
    // Fire event for extended pages
    try { document.dispatchEvent(new CustomEvent('hrnavigated', {detail: page})); } catch(ex){}
  }

  // Animate progress bars on load
  setTimeout(() => {
    document.querySelectorAll('.progress-fill').forEach(b => {
      const w = b.style.width;
      b.style.width = '0';
      setTimeout(() => b.style.width = w, 100);
    });
  }, 300);

  // ── MULTI-STEP FORM LOGIC ──
  let currentStep = 1;
  const stepMeta = {
    1: { title: 'Personal Information', desc: 'Basic details and contact information for the employee' },
    2: { title: 'Job Details', desc: 'Position, department, contract type, and start date' },
    3: { title: 'Salary & Payroll', desc: 'Compensation structure, allowances, taxes, and bank details' },
    4: { title: 'Access & Review', desc: 'System role, permissions, and final review before saving' }
  };

  function goToStep(n) {
    // Validate current step before advancing
    if (n > currentStep && !validateStep(currentStep)) return;

    // Mark done/active indicators
    for (let i = 1; i <= 4; i++) {
      const ind = document.getElementById('step-indicator-' + i);
      const num = document.getElementById('stepNum' + i);
      ind.classList.remove('active','done');
      if (i < n) { ind.classList.add('done'); num.textContent = '✓'; }
      else if (i === n) { ind.classList.add('active'); num.textContent = i; }
      else { num.textContent = i; }
    }

    // Show/hide form sections
    document.querySelectorAll('.form-section').forEach(s => s.classList.remove('active'));
    document.getElementById('formStep' + n).classList.add('active');

    // Update header
    document.getElementById('sectionTitle').textContent = stepMeta[n].title;
    document.getElementById('sectionDesc').textContent = stepMeta[n].desc;

    // If going to step 4, populate review
    if (n === 4) populateReview();

    currentStep = n;
    document.querySelector('.form-steps-body').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function validateStep(step) {
    const required = {
      1: ['firstName','lastName','dob','nationalId','email','phone'],
      2: ['jobTitle','department','startDate'],
      3: ['basicSalary'],
      4: []
    };
    let valid = true;
    (required[step] || []).forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (!el.value.trim()) {
        el.classList.add('error');
        const err = document.getElementById('err-' + id);
        if (err) err.classList.add('show');
        valid = false;
      }
    });
    if (!valid) {
      // Shake the next button
      const btn = document.querySelector('#formStep' + step + ' .btn-primary');
      if (btn) { btn.style.animation = 'shake .3s ease'; setTimeout(() => btn.style.animation = '', 400); }
    }
    return valid;
  }

  function validateField(el) {
    if (el.value.trim()) {
      el.classList.remove('error');
      el.classList.add('valid');
      const err = document.getElementById('err-' + el.id);
      if (err) err.classList.remove('show');
    }
  }

  function validateEmail(el) {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
    el.classList.toggle('error', !ok && el.value.length > 0);
    el.classList.toggle('valid', ok);
    const err = document.getElementById('err-email');
    if (err) err.classList.toggle('show', !ok && el.value.length > 0);
  }

  function updateInitials() {
    const f = (document.getElementById('firstName')?.value || '').trim();
    const l = (document.getElementById('lastName')?.value || '').trim();
    const initials = (f[0] || '') + (l[0] || '') || '?';
    const el = document.getElementById('avatarInitials');
    if (el) el.textContent = initials.toUpperCase();
  }

  function handlePhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = document.getElementById('avatarImg');
      const initials = document.getElementById('avatarInitials');
      img.src = e.target.result;
      img.classList.add('show');
      if (initials) initials.style.opacity = '0';
    };
    reader.readAsDataURL(file);
  }

  function selectChip(el, groupId) {
    document.querySelectorAll('#' + groupId + ' .chip-option').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
  }

  function updateSalaryCalc() {
    const basic = parseFloat(document.getElementById('basicSalary')?.value) || 0;
    const housing = parseFloat(document.getElementById('housingAllowance')?.value) || 0;
    const transport = parseFloat(document.getElementById('transportAllowance')?.value) || 0;
    const other = parseFloat(document.getElementById('otherAllowance')?.value) || 0;
    const taxRate = parseFloat(document.getElementById('taxRate')?.value) || 0;
    const allowances = housing + transport + other;
    const tax = basic * (taxRate / 100);
    const net = basic + allowances - tax;
    const fmt = v => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const b = document.getElementById('calc-basic'); if (b) b.textContent = fmt(basic);
    const a = document.getElementById('calc-allowances'); if (a) a.textContent = '+ ' + fmt(allowances);
    const t = document.getElementById('calc-tax'); if (t) t.textContent = '− ' + fmt(tax);
    const n = document.getElementById('calc-net'); if (n) n.textContent = fmt(net);
  }

  function populateReview() {
    const v = id => (document.getElementById(id)?.value || '').trim() || '—';
    const chip = id => document.querySelector('#' + id + ' .chip-option.selected')?.textContent.trim() || '—';
    const fmt = val => val && !isNaN(val) ? '$' + parseFloat(val).toLocaleString() : '—';
    const basic = document.getElementById('basicSalary')?.value || 0;
    const housing = parseFloat(document.getElementById('housingAllowance')?.value)||0;
    const transport = parseFloat(document.getElementById('transportAllowance')?.value)||0;
    const other = parseFloat(document.getElementById('otherAllowance')?.value)||0;
    const taxRate = parseFloat(document.getElementById('taxRate')?.value)||0;
    const allowances = housing + transport + other;
    const tax = parseFloat(basic) * (taxRate / 100);
    const net = parseFloat(basic) + allowances - tax;
    const fmtN = v => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('rv-name', [v('firstName'), v('lastName')].filter(x=>x!=='—').join(' ') || '—');
    set('rv-email', v('email'));
    set('rv-phone', v('phone'));
    set('rv-dob', v('dob'));
    set('rv-title', v('jobTitle'));
    set('rv-dept', v('department'));
    set('rv-contract', chip('contractChips'));
    set('rv-start', v('startDate'));
    set('rv-salary', fmt(basic));
    set('rv-net', basic ? fmtN(net) : '—');
    set('rv-annual', (v('annualLeave') !== '—' ? v('annualLeave') : '21') + ' days');
    set('rv-payment', v('paymentMethod'));
  }

  function submitEmployee() {
    if (!validateStep(4)) return;
    const first = document.getElementById('firstName')?.value || '';
    const last = document.getElementById('lastName')?.value || '';
    const name = (first + ' ' + last).trim();
    // Show success
    document.querySelectorAll('.form-section').forEach(s => s.classList.remove('active'));
    const sc = document.getElementById('successScreen');
    if (sc) sc.classList.add('show');
    // Summary
    const ss = document.getElementById('successSummary');
    if (ss) {
      const dept = document.getElementById('department')?.value || '—';
      const title = document.getElementById('jobTitle')?.value || '—';
      const empid = document.getElementById('empId')?.value || 'EMP-249';
      ss.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Employee</div><div style="font-weight:600;">${name}</div></div>
          <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Employee ID</div><div style="font-weight:600;color:var(--accent)">${empid}</div></div>
          <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Job Title</div><div style="font-weight:500;">${title}</div></div>
          <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Department</div><div style="font-weight:500;">${dept}</div></div>
        </div>`;
    }
    // Update step indicators to all done
    for (let i = 1; i <= 4; i++) {
      const ind = document.getElementById('step-indicator-' + i);
      const num = document.getElementById('stepNum' + i);
      if (ind) ind.classList.add('done');
      if (num) num.textContent = '✓';
    }
  }

  function resetForm() {
    // Reset all inputs
    document.querySelectorAll('#page-add-employee input, #page-add-employee select, #page-add-employee textarea').forEach(el => {
      if (el.type === 'number' && el.id === 'annualLeave') el.value = 21;
      else if (el.type === 'number' && el.id === 'sickLeave') el.value = 14;
      else if (el.type === 'number' && el.id === 'casualLeave') el.value = 7;
      else if (el.type === 'number' && el.id === 'taxRate') el.value = 10;
      else if (!el.readOnly) el.value = '';
      el.classList.remove('error','valid');
    });
    // Reset avatar
    const img = document.getElementById('avatarImg');
    const init = document.getElementById('avatarInitials');
    if (img) { img.src=''; img.classList.remove('show'); }
    if (init) { init.textContent='?'; init.style.opacity='1'; }
    // Reset chips
    ['contractChips','locationChips','roleChips'].forEach(id => {
      const chips = document.querySelectorAll('#'+id+' .chip-option');
      chips.forEach((c,i) => c.classList.toggle('selected', i===0));
    });
    // Reset toggles
    document.querySelectorAll('#page-add-employee .toggle').forEach(t => t.classList.add('on'));
    // Hide success screen
    const sc = document.getElementById('successScreen');
    if (sc) sc.classList.remove('show');
    // Back to step 1
    goToStep(1);
    updateSalaryCalc();
  }

  // Shake animation for validation error
  const shakeStyle = document.createElement('style');
  shakeStyle.textContent = '@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}';
  document.head.appendChild(shakeStyle);

  // ── PROFILE PAGE ──
  function openProfilePage(empData) {
    switchPage('employee-profile', null);
    // Could populate with empData if passed
  }

  function switchPTab(el, panelId) {
    document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.ptab-panel').forEach(p => p.classList.remove('active'));
    el.classList.add('active');
    const panel = document.getElementById(panelId);
    if (panel) panel.classList.add('active');
  }

  // ── UPDATE MODAL ──
  function openUpdateModal(tab) {
    document.getElementById('updateModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    if (tab) {
      const tabEl = document.getElementById('mtab-' + tab);
      if (tabEl) switchModalTab(tabEl, 'mt-' + tab);
    }
    updateModalSalaryCalc();
  }

  function closeUpdateModal() {
    document.getElementById('updateModal').classList.remove('open');
    document.body.style.overflow = '';
  }

  function handleModalOverlayClick(e) {
    if (e.target === document.getElementById('updateModal')) closeUpdateModal();
  }

  function switchModalTab(el, panelId) {
    document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.modal-tab-panel').forEach(p => p.classList.remove('active'));
    el.classList.add('active');
    const panel = document.getElementById(panelId);
    if (panel) panel.classList.add('active');
  }

  function updateModalSalaryCalc() {
    const basic = parseFloat(document.getElementById('u-basicSalary')?.value) || 0;
    const housing = parseFloat(document.getElementById('u-housing')?.value) || 0;
    const transport = parseFloat(document.getElementById('u-transport')?.value) || 0;
    const other = parseFloat(document.getElementById('u-other')?.value) || 0;
    const taxRate = parseFloat(document.getElementById('u-taxRate')?.value) || 0;
    const allowances = housing + transport + other;
    const tax = basic * (taxRate / 100);
    const net = basic + allowances - tax;
    const fmt = v => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const s = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
    s('uc-basic', fmt(basic));
    s('uc-allowances', '+ ' + fmt(allowances));
    s('uc-tax', '− ' + fmt(tax));
    s('uc-net', fmt(net));
  }

  function saveProfileUpdate() {
    // Update profile display values from modal inputs
    const first = document.getElementById('u-firstName')?.value || '';
    const last  = document.getElementById('u-lastName')?.value || '';
    const fullName = (first + ' ' + last).trim();
    const jobTitle = document.getElementById('u-jobTitle')?.value || '';
    const dept     = document.getElementById('u-department')?.value || '';

    const n = document.getElementById('profileName'); if(n) n.textContent = fullName;
    const jt = document.getElementById('profileJobTitle'); if(jt) jt.textContent = jobTitle;
    const dp = document.getElementById('profileDept'); if(dp) dp.textContent = dept;
    const pi = document.getElementById('profileInitials'); if(pi) pi.textContent = ((first[0]||'')+(last[0]||'')).toUpperCase() || '?';
    const pin = document.getElementById('pi-name'); if(pin) pin.textContent = fullName;

    closeUpdateModal();
    // Show toast
    const toast = document.getElementById('toast');
    const msg = document.getElementById('toastMsg');
    if(msg) msg.textContent = fullName + "'s profile updated successfully!";
    if(toast) {
      toast.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => toast.classList.remove('show'), 3500);
    }
  }

  // ═══════════════════════════════════════
  //  EMPLOYEE TABLE DATA + RENDERING
  // ═══════════════════════════════════════
  const employees = [
    { id:'EMP-001', first:'Sara',    last:'Ahmed',   initials:'SA', gradient:'linear-gradient(135deg,#4f7cff,#00e5c0)',   title:'Senior Engineer',  dept:'Engineering',     contract:'Full-time', salary:'$5,800', status:'Active',   email:'sara@company.com'      },
    { id:'EMP-002', first:'Mohamed', last:'Kamal',   initials:'MK', gradient:'linear-gradient(135deg,#ff6b6b,#ffc84a)',   title:'Finance Analyst',  dept:'Finance',         contract:'Full-time', salary:'$4,200', status:'Active',   email:'m.kamal@company.com'   },
    { id:'EMP-003', first:'Layla',   last:'Hassan',  initials:'LH', gradient:'linear-gradient(135deg,#c77dff,#4f7cff)',   title:'HR Coordinator',   dept:'Human Resources', contract:'Part-time', salary:'$2,900', status:'Pending',  email:'l.hassan@company.com'  },
    { id:'EMP-004', first:'Omar',    last:'Mansour', initials:'OM', gradient:'linear-gradient(135deg,#00e5c0,#4f7cff)',   title:'Sales Lead',       dept:'Sales',           contract:'Contract',  salary:'$3,500', status:'Active',   email:'o.mansour@company.com' },
    { id:'EMP-005', first:'Nour',    last:'Farouk',  initials:'NF', gradient:'linear-gradient(135deg,#ffc84a,#ff6b6b)',   title:'UI/UX Designer',   dept:'Design',          contract:'Full-time', salary:'$4,600', status:'Inactive', email:'n.farouk@company.com'  },
    { id:'EMP-006', first:'Ahmed',   last:'Saber',   initials:'AS', gradient:'linear-gradient(135deg,#7c5cff,#00e5c0)',   title:'DevOps Engineer',  dept:'Engineering',     contract:'Full-time', salary:'$5,200', status:'On Leave', email:'a.saber@company.com'   },
  ];

  let selectedEmpIds = new Set();
  let statusTargetId  = null;
  let deleteTargetId  = null;
  let selectedStatusValue = null;
  let selectedBulkStatusVal = null;

  function statusTagHtml(status) {
    const map = { 'Active':'active','Inactive':'inactive','Pending':'pending','On Leave':'approved' };
    return '<span class="tag ' + (map[status]||'pending') + '" style="font-size:11px;">' + status + '</span>';
  }

  function renderEmpTable() {
    const search = (document.getElementById('empSearch')?.value||'').toLowerCase();
    const dept   = document.getElementById('empDeptFilter')?.value || '';
    const status = document.getElementById('empStatusFilter')?.value || '';
    const tbody  = document.getElementById('empTableBody');
    if (!tbody) return;

    const filtered = employees.filter(e => {
      const name = (e.first+' '+e.last).toLowerCase();
      const matchSearch = !search || name.includes(search) || e.id.toLowerCase().includes(search) || e.title.toLowerCase().includes(search);
      const matchDept   = !dept   || e.dept === dept;
      const matchStatus = !status || e.status === status;
      return matchSearch && matchDept && matchStatus;
    });

    tbody.innerHTML = filtered.length ? filtered.map(e => `
      <tr id="erow-${e.id}" onclick="handleEmpRowClick(event,'${e.id}')" style="cursor:pointer;${e.status==='Inactive'?'opacity:.55;':''}" data-id="${e.id}">
        <td onclick="event.stopPropagation()">
          <input type="checkbox" class="emp-checkbox" data-id="${e.id}" onchange="toggleEmpSelect('${e.id}',this)"
            style="accent-color:var(--accent);width:14px;height:14px;cursor:pointer;" ${selectedEmpIds.has(e.id)?'checked':''}>
        </td>
        <td><div class="emp-cell">
          <div class="emp-avatar" style="background:${e.gradient}">${e.initials}</div>
          <div><div class="emp-name">${e.first} ${e.last}</div><div class="emp-dept">${e.id} &middot; ${e.email}</div></div>
        </div></td>
        <td>${e.title}</td>
        <td>${e.dept}</td>
        <td style="font-size:12.5px;">${e.contract}</td>
        <td style="font-weight:600;">${e.salary}</td>
        <td>${statusTagHtml(e.status)}</td>
        <td onclick="event.stopPropagation()">
          <div class="action-menu-wrap" id="menu-wrap-${e.id}">
            <div style="display:flex;gap:5px;align-items:center;">
              <button class="btn-sm" style="background:rgba(79,124,255,.1);color:var(--accent);"
                onclick="switchPage('employee-profile',null)">&#128065; View</button>
              <button class="btn-sm btn-approve"
                onclick="openUpdateModal('personal')">&#9998; Edit</button>
              <button class="btn-sm" style="background:var(--surface2);border:1px solid var(--border);color:var(--muted);padding:5px 8px;font-size:13px;"
                onclick="toggleActionMenu(event,'${e.id}')">&#8942;</button>
            </div>
            <div class="action-menu" id="action-menu-${e.id}">
              <div class="action-menu-item" onclick="openStatusModal('${e.id}')">
                <span class="action-menu-icon">&#9679;</span> Update Status
              </div>
              <div class="action-menu-item" onclick="switchPage('employee-profile',null)">
                <span class="action-menu-icon">&#128065;</span> View Profile
              </div>
              <div class="action-menu-item" onclick="openUpdateModal('personal');closeAllMenus()">
                <span class="action-menu-icon">&#9998;</span> Edit Profile
              </div>
              <div class="action-menu-divider"></div>
              <div class="action-menu-item" onclick="copyEmpId('${e.id}')">
                <span class="action-menu-icon">&#128203;</span> Copy ID
              </div>
              <div class="action-menu-divider"></div>
              <div class="action-menu-item danger" onclick="openDeleteModal('${e.id}')">
                <span class="action-menu-icon">&#128465;</span> Delete Employee
              </div>
            </div>
          </div>
        </td>
      </tr>`).join('')
    : `<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--muted);font-size:14px;">No employees found matching your filters.</td></tr>`;

    const foot = document.getElementById('empTableFooter');
    if (foot) foot.textContent = 'Showing ' + filtered.length + ' of ' + employees.length + ' employees';
    updateBulkBar();
    updateSelectAllState();
  }

  function handleEmpRowClick(e, id) {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
    switchPage('employee-profile', null);
  }

  function toggleActionMenu(e, id) {
    e.stopPropagation();
    const menu = document.getElementById('action-menu-' + id);
    const wasOpen = menu?.classList.contains('open');
    closeAllMenus();
    if (!wasOpen) menu?.classList.add('open');
  }

  function closeAllMenus() {
    document.querySelectorAll('.action-menu.open').forEach(m => m.classList.remove('open'));
  }
  document.addEventListener('click', closeAllMenus);

  function copyEmpId(id) {
    navigator.clipboard?.writeText(id).catch(()=>{});
    showToast('Employee ID copied: ' + id, 'var(--accent)');
    closeAllMenus();
  }

  function toggleEmpSelect(id, cb) {
    if (cb.checked) selectedEmpIds.add(id);
    else selectedEmpIds.delete(id);
    updateBulkBar();
    updateSelectAllState();
  }

  function toggleSelectAll(master) {
    const search = (document.getElementById('empSearch')?.value||'').toLowerCase();
    const dept   = document.getElementById('empDeptFilter')?.value || '';
    const status = document.getElementById('empStatusFilter')?.value || '';
    const filtered = employees.filter(e => {
      const name = (e.first+' '+e.last).toLowerCase();
      return (!search || name.includes(search) || e.id.toLowerCase().includes(search))
          && (!dept || e.dept === dept) && (!status || e.status === status);
    });
    filtered.forEach(e => master.checked ? selectedEmpIds.add(e.id) : selectedEmpIds.delete(e.id));
    renderEmpTable();
  }

  function updateSelectAllState() {
    const all = document.getElementById('selectAll');
    if (!all) return;
    const cbs = document.querySelectorAll('.emp-checkbox');
    const checked = [...cbs].filter(c => c.checked).length;
    all.indeterminate = checked > 0 && checked < cbs.length;
    all.checked = cbs.length > 0 && checked === cbs.length;
  }

  function updateBulkBar() {
    const bar = document.getElementById('bulkActions');
    if (bar) bar.style.display = selectedEmpIds.size > 0 ? 'flex' : 'none';
  }

  // ── STATUS MODAL ──────────────────────────────────────────
  function openStatusModal(id) {
    closeAllMenus();
    statusTargetId = id;
    const emp = employees.find(e => e.id === id);
    if (!emp) return;
    const sub = document.getElementById('statusModalSubtitle');
    if (sub) sub.textContent = emp.first + ' ' + emp.last + ' · Current: ' + emp.status;
    // Clear all selections
    ['so-active','so-inactive','so-pending','so-onleave'].forEach(k =>
      document.getElementById(k)?.classList.remove('selected','selected-green','selected-amber','selected-red'));
    // Pre-select current
    const mapId    = { 'Active':'so-active','Inactive':'so-inactive','Pending':'so-pending','On Leave':'so-onleave' };
    const mapColor = { 'Active':'selected-green','Inactive':'selected-red','Pending':'selected-amber','On Leave':'selected' };
    const el = document.getElementById(mapId[emp.status]);
    if (el) el.classList.add(mapColor[emp.status] || 'selected');
    selectedStatusValue = emp.status;
    const note = document.getElementById('statusNote');
    if (note) note.value = '';
    document.getElementById('statusModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeStatusModal() {
    document.getElementById('statusModal')?.classList.remove('open');
    document.body.style.overflow = '';
    statusTargetId = null;
  }

  function selectStatusOption(val) {
    selectedStatusValue = val;
    const soMap    = { 'Active':'so-active','Inactive':'so-inactive','Pending':'so-pending','On Leave':'so-onleave' };
    const colorMap = { 'Active':'selected-green','Inactive':'selected-red','Pending':'selected-amber','On Leave':'selected' };
    ['so-active','so-inactive','so-pending','so-onleave'].forEach(k =>
      document.getElementById(k)?.classList.remove('selected','selected-green','selected-amber','selected-red'));
    const el = document.getElementById(soMap[val]);
    if (el) el.classList.add(colorMap[val] || 'selected');
  }

  function confirmStatusUpdate() {
    if (!statusTargetId || !selectedStatusValue) return;
    const emp = employees.find(e => e.id === statusTargetId);
    if (!emp) return;
    emp.status = selectedStatusValue;
    closeStatusModal();
    renderEmpTable();
    // Update profile page if visible
    const ps = document.getElementById('profileStatus');
    const tagMap = { 'Active':'active','Inactive':'inactive','Pending':'pending','On Leave':'approved' };
    if (ps) { ps.className = 'tag ' + (tagMap[selectedStatusValue]||'pending'); ps.textContent = selectedStatusValue; }
    const dot = document.querySelector('.profile-avatar-status');
    if (dot) dot.style.background = selectedStatusValue==='Active' ? 'var(--accent2)' : selectedStatusValue==='On Leave' ? 'var(--accent)' : 'var(--muted)';
    showToast(emp.first + ' ' + emp.last + ' status set to ' + selectedStatusValue);
  }

  // ── DELETE MODAL ──────────────────────────────────────────
  function openDeleteModal(id) {
    closeAllMenus();
    deleteTargetId = id;
    const emp = employees.find(e => e.id === id);
    if (!emp) return;
    const av = document.getElementById('deleteEmpAvatar');
    if (av) { av.textContent = emp.initials; av.style.background = emp.gradient; av.style.color = '#fff'; }
    const nm = document.getElementById('deleteEmpName'); if(nm) nm.textContent = emp.first + ' ' + emp.last;
    const mt = document.getElementById('deleteEmpMeta'); if(mt) mt.textContent = emp.id + ' · ' + emp.title + ' · ' + emp.dept;
    const st = document.getElementById('deleteEmpStatus');
    if (st) {
      const m = {'Active':'active','Inactive':'inactive','Pending':'pending','On Leave':'approved'};
      st.className = 'tag ' + (m[emp.status]||'pending'); st.textContent = emp.status;
    }
    const inp = document.getElementById('deleteConfirmInput');
    if (inp) { inp.value = ''; inp.classList.remove('ready'); }
    const btn = document.getElementById('deleteBtnConfirm');
    if (btn) btn.classList.remove('enabled');
    document.getElementById('deleteModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('deleteConfirmInput')?.focus(), 300);
  }

  function closeDeleteModal() {
    document.getElementById('deleteModal')?.classList.remove('open');
    document.body.style.overflow = '';
    deleteTargetId = null;
  }

  function checkDeleteConfirm(inp) {
    const ready = inp.value.trim().toUpperCase() === 'DELETE';
    inp.classList.toggle('ready', ready);
    const btn = document.getElementById('deleteBtnConfirm');
    if (btn) btn.classList.toggle('enabled', ready);
  }

  function confirmDelete() {
    if (!deleteTargetId) return;
    const emp = employees.find(e => e.id === deleteTargetId);
    if (!emp) return;
    const name = emp.first + ' ' + emp.last;
    const idx = employees.findIndex(e => e.id === deleteTargetId);
    if (idx > -1) employees.splice(idx, 1);
    selectedEmpIds.delete(deleteTargetId);
    closeDeleteModal();
    renderEmpTable();
    const lbl = document.getElementById('empCountLabel');
    if (lbl) lbl.textContent = String(Math.max(0,(parseInt(lbl.textContent)||employees.length+1) - 1));
    showToast(name + ' has been permanently deleted', 'var(--accent3)');
  }

  // ── BULK ACTIONS ──────────────────────────────────────────
  function bulkStatusUpdate() {
    if (!selectedEmpIds.size) return;
    const sub = document.getElementById('bulkStatusSubtitle');
    if (sub) sub.textContent = 'Updating ' + selectedEmpIds.size + ' selected employee' + (selectedEmpIds.size>1?'s':'');
    selectedBulkStatusVal = null;
    ['bso-active','bso-inactive','bso-onleave'].forEach(k =>
      document.getElementById(k)?.classList.remove('selected','selected-green','selected-amber','selected-red'));
    const btn = document.getElementById('bulkStatusApplyBtn');
    if (btn) { btn.style.opacity = '.5'; btn.style.pointerEvents = 'none'; }
    document.getElementById('bulkStatusModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeBulkStatusModal() {
    document.getElementById('bulkStatusModal')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  function selectBulkStatus(val) {
    selectedBulkStatusVal = val;
    ['bso-active','bso-inactive','bso-onleave'].forEach(k =>
      document.getElementById(k)?.classList.remove('selected','selected-green','selected-amber','selected-red'));
    const soMap    = { 'Active':'bso-active','Inactive':'bso-inactive','On Leave':'bso-onleave' };
    const colorMap = { 'Active':'selected-green','Inactive':'selected-red','On Leave':'selected' };
    document.getElementById(soMap[val])?.classList.add(colorMap[val]||'selected');
    const btn = document.getElementById('bulkStatusApplyBtn');
    if (btn) { btn.style.opacity = '1'; btn.style.pointerEvents = 'all'; }
  }

  function applyBulkStatus() {
    if (!selectedBulkStatusVal) return;
    const count = selectedEmpIds.size;
    selectedEmpIds.forEach(id => {
      const emp = employees.find(e => e.id === id);
      if (emp) emp.status = selectedBulkStatusVal;
    });
    selectedEmpIds.clear();
    closeBulkStatusModal();
    renderEmpTable();
    showToast(count + ' employee' + (count>1?'s':' ') + ' status set to ' + selectedBulkStatusVal);
  }

  function bulkDelete() {
    if (!selectedEmpIds.size) return;
    const count = selectedEmpIds.size;
    if (!confirm('Permanently delete ' + count + ' selected employee' + (count>1?'s':'') + '? This cannot be undone.')) return;
    selectedEmpIds.forEach(id => {
      const idx = employees.findIndex(e => e.id === id);
      if (idx > -1) employees.splice(idx, 1);
    });
    selectedEmpIds.clear();
    renderEmpTable();
    showToast(count + ' employee' + (count>1?'s':' ') + ' permanently deleted', 'var(--accent3)');
  }

  // ── TOAST ────────────────────────────────────────────────
  function showToast(msg, borderColor) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.style.borderColor = borderColor || 'var(--accent2)';
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 3800);
  }

  // Wire up danger zone buttons in edit modal
  document.addEventListener('click', e => {
    const txt = e.target.textContent?.trim();
    if (txt === 'Delete Employee' && e.target.closest('.modal')) {
      closeUpdateModal();
      openDeleteModal('EMP-001');
    }
    if (txt === 'Deactivate Account' && e.target.closest('.modal')) {
      closeUpdateModal();
      openStatusModal('EMP-001');
    }
  });

  // ESC closes all modals
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeUpdateModal();
      closeStatusModal();
      closeDeleteModal();
      closeBulkStatusModal();
    }
  });

  // Init
  renderEmpTable();



  // ═══════════════════════════════════════
  //  LEAVE MANAGEMENT
  // ═══════════════════════════════════════
  const leaveRequests = [
    { id:'LR-001', emp:'Sara Ahmed',    initials:'SA', gradient:'linear-gradient(135deg,#4f7cff,#00e5c0)',   type:'Annual', start:'2026-03-18', end:'2026-03-21', days:4, status:'Pending',  reason:'Family vacation' },
    { id:'LR-002', emp:'Mohamed Kamal', initials:'MK', gradient:'linear-gradient(135deg,#ff6b6b,#ffc84a)',   type:'Sick',   start:'2026-03-17', end:'2026-03-17', days:1, status:'Pending',  reason:'Medical appointment' },
    { id:'LR-003', emp:'Omar Mansour',  initials:'OM', gradient:'linear-gradient(135deg,#00e5c0,#4f7cff)',   type:'Casual', start:'2026-03-20', end:'2026-03-20', days:1, status:'Pending',  reason:'Personal errand' },
    { id:'LR-004', emp:'Layla Hassan',  initials:'LH', gradient:'linear-gradient(135deg,#c77dff,#4f7cff)',   type:'Annual', start:'2026-03-25', end:'2026-03-28', days:4, status:'Approved', reason:'Holiday trip' },
    { id:'LR-005', emp:'Nour Farouk',   initials:'NF', gradient:'linear-gradient(135deg,#ffc84a,#ff6b6b)',   type:'Sick',   start:'2026-03-10', end:'2026-03-10', days:1, status:'Approved', reason:'Doctor visit' },
    { id:'LR-006', emp:'Ahmed Saber',   initials:'AS', gradient:'linear-gradient(135deg,#7c5cff,#00e5c0)',   type:'Annual', start:'2026-03-05', end:'2026-03-07', days:3, status:'Rejected', reason:'Not enough balance' },
  ];

  function renderLeaveTable() {
    const statusF = document.getElementById('leaveStatusFilter')?.value || '';
    const typeF   = document.getElementById('leaveTypeFilter')?.value  || '';
    const tbody   = document.getElementById('leaveTableBody');
    if (!tbody) return;
    const filtered = leaveRequests.filter(r =>
      (!statusF || r.status === statusF) && (!typeF || r.type === typeF));
    const tagMap = { 'Pending':'pending','Approved':'approved','Rejected':'inactive' };
    tbody.innerHTML = filtered.map(r => `
      <tr>
        <td><div class="emp-cell">
          <div class="emp-avatar" style="background:${r.gradient};width:28px;height:28px;font-size:9px;">${r.initials}</div>
          <div class="emp-name" style="font-size:13px;">${r.emp}</div>
        </div></td>
        <td><span style="font-size:12.5px;">${r.type}</span></td>
        <td style="font-size:12.5px;">${r.start}${r.start!==r.end?' &rarr; '+r.end:''}</td>
        <td style="font-weight:600;">${r.days}d</td>
        <td><span class="tag ${tagMap[r.status]||'pending'}" style="font-size:11px;">${r.status}</span></td>
        <td>
          ${r.status==='Pending'
            ? `<div style="display:flex;gap:5px;">
                <button class="btn-sm btn-approve" onclick="leaveAction('${r.id}','Approved')">&#10003; Approve</button>
                <button class="btn-sm btn-reject"  onclick="leaveAction('${r.id}','Rejected')">&#10005; Reject</button>
               </div>`
            : `<span style="font-size:12px;color:var(--muted);">${r.status}</span>`}
        </td>
      </tr>`).join('');
    updateLeaveStats();
    const foot = document.getElementById('leaveTableFooter');
    if (foot) foot.textContent = 'Showing '+filtered.length+' of '+leaveRequests.length+' requests';
  }

  function leaveAction(id, newStatus) {
    const req = leaveRequests.find(r => r.id === id);
    if (!req) return;
    req.status = newStatus;
    renderLeaveTable();
    showToast(req.emp + "'s leave " + newStatus.toLowerCase(), newStatus==='Approved' ? 'var(--accent2)' : 'var(--accent3)');
  }

  function updateLeaveStats() {
    const pending  = leaveRequests.filter(r=>r.status==='Pending').length;
    const approved = leaveRequests.filter(r=>r.status==='Approved').length;
    const rejected = leaveRequests.filter(r=>r.status==='Rejected').length;
    const s = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
    s('lv-pending-count', pending);
    s('lv-approved-count', approved);
    s('lv-rejected-count', rejected);
  }

  function openLeaveModal()  { document.getElementById('leaveApplyModal')?.classList.add('open'); document.body.style.overflow='hidden'; }
  function closeLeaveModal() { document.getElementById('leaveApplyModal')?.classList.remove('open'); document.body.style.overflow=''; }

  function submitLeaveRequest() {
    const emp   = document.getElementById('lv-emp')?.value   || '';
    const type  = document.getElementById('lv-type')?.value  || 'Annual';
    const start = document.getElementById('lv-start')?.value || '';
    const end   = document.getElementById('lv-end')?.value   || '';
    if (!start || !end) { showToast('Please select start and end dates', 'var(--accent3)'); return; }
    const ms = new Date(end) - new Date(start);
    const days = Math.max(1, Math.round(ms/(1000*60*60*24))+1);
    const initials = emp.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    leaveRequests.unshift({ id:'LR-'+(leaveRequests.length+1).toString().padStart(3,'0'),
      emp, initials, gradient:'linear-gradient(135deg,#4f7cff,#c77dff)',
      type, start, end, days, status:'Pending', reason:'' });
    closeLeaveModal();
    renderLeaveTable();
    showToast('Leave request submitted for ' + emp);
  }

  function exportLeaveReport() { showToast('Leave report exported successfully', 'var(--accent)'); }
  function openLeaveTypeModal() { showToast('Leave type management coming soon', 'var(--accent)'); }

  // ═══════════════════════════════════════
  //  ATTENDANCE
  // ═══════════════════════════════════════
  const attData = [
    { id:'EMP-001', name:'Sara Ahmed',    initials:'SA', gradient:'linear-gradient(135deg,#4f7cff,#00e5c0)', dept:'Engineering',    checkIn:'08:52', checkOut:'17:30', status:'Present'  },
    { id:'EMP-002', name:'Mohamed Kamal', initials:'MK', gradient:'linear-gradient(135deg,#ff6b6b,#ffc84a)', dept:'Finance',        checkIn:'09:18', checkOut:'',      status:'Late'     },
    { id:'EMP-003', name:'Layla Hassan',  initials:'LH', gradient:'linear-gradient(135deg,#c77dff,#4f7cff)', dept:'Human Resources',checkIn:'',      checkOut:'',      status:'On Leave' },
    { id:'EMP-004', name:'Omar Mansour',  initials:'OM', gradient:'linear-gradient(135deg,#00e5c0,#4f7cff)', dept:'Sales',          checkIn:'08:44', checkOut:'17:05', status:'Present'  },
    { id:'EMP-005', name:'Nour Farouk',   initials:'NF', gradient:'linear-gradient(135deg,#ffc84a,#ff6b6b)', dept:'Design',         checkIn:'',      checkOut:'',      status:'Absent'   },
    { id:'EMP-006', name:'Ahmed Saber',   initials:'AS', gradient:'linear-gradient(135deg,#7c5cff,#00e5c0)', dept:'Engineering',    checkIn:'08:30', checkOut:'19:00', status:'Overtime' },
  ];

  function renderAttTable() {
    const deptF = document.getElementById('attDeptFilter')?.value || '';
    const tbody = document.getElementById('attTableBody');
    if (!tbody) return;
    const filtered = attData.filter(e => !deptF || e.dept === deptF);
    const tagMap = { 'Present':'active','Absent':'inactive','Late':'pending','On Leave':'approved','Overtime':'approved' };
    const tagLabel = { 'Present':'Present','Absent':'Absent','Late':'Late &#9203;','On Leave':'On Leave','Overtime':'Overtime &#9651;' };
    tbody.innerHTML = filtered.map(e => {
      let hours = '';
      if (e.checkIn && e.checkOut) {
        const [ih,im] = e.checkIn.split(':').map(Number);
        const [oh,om] = e.checkOut.split(':').map(Number);
        const total = (oh*60+om)-(ih*60+im);
        hours = Math.floor(total/60)+'h '+String(total%60).padStart(2,'0')+'m';
      }
      return `<tr>
        <td><div class="emp-cell">
          <div class="emp-avatar" style="background:${e.gradient};width:28px;height:28px;font-size:9px;">${e.initials}</div>
          <div><div class="emp-name" style="font-size:13px;">${e.name}</div><div class="emp-dept">${e.dept}</div></div>
        </div></td>
        <td style="font-size:13px;font-weight:500;">${e.checkIn||'—'}</td>
        <td style="font-size:13px;">${e.checkOut||'—'}</td>
        <td style="font-size:13px;color:var(--muted);">${hours||'—'}</td>
        <td><span class="tag ${tagMap[e.status]||'pending'}" style="font-size:11px;">${tagLabel[e.status]||e.status}</span></td>
        <td>
          ${!e.checkIn
            ? `<button class="btn-sm btn-approve" onclick="manualCheckIn('${e.id}')">Check In</button>`
            : !e.checkOut
              ? `<button class="btn-sm btn-reject" style="background:rgba(255,107,107,.1);color:var(--accent3);" onclick="manualCheckOut('${e.id}')">Check Out</button>`
              : `<span style="font-size:11.5px;color:var(--muted);">Done</span>`}
        </td>
      </tr>`;
    }).join('');
    buildAttMiniChart();
  }

  function manualCheckIn(id) {
    const emp = attData.find(e=>e.id===id);
    if (!emp) return;
    const now = new Date();
    emp.checkIn = now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
    emp.status = 'Present';
    renderAttTable();
    showToast(emp.name + ' checked in at ' + emp.checkIn);
  }

  function manualCheckOut(id) {
    const emp = attData.find(e=>e.id===id);
    if (!emp) return;
    const now = new Date();
    emp.checkOut = now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
    renderAttTable();
    showToast(emp.name + ' checked out at ' + emp.checkOut);
  }

  function buildAttMiniChart() {
    const wrap = document.getElementById('attMiniChart');
    if (!wrap) return;
    const vals = [96,94,91,88,96,0,0,93,95,90,88,96,0,0,92,97,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    wrap.innerHTML = vals.map((v,i) => {
      const isWeekend = i%7===5||i%7===6;
      const h = isWeekend ? 20 : Math.round((v/100)*70);
      const col = isWeekend ? 'rgba(255,255,255,.06)' : v>=90 ? 'var(--accent2)' : v>=80 ? 'var(--accent4)' : v>0 ? 'var(--accent3)' : 'rgba(255,255,255,.06)';
      return `<div style="flex:1;height:${h}px;background:${col};border-radius:3px 3px 0 0;transition:opacity .2s;cursor:${v?'pointer':'default'}" title="${v?'Day '+(i+1)+': '+v+'% attendance':'Weekend'}"></div>`;
    }).join('');
  }

  function openCheckInModal() {
    const modal = document.getElementById('checkInModal');
    if (modal) { modal.classList.add('open'); document.body.style.overflow='hidden'; }
    updateCheckInClock();
  }
  function closeCheckInModal() {
    document.getElementById('checkInModal')?.classList.remove('open');
    document.body.style.overflow='';
    clearInterval(window._clockTimer);
  }

  function updateCheckInClock() {
    const el = document.getElementById('checkin-time-display');
    function tick() {
      const now = new Date();
      if (el) el.textContent = now.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit',second:'2-digit'});
    }
    tick();
    window._clockTimer = setInterval(tick, 1000);
  }

  function recordCheckIn() {
    const sel = document.getElementById('ci-emp')?.value || '';
    const name = sel.split(' (')[0];
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit'});
    const res = document.getElementById('ci-result');
    if (res) { res.style.display='block'; res.innerHTML = `&#10003; <strong>${name}</strong> checked in at <strong>${time}</strong>`; }
    showToast(name + ' checked in at ' + time);
  }

  function recordCheckOut() {
    const sel = document.getElementById('ci-emp')?.value || '';
    const name = sel.split(' (')[0];
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit'});
    const res = document.getElementById('ci-result');
    if (res) { res.style.display='block'; res.style.borderColor='rgba(255,107,107,.25)'; res.style.background='rgba(255,107,107,.06)'; res.innerHTML = `&#9646; <strong>${name}</strong> checked out at <strong>${time}</strong>`; }
    showToast(name + ' checked out at ' + time, 'var(--accent4)');
  }

  function exportAttendance() { showToast('Attendance report exported', 'var(--accent)'); }

  // ═══════════════════════════════════════
  //  PAYROLL
  // ═══════════════════════════════════════
  const payrollData = [
    { id:'EMP-001', name:'Sara Ahmed',    initials:'SA', gradient:'linear-gradient(135deg,#4f7cff,#00e5c0)', basic:5800, housing:400, transport:200, other:0, overtime:260, deductions:60, tax:580  },
    { id:'EMP-002', name:'Mohamed Kamal', initials:'MK', gradient:'linear-gradient(135deg,#ff6b6b,#ffc84a)', basic:4200, housing:300, transport:0,   other:0, overtime:0,   deductions:80, tax:420  },
    { id:'EMP-003', name:'Layla Hassan',  initials:'LH', gradient:'linear-gradient(135deg,#c77dff,#4f7cff)', basic:2900, housing:150, transport:0,   other:0, overtime:0,   deductions:40, tax:290  },
    { id:'EMP-004', name:'Omar Mansour',  initials:'OM', gradient:'linear-gradient(135deg,#00e5c0,#4f7cff)', basic:3500, housing:200, transport:100, other:0, overtime:175, deductions:50, tax:350  },
    { id:'EMP-005', name:'Nour Farouk',   initials:'NF', gradient:'linear-gradient(135deg,#ffc84a,#ff6b6b)', basic:4600, housing:300, transport:200, other:0, overtime:0,   deductions:460,tax:460  },
    { id:'EMP-006', name:'Ahmed Saber',   initials:'AS', gradient:'linear-gradient(135deg,#7c5cff,#00e5c0)', basic:5200, housing:400, transport:200, other:0, overtime:520, deductions:0,  tax:520  },
  ];
  let selectedPayrollIds = new Set();

  function renderPayrollTable() {
    const tbody = document.getElementById('payrollTableBody');
    if (!tbody) return;
    const fmt = v => v ? '$'+v.toLocaleString() : '—';
    tbody.innerHTML = payrollData.map(e => {
      const allowances = e.housing + e.transport + e.other + e.overtime;
      const net = e.basic + allowances - e.deductions - e.tax;
      return `<tr>
        <td><input type="checkbox" class="pr-checkbox" data-id="${e.id}" onchange="togglePayrollSelect('${e.id}',this)" style="accent-color:var(--accent);width:14px;height:14px;cursor:pointer;" ${selectedPayrollIds.has(e.id)?'checked':''}></td>
        <td><div class="emp-cell">
          <div class="emp-avatar" style="background:${e.gradient};width:28px;height:28px;font-size:9px;">${e.initials}</div>
          <div class="emp-name" style="font-size:13px;">${e.name}</div>
        </div></td>
        <td style="font-weight:600;">${fmt(e.basic)}</td>
        <td style="color:var(--accent2);">+${fmt(e.housing+e.transport+e.other)}</td>
        <td style="color:var(--accent2);">${e.overtime?'+'+fmt(e.overtime):'—'}</td>
        <td style="color:var(--accent3);">${e.deductions?'-'+fmt(e.deductions):'—'}</td>
        <td style="color:var(--accent3);">-${fmt(e.tax)}</td>
        <td style="font-family:'Syne',sans-serif;font-size:15px;font-weight:800;color:var(--accent2);">${fmt(net)}</td>
        <td>
          <div style="display:flex;gap:5px;">
            <button class="btn-sm" style="background:rgba(79,124,255,.12);color:var(--accent);" onclick="viewPayslip('${e.id}')">&#128196; PDF</button>
            <button class="btn-sm" style="background:rgba(0,229,192,.1);color:var(--accent2);" onclick="emailPayslip('${e.id}')">&#128231;</button>
          </div>
        </td>
      </tr>`;
    }).join('');
    updatePayrollStats();
  }

  function togglePayrollSelect(id, cb) {
    if (cb.checked) selectedPayrollIds.add(id);
    else selectedPayrollIds.delete(id);
    const bar = document.getElementById('prBulkActions');
    if (bar) bar.style.display = selectedPayrollIds.size > 0 ? 'flex' : 'none';
    const foot = document.getElementById('payrollFooter');
    if (foot) foot.textContent = selectedPayrollIds.size > 0 ? selectedPayrollIds.size+' selected' : payrollData.length+' employees';
  }

  function togglePayrollSelectAll(master) {
    payrollData.forEach(e => master.checked ? selectedPayrollIds.add(e.id) : selectedPayrollIds.delete(e.id));
    renderPayrollTable();
    document.querySelectorAll('.pr-checkbox').forEach(cb => cb.checked = master.checked);
    const bar = document.getElementById('prBulkActions');
    if (bar) bar.style.display = master.checked ? 'flex' : 'none';
  }

  function updatePayrollStats() {
    const total = payrollData.reduce((s,e) => {
      const a = e.housing+e.transport+e.other+e.overtime;
      return s + e.basic + a - e.deductions - e.tax;
    }, 0);
    const totalAllow  = payrollData.reduce((s,e)=>s+e.housing+e.transport+e.other+e.overtime,0);
    const totalDeduct = payrollData.reduce((s,e)=>s+e.deductions,0);
    const totalTax    = payrollData.reduce((s,e)=>s+e.tax,0);
    const fmtK = v => '$'+(v>=1000?(v/1000).toFixed(1)+'K':v);
    const s=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
    s('pr-total',   fmtK(total));
    s('pr-allow',   fmtK(totalAllow));
    s('pr-deduct',  fmtK(totalDeduct));
    s('pr-tax',     fmtK(totalTax));
  }

  function generatePayroll() {
    const modal = document.getElementById('payrollGenModal');
    if (modal) { modal.classList.add('open'); document.body.style.overflow='hidden'; }
  }
  function closePayrollModal() {
    document.getElementById('payrollGenModal')?.classList.remove('open');
    document.body.style.overflow='';
  }
  function confirmGeneratePayroll() {
    closePayrollModal();
    showToast('Payroll for March 2026 generated successfully for 6 employees', 'var(--accent2)');
  }

  function viewPayslip(id) {
    const emp = payrollData.find(e=>e.id===id);
    if (!emp) return;
    showToast('Opening payslip PDF for ' + emp.name, 'var(--accent)');
  }
  function emailPayslip(id) {
    const emp = payrollData.find(e=>e.id===id);
    if (!emp) return;
    showToast('Payslip emailed to ' + emp.name, 'var(--accent2)');
  }
  function sendAllPayslips() { showToast('Payslips emailed to all 6 employees', 'var(--accent2)'); }
  function bulkSendPayslips() { showToast('Payslips emailed to '+selectedPayrollIds.size+' selected employees', 'var(--accent2)'); }
  function exportPayrollExcel() { showToast('Payroll exported to Excel', 'var(--accent)'); }
  function exportPayrollPDF() { showToast('Payroll exported to PDF', 'var(--accent)'); }

  // ═══════════════════════════════════════
  //  REPORTS
  // ═══════════════════════════════════════
  let chartType = 'bar';
  const chartDataSets = {
    months: ['Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'],
    values: [380, 392, 405, 398, 430, 408, 412, 416],
  };

  function renderReportsChart() {
    const wrap = document.getElementById('rptChartWrap');
    const labels = document.getElementById('rptChartLabels');
    if (!wrap) return;
    const maxV = Math.max(...chartDataSets.values);
    if (chartType === 'bar') {
      wrap.innerHTML = chartDataSets.values.map((v,i) => {
        const h = Math.round((v/maxV)*120);
        const isLast = i === chartDataSets.values.length-1;
        return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;"
          onclick="showChartTooltip(event,${i})" onmouseleave="hideChartTooltip()">
          <div style="font-size:10px;color:var(--muted);">$${(v/1000).toFixed(0)}K</div>
          <div style="width:100%;height:${h}px;background:${isLast?'var(--accent)':'rgba(79,124,255,.25)'};
            border-radius:5px 5px 0 0;transition:background .2s;" id="cbar-${i}"></div>
        </div>`;
      }).join('');
    } else {
      // Line chart using SVG
      const w = 600, h = 120;
      const pts = chartDataSets.values.map((v,i) => {
        const x = (i/(chartDataSets.values.length-1))*w;
        const y = h - Math.round((v/maxV)*h*0.9) - 5;
        return `${x},${y}`;
      }).join(' ');
      wrap.innerHTML = `<svg width="100%" height="120" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="overflow:visible;">
        <defs><linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity=".3"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
        <polygon points="${pts} ${w},${h} 0,${h}" fill="url(#lineGrad)"/>
        <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        ${chartDataSets.values.map((v,i) => {
          const x = (i/(chartDataSets.values.length-1))*w;
          const y = h - Math.round((v/maxV)*h*0.9) - 5;
          return `<circle cx="${x}" cy="${y}" r="4" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>`;
        }).join('')}
      </svg>`;
    }
    if (labels) labels.innerHTML = chartDataSets.months.map(m=>`<span>${m}</span>`).join('');
  }

  function setChartType(type) {
    chartType = type;
    document.getElementById('chart-bar-btn')?.classList.toggle('active', type==='bar');
    document.getElementById('chart-line-btn')?.classList.toggle('active', type==='line');
    const barBtn = document.getElementById('chart-bar-btn');
    const lineBtn = document.getElementById('chart-line-btn');
    if (barBtn) { barBtn.style.background = type==='bar'?'rgba(79,124,255,.15)':'var(--surface2)'; barBtn.style.color = type==='bar'?'var(--accent)':'var(--muted)'; barBtn.style.border = type==='bar'?'1px solid rgba(79,124,255,.3)':'1px solid var(--border)'; }
    if (lineBtn) { lineBtn.style.background = type==='line'?'rgba(79,124,255,.15)':'var(--surface2)'; lineBtn.style.color = type==='line'?'var(--accent)':'var(--muted)'; lineBtn.style.border = type==='line'?'1px solid rgba(79,124,255,.3)':'1px solid var(--border)'; }
    renderReportsChart();
  }

  function showChartTooltip(e, idx) {
    const tip = document.getElementById('rptChartTooltip');
    if (!tip) return;
    tip.style.display = 'block';
    tip.innerHTML = `<strong>${chartDataSets.months[idx]}</strong><br>$${(chartDataSets.values[idx]/1000).toFixed(1)}K net payroll`;
    const rect = e.currentTarget.getBoundingClientRect();
    const wrapRect = document.getElementById('rptChartWrap')?.getBoundingClientRect();
    if (wrapRect) { tip.style.left = (rect.left - wrapRect.left) + 'px'; tip.style.top = '-50px'; }
  }
  function hideChartTooltip() {
    const tip = document.getElementById('rptChartTooltip');
    if (tip) tip.style.display = 'none';
  }
  function handleChartClick(e) {}
  function updateReports() { renderReportsChart(); }
  function exportReportExcel() { showToast('Report exported to Excel', 'var(--accent)'); }
  function exportReportPDF()   { showToast('Report exported to PDF', 'var(--accent)'); }

  // ═══════════════════════════════════════
  //  SETTINGS
  // ═══════════════════════════════════════
  function saveSettings(section) {
    const labels = { company:'Company info', hours:'Working hours', locale:'Localization', payroll:'Payroll rules', email:'Email config' };
    showToast((labels[section]||'Settings')+' saved successfully', 'var(--accent2)');
  }
  function testEmail() { showToast('Email connection test sent — check your inbox', 'var(--accent)'); }

  // page-init hooks moved into switchPage below

  // Auto-init visible tables on load
  renderLeaveTable();
  renderPayrollTable();
  setTimeout(renderReportsChart, 100);


// ═══════════════════════════════════════════════════════
//  SHARED EMPLOYEE DATA FOR FORM PICKERS
// ═══════════════════════════════════════════════════════
const formEmps = [
  { id:'EMP-001', first:'Sara',    last:'Ahmed',   initials:'SA', gradient:'linear-gradient(135deg,#4f7cff,#00e5c0)', title:'Sr. Engineer',  dept:'Engineering',    leaveBalance:{ Annual:17, Sick:12, Casual:5  } },
  { id:'EMP-002', first:'Mohamed', last:'Kamal',   initials:'MK', gradient:'linear-gradient(135deg,#ff6b6b,#ffc84a)', title:'Finance Analyst',dept:'Finance',        leaveBalance:{ Annual:15, Sick:14, Casual:7  } },
  { id:'EMP-003', first:'Layla',   last:'Hassan',  initials:'LH', gradient:'linear-gradient(135deg,#c77dff,#4f7cff)', title:'HR Coordinator', dept:'HR',             leaveBalance:{ Annual:21, Sick:10, Casual:4  } },
  { id:'EMP-004', first:'Omar',    last:'Mansour', initials:'OM', gradient:'linear-gradient(135deg,#00e5c0,#4f7cff)', title:'Sales Lead',     dept:'Sales',          leaveBalance:{ Annual:18, Sick:14, Casual:7  } },
  { id:'EMP-005', first:'Nour',    last:'Farouk',  initials:'NF', gradient:'linear-gradient(135deg,#ffc84a,#ff6b6b)', title:'UI/UX Designer', dept:'Design',         leaveBalance:{ Annual:12, Sick:8,  Casual:3  } },
  { id:'EMP-006', first:'Ahmed',   last:'Saber',   initials:'AS', gradient:'linear-gradient(135deg,#7c5cff,#00e5c0)', title:'DevOps Eng.',    dept:'Engineering',    leaveBalance:{ Annual:19, Sick:14, Casual:7  } },
];

function buildEmpPicker(gridId, selectedVar, onSelectFn, searchVal) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  const q = (searchVal||'').toLowerCase();
  const filtered = formEmps.filter(e =>
    !q || (e.first+' '+e.last).toLowerCase().includes(q) || e.dept.toLowerCase().includes(q)
  );
  grid.innerHTML = filtered.map(e => `
    <div class="emp-pick-card ${window[selectedVar]===e.id?'picked':''}" onclick="${onSelectFn}('${e.id}')">
      <div class="ep-av" style="background:${e.gradient}">${e.initials}</div>
      <div class="ep-name">${e.first} ${e.last}</div>
      <div class="ep-role">${e.title}</div>
    </div>`).join('') || '<div style="color:var(--muted);font-size:13px;padding:10px;">No employees found</div>';
}

// ═══════════════════════════════════════════════════════
//  ADD LEAVE PAGE
// ═══════════════════════════════════════════════════════
let alSelEmp    = null;
let alSelType   = null;
let alCalYear   = 2026;
let alCalMonth  = 2; // 0-indexed = March
let alStartDate = null;
let alEndDate   = null;
let alPickStep  = 0; // 0=pick start, 1=pick end
const alLeaveBalances = { Annual:17, Sick:12, Casual:5, Unpaid:999, Maternity:90, Emergency:999 };
const alLeaveTotals   = { Annual:21, Sick:14, Casual:7, Unpaid:999, Maternity:90, Emergency:999 };

function alRenderEmps() {
  buildEmpPicker('alEmpGrid', 'alSelEmp', 'alSelectEmp', document.getElementById('alEmpSearch')?.value);
}
function alSelectEmp(id) {
  alSelEmp = id;
  alRenderEmps();
  // unlock type step
  document.getElementById('alCard2')?.classList.add('unlocked');
  document.getElementById('alCard2')?.classList.remove('card-step-locked');
  alUpdateStepDots(1);
  // Update balance from this emp
  const emp = formEmps.find(e=>e.id===id);
  if (emp) {
    Object.keys(emp.leaveBalance).forEach(t => {
      alLeaveBalances[t] = emp.leaveBalance[t];
      const el = document.getElementById('ltbal-'+t);
      if (el) el.textContent = emp.leaveBalance[t]+' days remaining';
    });
  }
  alUpdateSummary();
}

function alSelectType(type) {
  alSelType = type;
  // Remove all lt-sel-* classes
  document.querySelectorAll('.lt-card').forEach(c => {
    c.className = c.className.replace(/lt-sel-\w+/g,'').trim();
  });
  document.getElementById('lt-'+type)?.classList.add('lt-sel-'+type);
  // unlock dates step
  document.getElementById('alCard3')?.classList.add('unlocked');
  document.getElementById('alCard3')?.classList.remove('card-step-locked');
  alUpdateStepDots(2);
  alRenderCal();
  alUpdateSummary();
}

function alCalNav(dir) {
  alCalMonth += dir;
  if (alCalMonth > 11) { alCalMonth = 0; alCalYear++; }
  if (alCalMonth < 0)  { alCalMonth = 11; alCalYear--; }
  alRenderCal();
}

function alRenderCal() {
  const grid = document.getElementById('alCalGrid');
  const titleEl = document.getElementById('alCalTitle');
  if (!grid || !titleEl) return;
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  titleEl.textContent = MONTHS[alCalMonth] + ' ' + alCalYear;

  const dows = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  let html = dows.map(d=>`<div class="mc-dow">${d}</div>`).join('');

  const firstDay = new Date(alCalYear, alCalMonth, 1).getDay();
  const daysInMonth = new Date(alCalYear, alCalMonth+1, 0).getDate();
  const today = new Date();

  for (let i=0; i<firstDay; i++) html += '<div class="mc-day mc-empty"></div>';

  for (let d=1; d<=daysInMonth; d++) {
    const thisDate = new Date(alCalYear, alCalMonth, d);
    const dow = thisDate.getDay();
    const isWeekend = dow===0||dow===6;
    const isPast = thisDate < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const isToday = thisDate.toDateString() === today.toDateString();

    const startD = alStartDate ? new Date(alStartDate[0], alStartDate[1], alStartDate[2]) : null;
    const endD   = alEndDate   ? new Date(alEndDate[0],   alEndDate[1],   alEndDate[2])   : null;

    let classes = 'mc-day';
    if (isWeekend) classes += ' mc-weekend';
    if (isPast)    classes += ' mc-disabled';
    if (isToday)   classes += ' mc-today';
    if (startD && d===startD.getDate() && alCalMonth===startD.getMonth() && alCalYear===startD.getFullYear()) classes += ' mc-start';
    if (endD   && d===endD.getDate()   && alCalMonth===endD.getMonth()   && alCalYear===endD.getFullYear())   classes += ' mc-end';
    if (startD && endD) {
      if (thisDate > startD && thisDate < endD) classes += ' mc-range';
    }

    const clickable = !isWeekend && !isPast;
    html += `<div class="${classes}" ${clickable?`onclick="alCalClick(${alCalYear},${alCalMonth},${d})"`:''}>${d}</div>`;
  }
  grid.innerHTML = html;
}

function alCalClick(y, m, d) {
  if (alPickStep === 0 || !alStartDate) {
    alStartDate = [y, m, d];
    alEndDate   = null;
    alPickStep  = 1;
    document.getElementById('alCalHint').textContent = 'Now click the end date';
  } else {
    const start = new Date(alStartDate[0], alStartDate[1], alStartDate[2]);
    const clicked = new Date(y, m, d);
    if (clicked < start) {
      alStartDate = [y, m, d];
      alEndDate   = null;
      alPickStep  = 1;
    } else {
      alEndDate  = [y, m, d];
      alPickStep = 0;
      document.getElementById('alCalHint').textContent = 'Click to change selection';
      // Unlock details step
      document.getElementById('alCard4')?.classList.add('unlocked');
      document.getElementById('alCard4')?.classList.remove('card-step-locked');
      document.getElementById('alCard5')?.classList.add('unlocked');
      document.getElementById('alCard5')?.classList.remove('card-step-locked');
      alUpdateStepDots(3);
    }
  }
  alRenderCal();
  alUpdateDaysPill();
  alCheckConflicts();
  alUpdateSummary();
}

function alCountWorkDays(start, end) {
  let count = 0, cur = new Date(start);
  while (cur <= end) {
    const d = cur.getDay();
    if (d!==0 && d!==6) count++;
    cur.setDate(cur.getDate()+1);
  }
  return count;
}

function alUpdateDaysPill() {
  const pill = document.getElementById('alDaysPill');
  if (!alStartDate || !alEndDate || !pill) { if(pill) pill.style.display='none'; return; }
  const s = new Date(alStartDate[0], alStartDate[1], alStartDate[2]);
  const e = new Date(alEndDate[0],   alEndDate[1],   alEndDate[2]);
  const days = alCountWorkDays(s, e);
  pill.style.display = 'block';
  pill.textContent = days + ' working day' + (days!==1?'s':'') + ' selected';
}

function alCheckConflicts() {
  if (!alStartDate || !alEndDate) return;
  const alertEl = document.getElementById('alConflictAlert');
  const warnEl  = document.getElementById('alBalanceAlert');
  const s = new Date(alStartDate[0], alStartDate[1], alStartDate[2]);
  const e = new Date(alEndDate[0],   alEndDate[1],   alEndDate[2]);
  const days = alCountWorkDays(s, e);
  // Conflict check
  const empName = alSelEmp ? formEmps.find(x=>x.id===alSelEmp)?.first+' '+formEmps.find(x=>x.id===alSelEmp)?.last : '';
  const hasConflict = leaveRequests.some(r =>
    r.emp === empName && r.status !== 'Rejected' &&
    new Date(r.start) <= e && new Date(r.end) >= s
  );
  if (alertEl) alertEl.classList.toggle('show', hasConflict);
  // Balance check
  const balance = alSelType ? (alLeaveBalances[alSelType]||999) : 999;
  if (warnEl) {
    const over = days > balance;
    document.getElementById('alBalanceMsg').textContent = `Requesting ${days} days but only ${balance} days remaining for ${alSelType||''} leave.`;
    warnEl.classList.toggle('show', over);
  }
}

function alUpdateStepDots(completedStep) {
  for (let i=1; i<=5; i++) {
    const dot  = document.getElementById('alDot'+i);
    const wrap = document.getElementById('alDotWrap'+i);
    const conn = document.getElementById('alConn'+i);
    if (!dot || !wrap) continue;
    dot.className  = 'step-dot' + (i === completedStep+1 ? ' active' : i <= completedStep ? ' done' : '');
    wrap.className = 'step-dot-item' + (i === completedStep+1 ? ' active' : i <= completedStep ? ' done' : '');
    dot.textContent = i <= completedStep ? '✓' : String(i);
    if (conn) conn.className = 'step-connector' + (i <= completedStep ? ' done' : '');
  }
}

function alUpdateSummary() {
  const emp  = alSelEmp   ? formEmps.find(e=>e.id===alSelEmp) : null;
  const set  = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
  set('alSumEmp',  emp ? emp.first+' '+emp.last : '—');
  set('alSumType', alSelType || '—');

  if (alStartDate) {
    const s = new Date(alStartDate[0], alStartDate[1], alStartDate[2]);
    set('alSumStart', s.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}));
  } else set('alSumStart','—');

  if (alEndDate) {
    const e = new Date(alEndDate[0], alEndDate[1], alEndDate[2]);
    set('alSumEnd', e.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}));
  } else set('alSumEnd','—');

  if (alStartDate && alEndDate) {
    const s = new Date(alStartDate[0],alStartDate[1],alStartDate[2]);
    const e = new Date(alEndDate[0],alEndDate[1],alEndDate[2]);
    const days = alCountWorkDays(s,e);
    set('alSumDays', days + ' day' + (days!==1?'s':''));
    // Balance bar
    const total   = alSelType ? (alLeaveTotals[alSelType]||21) : 21;
    const balance = alSelType ? (alLeaveBalances[alSelType]||17) : 17;
    const usedPct = ((total-balance)/total)*100;
    const reqPct  = (days/total)*100;
    const fill = document.getElementById('alBalFill');
    const req  = document.getElementById('alBalReq');
    const after= document.getElementById('alBalAfter');
    const lbl  = document.getElementById('alBalLabel');
    if (fill) fill.style.width = Math.min(100,(balance/total)*100)+'%';
    if (req)  { req.style.left=Math.min(100,(balance/total)*100)+'%'; req.style.width=Math.min(reqPct,100-(balance/total)*100)+'%'; }
    if (after) after.textContent = Math.max(0,balance-days)+' remaining after';
    if (lbl)   lbl.textContent = (alSelType||'Annual') + ' Leave';
  } else set('alSumDays','—');

  const cov = document.getElementById('alCoverage')?.value;
  set('alSumCoverage', cov || 'Not assigned');

  // Review grid
  const rg = document.getElementById('alReviewGrid');
  if (rg && emp && alSelType && alStartDate && alEndDate) {
    const s = new Date(alStartDate[0],alStartDate[1],alStartDate[2]);
    const e = new Date(alEndDate[0],alEndDate[1],alEndDate[2]);
    const days = alCountWorkDays(s,e);
    rg.innerHTML = `
      <div class="review-field"><div class="review-key">Employee</div><div class="review-val">${emp.first} ${emp.last}</div></div>
      <div class="review-field"><div class="review-key">Department</div><div class="review-val">${emp.dept}</div></div>
      <div class="review-field"><div class="review-key">Leave Type</div><div class="review-val">${alSelType}</div></div>
      <div class="review-field"><div class="review-key">Duration</div><div class="review-val" style="color:var(--accent)">${days} working day${days!==1?'s':''}</div></div>
      <div class="review-field"><div class="review-key">Start Date</div><div class="review-val">${s.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</div></div>
      <div class="review-field"><div class="review-key">End Date</div><div class="review-val">${e.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</div></div>
      <div class="review-field"><div class="review-key">Coverage</div><div class="review-val">${cov||'Unassigned'}</div></div>
      <div class="review-field"><div class="review-key">Reason</div><div class="review-val">${document.getElementById('alReason')?.value||'—'}</div></div>
    `;
  }
}

function alAddFile(e) {
  const file = e.target.files[0]; if (!file) return;
  const wrap = document.getElementById('alUploadedFiles');
  if (!wrap) return;
  const div = document.createElement('div');
  div.className = 'uploaded-file';
  div.innerHTML = `<span>&#128196;</span><span class="uf-name">${file.name}</span><span class="uf-rm" onclick="this.parentNode.remove()">&#10005;</span>`;
  wrap.appendChild(div);
}

function alSubmit() {
  if (!alSelEmp)   { showToast('Please select an employee','var(--accent3)'); return; }
  if (!alSelType)  { showToast('Please select a leave type','var(--accent3)'); return; }
  if (!alStartDate||!alEndDate) { showToast('Please select dates','var(--accent3)'); return; }
  const reason = document.getElementById('alReason')?.value||'';
  if (!reason.trim()) { showToast('Please provide a reason','var(--accent3)'); return; }

  const emp = formEmps.find(e=>e.id===alSelEmp);
  const s = new Date(alStartDate[0],alStartDate[1],alStartDate[2]);
  const e = new Date(alEndDate[0],alEndDate[1],alEndDate[2]);
  const days = alCountWorkDays(s,e);

  // Add to leaveRequests
  leaveRequests.unshift({
    id:'LR-'+(leaveRequests.length+1).toString().padStart(3,'0'),
    emp: emp.first+' '+emp.last,
    initials: emp.initials, gradient: emp.gradient,
    type: alSelType,
    start: s.toISOString().slice(0,10),
    end: e.toISOString().slice(0,10),
    days, status:'Pending', reason
  });

  // Show success
  document.getElementById('alFormBody').style.display = 'none';
  document.getElementById('alStepDots').style.display = 'none';
  const succ = document.getElementById('alSuccess');
  succ.classList.add('show');
  const ss = document.getElementById('alSuccessSummary');
  if (ss) ss.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Employee</div><div style="font-weight:600;">${emp.first} ${emp.last}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Leave Type</div><div style="font-weight:600;color:var(--accent)">${alSelType}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Period</div><div style="font-weight:500;">${s.toLocaleDateString('en-GB',{day:'2-digit',month:'short'})} – ${e.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Duration</div><div style="font-weight:600;color:var(--accent2)">${days} days</div></div>
    </div>`;
  showToast('Leave request submitted for '+emp.first+' '+emp.last);
}

function resetAlForm() {
  alSelEmp=null; alSelType=null; alStartDate=null; alEndDate=null; alPickStep=0;
  document.getElementById('alFormBody').style.display='';
  document.getElementById('alStepDots').style.display='';
  document.getElementById('alSuccess')?.classList.remove('show');
  ['alCard2','alCard3','alCard4','alCard5'].forEach(id => {
    const c = document.getElementById(id);
    if (c) { c.classList.add('card-step-locked'); c.classList.remove('unlocked'); }
  });
  alUpdateStepDots(0);
  alRenderEmps();
  alRenderCal();
  alUpdateSummary();
  if (document.getElementById('alReason')) document.getElementById('alReason').value='';
  document.querySelectorAll('.lt-card').forEach(c => c.className=c.className.replace(/lt-sel-\w+/g,'').trim());
}

// ═══════════════════════════════════════════════════════
//  ADD ATTENDANCE PAGE
// ═══════════════════════════════════════════════════════
let aaSelEmp = null;

function aaRenderEmps() {
  buildEmpPicker('aaEmpGrid', 'aaSelEmp', 'aaSelectEmp', null);
}
function aaSelectEmp(id) {
  aaSelEmp = id;
  aaRenderEmps();
  aaUpdateSummary();
  const emp = formEmps.find(e=>e.id===id);
  if (emp) {
    const lbl = document.getElementById('aaMonthEmpName');
    if (lbl) lbl.textContent = emp.first+' '+emp.last;
  }
}

function aaToggleFields() {
  const type = document.getElementById('aaEntryType')?.value;
  const timeCard    = document.getElementById('aaTimeCard');
  const absenceCard = document.getElementById('aaAbsenceCard');
  if (timeCard)    timeCard.style.display    = type==='checkin' ? '' : 'none';
  if (absenceCard) absenceCard.style.display = (type==='absent'||type==='leave') ? '' : 'none';
  aaUpdateSummary();
}

function aaCalcHours() {
  const ci = document.getElementById('aaCheckIn')?.value;
  const co = document.getElementById('aaCheckOut')?.value;
  if (!ci || !co) return;
  const [ih,im] = ci.split(':').map(Number);
  const [oh,om] = co.split(':').map(Number);
  const total = (oh*60+om) - (ih*60+im);
  if (total <= 0) return;
  const h = Math.floor(total/60), m = total%60;
  const el = document.getElementById('aaTotalHours');
  if (el) el.textContent = h+'h '+String(m).padStart(2,'0')+'m';
  const otBadge = document.getElementById('aaOvertimeBadge');
  if (otBadge) otBadge.style.display = total > 480 ? 'inline-flex' : 'none';
  if (total > 480 && document.getElementById('aaStatus')) {
    document.getElementById('aaStatus').value = 'Overtime';
  }
  aaUpdateSummary();
}

function aaUpdateSummary() {
  const emp  = aaSelEmp ? formEmps.find(e=>e.id===aaSelEmp) : null;
  const date = document.getElementById('aaDate')?.value;
  const ci   = document.getElementById('aaCheckIn')?.value||'—';
  const co   = document.getElementById('aaCheckOut')?.value||'—';
  const status = document.getElementById('aaStatus')?.value||'—';
  const deduct = document.getElementById('aaDeduction')?.value||'0';
  const set = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
  set('aaSumEmp',    emp ? emp.first+' '+emp.last : '—');
  set('aaSumDate',   date ? new Date(date+'T00:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'}) : '—');
  set('aaSumIn',     ci);
  set('aaSumOut',    co);
  set('aaSumStatus', status);
  set('aaSumDeduct', deduct==='0'||!deduct ? 'None' : '-$'+deduct);
  // hours
  if (ci!=='—' && co!=='—') {
    const [ih,im] = ci.split(':').map(Number);
    const [oh,om] = co.split(':').map(Number);
    const total = (oh*60+om)-(ih*60+im);
    if (total>0) set('aaSumHours', Math.floor(total/60)+'h '+String(total%60).padStart(2,'0')+'m');
  } else set('aaSumHours','—');
}

function aaSubmit() {
  if (!aaSelEmp) { showToast('Please select an employee','var(--accent3)'); return; }
  if (!document.getElementById('aaDate')?.value) { showToast('Please select a date','var(--accent3)'); return; }
  const emp = formEmps.find(e=>e.id===aaSelEmp);
  const date = document.getElementById('aaDate')?.value;
  const ci   = document.getElementById('aaCheckIn')?.value||'';
  const co   = document.getElementById('aaCheckOut')?.value||'';

  document.getElementById('aaFormBody').style.display='none';
  const succ = document.getElementById('aaSuccess');
  succ.classList.add('show');
  const ss = document.getElementById('aaSuccessSummary');
  if (ss) ss.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Employee</div><div style="font-weight:600;">${emp.first} ${emp.last}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Date</div><div style="font-weight:600;color:var(--accent)">${new Date(date+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Check In</div><div style="font-weight:500;">${ci||'—'}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Check Out</div><div style="font-weight:500;">${co||'—'}</div></div>
    </div>`;
  showToast('Attendance logged for '+emp.first+' '+emp.last, 'var(--accent2)');
}

function resetAaForm() {
  aaSelEmp = null;
  document.getElementById('aaFormBody').style.display='';
  document.getElementById('aaSuccess')?.classList.remove('show');
  aaRenderEmps();
  aaUpdateSummary();
}

// ═══════════════════════════════════════════════════════
//  ADD PAYROLL PAGE
// ═══════════════════════════════════════════════════════
let apSelEmp = null;

function apRenderEmps() {
  buildEmpPicker('apEmpGrid', 'apSelEmp', 'apSelectEmp', null);
}
function apSelectEmp(id) {
  apSelEmp = id;
  apRenderEmps();
  // Pre-fill salary from payrollData if available
  const pr = payrollData.find(e=>e.id===id);
  if (pr) {
    ['apBasic','apHousing','apTransport'].forEach((fid,i) => {
      const vals = [pr.basic, pr.housing, pr.transport];
      const el = document.getElementById(fid);
      if (el) el.value = vals[i];
    });
  }
  apUpdateCalc();
}

function apUpdateCalc() {
  const g = id => parseFloat(document.getElementById(id)?.value)||0;
  const basic    = g('apBasic');
  const housing  = g('apHousing');
  const transport= g('apTransport');
  const other    = g('apOther');
  const overtime = g('apOvertime');
  const bonus    = g('apBonus');
  const taxRate  = g('apTaxRate');
  const late     = g('apLate');
  const absence  = g('apAbsence');
  const otherD   = g('apOtherDeduct');

  const allowances = housing + transport + other;
  const extras     = overtime + bonus;
  const tax        = basic * (taxRate/100);
  const deductions = tax + late + absence + otherD;
  const net        = basic + allowances + extras - deductions;

  const fmt = v => '$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const s = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
  s('apCalcBasic',  fmt(basic));
  s('apCalcAllow',  '+ '+fmt(allowances));
  s('apCalcOT',     '+ '+fmt(extras));
  s('apCalcTax',    '− '+fmt(tax));
  s('apCalcDeduct', '− '+fmt(late+absence+otherD));
  s('apCalcNet',    fmt(net));

  // sidebar
  const emp = apSelEmp ? formEmps.find(e=>e.id===apSelEmp) : null;
  s('apSumEmp',    emp ? emp.first+' '+emp.last : '—');
  s('apSumBasic',  fmt(basic));
  s('apSumAllow',  '+'+fmt(allowances+extras));
  s('apSumDeduct', '−'+fmt(deductions));
  s('apSumNet',    fmt(net));

  // vs last month bar
  const lastNet = 5760;
  const thisPct = Math.min(100, (net/Math.max(net,lastNet))*100);
  const vsFill = document.getElementById('apVsThis');
  if (vsFill) vsFill.style.width = thisPct+'%';
  s('apVsThisVal', fmt(net));
  const diff = net - lastNet;
  const diffLbl = document.getElementById('apDiffLabel');
  if (diffLbl) diffLbl.innerHTML = diff>=0
    ? `<span style="color:var(--accent2)">&#8593; $${Math.abs(diff).toFixed(2)} more than last month</span>`
    : `<span style="color:var(--accent3)">&#8595; $${Math.abs(diff).toFixed(2)} less than last month</span>`;

  const month = document.getElementById('apMonth');
  s('apSumPeriod', month?.options[month.selectedIndex]?.text||'—');
}

function apSubmit() {
  if (!apSelEmp) { showToast('Please select an employee','var(--accent3)'); return; }
  const emp = formEmps.find(e=>e.id===apSelEmp);
  const g = id => parseFloat(document.getElementById(id)?.value)||0;
  const basic = g('apBasic');
  if (!basic) { showToast('Please enter basic salary','var(--accent3)'); return; }

  const net = parseFloat((document.getElementById('apCalcNet')?.textContent||'0').replace(/[^0-9.]/g,''));
  document.getElementById('apFormBody').style.display='none';
  const succ = document.getElementById('apSuccess');
  succ.classList.add('show');
  const ss = document.getElementById('apSuccessSummary');
  const month = document.getElementById('apMonth');
  const period = month?.options[month.selectedIndex]?.text||'—';
  if (ss) ss.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Employee</div><div style="font-weight:600;">${emp.first} ${emp.last}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Period</div><div style="font-weight:600;color:var(--accent)">${period}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Basic Salary</div><div style="font-weight:500;">$${basic.toLocaleString()}</div></div>
      <div><div style="font-size:11px;color:var(--muted);margin-bottom:2px;">Net Pay</div><div style="font-weight:700;color:var(--accent2);">$${net.toLocaleString()}</div></div>
    </div>`;
  showToast('Payroll entry saved for '+emp.first+' '+emp.last, 'var(--accent2)');
}

function resetApForm() {
  apSelEmp = null;
  document.getElementById('apFormBody').style.display='';
  document.getElementById('apSuccess')?.classList.remove('show');
  apRenderEmps();
  apUpdateCalc();
}

// ═══════════════════════════════════════════════════════
//  PAGE INIT HOOKS for new pages
// ═══════════════════════════════════════════════════════
(function() {
  window._extraInits = {
    'add-leave':      () => { alRenderEmps(); alRenderCal(); alUpdateSummary(); },
    'add-attendance': () => { aaRenderEmps(); aaToggleFields(); aaCalcHours(); aaUpdateSummary(); },
    'add-payroll':    () => { apRenderEmps(); apUpdateCalc(); },
  };
})();

document.addEventListener('hrnavigated', function(e) {
  const page = e.detail;
  if (window._extraInits && window._extraInits[page]) {
    window._extraInits[page]();
  }
});

// Set today as default attendance date
(function() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth()+1).padStart(2,'0');
  const d = String(today.getDate()).padStart(2,'0');
  const el = document.getElementById('aaDate');
  if (el) el.value = y+'-'+m+'-'+d;
})();
