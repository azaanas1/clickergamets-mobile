/* ClickerGameTS v2.3 — Codename Circuit | Build 2320
   Local-first game. Legacy v1.x clicker keys are read for migration.
   v2.2 Sea progression is preserved in this unified v2.3 save. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const SAVE_KEY = 'cgt23_circuit';
  const LEGACY_KEYS = ['game_clicks','click_power','auto_clickers','quantum_chips','cost_super','cost_auto','cost_chip','prestige_count','prestige_mult','total_clicks','manual_clicks','critical_hits','best_combo','game_user','app_theme','save_version','cgt133_total_upgrades','cgt133_unlocked_milestones'];
  const PRESTIGE_AT = 5000, COMBO_MS = 1500, CRIT_CHANCE = .15, CRIT_MULT = 5;
  const UPGRADES = {
    click:{name:'Super Click',icon:'💪',desc:'Increase the strength of every manual click.',base:25,growth:1.55},
    auto:{name:'Auto Clicker',icon:'🤖',desc:'Generate clicks automatically every second.',base:100,growth:1.65},
    chip:{name:'Quantum Chip',icon:'⚛️',desc:'Amplify your passive click production.',base:500,growth:1.8}
  };
  const MILESTONES = [
    ['first-click','First Contact','Make your first click.',1],['hundred','Getting Started','Earn 100 lifetime clicks.',100],['thousand','Click Apprentice','Earn 1,000 lifetime clicks.',1000],['five-k','Quantum Ready','Reach 5,000 clicks in one run.',5000],['ten-k','Circuit Builder','Earn 10,000 lifetime clicks.',10000],['hundred-k','Clicking Machine','Earn 100,000 lifetime clicks.',100000],['first-watts','Current Flow','Earn your first 100 Wattages.',100],['charger','Plugged In','Purchase your first Power Charger.',1],['battery','Fully Charged','Purchase your first Power Battery.',1],['first-dive','Into the Deep','Complete your first submarine dive.',1],['five-discoveries','Oceanographer','Find five sea discoveries.',5],['prestige','Beyond the Ordinary','Prestige for the first time.',1]
  ];
  const DISCOVERIES = [
    ['coral','🪸','Coral Garden','A glowing reef hidden beneath the waves.'],['shell','🐚','Ancient Shell','A shell with strange markings.'],['fish','🐠','Bluefin School','A school of rare blue fish.'],['pearl','🫧','Pearl Cluster','A beautiful cluster of pearls.'],['wreck','⚓','Lost Shipwreck','A forgotten ship resting on the seabed.'],['crystal','💎','Abyssal Crystal','A rare crystal from the deep.'],['whale','🐋','Whale Song','A giant visitor from the deep ocean.'],['trench','🌌','The Deep Trench','The deepest discovery in your logbook.']
  ];
  const DEFAULT = {
    version:23,clicks:0,clickPower:1,autoClickers:0,quantumChips:0,upgradeCosts:{click:25,auto:100,chip:500},
    totalClicks:0,manualClicks:0,criticalHits:0,bestCombo:0,combo:0,prestigeCount:0,prestigeMult:1,
    electricalPower:0,totalElectricalEarned:0,chargerLevel:0,batteryLevel:0,
    sonarLevel:0,subLevel:0,seaPressure:0,dives:0,discoveries:[],
    totalUpgrades:0,unlockedMilestones:[],username:'Clicker',theme:'dark'
  };
  let state = structuredClone(DEFAULT), saveTimer = 0, lastClickAt = 0, tickAt = performance.now(), comboTimer = 0;
  const fmt = n => {
    if (!Number.isFinite(n)) return '0';
    if (Math.abs(n) < 1000) return (Math.floor(n*10)/10).toLocaleString();
    const units=['K','M','B','T','Qa','Qi','Sx','Sp']; let i=-1;
    while(n>=1000 && i<units.length-1){n/=1000;i++;}
    return `${n.toFixed(n>=100?0:n>=10?1:2)}${units[i]}`;
  };
  const int = n => Math.max(0,Math.floor(Number(n)||0));
  const safeParse = (raw, fallback) => {try{return raw?JSON.parse(raw):fallback}catch(_){return fallback}};
  function toast(msg){$('toast').textContent=msg;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').textContent='',2400)}
  function status(msg){$('save-status').textContent=msg;$('settings-save').textContent=msg.replace('● ','')}
  function clickUpgradeMultiplier(){return Math.pow(2,state.chargerLevel)}
  function wattagePerClick(){return Math.pow(2,state.batteryLevel)}
  function effectiveClickPower(){return state.clickPower*clickUpgradeMultiplier()*state.prestigeMult}
  function passiveRate(){return state.autoClickers*clickUpgradeMultiplier()*(1+state.quantumChips*0.5)*state.prestigeMult}
  function costFor(type){return Math.ceil(state.upgradeCosts[type])}
  function load(){
    const saved=safeParse(localStorage.getItem(SAVE_KEY),null);
    if(saved&&typeof saved==='object'){
      state={...structuredClone(DEFAULT),...saved,upgradeCosts:{...DEFAULT.upgradeCosts,...(saved.upgradeCosts||{})},discoveries:Array.isArray(saved.discoveries)?saved.discoveries:[],unlockedMilestones:Array.isArray(saved.unlockedMilestones)?saved.unlockedMilestones:[]};
    } else {
      // Migrate the classic clicker values without deleting their original keys.
      const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}};
      const num=(k,d)=>{const v=Number(get(k));return get(k)!==null&&Number.isFinite(v)&&v>=0?v:d};
      state.clicks=num('game_clicks',0);state.clickPower=num('click_power',1);state.autoClickers=num('auto_clickers',0);state.quantumChips=num('quantum_chips',0);
      state.upgradeCosts={click:num('cost_super',25),auto:num('cost_auto',100),chip:num('cost_chip',500)};
      state.prestigeCount=num('prestige_count',0);state.prestigeMult=Math.max(num('prestige_mult',1),1+state.prestigeCount*.25);
      state.totalClicks=Math.max(num('total_clicks',0),state.clicks);state.manualClicks=num('manual_clicks',0);state.criticalHits=num('critical_hits',0);state.bestCombo=num('best_combo',0);
      state.username=get('game_user')||'Clicker';state.theme=get('app_theme')==='light'?'light':'dark';
    }
    state.clicks=Math.max(0,Number(state.clicks)||0);state.electricalPower=Math.max(0,Number(state.electricalPower)||0);
    state.chargerLevel=int(state.chargerLevel);state.batteryLevel=int(state.batteryLevel);state.seaPressure=Math.max(0,Math.min(100,Number(state.seaPressure)||0));
    state.username=String(state.username||'Clicker').slice(0,24);document.documentElement.dataset.theme=state.theme;
  }
  function saveNow(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));status('● All progress saved')}catch(_){status('Save unavailable — storage is full or blocked')}}
  function saveSoon(){status('● Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,500)}
  function unlock(id){if(!state.unlockedMilestones.includes(id)){state.unlockedMilestones.push(id);const m=MILESTONES.find(x=>x[0]===id);if(m)toast(`🏆 Milestone unlocked: ${m[1]}`);}}
  function checkMilestones(){
    if(state.totalClicks>=1)unlock('first-click');if(state.totalClicks>=100)unlock('hundred');if(state.totalClicks>=1000)unlock('thousand');if(state.clicks>=5000)unlock('five-k');if(state.totalClicks>=10000)unlock('ten-k');if(state.totalClicks>=100000)unlock('hundred-k');if(state.totalElectricalEarned>=100)unlock('first-watts');if(state.chargerLevel)unlock('charger');if(state.batteryLevel)unlock('battery');if(state.dives)unlock('first-dive');if(state.discoveries.length>=5)unlock('five-discoveries');if(state.prestigeCount)unlock('prestige');
  }
  function addClicks(amount, countLifetime=true){state.clicks+=amount;if(countLifetime)state.totalClicks+=amount;checkMilestones()}
  function doClick(){
    const now=Date.now(),rapid=now-lastClickAt<=COMBO_MS;lastClickAt=now;state.combo=rapid?Math.min(state.combo+1,50):1;state.bestCombo=Math.max(state.bestCombo,state.combo);
    const comboMult=1+Math.min(state.combo-1,20)*.05;const crit=Math.random()<CRIT_CHANCE;const amount=effectiveClickPower()*comboMult*(crit?CRIT_MULT:1);
    addClicks(amount);state.manualClicks++;if(crit)state.criticalHits++;
    const watts=wattagePerClick();state.electricalPower+=watts;state.totalElectricalEarned+=watts;
    state.seaPressure=Math.min(100,state.seaPressure+1+state.sonarLevel*.1);
    $('click-button').classList.remove('clicked');void $('click-button').offsetWidth;$('click-button').classList.add('clicked');
    $('combo-label').textContent=`Combo ×${comboMult.toFixed(1)}`;$('combo-hint').textContent=crit?`CRITICAL HIT! +${fmt(amount)} clicks · +${fmt(watts)} W`:`+${fmt(amount)} clicks · +${fmt(watts)} W`;
    $('combo-bar').style.width=`${Math.min(100,state.combo/20*100)}%`;$('combo-timer').textContent=`${Math.min(100,state.combo/20*100)}%`;
    clearTimeout(comboTimer);comboTimer=setTimeout(()=>{state.combo=0;$('combo-label').textContent='Combo ×1.0';$('combo-hint').textContent='Keep clicking to build your combo';$('combo-bar').style.width='0%';$('combo-timer').textContent='0%';},COMBO_MS);
    if(crit)toast('Critical hit!');render();saveSoon();
  }
  function buyUpgrade(type){const cost=costFor(type);if(state.clicks<cost)return;state.clicks-=cost;const power=clickUpgradeMultiplier();
    if(type==='click')state.clickPower+=power;else if(type==='auto')state.autoClickers+=1;else state.quantumChips+=1;
    state.upgradeCosts[type]=Math.ceil(cost*UPGRADES[type].growth);state.totalUpgrades++;toast(`${UPGRADES[type].name} upgraded.`);render();saveSoon();
  }
  function buyElectrical(type){const charger=type==='charger',cost=charger?200:400;if(state.electricalPower<cost)return;state.electricalPower-=cost;if(charger)state.chargerLevel++;else state.batteryLevel++;state.totalUpgrades++;checkMilestones();toast(charger?'Power Charger installed!':'Power Battery installed!');render();saveSoon()}
  function buySea(type){const sonar=type==='sonar',level=sonar?state.sonarLevel:state.subLevel,cost=(sonar?250:500)*Math.pow(2,level);if(state.clicks<cost)return;state.clicks-=cost;if(sonar)state.sonarLevel++;else state.subLevel++;state.totalUpgrades++;render();saveSoon();toast(sonar?'Sonar upgraded.':'Submarine upgraded.')}
  function dive(){if(state.seaPressure<100)return;state.seaPressure=0;state.dives++;const undiscovered=DISCOVERIES.filter(d=>!state.discoveries.includes(d[0]));let found=null;if(undiscovered.length){const idx=Math.min(undiscovered.length-1,Math.floor(Math.random()*Math.min(undiscovered.length,Math.max(1,2+state.sonarLevel))));found=undiscovered[idx];state.discoveries.push(found[0]);}
    const reward=Math.floor((300+state.dives*125+state.sonarLevel*100+state.subLevel*150)*state.prestigeMult);const watts=Math.max(10,Math.floor((15+state.sonarLevel*5+state.subLevel*8)*wattagePerClick()/2));addClicks(reward);state.electricalPower+=watts;state.totalElectricalEarned+=watts;
    $('dive-result').textContent=found?`${found[1]} ${found[2]} discovered! +${fmt(reward)} clicks · +${fmt(watts)} W`:`Dive complete! +${fmt(reward)} clicks · +${fmt(watts)} W`;
    checkMilestones();render();saveSoon();
  }
  function prestige(){if(state.clicks<PRESTIGE_AT)return;if(!confirm('Prestige will reset current clicks and click upgrades, while keeping electrical equipment, sea discoveries and your permanent multiplier. Continue?'))return;state.clicks=0;state.clickPower=1;state.autoClickers=0;state.quantumChips=0;state.upgradeCosts={...DEFAULT.upgradeCosts};state.prestigeCount++;state.prestigeMult=1+state.prestigeCount*.25;state.combo=0;unlock('prestige');render();saveSoon();toast(`Prestige complete! Multiplier is now ×${state.prestigeMult.toFixed(2)}.`)}
  function renderUpgradeList(target,compact=false){const host=$(target);host.replaceChildren();Object.entries(UPGRADES).forEach(([key,u])=>{const row=document.createElement('div');row.className=compact?'upgrade-mini':'upgrade-card';const icon=document.createElement('div');icon.className='upgrade-icon';icon.textContent=u.icon;const copy=document.createElement('div');copy.className='upgrade-copy';const title=document.createElement(compact?'b':'h3');title.textContent=u.name;const desc=document.createElement('p');desc.textContent=u.desc;const small=document.createElement('small');small.textContent=`Owned: ${fmt(key==='click'?state.clickPower-1:key==='auto'?state.autoClickers:state.quantumChips)} · Cost: ${fmt(costFor(key))} clicks`+(state.chargerLevel?` · Charger ×${fmt(clickUpgradeMultiplier())}`:'');copy.append(title,desc,small);const btn=document.createElement('button');btn.className='button secondary';btn.textContent='Buy';btn.disabled=state.clicks<costFor(key);btn.addEventListener('click',()=>buyUpgrade(key));row.append(icon,copy,btn);host.append(row);});}
  function renderMilestones(target){const host=$(target);host.replaceChildren();MILESTONES.forEach(m=>{const done=state.unlockedMilestones.includes(m[0]);const row=document.createElement('div');row.className='milestone-entry'+(done?'':' locked');const medal=document.createElement('span');medal.className='medal';medal.textContent=done?'🏅':'🔒';const copy=document.createElement('div');const b=document.createElement('b');b.textContent=m[1];const small=document.createElement('small');small.textContent=(done?'Unlocked · ':'Locked · ')+m[2];copy.append(b,small);row.append(medal,copy);host.append(row);});}
  function renderDiscoveries(){const host=$('discovery-list');host.replaceChildren();DISCOVERIES.forEach(d=>{const found=state.discoveries.includes(d[0]);const card=document.createElement('div');card.className='discovery'+(found?' found':'');const icon=document.createElement('span');icon.textContent=found?d[1]:'❔';const name=document.createElement('b');name.textContent=found?d[2]:'Unknown discovery';const small=document.createElement('small');small.textContent=found?d[3]:'Not discovered';card.append(icon,name,small);host.append(card);});$('discovery-count').textContent=`${state.discoveries.length} / ${DISCOVERIES.length}`}
  function render(){
    $('click-balance').textContent=fmt(state.clicks);$('power-balance').innerHTML=`${fmt(state.electricalPower)} <i>W</i>`;$('power-rate').textContent=`${fmt(wattagePerClick())} W per click`;$('click-power').textContent=fmt(effectiveClickPower());$('auto-rate').textContent=`${fmt(passiveRate())}/s`;$('welcome-name').textContent=state.username;
    $('shop-power').textContent=`${fmt(state.electricalPower)} W`;$('charger-level').textContent=state.chargerLevel;$('charger-effect').textContent=`×${fmt(clickUpgradeMultiplier())}`;$('battery-level').textContent=state.batteryLevel;$('charging-rate').textContent=`${fmt(wattagePerClick())} W/click`;$('buy-charger').disabled=state.electricalPower<200;$('buy-battery').disabled=state.electricalPower<400;
    $('sea-pressure').textContent=`${state.seaPressure.toFixed(0)}%`;$('sea-pressure-bar').style.width=`${state.seaPressure}%`;$('sea-discoveries').textContent=state.discoveries.length;$('sonar-level').textContent=state.sonarLevel;$('sonar-owned').textContent=state.sonarLevel;$('sub-owned').textContent=state.subLevel;$('sonar-cost').textContent=fmt(250*Math.pow(2,state.sonarLevel));$('sub-cost').textContent=fmt(500*Math.pow(2,state.subLevel));$('dive-button').disabled=state.seaPressure<100;$('buy-sonar').disabled=state.clicks<250*Math.pow(2,state.sonarLevel);$('buy-sub').disabled=state.clicks<500*Math.pow(2,state.subLevel);
    $('prestige-summary').textContent=`×${state.prestigeMult.toFixed(2)} multiplier`;$('prestige-description').textContent=state.clicks>=PRESTIGE_AT?'Ready to ascend.':'Reach 5,000 clicks to ascend.';$('prestige-button').disabled=state.clicks<PRESTIGE_AT;
    $('stat-total').textContent=fmt(state.totalClicks);$('stat-manual').textContent=fmt(state.manualClicks);$('stat-crits').textContent=fmt(state.criticalHits);$('stat-combo').textContent=fmt(state.bestCombo);$('stat-watts').textContent=`${fmt(state.totalElectricalEarned)} W`;$('stat-upgrades').textContent=fmt(state.totalUpgrades);$('stat-prestige').textContent=state.prestigeCount;$('stat-discoveries').textContent=state.discoveries.length;$('stat-cps').textContent=fmt(passiveRate());$('stat-wpc').textContent=`${fmt(wattagePerClick())} W`;$('stat-charger').textContent=`×${fmt(clickUpgradeMultiplier())}`;$('stat-mult').textContent=`×${state.prestigeMult.toFixed(2)}`;
    if(document.activeElement!==$('username'))$('username').value=state.username;$('settings-theme').textContent=state.theme==='dark'?'Switch to light theme':'Switch to dark theme';$('theme-toggle').textContent=state.theme==='dark'?'☼':'◐';
    renderUpgradeList('quick-upgrades',true);renderUpgradeList('all-upgrades');renderMilestones('dashboard-milestones');renderMilestones('all-milestones');renderDiscoveries();
  }
  const PAGE_INFO={dashboard:['Dashboard','Build your clicks. Power the circuit. Explore the deep.'],electrical:['Electrical Shop','Purchase electrical equipment and strengthen your upgrade engine.'],sea:['Sea Exploration','Deploy your submarine and discover the deep.'],upgrades:['Upgrade Workshop','Improve your click and passive production.'],milestones:['Milestones','Every click moves you closer to the next achievement.'],analytics:['Analytics','A live overview of your progress.'],settings:['Settings','Personalize the game and manage your save.'],changelog:['Changelog','Release history and update details.']};
  function switchPage(name){if(!PAGE_INFO[name])name='dashboard';document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));document.querySelectorAll('.nav a').forEach(a=>a.classList.toggle('active',a.dataset.page===name));$('page-title').textContent=PAGE_INFO[name][0];$('page-subtitle').textContent=PAGE_INFO[name][1];if(location.hash!==`#${name}`)history.replaceState(null,'',`#${name}`)}
  function exportSave(){saveNow();const payload={format:'ClickerGameTS-save',version:23,edition:'Codename Circuit',exportedAt:new Date().toISOString(),data:state};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`clickergamets-v2.3-circuit-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);toast('Save exported.')}
  async function importSave(file){if(!file)return;try{const obj=JSON.parse(await file.text());if(obj.format!=='ClickerGameTS-save'||!obj.data||typeof obj.data!=='object')throw new Error('That file is not a ClickerGameTS save.');if(!confirm('Importing replaces your current progress. Continue?'))return;state={...structuredClone(DEFAULT),...obj.data,upgradeCosts:{...DEFAULT.upgradeCosts,...(obj.data.upgradeCosts||{})},discoveries:Array.isArray(obj.data.discoveries)?obj.data.discoveries:[],unlockedMilestones:Array.isArray(obj.data.unlockedMilestones)?obj.data.unlockedMilestones:[]};document.documentElement.dataset.theme=state.theme;render();saveNow();toast('Save imported successfully.')}catch(e){toast(e.message||'Could not import save.')}finally{$('import-file').value=''}}
  function reset(){if(!confirm('Reset ClickerGameTS v2.3? This deletes this game save and known legacy ClickerGameTS keys only.'))return;try{localStorage.removeItem(SAVE_KEY);LEGACY_KEYS.forEach(k=>localStorage.removeItem(k))}catch(_){}location.reload()}

  $('click-button').addEventListener('click',doClick);$('buy-charger').addEventListener('click',()=>buyElectrical('charger'));$('buy-battery').addEventListener('click',()=>buyElectrical('battery'));$('buy-sonar').addEventListener('click',()=>buySea('sonar'));$('buy-sub').addEventListener('click',()=>buySea('sub'));$('dive-button').addEventListener('click',dive);$('prestige-button').addEventListener('click',prestige);
  document.querySelectorAll('.nav a[data-page]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();switchPage(a.dataset.page)}));window.addEventListener('hashchange',()=>switchPage(location.hash.slice(1)));
  const toggleTheme=()=>{state.theme=state.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=state.theme;render();saveSoon()};$('theme-toggle').addEventListener('click',toggleTheme);$('settings-theme').addEventListener('click',toggleTheme);
  $('username').addEventListener('change',e=>{state.username=e.target.value.trim().slice(0,24)||'Clicker';render();saveSoon()});$('export-save').addEventListener('click',exportSave);$('import-file').addEventListener('change',e=>importSave(e.target.files?.[0]));$('reset-game').addEventListener('click',reset);
  window.addEventListener('storage',e=>{if(e.key===SAVE_KEY){load();render()}});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(saveTimer);saveNow()}});window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);saveNow()});
  load();render();switchPage(location.hash.slice(1));
  setInterval(()=>{const now=performance.now(),dt=Math.min(2,Math.max(0,(now-tickAt)/1000));tickAt=now;const rate=passiveRate();if(rate>0&&dt>0){const gain=rate*dt;state.clicks+=gain;state.totalClicks+=gain;checkMilestones();saveSoon()}render();},500);
})();
