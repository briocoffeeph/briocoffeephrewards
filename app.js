const API_URL = "https://script.google.com/macros/s/AKfycbz_HSOuw0lTT6rolylkzp9TcxRKLScCRiDP7sX8SepAT3CkchpKdMQWBNQQ8Dt609Zu/exec";
const POLL_MS = 5000;
let customer = null;
let pollTimer = null;

function normalizePhone(phone) {
  let d = String(phone||"").replace(/\D/g,"");
  if(d.startsWith("63") && d.length===12) d="0"+d.slice(2);
  if(d.startsWith("9") && d.length===10) d="0"+d;
  return d;
}

async function api(action, payload={}) {
  const r = await fetch(API_URL,{
    method:"POST",
    headers:{"Content-Type":"text/plain;charset=utf-8"},
    body:JSON.stringify({action,...payload})
  });
  const data = await r.json();
  if(!data.ok) throw new Error(data.error||"Brio API error");
  return data;
}

function saveLocal() {
  localStorage.setItem("brioRewardsPhone", customer.phone);
}

function loadLocal() {
  return normalizePhone(localStorage.getItem("brioRewardsPhone")||"");
}

function show(id) {
  document.getElementById(id).classList.remove("hidden");
}
function hide(id) {
  document.getElementById(id).classList.add("hidden");
}

async function registerCustomer() {
  const phone=normalizePhone(document.getElementById("registerPhone").value);
  const name=document.getElementById("registerName").value.trim();
  const msg=document.getElementById("registerMsg");
  msg.textContent="Registering…";
  if(phone.length!==11) {msg.textContent="Please enter a valid Philippine mobile number.";return;}
  if(!name) {msg.textContent="Please enter your name.";return;}
  try {
    const data=await api("customer.register",{phone,name});
    customer=data.customer;
    saveLocal();
    render();
    hide("registerView");
    show("rewardsView");
    startPolling();
  } catch(e) {msg.textContent=e.message;}
}

async function refresh() {
  if(!customer?.phone) return;
  try {
    const data=await api("customer.lookup",{phone:customer.phone});
    if(data.registered) {
      customer=data.customer;
      render();
      document.getElementById("syncMsg").textContent="Live balance • updated "+new Date().toLocaleTimeString("en-PH");
    }
  } catch(e) {
    document.getElementById("syncMsg").textContent="Unable to refresh right now. Your last balance is still shown.";
  }
}

function render() {
  document.getElementById("customerName").textContent=customer.name||"Customer";
  document.getElementById("points").textContent=Number(customer.points||0).toFixed(1);
  document.getElementById("drinks").textContent=customer.totalDrinks||0;
  document.getElementById("orders").textContent=customer.totalOrders||0;
  const pct=Math.min(100,(Number(customer.points||0)/40)*100);
  document.getElementById("progressBar").style.width=pct+"%";
  document.getElementById("progressText").textContent=Number(customer.points||0).toFixed(1)+" / 40.0";
  if(Number(customer.points||0)>=40) show("rewardBanner"); else hide("rewardBanner");
}

function startPolling() {
  clearInterval(pollTimer);
  refresh();
  pollTimer=setInterval(refresh,POLL_MS);
}

function logout() {
  clearInterval(pollTimer);
  localStorage.removeItem("brioRewardsPhone");
  customer=null;
  hide("rewardsView");
  show("registerView");
  document.getElementById("registerPhone").value="";
  document.getElementById("registerName").value="";
}

(async function init(){
  const phone=loadLocal();
  if(!phone) return;
  try {
    const data=await api("customer.lookup",{phone});
    if(data.registered) {
      customer=data.customer;
      render();
      hide("registerView");
      show("rewardsView");
      startPolling();
    }
  } catch(e) {
    document.getElementById("registerMsg").textContent="Please register again if this device is new.";
  }
})();
