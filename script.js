// Lưu dữ liệu lịch khám trên trình duyệt.
const KEY = 'cliniccareAppointments';
const $ = id => document.getElementById(id);
function load() { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
function save(items) { localStorage.setItem(KEY, JSON.stringify(items)); }
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
// Chuyển giữa ba giao diện.
function navigate() {
 const page = ['home','booking','admin'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
 document.querySelectorAll('main > section').forEach(s => s.hidden = s.id !== page);
 document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active',a.hash === '#'+page));
 $('date').min = today();
 if(page === 'admin') render();
}
// Sinh mã ngẫu nhiên, tránh trùng mã đã lưu.
function makeCode(items) {
 const suffix = today().split('-').reverse().join('');
 const used = new Set(items.map(x => x.code));
 const start = Math.floor(Math.random()*9000);
 for(let i=0;i<9000;i++) { const code = `CC-${1000+(start+i)%9000}-${suffix}`; if(!used.has(code)) return code; }
 throw new Error('Đã hết mã lịch hẹn trong ngày.');
}
$('bookingForm').addEventListener('submit', e => {
 e.preventDefault(); $('error').textContent = '';
 const data = Object.fromEntries(new FormData(e.target));
 Object.keys(data).forEach(k => data[k] = data[k].trim());
 if(Object.values(data).some(v => !v) || !/^0[0-9]{9}$/.test(data.phone) || data.date < today()) { $('error').textContent = 'Vui lòng kiểm tra thông tin, số điện thoại và ngày khám.'; return; }
 try { const items = load(); data.code = makeCode(items); data.status = 'Chờ xác nhận'; items.push(data); save(items); $('code').textContent = data.code; e.target.reset(); $('modal').showModal(); } catch(err) { $('error').textContent = 'Không thể lưu lịch hẹn: '+err.message; }
});
$('closeModal').onclick = () => $('modal').close();
$('viewBooking').onclick = () => $('modal').close();
// Lọc, sắp xếp và hiển thị bảng bằng DOM.
function render() {
 const query = $('search').value.trim().toLowerCase();
 const direction = $('sort').value === 'asc' ? 1 : -1;
 const items = load().filter(x => x.phone.includes(query) || x.code.toLowerCase().includes(query)).sort((a,b) => direction*a.date.localeCompare(b.date));
 $('rows').replaceChildren(); $('count').textContent = `${items.length} lịch hẹn`;
 if(!items.length) { const tr = $('rows').insertRow(); const td = tr.insertCell(); td.colSpan=6; td.textContent='Không tìm thấy lịch hẹn.'; }
 items.forEach(x => {
 const tr = $('rows').insertRow();
 [x.code,x.name,x.phone,x.department,x.date.split('-').reverse().join('/')+' · '+x.time].forEach(v => tr.insertCell().textContent = v);
 const select = document.createElement('select'); select.setAttribute('aria-label','Trạng thái '+x.code);
 ['Chờ xác nhận','Đã xác nhận','Đã hủy'].forEach(s => select.add(new Option(s,s)));
 select.value=x.status; select.disabled=x.status !== 'Chờ xác nhận';
 select.onchange = () => { const all=load(); const item=all.find(a=>a.code===x.code); if(item && item.status==='Chờ xác nhận') { item.status=select.value; save(all); } render(); };
 tr.insertCell().append(select);
 });
}
$('search').addEventListener('input',render); $('sort').addEventListener('change',render); window.addEventListener('hashchange',navigate); window.addEventListener('storage',navigate); navigate();
