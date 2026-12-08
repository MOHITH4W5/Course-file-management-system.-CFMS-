import * as XLSX from 'xlsx';
import './marks.css';

const accounts = [
  { username: 'Ranjith KN', password: 'ranjith@cfmsmitt' },
  { username: 'Sunil C', password: 'sunil@cfmsmitt' },
  { username: 'Mamatha NB', password: 'mamatha@cfmsmitt' },
  { username: 'Srinidhi N Koppal', password: 'srinidhi@cfmsmitt' }
];

let signedInUser = null;
let loginError = '';
let toastTimer = null;
let assessments = [
  { key: 'ia1', label: 'IA 1', max: 30, fixed: true },
  { key: 'ia2', label: 'IA 2', max: 30, fixed: true },
  { key: 'assignment', label: 'Assignment', max: 10 },
  { key: 'activity', label: 'Activity', max: 10 },
  { key: 'see', label: 'SEE', max: 40 }
];
let students = [
  { usn: '4MT21CS001', name: 'Aarav Kumar', ia1: 25, ia2: 27, assignment: 9, activity: 9, see: 33 },
  { usn: '4MT21CS002', name: 'Diya S', ia1: 22, ia2: 25, assignment: 8, activity: 8, see: 31 },
  { usn: '4MT21CS003', name: 'Ishaan R', ia1: 28, ia2: 27, assignment: 10, activity: 9, see: 35 }
];
let courseDetails = { code: 'CS401', name: 'Software Engineering', semester: '7' };

const icon = {
  upload: '<svg viewBox="0 0 24 24"><path d="M12 16V3m0 0L7 8m5-5 5 5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 3v13m0 0 5-5m-5 5-5-5M5 20h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>'
};

const reducedIaMaximum = 15;
const reducedIa1 = student => (Number(student.ia1 || 0) / 30) * reducedIaMaximum;
const reducedIa2 = student => (Number(student.ia2 || 0) / 30) * reducedIaMaximum;
const totalMaximum = () => (reducedIaMaximum * 2) + assessments.filter(assessment => !['ia1', 'ia2'].includes(assessment.key)).reduce((sum, assessment) => sum + Number(assessment.max || 0), 0);
const studentTotal = student => reducedIa1(student) + reducedIa2(student) + assessments.filter(assessment => !['ia1', 'ia2'].includes(assessment.key)).reduce((sum, assessment) => sum + Number(student[assessment.key] || 0), 0);
const percentage = student => totalMaximum() ? (studentTotal(student) / totalMaximum()) * 100 : 0;
const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));

function loginView() {
  document.querySelector('#app').innerHTML = `<main class="login-shell"><section class="login-brand"><div class="brand-mark">CF</div><div><p class="eyebrow">Course File Management System</p><h1>Marks made<br><em>simple.</em></h1><p>Enter student marks, calculate results automatically, and export the final sheet to Excel.</p></div><small>Marks management portal</small></section><section class="login-panel"><form id="login-form" class="login-card"><p class="eyebrow">Secure access</p><h2>Sign in</h2><p class="muted">Use your assigned username and password.</p><label>Username<input name="username" autocomplete="username" required autofocus placeholder="Enter username"></label><label>Password<input name="password" type="password" autocomplete="current-password" required placeholder="Enter password"></label>${loginError ? `<p class="form-error">${loginError}</p>` : ''}<button class="button primary full" type="submit">Open marks manager</button></form></section></main>`;
  document.querySelector('#login-form').onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const account = accounts.find(item => item.username === String(data.get('username')).trim() && item.password === String(data.get('password')));
    if (!account) { loginError = 'Incorrect username or password.'; loginView(); return; }
    signedInUser = account.username;
    loginError = '';
    render();
  };
}

function assessmentSetup() {
  return assessments.map((assessment, index) => `<label class="assessment-input"><span>${escapeHtml(assessment.label)}${assessment.fixed ? ' (fixed)' : ''}</span><input type="number" min="0" step="1" value="${assessment.max}" data-max-index="${index}" aria-label="Maximum marks for ${escapeHtml(assessment.label)}" ${assessment.fixed ? 'disabled' : ''}></label>`).join('');
}

