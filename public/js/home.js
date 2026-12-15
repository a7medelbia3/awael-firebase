// الصفحة الرئيسية: الأقسام، المواد، المدرّسون، والتوجيه بالهاش.
const subs=[["اللغة العربية","الصف الأول الثانوي","📖","#0E8C82",22],["اللغة الإنجليزية","الصف الخامس","🔤","#2563a8",56],["الرياضيات","الصف الثالث الإعدادي","➗","#b8541c",40],["الأحياء","الصف الثاني الثانوي","🧬","#2f8a3e",31],["الفيزياء","الصف الثالث الثانوي","⚛️","#7a3fb0",36],["التاريخ","الصف الثاني الثانوي","🏛️","#a8742a",32],["الجغرافيا","الصف الثالث الثانوي","🌍","#1b7f9e",24],["البرمجة","المرحلة الثانوية","💻","#c23b5a",18]];
const ts=[["سامي عادل",[2],"معلّم رياضيات بخبرة 12 سنة، يبسّط المسائل بخطوات واضحة."],["منى فؤاد",[0],"مدرّسة لغة عربية، تهتم بالنحو والبلاغة والتعبير."],["هشام كمال",[4],"مدرّس فيزياء يشرح الفكرة بتجارب وأمثلة من الحياة."],["ليلى حسن",[1],"مدرّسة لغة إنجليزية، تركّز على المحادثة والقواعد."],["عمر ناجي",[7],"مهندس برمجيات يعلّم الأساسيات بمشاريع صغيرة."],["نادية صالح",[3],"مدرّسة أحياء، تشرح بالرسومات والمخططات."],["يوسف رمزي",[2],"مدرّس رياضيات متخصص في التدريب على الامتحانات."],["كريم أمين",[5,6],"مدرّس تاريخ وجغرافيا بأسلوب القصة والخرائط."],["هالة مصطفى",[0],"مدرّسة لغة عربية، متخصصة في القراءة والنصوص."],["أحمد وليد",[1],"مدرّس إنجليزية يركّز على المفردات والكتابة."]];
const cols=["#0E8C82","#2563a8","#b8541c","#7a3fb0","#c23b5a"];
const g=document.getElementById("grid"),e=document.getElementById("empty");
function draw(f){g.innerHTML="";let n=0;subs.forEach((s,i)=>{if(f&&!s[0].includes(f))return;n++;
g.insertAdjacentHTML("beforeend",`<div class="card"><div class="thumb" style="background:linear-gradient(135deg,${s[3]},${s[3]}aa)">${s[2]}<b>${s[4]} درسًا</b></div><div class="b"><small>${s[1]}</small><h3>${s[0]}</h3><small>${tOf(i).map(x=>x[0][0]).join("، ")}</small><small>${tOf(i).length} مدرّسين تختار منهم</small><a class="btn" href="#subject-${i}">ابدأ المادة</a></div></div>`)});
e.style.display=n?"none":"block"}
draw("");
document.getElementById("q").addEventListener("input",x=>draw(x.target.value.trim()));
function tOf(i){return ts.map((t,k)=>[t,k]).filter(x=>x[0][1].includes(i))}
function av(k,s){return `<div class="av" style="background:${cols[k%5]};${s||""}">${ts[k][0][0]}</div>`}
const lt=["مقدمة المنهج","الوحدة الأولى","الوحدة الثانية","مراجعة منتصف الفصل","الوحدة الثالثة","المراجعة النهائية"];
const done=new Set(),pg=document.getElementById("page"),mn=document.getElementById("top");
document.getElementById("tl").innerHTML=ts.map((t,k)=>`<a class="t" href="#teacher-${k}">${av(k)}<b>${t[0]}</b><small>${t[1].map(i=>subs[i][0]).join("، ")}</small></a>`).join("");
function subjectView(i){const s=subs[i];return `<p><a class="back" href="#subjects">← كل المواد</a></p><h2>${s[2]} ${s[0]}</h2><p class="sub">${s[1]}، اختر مدرّسك وابدأ دروسه.</p><div class="grid">${tOf(i).map(x=>`<a class="card" href="#teacher-${x[1]}"><div class="b" style="text-align:center">${av(x[1])}<h3>${x[0][0]}</h3><small>${x[0][2]}</small><span class="btn" style="margin-top:10px">شاهد دروسه</span></div></a>`).join("")}</div>`}
function teacherView(k){const t=ts[k],sn=t[1].map(i=>subs[i]);let j=0;return `<p><a class="back" href="#subject-${t[1][0]}">← ${sn[0][0]}</a></p><div class="th">${av(k,"width:96px;height:96px;font-size:36px;margin:0")}<div><h2 style="margin:0">${t[0]}</h2><small>${sn.map(s=>s[0]).join("، ")}</small><p style="margin:6px 0 0">${t[2]}</p></div></div><div class="st"><div><b>${sn.length*lt.length}</b>درسًا</div><div><b>${sn.length*3}</b>اختبارات</div><div><b>${sn.length*5}</b>ملفات مراجعة</div></div><h3>دروس ${t[0]}</h3>${sn.map(s=>lt.map(x=>{const n=j++;return `<button class="ls${done.has(k+"-"+n)?" ok":""}" data-d="${k}-${n}"><span>▶ ${s[0]}: ${x}</span><small>${12+(n%6)*3} دقيقة</small></button>`}).join("")).join("")}`}
function route(){const h=location.hash;if(h==="#account"){import("./account.js").then(m=>m.showAccount());return}const m=h.match(/^#(subject|teacher)-(\d+)$/);
if(!m){if(pg.hidden)return;pg.hidden=true;mn.hidden=false;const el=h.length>1&&document.getElementById(h.slice(1));el?el.scrollIntoView():scrollTo(0,0);return}
const i=+m[2];
if(m[1]==="subject"&&subs[i])pg.innerHTML=subjectView(i);else if(m[1]==="teacher"&&ts[i])pg.innerHTML=teacherView(i);else{location.hash="";return}
mn.hidden=true;pg.hidden=false;scrollTo(0,0)}
pg.addEventListener("click",e=>{const b=e.target.closest(".ls");if(!b)return;const d=b.dataset.d;done.has(d)?done.delete(d):done.add(d);b.classList.toggle("ok")});
addEventListener("hashchange",route);route();
