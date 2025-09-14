
'use strict';
const API = 'https://api.quran.gading.dev';
const audioCdn = 'https://cdn.islamic.network/quran/audio/128'; // {reciter}/{surah}.mp3

// DOM helpers
const el = id => document.getElementById(id);
const qs = sel => document.querySelector(sel);

const surahListEl = el('surahList');
const versesEl = el('verses');
const surahHeader = el('surahHeader');
const surahInfo = el('surahInfo');
const searchInput = el('search');
const reciterSelect = el('reciterSelect');
const audioEl = el('audio');

let surahIndex = []; // list of surah metadata
let currentSurah = null;
let fontSize = parseInt(localStorage.getItem('fontSize')||18);
let bookmarks = JSON.parse(localStorage.getItem('bookmarks')||'[]');

const reciters = [
  {id:'ar.alafasy', name:'Mishary Alafasy'},
  {id:'ar.abdulbasitmurattal', name:'Abdul Basit'},
  {id:'ar.minshawi', name:'Minshawi'}
];

function populateReciters(){
  reciters.forEach(r=>{
    const o = document.createElement('option'); o.value = r.id; o.textContent = r.name; reciterSelect.appendChild(o);
  });
  reciterSelect.value = localStorage.getItem('reciter') || reciters[0].id;
  reciterSelect.addEventListener('change', ()=> localStorage.setItem('reciter', reciterSelect.value));
}

async function fetchSurahList(){
  surahListEl.innerText = 'Memuat...';
  try{
    const res = await fetch(API + '/surah');
    const data = await res.json();
    surahIndex = data.data || [];
    localStorage.setItem('surahIndex', JSON.stringify(surahIndex));
    renderSurahList(surahIndex);
  }catch(e){
    const cached = JSON.parse(localStorage.getItem('surahIndex')||'[]');
    if(cached.length){ surahIndex = cached; renderSurahList(cached); surahListEl.insertAdjacentHTML('afterbegin','<small style="color:gray">Menampilkan data tersimpan (offline)</small>'); }
    else surahListEl.innerText = 'Gagal memuat daftar surah. Coba buka saat online.';
  }
}

function renderSurahList(list){
  surahListEl.innerHTML = '';
  list.forEach(s=>{
    const div = document.createElement('div');
    div.className = 'surah-item';
    div.innerHTML = `<div><strong>${s.number}. ${s.name.transliteration.id}</strong><div style="font-size:12px;color:gray">${s.revelation.id} • ${s.total_verses} ayat</div></div>`;
    div.addEventListener('click', ()=> loadSurah(s.number));
    surahListEl.appendChild(div);
  });
}

searchInput.addEventListener('input', e=>{
  const q = e.target.value.toLowerCase().trim();
  if(!q) return renderSurahList(surahIndex);
  const filtered = surahIndex.filter(s=> s.name.transliteration.id.toLowerCase().includes(q) || s.name.short.toLowerCase().includes(q) || String(s.number)===q );
  renderSurahList(filtered);
});

async function loadSurah(num){
  versesEl.innerHTML = 'Memuat...';
  surahHeader.innerText = 'Memuat surah...';
  try{
    const res = await fetch(API + '/surah/' + num);
    const data = await res.json();
    const s = data.data;
    localStorage.setItem('surah_'+num, JSON.stringify(s));
    currentSurah = s;
    renderSurah(s);
  }catch(e){
    const cached = JSON.parse(localStorage.getItem('surah_'+num) || 'null');
    if(cached){ currentSurah = cached; renderSurah(cached); surahHeader.insertAdjacentHTML('afterbegin','<small style="color:gray">Menampilkan data tersimpan (offline)</small>'); }
    else { versesEl.innerText = 'Tidak dapat memuat surah. Buka saat online sekali untuk meng-cache.'; surahHeader.innerText = 'Pilih surah untuk mulai'; }
  }
}

