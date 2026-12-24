(function(){"use strict";
var out=document.getElementById("psim-out"),list=document.getElementById("psim-list"),mo=document.getElementById("psim-months"),so=document.getElementById("psim-sort");
var data=[];
function yen(n){return n.toLocaleString("ja-JP")+"円"}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]})}
function today(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function current(e){var t=today();if(t>e.valid_until)return false;var c=e.campaign;if(c&&c.affects_price&&t>String(c.until).slice(0,10))return false;return true}
function cstat(e,m){var c=e.contract;if(!c||e.billing!=="monthly")return"none";var mt=c.min_term_months,cf=c.cancel_fee,ar=c.auto_renew;
if(cf===0||mt===0)return"none";if(typeof mt!=="number")return"unknown";if(m<mt)return typeof cf==="number"?"charged":"unknown";
if(!ar)return"free";var w=ar.free_window_months;if(typeof w!=="number")return"unknown";
return(m-Math.floor(m/mt)*mt)<w?"free":(typeof cf==="number"?"charged":"unknown")}
function missing(e,m){var c=e.contract||{},x=(c.unknown_required_fees||[]).slice();if(cstat(e,m)==="unknown")x.push("解約金");return x}
function total(e,m){var x=e.extra_fees||[],once=0,mon=0,yr=0;x.forEach(function(f){if(f.when==="once")once+=f.amount;else if(f.when==="monthly")mon+=f.amount;else yr+=f.amount});
if(e.billing==="course"){var t=e.term_months;return e.initial_fee+e.course_fee+once+mon*t+yr*Math.ceil(t/12)}
var c=e.contract||{},t2=e.initial_fee+(e.monthly_fee+mon)*m+once+yr*Math.ceil(m/12);
if(cstat(e,m)==="charged")t2+=c.cancel_fee;
var ib=c.installment_balance;if(ib&&typeof ib.amount==="number"&&m<ib.months)t2+=Math.round(ib.amount*(ib.months-m)/ib.months);return t2}
function cnote(e,m){if(!e.contract)return"";var c=e.contract,s=[];
s.push(typeof c.min_term_months==="number"?(c.min_term_months?"最低利用期間 "+c.min_term_months+"か月":"最低利用期間 なし"):"最低利用期間 不明");
s.push(typeof c.cancel_fee==="number"?(c.cancel_fee?"解約金 "+yen(c.cancel_fee):"解約金 なし"):"解約金 不明（総額に含めていません）");
if(c.auto_renew)s.push("自動更新（"+c.min_term_months+"か月ごと）。解約金がかからない期間："+(typeof c.auto_renew.free_window_months==="number"?"満了月から"+c.auto_renew.free_window_months+"か月":"不明"));
var st=cstat(e,m);if(st==="charged")s.push("この期間では解約金を含みます");
var miss=(c.unknown_required_fees||[]).map(function(x){return x+"（金額は未取得）"});if(st==="unknown")miss.push("この期間で解約したときの解約金（不明）");
if(miss.length)s.push("総額に含めていない費用："+miss.join("、"));
if(c.installment)s.push("分割払い："+c.installment);
if(c.installment_balance&&e.billing==="monthly"&&m<c.installment_balance.months)s.push("この期間では分割の残りを含みます");
(c.discounts||[]).forEach(function(d){s.push("割引："+d.name+" "+yen(d.amount)+"（条件："+d.conditions+"。総額には含めていません）")});
return"／"+esc(s.join("／"))}
function render(){var m=Math.max(1,Math.min(60,parseInt(mo.value,10)||12));
var on=data.filter(function(e){var b=document.getElementById("psim-"+e.id);return b&&b.checked&&current(e)});
if(!on.length){out.setAttribute("data-valid","0");out.innerHTML="比べるプランを選んでください。";return}
var rows=on.map(function(e){return{e:e,t:total(e,m),miss:missing(e,m)}});
var taxes={},bills={};on.forEach(function(e){taxes[e.tax]=1;bills[e.billing]=1});
var comparable=Object.keys(taxes).length===1&&Object.keys(bills).length===1&&rows.every(function(r){return!r.miss.length});
if(so.checked&&comparable)rows.sort(function(a,b){return a.t-b.t});
out.setAttribute("data-valid","1");out.innerHTML=(Object.keys(taxes).length>1?'<p class="warn">税込と税別のプランが混じっています。そのままでは比べられません。</p>':"")+
(so.checked&&!comparable?'<p class="warn">条件が違うプラン（税・支払い方・総額に含めていない費用）があるため、総額の小さい順には並べていません。</p>':"")+
'<div class="tablewrap"><table class="prices"><thead><tr><th>プラン</th><th>総額（計算値）</th><th>内訳</th><th>税</th><th>条件・確認日</th></tr></thead><tbody>'+
rows.map(function(r){var e=r.e,c=e.campaign;return"<tr><th scope=\"row\">"+esc(e.name+" "+e.plan)+"</th><td>"+yen(r.t)+(r.miss.length?'<br><small class="warn">不完全：総額に含めていない費用あり</small>':"")+"<br><small>"+(e.billing==="course"?(e.term_label||"受講期間 "+e.term_months+" か月"):m+" か月")+"</small></td><td>"+
(e.billing==="course"?"受講料 "+yen(e.course_fee):"月額 "+yen(e.monthly_fee))+"・初期費用 "+yen(e.initial_fee)+((e.extra_fees||[]).length?"・追加費用あり":"")+"</td><td>"+esc(e.tax)+"</td><td>"+esc(e.conditions)+cnote(e,m)+
(c?"／キャンペーン："+esc(c.text)+"（"+esc(String(c.until).slice(0,10))+" まで）":"")+"<br><small>"+esc(String(e.checked_at).slice(0,16).replace("T"," "))+' に<a href="'+esc(e.source_url)+'" rel="noopener" target="_blank">公式ページ</a>で確認</small></td></tr>'}).join("")+"</tbody></table></div>"}
fetch("../../assets/prices.json").then(function(r){return r.json()}).then(function(d){data=d.filter(current);
if(!data.length){out.setAttribute("data-valid","0");out.textContent="いま表示できる料金がありません（確認から期限が過ぎたため）。各社の公式ページで確認してください。";return}
list.innerHTML=data.map(function(e){return'<label><input type="checkbox" id="psim-'+esc(e.id)+'" checked> '+esc(e.name+" "+e.plan)+"（"+esc(e.tax)+"）</label>"}).join("");
list.addEventListener("change",render);mo.addEventListener("input",render);so.addEventListener("change",render);render()})
.catch(function(){out.setAttribute("data-valid","0");out.textContent="料金データを読み込めませんでした。"})})();