function marksRows() {
  const max = totalMaximum();
  return students.map((student, rowIndex) => `<tr><td><input value="${escapeHtml(student.usn)}" data-cell="usn" data-row="${rowIndex}" aria-label="USN"></td><td><input value="${escapeHtml(student.name)}" data-cell="name" data-row="${rowIndex}" aria-label="Student name"></td>${assessments.map(assessment => `<td><input class="mark-input" type="number" min="0" max="${assessment.max}" step="0.5" value="${student[assessment.key] ?? ''}" data-cell="${assessment.key}" data-row="${rowIndex}" aria-label="${escapeHtml(assessment.label)} for ${escapeHtml(student.name)}"></td>`).join('')}<td class="reduced-ia1">${reducedIa1(student).toFixed(2)} / ${reducedIaMaximum}</td><td class="reduced-ia2">${reducedIa2(student).toFixed(2)} / ${reducedIaMaximum}</td><td class="total-cell">${studentTotal(student).toFixed(1)} / ${max}</td><td><b class="percentage">${percentage(student).toFixed(2)}%</b></td><td><button class="remove-row" data-remove-row="${rowIndex}" aria-label="Remove ${escapeHtml(student.name)}">${icon.close}</button></td></tr>`).join('');
}

function marksView() {
  const max = totalMaximum();
  document.querySelector('#app').innerHTML = `<main class="marks-app"><header class="app-header"><a class="app-title" href="#"><span>CF</span><b>Course File<br>Management</b></a><div class="header-copy"><b>Marks manager</b><span>${escapeHtml(signedInUser)}</span></div></header><section class="workspace"><div class="page-title"><div><p class="eyebrow">Marks entry and result calculation</p><h1>Student marks</h1><p class="muted">Enter marks manually or import an Excel workbook. Totals and percentages update automatically.</p></div><button class="sign-out" data-action="sign-out">Sign out</button></div><section class="course-settings"><label>Course code<input id="course-code" value="${escapeHtml(courseDetails.code)}" placeholder="e.g. CS401"></label><label>Course name<input id="course-name" value="${escapeHtml(courseDetails.name)}" placeholder="Enter course name"></label><label>Semester<input id="semester" value="${escapeHtml(courseDetails.semester)}" placeholder="e.g. 7"></label></section><section class="control-grid"><article class="card assessment-card"><div><p class="eyebrow">Maximum marks</p><h2>Assessment setup</h2></div><div class="assessment-grid">${assessmentSetup()}</div><p class="hint">IA 1 and IA 2 are fixed at 30 each. Each IA is independently reduced to 15 marks.</p></article><article class="card import-card"><p class="eyebrow">Excel import</p><h2>Upload marks sheet</h2><p>Use columns named USN, Student Name, and the assessment names shown here.</p><label class="upload-box">${icon.upload}<b>Choose an Excel file</b><span>.xlsx or .xls</span><input id="excel-file" type="file" accept=".xlsx,.xls"></label></article><article class="card result-card"><p class="eyebrow">Class summary</p><div class="summary-number"><b>${max}</b><span>maximum marks</span></div><div class="summary-number"><b>${students.length}</b><span>students</span></div></article></section><section class="table-card"><div class="table-toolbar"><div><h2>Marks register</h2><p>IA 1 and IA 2 are entered out of 30. Each assessment is automatically reduced to an individual score out of 15.</p></div><div><button class="button secondary" data-action="add-student">${icon.plus} Add student</button><button class="button primary" data-action="download">${icon.download} Download Excel</button></div></div><div class="table-wrap"><table><thead><tr><th>USN</th><th>Student name</th>${assessments.map(assessment => `<th>${escapeHtml(assessment.label)}<small>/ ${assessment.max}</small></th>`).join('')}<th>IA 1 Reduced<small>/ ${reducedIaMaximum}</small></th><th>IA 2 Reduced<small>/ ${reducedIaMaximum}</small></th><th>Total<small>/ ${max}</small></th><th>Percentage</th><th></th></tr></thead><tbody>${marksRows()}</tbody></table></div></section></section></main>`;
  bindMarksEvents();
}