function renderSurah(s){
  surahHeader.innerText = s.name.transliteration.id + ' — ' + s.name.translation.id;
  surahInfo.innerText = s.number + ' · ' + s.name.short + ' · ' + s.verses.length + ' ayat';
  versesEl.innerHTML = '';
  s.verses.forEach(v=>{
    const div = document.createElement('div'); div.className = 'verse';
    const meta = document.createElement('div'); meta.className='verse-meta'; meta.innerText = '('+v.number.inSurah+')';
    const arab = document.createElement('div'); arab.className='arab'; arab.style.fontSize = (fontSize+8)+'px'; arab.innerText = v.text.arab;
    const trans = document.createElement('div'); trans.className='trans'; trans.style.fontSize = fontSize+'px'; trans.innerText = v.translation ? v.translation.id : (v.text.transliteration ? v.text.transliteration.en : '');
    const btns = document.createElement('div'); btns.style.marginTop='6px';
    const bm = document.createElement('button'); bm.innerText='🔖'; bm.title='Bookmark ayat'; bm.addEventListener('click', ()=> toggleBookmark(s.number, v.number.inSurah, div));
    btns.appendChild(bm);
    div.appendChild(meta); div.appendChild(arab); div.appendChild(trans); div.appendChild(btns);
    if(isBookmarked(s.number, v.number.inSurah)) div.classList.add('highlight');
    versesEl.appendChild(div);
  });
  // setup audio
  setupAudioForSurah(s.number);
  // save last read
  localStorage.setItem('lastRead', JSON.stringify({number: s.number, time: Date.now()}));
}

function toggleBookmark(surah, ayat, node){
  let arr = JSON.parse(localStorage.getItem('bookmarks')||'[]');
  const found = arr.find(x=> x.surah===surah && x.ayat===ayat);
  if(found) arr = arr.filter(x=> !(x.surah===surah && x.ayat===ayat));
  else arr.push({surah:surah, ayat:ayat, time:Date.now()});
  localStorage.setItem('bookmarks', JSON.stringify(arr));
  if(node) node.classList.toggle('highlight', !found);
}

function isBookmarked(surah, ayat){
  const arr = JSON.parse(localStorage.getItem('bookmarks')||'[]');
  return arr.some(x=> x.surah===surah && x.ayat===ayat);
}

function showBookmarks(){
  const list = JSON.parse(localStorage.getItem('bookmarks')||'[]');
  const box = el('bookmarkList');
  box.innerHTML = '';
  if(!list.length) box.innerHTML = '<p>Tidak ada bookmark</p>';
  list.forEach(b=>{
    const d = document.createElement('div'); d.style.padding='8px'; d.style.borderBottom='1px solid rgba(0,0,0,0.04)';
    d.innerHTML = `<strong>Surah ${b.surah} — Ayat ${b.ayat}</strong> <div style="font-size:12px;color:gray">${new Date(b.time).toLocaleString()}</div>`;
    d.addEventListener('click', ()=>{ loadSurah(b.surah); setTimeout(()=>{ location.hash = '#v'+b.ayat; }, 500); el('bookmarkModal').classList.add('hidden'); });
    box.appendChild(d);
  });
  el('bookmarkModal').classList.remove('hidden');
}

el('bookmarkListBtn').addEventListener('click', showBookmarks);
el('closeBookmarks').addEventListener('click', ()=> el('bookmarkModal').classList.add('hidden'));

// font controls
el('incFont').addEventListener('click', ()=>{ fontSize = Math.min(36, fontSize+2); localStorage.setItem('fontSize', fontSize); if(currentSurah) renderSurah(currentSurah); });
el('decFont').addEventListener('click', ()=>{ fontSize = Math.max(12, fontSize-2); localStorage.setItem('fontSize', fontSize); if(currentSurah) renderSurah(currentSurah); });

// audio
function getReciter(){ return localStorage.getItem('reciter') || reciters[0].id; }
function audioUrl(surah){ return audioCdn + '/' + getReciter() + '/' + surah + '.mp3'; }

function setupAudioForSurah(surah){
  const url = audioUrl(surah);
  audioEl.src = url;
  el('playAudio').onclick = ()=>{ if(audioEl.paused) audioEl.play(); else audioEl.pause(); updatePlayBtn(); };
  audioEl.onplay = updatePlayBtn; audioEl.onpause = updatePlayBtn;
  el('cacheAudio').onclick = ()=> cacheAudio(url).then(()=> alert('Audio dicache untuk offline.')).catch(e=> alert('Gagal cache audio: '+e.message));
}

function updatePlayBtn(){ el('playAudio').innerText = audioEl && !audioEl.paused ? '⏸' : '▶️'; }

async function cacheAudio(url){
  if(!('caches' in window)) throw new Error('Cache API tidak tersedia');
  const cache = await caches.open('audio-cache');
  const res = await fetch(url);
  if(!res.ok) throw new Error('Gagal mengunduh audio');
  await cache.put(url, res.clone());
  return true;
}

// theme toggle
el('themeToggle').addEventListener('click', ()=>{
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? '' : 'dark');
  el('themeToggle').textContent = isDark ? '🌙' : '☀️';
});

// init
populateReciters();
fetchSurahList();
// load last read surah if any
const last = JSON.parse(localStorage.getItem('lastRead')||'null');
if(last && last.number) setTimeout(()=> loadSurah(last.number), 500);