function normalise(value) { return String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

function importWorkbook(file) {
  const reader = new FileReader();
  reader.onload = event => {
    try {
      const workbook = XLSX.read(event.target.result, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      if (!rows.length) throw new Error('The workbook has no rows.');
      const headers = Object.keys(rows[0]);
      const columnFor = keys => headers.find(header => keys.includes(normalise(header)));
      const usnColumn = columnFor(['usn', 'studentid', 'studentnumber', 'rollno', 'rollnumber']);
      const nameColumn = columnFor(['studentname', 'name', 'student']);
      if (!usnColumn || !nameColumn) throw new Error('The sheet needs USN and Student Name columns.');
      students = rows.filter(row => row[usnColumn] || row[nameColumn]).map(row => {
        const student = { usn: row[usnColumn], name: row[nameColumn] };
        assessments.forEach(assessment => {
          const column = headers.find(header => normalise(header) === normalise(assessment.label) || normalise(header) === normalise(assessment.key));
          student[assessment.key] = column ? Number(row[column]) || 0 : 0;
        });
        return student;
      });
      marksView();
      notify(`${students.length} students imported from Excel.`);
    } catch (error) { notify(error.message || 'Could not read that Excel file.', true); }
  };
  reader.readAsArrayBuffer(file);
}

function exportWorkbook() {
  const courseCode = courseDetails.code || 'Course';
  const courseName = courseDetails.name || '';
  const semester = courseDetails.semester || '';
  const max = totalMaximum();
  const rows = students.map(student => ({
    USN: student.usn,
    'Student Name': student.name,
    ...Object.fromEntries(assessments.map(assessment => [assessment.label, Number(student[assessment.key] || 0)])),
    'IA 1 Reduced (out of 15)': Number(reducedIa1(student).toFixed(2)),
    'IA 2 Reduced (out of 15)': Number(reducedIa2(student).toFixed(2)),
    'Total Marks': studentTotal(student),
    'Maximum Marks': max,
    Percentage: Number(percentage(student).toFixed(2))
  }));
  const worksheet = XLSX.utils.aoa_to_sheet([[`${courseCode} - ${courseName}`], [`Semester: ${semester}`], []]);
  XLSX.utils.sheet_add_json(worksheet, rows, { origin: 'A4' });
  worksheet['!cols'] = [{ wch: 16 }, { wch: 26 }, ...assessments.map(() => ({ wch: 11 })), { wch: 21 }, { wch: 21 }, { wch: 13 }, { wch: 15 }, { wch: 13 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Marks Register');
  XLSX.writeFile(workbook, `${courseCode.replace(/[^a-z0-9]/gi, '_')}_marks_register.xlsx`);
}

function bindMarksEvents() {
  document.querySelectorAll('[data-max-index]').forEach(input => input.oninput = event => {
    assessments[Number(event.currentTarget.dataset.maxIndex)].max = Math.max(0, Number(event.currentTarget.value) || 0);
    marksView();
  });
  document.querySelectorAll('[data-cell]').forEach(input => input.oninput = event => {
    const row = students[Number(event.currentTarget.dataset.row)];
    const field = event.currentTarget.dataset.cell;
    if (assessments.some(assessment => assessment.key === field)) {
      const assessment = assessments.find(item => item.key === field);
      row[field] = Math.max(0, Math.min(Number(event.currentTarget.value) || 0, Number(assessment.max) || 0));
    } else row[field] = event.currentTarget.value;
    const rowElement = event.currentTarget.closest('tr');
    rowElement.querySelector('.reduced-ia1').textContent = `${reducedIa1(row).toFixed(2)} / ${reducedIaMaximum}`;
    rowElement.querySelector('.reduced-ia2').textContent = `${reducedIa2(row).toFixed(2)} / ${reducedIaMaximum}`;
    rowElement.querySelector('.total-cell').textContent = `${studentTotal(row).toFixed(1)} / ${totalMaximum()}`;
    rowElement.querySelector('.percentage').textContent = `${percentage(row).toFixed(2)}%`;
  });
  document.querySelectorAll('[data-remove-row]').forEach(button => button.onclick = () => { students.splice(Number(button.dataset.removeRow), 1); marksView(); });
  document.querySelector('[data-action="add-student"]').onclick = () => { students.push({ usn: '', name: '', ...Object.fromEntries(assessments.map(item => [item.key, 0])) }); marksView(); };
  document.querySelector('[data-action="download"]').onclick = exportWorkbook;
  document.querySelector('#excel-file').onchange = event => { if (event.currentTarget.files[0]) importWorkbook(event.currentTarget.files[0]); };
  document.querySelector('[data-action="sign-out"]').onclick = () => { signedInUser = null; loginView(); };
  document.querySelector('#course-code').oninput = event => { courseDetails.code = event.currentTarget.value; };
  document.querySelector('#course-name').oninput = event => { courseDetails.name = event.currentTarget.value; };
  document.querySelector('#semester').oninput = event => { courseDetails.semester = event.currentTarget.value; };
}

function notify(message, isError = false) {
  clearTimeout(toastTimer);
  document.querySelector('.toast')?.remove();
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  document.body.append(toast);
  toastTimer = setTimeout(() => toast.remove(), 3200);
}

function render() { signedInUser ? marksView() : loginView(); }
render();
