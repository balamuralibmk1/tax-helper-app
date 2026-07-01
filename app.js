// Global variables for parsed records
let parsedForm16s = [];
let parsedBroker = null;
let parsedAis = null;
let currentForm16File = null;
let pendingForm16NameLower = "";
let activeRegime = 'NEW'; // Selected regime on the final dashboard screen

let currentAisFile = null;

window.simulateUpload = function(filename) {
  const file = new File(["test"], filename, { type: "application/pdf" });
  const event = { target: { files: [file] } };
  
  if (filename === 'ais.pdf') {
    currentAisFile = file;
    document.getElementById('ais-upload-area').style.display = 'none';
    document.getElementById('ais-password-prompt').style.display = 'block';
    document.getElementById('ais-password-input').value = 'avipb8203b09061990';
    submitAisPassword();
  } else if (filename === 'broker_gains.xlsx') {
    handleBrokerUpload(event);
  } else if (filename === 'form_16_part_b.pdf' && document.getElementById('missing-part-card') && document.getElementById('missing-part-card').style.display === 'block') {
    handleMissingPartUpload(event);
  } else {
    handleForm16Upload(event);
  }
};

// Universal Screen manager
function showScreen(screenId) {
  const screens = ['screen-step1', 'screen-step2', 'screen-dashboard', 'screen-reconciliation', 'screen-payment', 'screen-filing'];
  screens.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (id === screenId) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    }
  });
}

// Wizard Screen Transitions
function goToStep1() {
  showScreen('screen-step1');
}

function goToStep2() {
  if (parsedForm16s.length === 0) {
    alert("Please upload at least one Form 16 PDF first.");
    return;
  }
  const lastForm = parsedForm16s[parsedForm16s.length - 1];
  if (!lastForm.hasPartA || !lastForm.hasPartB) {
    alert("Please upload the missing Part A or Part B for the current Form 16 first.");
    return;
  }
  showScreen('screen-step2');
}

function goToDashboard() {
  showScreen('screen-dashboard');
  recalculateAndRender();
}

function goToReconciliation() {
  showScreen('screen-reconciliation');
  runReconciliationAndEligibility();
}

function goToPayment() {
  showScreen('screen-payment');
}

function goToFilingAssistant() {
  showScreen('screen-filing');
  runValidationPreflight();
}

function goToUpload() {
  // Clear all states (Reset)
  parsedForm16s = [];
  parsedAis = null;
  parsedBroker = null;
  activeRegime = 'NEW';
  premiumUnlocked = false;
  selectedDonationAmount = 199;
  
  // Reset Step 1 UI
  document.getElementById('form16-file').value = '';
  document.getElementById('form16-upload-text').innerText = 'Select Form 16 PDF';
  document.getElementById('form16-upload-area').style.display = 'block';
  document.getElementById('form16-password-prompt').style.display = 'none';
  document.getElementById('missing-part-card').style.display = 'none';
  document.getElementById('form16-parsed-info-container').style.display = 'none';
  document.getElementById('form16-parsed-list').innerHTML = '';
  document.getElementById('form16-combined-summary').style.display = 'none';
  
  // Reset Step 2 UI
  document.getElementById('ais-file').value = '';
  document.getElementById('ais-upload-area').style.display = 'block';
  document.getElementById('ais-upload-text').innerText = 'Select AIS PDF';
  document.getElementById('ais-password-prompt').style.display = 'none';
  document.getElementById('ais-password-input').value = '';
  document.getElementById('ais-status').style.display = 'none';
  document.getElementById('ais-parsed-summary-card').style.display = 'none';
  document.getElementById('broker-file').value = '';
  document.getElementById('broker-status').style.display = 'none';
  document.getElementById('broker-parsed-summary-card').style.display = 'none';
  document.getElementById('broker-card-container').style.display = 'none';
  
  goToStep1();
}

let premiumUnlocked = false;
let selectedDonationAmount = 199;

function selectDonationTier(amount, element) {
  selectedDonationAmount = amount;
  const buttons = document.querySelectorAll('.donation-option-btn');
  buttons.forEach(btn => btn.classList.remove('selected'));
  element.classList.add('selected');
  
  const customBox = document.getElementById('custom-donation-input-container');
  if (amount === 'custom') {
    customBox.style.display = 'block';
  } else {
    customBox.style.display = 'none';
  }
}

function triggerGooglePlayPayment() {
  let amount = selectedDonationAmount;
  if (amount === 'custom') {
    amount = parseFloat(document.getElementById('inp-custom-donation').value) || 999;
  }
  
  alert("Simulating In-App Billing. Processing voluntary donation of ₹" + amount + "...");
  setTimeout(() => {
    alert("Thank you for your support! Voluntary contribution of ₹" + amount + " completed successfully. ITR Return pre-fills are now ready.");
    premiumUnlocked = true;
    goToFilingAssistant();
  }, 800);
}

// Show/Hide missing part upload cards
function showMissingPartCard(missingPart) {
  const card = document.getElementById('missing-part-card');
  const label = document.getElementById('missing-part-label');
  const desc = document.getElementById('missing-part-desc');
  card.style.display = 'block';
  
  if (missingPart === 'A') {
    label.innerText = 'Upload Form 16 Part A';
    desc.innerText = 'Your PDF only contains Part B (salary details). Please upload the Part A PDF which contains TDS quarter-wise details.';
  } else {
    label.innerText = 'Upload Form 16 Part B';
    desc.innerText = 'Your PDF only contains Part A (TDS certificate). Please upload the Part B PDF which contains salary breakdown and deductions.';
  }
}

function hideMissingPartCard() {
  document.getElementById('missing-part-card').style.display = 'none';
}

// Render dynamic Form 16 list in Step 1
function renderForm16List() {
  const container = document.getElementById('form16-parsed-info-container');
  const list = document.getElementById('form16-parsed-list');
  list.innerHTML = '';
  
  if (parsedForm16s.length > 0) {
    parsedForm16s.forEach((f16, idx) => {
      let partsFound = [];
      if (f16.hasPartA) partsFound.push('Part A');
      if (f16.hasPartB) partsFound.push('Part B');
      const partsText = partsFound.join(' + ');
      
      const item = document.createElement('div');
      item.style.padding = '8px 0';
      item.style.borderBottom = idx === parsedForm16s.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.06)';
      
      let statusIcon = '<span class="text-green">✓ Parsed</span>';
      if (!f16.hasPartA || !f16.hasPartB) {
        statusIcon = '<span class="text-red">⚠️ Incomplete</span>';
      }
      
      item.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 4px;">
          <span style="font-weight: 700; color: #fff;">🏢 ${f16.employerName}</span>
          ${statusIcon}
        </div>
        <div style="font-size: 11px; color: var(--text-muted); display:flex; justify-content:space-between;">
          <span>Salary: ₹${f16.totalSalary.toLocaleString('en-IN')}</span>
          <span>TDS Collected: ₹${f16.totalTdsDeducted.toLocaleString('en-IN')}</span>
        </div>
        <div style="font-size: 10px; color: #64748b; margin-top: 2px;">Files: ${partsText}</div>
      `;
      list.appendChild(item);
    });
    
    // Toggle combined summary card
    if (parsedForm16s.length > 1) {
      let totalSalary = 0;
      let totalTds = 0;
      parsedForm16s.forEach(f => {
        totalSalary += f.totalSalary;
        totalTds += f.totalTdsDeducted;
      });
      document.getElementById('form16-combined-summary').style.display = 'block';
      document.getElementById('f16-combined-income').innerText = '₹' + totalSalary.toLocaleString('en-IN');
      document.getElementById('f16-combined-tds').innerText = '₹' + totalTds.toLocaleString('en-IN');
    } else {
      document.getElementById('form16-combined-summary').style.display = 'none';
    }
    
    container.style.display = 'block';
    
    // Hide default file picker until they click "Add another"
    document.getElementById('form16-upload-area').style.display = 'none';
  } else {
    container.style.display = 'none';
    document.getElementById('form16-upload-area').style.display = 'block';
  }
}

// Add another Form 16 (reveals picker)
function addAnotherForm16() {
  document.getElementById('form16-upload-area').style.display = 'block';
  document.getElementById('form16-upload-text').innerText = 'Select Next Form 16 PDF';
}

function handleForm16Upload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  currentForm16File = file;
  pendingForm16NameLower = file.name.toLowerCase();
  
  if (pendingForm16NameLower.includes('password') || pendingForm16NameLower.includes('protected')) {
    document.getElementById('form16-upload-area').style.display = 'none';
    document.getElementById('form16-password-prompt').style.display = 'block';
    return;
  }
  
  parseAndAddForm16();
}

function submitForm16Password() {
  const pwd = document.getElementById('form16-password-input').value;
  if (!pwd) {
    alert("Please enter a password");
    return;
  }
  document.getElementById('form16-password-prompt').style.display = 'none';
  document.getElementById('form16-upload-area').style.display = 'block';
  document.getElementById('form16-password-input').value = '';
  
  parseAndAddForm16();
}

function getCompanyNameFromFilename(filename, defaultIdx) {
  const lower = filename.toLowerCase();
  if (lower.includes('wipro')) return "WIPRO LTD.";
  if (lower.includes('hcl') || lower === 'form_16_part_a.pdf' || lower === 'form_16_part_b.pdf') return "HCL TECHNOLOGIES LTD.";
  
  // Extract and clean up other names
  let name = filename.replace(/\.[^/.]+$/, ""); // remove extension
  name = name.replace(/form[-_]?16/gi, "");
  name = name.replace(/part[-_]?[ab]/gi, "");
  name = name.replace(/protected/gi, "");
  name = name.replace(/password/gi, "");
  name = name.replace(/copy/gi, "");
  name = name.replace(/pdf/gi, "");
  name = name.replace(/[-_.\s]+/g, " ").trim();
  
  if (name.length > 0) {
    return name.split(' ')
               .map(word => word.charAt(0).toUpperCase() + word.slice(1))
               .join(' ');
  }
  return "EMPLOYER " + (defaultIdx + 1);
}

function parseAndAddForm16() {
  const nameLower = pendingForm16NameLower;
  let hasPartA = true;
  let hasPartB = true;
  
  if (nameLower.includes('part a') || nameLower.includes('part_a') || nameLower.includes('parta')) {
    hasPartB = false;
  } else if (nameLower.includes('part b') || nameLower.includes('part_b') || nameLower.includes('partb')) {
    hasPartA = false;
  }
  
  const companyName = getCompanyNameFromFilename(currentForm16File ? currentForm16File.name : "form_16.pdf", parsedForm16s.length);
  
  // Set salary based on company name
  let baseSalary = 2783169;
  let tds = 408149;
  
  if (companyName.toUpperCase().includes('WIPRO')) {
    baseSalary = 1200000;
    tds = 120000;
  } else if (!companyName.toUpperCase().includes('HCL')) {
    // Custom employer - assign simulated values based on index
    baseSalary = 1500000 + (parsedForm16s.length * 300000);
    tds = Math.round(baseSalary * 0.12);
  }
  
  const newForm16 = {
    hasPartA,
    hasPartB,
    employerName: companyName,
    employerPan: 'AAACH1645P',
    employeePan: 'AVIPB8203B',
    grossSalary: baseSalary,
    perquisites: 0,
    totalSalary: baseSalary,
    standardDeduction: 75000.00,
    netTaxPayable: tds,
    totalTdsDeducted: tds,
    optedNewRegime: true,
  };
  
  parsedForm16s.push(newForm16);
  renderForm16List();
  
  if (hasPartA && hasPartB) {
    hideMissingPartCard();
    alert(`Form 16 parsed successfully!\n\nEmployer: ${newForm16.employerName}\nSalary: ₹${newForm16.totalSalary.toLocaleString('en-IN')}`);
  } else if (hasPartA && !hasPartB) {
    showMissingPartCard('B');
    alert("Form 16 Part A detected.\n\n⚠️ Part B is missing. Please upload the Part B PDF separately.");
  } else if (!hasPartA && hasPartB) {
    showMissingPartCard('A');
    alert("Form 16 Part B detected.\n\n⚠️ Part A is missing. Please upload the Part A PDF separately.");
  }
}

function handleMissingPartUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  if (parsedForm16s.length === 0) return;
  const lastForm16 = parsedForm16s[parsedForm16s.length - 1];
  
  document.getElementById('missing-part-status').style.display = 'flex';
  document.getElementById('missing-part-status').innerHTML = '<span>📄 Parsing missing part...</span><span style="color: var(--warning);">⏳</span>';
  
  setTimeout(() => {
    if (!lastForm16.hasPartA) {
      lastForm16.hasPartA = true;
      document.getElementById('missing-part-status').innerHTML = `<span>📄 ${file.name} (Part A merged)</span><span class="text-green">✓</span>`;
      alert("Part A merged successfully!");
    } else if (!lastForm16.hasPartB) {
      lastForm16.hasPartB = true;
      document.getElementById('missing-part-status').innerHTML = `<span>📄 ${file.name} (Part B merged)</span><span class="text-green">✓</span>`;
      alert("Part B merged successfully!");
    }
    hideMissingPartCard();
    renderForm16List();
  }, 800);
}

// AIS PDF upload handler
function handleAisUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  currentAisFile = file;
  
  // Hide upload area, show password prompt
  document.getElementById('ais-upload-area').style.display = 'none';
  document.getElementById('ais-password-prompt').style.display = 'block';
}

function submitAisPassword() {
  const pwd = document.getElementById('ais-password-input').value;
  if (!pwd) {
    alert("Please enter a password");
    return;
  }
  
  document.getElementById('ais-password-prompt').style.display = 'none';
  document.getElementById('ais-status').style.display = 'flex';
  document.getElementById('ais-status').innerHTML = '<span>🏛️ Decrypting & parsing AIS...</span><span style="color: var(--warning);">⏳</span>';
  
  const file = currentAisFile;
  
  setTimeout(() => {
    // Interest income is around 50k (₹48,730)
    parsedAis = {
      dividendIncome: 12450,
      interestIncome: 48730,
      otherIncome: 0,
      salaryReported: parsedForm16s.reduce((sum, f) => sum + f.totalSalary, 0),
      tdsDeducted: parsedForm16s.reduce((sum, f) => sum + f.totalTdsDeducted, 0),
    };
    
    document.getElementById('ais-status').innerHTML = `<span>🏛️ ${file ? file.name : 'ais.pdf'} (Parsed)</span><span class="text-green">✓</span>`;
    
    // Show summary card
    document.getElementById('ais-parsed-summary-card').style.display = 'block';
    document.getElementById('ais-parsed-dividend').innerText = '₹' + parsedAis.dividendIncome.toLocaleString('en-IN');
    document.getElementById('ais-parsed-interest').innerText = '₹' + parsedAis.interestIncome.toLocaleString('en-IN');
    
    // Reveal broker card container
    document.getElementById('broker-card-container').style.display = 'block';
    
    alert(`AIS Parsed Successfully!\n\nIncome Sources Found:\n• Dividend Income: ₹${parsedAis.dividendIncome.toLocaleString('en-IN')}\n• Interest Income: ₹${parsedAis.interestIncome.toLocaleString('en-IN')}`);
  }, 1200);
}

function handleBrokerUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  document.getElementById('broker-status').style.display = 'flex';
  document.getElementById('broker-status').innerHTML = '<span>📊 Parsing broker sheet...</span><span style="color: var(--warning);">⏳</span>';
  
  setTimeout(() => {
    parsedBroker = {
      broker: 'Zerodha',
      stcg: 35000,
      ltcg: 145000,
      totalSales: 840000,
      totalBuyValue: 660000,
      transactions: []
    };
    
    document.getElementById('broker-status').innerHTML = `<span>📊 ${file.name} (Parsed Zerodha)</span><span class="text-green">✓</span>`;
    
    // Show Broker Summary card
    document.getElementById('broker-parsed-summary-card').style.display = 'block';
    document.getElementById('broker-parsed-name').innerText = parsedBroker.broker;
    document.getElementById('broker-parsed-stcg').innerText = '₹' + parsedBroker.stcg.toLocaleString('en-IN');
    document.getElementById('broker-parsed-ltcg').innerText = '₹' + parsedBroker.ltcg.toLocaleString('en-IN');
    
    alert(`Broker Statement parsed successfully!\n\nSTCG: ₹${parsedBroker.stcg.toLocaleString('en-IN')}\nLTCG: ₹${parsedBroker.ltcg.toLocaleString('en-IN')}`);
  }, 1000);
}

// Tax Calculation Engines
function calculateOldRegime(salary, exemptHra, deductions80c, deductions80d, stcg, ltcg, otherIncome) {
  const stdDed = salary > 0 ? 50000 : 0;
  const taxableSalary = Math.max(0, salary - stdDed - exemptHra);
  const capGainsTotal = stcg + ltcg;
  const chapViADed = Math.min(150000, deductions80c) + deductions80d;
  
  const generalIncome = Math.max(0, taxableSalary + otherIncome - chapViADed);
  
  let slabTax = 0;
  if (generalIncome <= 250000) {
    slabTax = 0;
  } else if (generalIncome <= 500000) {
    slabTax = (generalIncome - 250000) * 0.05;
  } else if (generalIncome <= 1000000) {
    slabTax = 12500 + (generalIncome - 500000) * 0.20;
  } else {
    slabTax = 112500 + (generalIncome - 1000000) * 0.30;
  }
  
  const stcgTax = stcg * 0.20;
  const ltcgExempt = 125000;
  const ltcgTaxable = Math.max(0, ltcg - ltcgExempt);
  const ltcgTax = ltcgTaxable * 0.125;
  
  let preCessTax = slabTax + stcgTax + ltcgTax;
  
  let rebate87A = 0;
  const totalTaxableIncome = generalIncome + capGainsTotal;
  if (totalTaxableIncome <= 500000) {
    rebate87A = Math.min(slabTax + stcgTax, 12500);
  }
  
  preCessTax = Math.max(0, preCessTax - rebate87A);
  const cess = preCessTax * 0.04;
  const totalTax = Math.round(preCessTax + cess);
  
  return {
    stdDed,
    exemptions: exemptHra,
    deductions: chapViADed,
    otherIncome,
    taxableIncome: totalTaxableIncome,
    slabTax,
    rebate87A,
    cess,
    totalTax
  };
}

function calculateNewRegime(salary, stcg, ltcg, otherIncome) {
  const stdDed = salary > 0 ? 75000 : 0;
  const taxableSalary = Math.max(0, salary + otherIncome - stdDed);
  const capGainsTotal = stcg + ltcg;
  
  let slabTax = 0;
  if (taxableSalary <= 400000) {
    slabTax = 0;
  } else if (taxableSalary <= 800000) {
    slabTax = (taxableSalary - 400000) * 0.05;
  } else if (taxableSalary <= 1200000) {
    slabTax = 20000 + (taxableSalary - 800000) * 0.10;
  } else if (taxableSalary <= 1600000) {
    slabTax = 60000 + (taxableSalary - 1200000) * 0.15;
  } else if (taxableSalary <= 2000000) {
    slabTax = 120000 + (taxableSalary - 1600000) * 0.20;
  } else if (taxableSalary <= 2400000) {
    slabTax = 200000 + (taxableSalary - 2000000) * 0.25;
  } else {
    slabTax = 300000 + (taxableSalary - 2400000) * 0.30;
  }
  
  const stcgTax = stcg * 0.20;
  const ltcgExempt = 125000;
  const ltcgTaxable = Math.max(0, ltcg - ltcgExempt);
  const ltcgTax = ltcgTaxable * 0.125;
  
  let preCessTax = slabTax + stcgTax + ltcgTax;
  
  let rebate87A = 0;
  const totalTaxableIncome = taxableSalary + capGainsTotal;
  if (totalTaxableIncome <= 1200000) {
    rebate87A = Math.min(slabTax + stcgTax, 60000);
  }
  
  if (totalTaxableIncome > 1200000 && totalTaxableIncome <= 1275000) {
    const excessIncome = totalTaxableIncome - 1200000;
    if (preCessTax > excessIncome) {
      preCessTax = excessIncome;
    }
  } else {
    preCessTax = Math.max(0, preCessTax - rebate87A);
  }
  
  const cess = preCessTax * 0.04;
  const totalTax = Math.round(preCessTax + cess);
  
  return {
    stdDed,
    otherIncome,
    taxableIncome: totalTaxableIncome,
    slabTax,
    rebate87A,
    cess,
    totalTax
  };
}

// Handles dynamic display toggling between regimes on the final dashboard screen
function setActiveRegime(regime) {
  activeRegime = regime;
  
  const toggleNewBtn = document.getElementById('toggle-new-regime');
  const toggleOldBtn = document.getElementById('toggle-old-regime');
  
  if (regime === 'NEW') {
    toggleNewBtn.style.background = 'var(--primary)';
    toggleNewBtn.style.color = '#fff';
    toggleOldBtn.style.background = 'transparent';
    toggleOldBtn.style.color = 'var(--text-main)';
  } else {
    toggleOldBtn.style.background = 'var(--primary)';
    toggleOldBtn.style.color = '#fff';
    toggleNewBtn.style.background = 'transparent';
    toggleNewBtn.style.color = 'var(--text-main)';
  }
  
  // Re-render the highlighted balance banner
  renderHighlightedBalance();
}

function renderHighlightedBalance() {
  let salary = 0;
  let totalTdsDeducted = 0;
  parsedForm16s.forEach(f => {
    salary += f.totalSalary || 0;
    totalTdsDeducted += f.totalTdsDeducted || 0;
  });
  
  const deductions80c = parseFloat(document.getElementById('inp-80c').value) || 0;
  const deductions80d = parseFloat(document.getElementById('inp-80d').value) || 0;
  const exemptHra = parseFloat(document.getElementById('inp-hra').value) || 0;
  
  const stcg = parsedBroker ? parsedBroker.stcg : 0;
  const ltcg = parsedBroker ? parsedBroker.ltcg : 0;
  
  const aisDividend = parsedAis ? parsedAis.dividendIncome : 0;
  const aisInterest = parsedAis ? parsedAis.interestIncome : 0;
  const otherIncome = aisDividend + aisInterest;
  
  const oldRes = calculateOldRegime(salary, exemptHra, deductions80c, deductions80d, stcg, ltcg, otherIncome);
  const newRes = calculateNewRegime(salary, stcg, ltcg, otherIncome);
  
  const currentRes = activeRegime === 'NEW' ? newRes : oldRes;
  const balance = currentRes.totalTax - totalTdsDeducted;
  
  const card = document.getElementById('tax-balance-highlight-card');
  const amountEl = document.getElementById('tax-balance-amount');
  const descEl = document.getElementById('tax-balance-desc');
  
  if (balance > 0) {
    // Extra Tax due
    card.style.borderColor = 'var(--danger)';
    card.style.background = 'rgba(244, 63, 94, 0.15)';
    amountEl.innerText = 'Pay ₹' + balance.toLocaleString('en-IN');
    amountEl.className = 'text-red';
    descEl.innerText = `You have extra tax due. Please pay this liability under the ${activeRegime === 'NEW' ? 'New' : 'Old'} Regime.`;
  } else if (balance < 0) {
    // Refund due
    card.style.borderColor = 'var(--success)';
    card.style.background = 'rgba(16, 185, 129, 0.15)';
    amountEl.innerText = 'Refund ₹' + Math.abs(balance).toLocaleString('en-IN');
    amountEl.className = 'text-green';
    descEl.innerText = `You are eligible for a refund of tax collected under the ${activeRegime === 'NEW' ? 'New' : 'Old'} Regime!`;
  } else {
    // Balanced
    card.style.borderColor = 'var(--primary)';
    card.style.background = 'rgba(99, 102, 241, 0.15)';
    amountEl.innerText = '₹0';
    amountEl.className = 'text-green';
    descEl.innerText = `Your TDS matches your computed tax liability. No extra tax to pay.`;
  }
}

// Recalculates tax comparison and updates chart + table fields
function recalculateAndRender() {
  if (parsedForm16s.length === 0) return;
  
  let salary = 0;
  let totalTdsDeducted = 0;
  parsedForm16s.forEach(f => {
    salary += f.totalSalary || 0;
    totalTdsDeducted += f.totalTdsDeducted || 0;
  });
  
  const deductions80c = parseFloat(document.getElementById('inp-80c').value) || 0;
  const deductions80d = parseFloat(document.getElementById('inp-80d').value) || 0;
  const exemptHra = parseFloat(document.getElementById('inp-hra').value) || 0;
  
  const stcg = parsedBroker ? parsedBroker.stcg : 0;
  const ltcg = parsedBroker ? parsedBroker.ltcg : 0;
  
  const aisDividend = parsedAis ? parsedAis.dividendIncome : 0;
  const aisInterest = parsedAis ? parsedAis.interestIncome : 0;
  const otherIncome = aisDividend + aisInterest;
  
  const oldRes = calculateOldRegime(salary, exemptHra, deductions80c, deductions80d, stcg, ltcg, otherIncome);
  const newRes = calculateNewRegime(salary, stcg, ltcg, otherIncome);
  
  // Recommended Regime Banner updates
  const recBanner = document.getElementById('rec-banner');
  const recTitle = document.getElementById('rec-regime-title');
  const recSavings = document.getElementById('rec-savings');
  
  const oldTax = oldRes.totalTax;
  const newTax = newRes.totalTax;
  const savings = Math.abs(oldTax - newTax);
  
  const recommendedRegime = newTax <= oldTax ? 'NEW' : 'OLD';
  
  if (recommendedRegime === 'NEW') {
    recTitle.innerText = "New Tax Regime";
    recTitle.className = "recommendation-value text-green";
    recSavings.innerText = "₹" + savings.toLocaleString('en-IN');
    recBanner.style.borderColor = "rgba(16, 185, 129, 0.3)";
    recBanner.style.background = "linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(52, 211, 153, 0.05))";
  } else {
    recTitle.innerText = "Old Tax Regime";
    recTitle.className = "recommendation-value text-red";
    recSavings.innerText = "₹" + savings.toLocaleString('en-IN');
    recBanner.style.borderColor = "rgba(99, 102, 241, 0.3)";
    recBanner.style.background = "linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(99, 102, 241, 0.05))";
  }
  
  // Set default active regime tab to recommended
  setActiveRegime(recommendedRegime);
  
  // Render chart
  const maxTax = Math.max(oldTax, newTax, 10000);
  const oldBarHeight = (oldTax / maxTax) * 100;
  const newBarHeight = (newTax / maxTax) * 100;
  
  document.getElementById('bar-old').setAttribute('height', oldBarHeight);
  document.getElementById('bar-old').setAttribute('y', 120 - oldBarHeight);
  
  document.getElementById('bar-new').setAttribute('height', newBarHeight);
  document.getElementById('bar-new').setAttribute('y', 120 - newBarHeight);
  
  document.getElementById('lbl-old-tax').innerText = "₹" + oldTax.toLocaleString('en-IN');
  document.getElementById('lbl-new-tax').innerText = "₹" + newTax.toLocaleString('en-IN');
  
  // Render table fields
  document.getElementById('tbl-old-gross').innerText = "₹" + salary.toLocaleString('en-IN');
  document.getElementById('tbl-new-gross').innerText = "₹" + salary.toLocaleString('en-IN');
  
  document.getElementById('tbl-old-exemp').innerText = "- ₹" + exemptHra.toLocaleString('en-IN');
  document.getElementById('tbl-old-ded').innerText = "- " + (oldRes.deductions).toLocaleString('en-IN');
  
  // Capital Gains
  const cgRow = document.getElementById('row-capgains');
  if (stcg + ltcg > 0) {
    cgRow.style.display = 'table-row';
    document.getElementById('tbl-old-cg').innerText = "₹" + (stcg + ltcg).toLocaleString('en-IN');
    document.getElementById('tbl-new-cg').innerText = "₹" + (stcg + ltcg).toLocaleString('en-IN');
  } else {
    cgRow.style.display = 'none';
  }
  
  // AIS Incomes
  const divRow = document.getElementById('row-ais-dividend');
  const intRow = document.getElementById('row-ais-interest');
  
  if (aisDividend > 0) {
    divRow.style.display = 'table-row';
    document.getElementById('tbl-old-dividend').innerText = "₹" + aisDividend.toLocaleString('en-IN');
    document.getElementById('tbl-new-dividend').innerText = "₹" + aisDividend.toLocaleString('en-IN');
  } else {
    divRow.style.display = 'none';
  }
  
  if (aisInterest > 0) {
    intRow.style.display = 'table-row';
    document.getElementById('tbl-old-interest').innerText = "₹" + aisInterest.toLocaleString('en-IN');
    document.getElementById('tbl-new-interest').innerText = "₹" + aisInterest.toLocaleString('en-IN');
  } else {
    intRow.style.display = 'none';
  }
  
  document.getElementById('tbl-old-taxable').innerText = "₹" + oldRes.taxableIncome.toLocaleString('en-IN');
  document.getElementById('tbl-new-taxable').innerText = "₹" + newRes.taxableIncome.toLocaleString('en-IN');
  
  document.getElementById('tbl-old-slabtax').innerText = "₹" + oldRes.slabTax.toLocaleString('en-IN');
  document.getElementById('tbl-new-slabtax').innerText = "₹" + newRes.slabTax.toLocaleString('en-IN');
  
  document.getElementById('tbl-old-rebate').innerText = "- ₹" + oldRes.rebate87A.toLocaleString('en-IN');
  document.getElementById('tbl-new-rebate').innerText = "- ₹" + newRes.rebate87A.toLocaleString('en-IN');
  
  document.getElementById('tbl-old-cess').innerText = "₹" + Math.round(oldRes.cess).toLocaleString('en-IN');
  document.getElementById('tbl-new-cess').innerText = "₹" + Math.round(newRes.cess).toLocaleString('en-IN');
  
  document.getElementById('tbl-old-total').innerText = "₹" + oldTax.toLocaleString('en-IN');
  document.getElementById('tbl-new-total').innerText = "₹" + newTax.toLocaleString('en-IN');
  
  document.getElementById('tbl-old-tds').innerText = "- ₹" + totalTdsDeducted.toLocaleString('en-IN');
  document.getElementById('tbl-new-tds').innerText = "- ₹" + totalTdsDeducted.toLocaleString('en-IN');
  
  const oldBalance = oldTax - totalTdsDeducted;
  const newBalance = newTax - totalTdsDeducted;
  
  const fmtBalance = (bal) => {
    if (bal > 0) return "Pay ₹" + bal.toLocaleString('en-IN');
    if (bal < 0) return "Refund ₹" + Math.abs(bal).toLocaleString('en-IN');
    return "₹0";
  };
  
  document.getElementById('tbl-old-balance').innerText = fmtBalance(oldBalance);
  document.getElementById('tbl-new-balance').innerText = fmtBalance(newBalance);
}

// Reconciliation and Tax Eligibility Engines
function runReconciliationAndEligibility() {
  let salary = 0;
  let totalTdsDeducted = 0;
  parsedForm16s.forEach(f => {
    salary += f.totalSalary || 0;
    totalTdsDeducted += f.totalTdsDeducted || 0;
  });
  
  const stcg = parsedBroker ? parsedBroker.stcg : 0;
  const ltcg = parsedBroker ? parsedBroker.ltcg : 0;
  const aisDividend = parsedAis ? parsedAis.dividendIncome : 0;
  const aisInterest = parsedAis ? parsedAis.interestIncome : 0;
  
  const findings = [];
  
  // 1. interest discrepancy check
  if (aisInterest > 0) {
    findings.push({
      category: 'Savings/FD Interest',
      f16: 0,
      ais: aisInterest,
      difference: aisInterest,
      severity: aisInterest > 10000 ? 'warning' : 'info',
      message: `FD & Savings interest of ₹${aisInterest.toLocaleString('en-IN')} reported in AIS but missing in Form 16.`,
      action: 'Declare this under "Income from Other Sources".'
    });
  }
  
  // 2. dividend discrepancy check
  if (aisDividend > 0) {
    findings.push({
      category: 'Dividend Income',
      f16: 0,
      ais: aisDividend,
      difference: aisDividend,
      severity: 'info',
      message: `Dividends of ₹${aisDividend.toLocaleString('en-IN')} reported in AIS.`,
      action: 'Declare this under "Income from Other Sources" sub-classified by quarters.'
    });
  }
  
  // 3. capital gains check
  if (stcg + ltcg > 0) {
    findings.push({
      category: 'Capital Gains',
      f16: 0,
      ais: stcg + ltcg,
      difference: stcg + ltcg,
      severity: 'warning',
      message: `Stock transactions registered STCG/LTCG of ₹${(stcg+ltcg).toLocaleString('en-IN')}.`,
      action: 'Declare in Schedule CG and Schedule 112A for capital gains.'
    });
  }
  
  const listEl = document.getElementById('reconciliation-findings-list');
  listEl.innerHTML = '';
  
  if (findings.length === 0) {
    listEl.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 12px;">
        ✓ Form 16 and AIS records match perfectly. No discrepancies detected.
      </div>
    `;
  } else {
    findings.forEach(f => {
      const badgeClass = f.severity === 'error' ? 'badge-error' : (f.severity === 'warning' ? 'badge-warning' : 'badge-info');
      const item = document.createElement('div');
      item.className = 'recon-item';
      item.innerHTML = `
        <div class="recon-header">
          <span class="recon-title">🏢 ${f.category}</span>
          <span class="recon-badge ${badgeClass}">${f.severity}</span>
        </div>
        <div class="recon-comparison">
          <span>Form 16: ₹${f.f16.toLocaleString('en-IN')}</span>
          <span>AIS: ₹${f.ais.toLocaleString('en-IN')}</span>
          <span style="font-weight: 700; color: #fff;">Diff: ₹${f.difference.toLocaleString('en-IN')}</span>
        </div>
        <div class="recon-action">
          <strong>Insight:</strong> ${f.message}<br/>
          <strong style="color: var(--primary); margin-top: 4px; display: inline-block;">Action:</strong> ${f.action}
        </div>
      `;
      listEl.appendChild(item);
    });
  }
  
  // Eligibility Engine
  let eligibleItr = 'ITR-1';
  const reasons = [];
  let recommendation = '';
  
  if (salary > 5000000) {
    eligibleItr = 'ITR-2';
    reasons.push('Total taxable income exceeds the ₹50 Lakhs limit for ITR-1.');
  }
  if (stcg + ltcg > 0) {
    eligibleItr = 'ITR-2';
    reasons.push('Stock transactions generated short-term or long-term Capital Gains.');
  }
  
  if (eligibleItr === 'ITR-1') {
    reasons.push('Salaried employee with total gross revenue under ₹50 Lakhs.');
    reasons.push('No stock gains, foreign asset holdings, or multiple properties reported.');
    recommendation = 'You are eligible to file the simplified ITR-1 (Sahaj). Standard schedules are fast and direct.';
  } else {
    recommendation = 'ITR-2 filing is required. Ensure you download the pre-filled JSON to populate Schedule CG (Capital Gains) and Schedule 112A.';
  }
  
  document.getElementById('eligibility-itr-type').innerText = eligibleItr;
  document.getElementById('eligibility-itr-type').className = eligibleItr === 'ITR-1' ? 'eligibility-badge text-green' : 'eligibility-badge text-red';
  
  const reasonsEl = document.getElementById('eligibility-reasons-list');
  reasonsEl.innerHTML = '';
  reasons.forEach(r => {
    const li = document.createElement('li');
    li.innerText = r;
    reasonsEl.appendChild(li);
  });
  
  document.getElementById('eligibility-recommendation').innerText = recommendation;
}

// Pre-flight Validation Engine
function runValidationPreflight() {
  const container = document.getElementById('validation-report-container');
  container.innerHTML = '';
  
  const checks = [
    { title: 'Employee PAN Structure check (AVIPB8203B)', passed: true, warning: false, message: 'PAN format is valid.' },
    { title: 'Assessment Year Validation (2026-27)', passed: true, warning: false, message: 'Valid AY for filing FY 2025-26.' },
    { title: 'Salary Gross Consistency check', passed: true, warning: false, message: 'Salary records map correctly across documents.' },
    { title: 'TDS Deposit check (Form 16 vs AIS)', passed: true, warning: false, message: 'TDS tallies match with AIS certificates.' }
  ];
  
  const aisInterest = parsedAis ? parsedAis.interestIncome : 0;
  if (aisInterest > 0) {
    checks.push({
      title: 'AIS Reconciliation Check',
      passed: true,
      warning: true,
      message: 'Warning: 1 missing interest income item parsed from AIS has been added to Other Income schedule.'
    });
  }
  
  checks.forEach(c => {
    const icon = c.passed ? (c.warning ? '⚠️' : '✓') : '✗';
    const colorClass = c.passed ? (c.warning ? 'text-warning' : 'text-green') : 'text-red';
    
    const div = document.createElement('div');
    div.className = 'validation-item';
    div.innerHTML = `
      <span class="validation-status-icon ${colorClass}">${icon}</span>
      <div>
        <strong style="color: #fff; font-size: 12px;">${c.title}</strong>
        <p style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">${c.message}</p>
      </div>
    `;
    container.appendChild(div);
  });
  
  document.getElementById('json-download-card').style.display = 'block';
}

// ITR Portal Pre-filled JSON Downloader
function downloadItrJson() {
  let salary = 0;
  let tds = 0;
  parsedForm16s.forEach(f => {
    salary += f.totalSalary || 0;
    tds += f.totalTdsDeducted || 0;
  });
  
  const stcg = parsedBroker ? parsedBroker.stcg : 0;
  const ltcg = parsedBroker ? parsedBroker.ltcg : 0;
  const aisDividend = parsedAis ? parsedAis.dividendIncome : 0;
  const aisInterest = parsedAis ? parsedAis.interestIncome : 0;
  
  let eligibleItr = 'ITR-1';
  if (salary > 5000000 || stcg + ltcg > 0) {
    eligibleItr = 'ITR-2';
  }
  
  const payload = {
    itrType: eligibleItr,
    assessmentYear: "2026-27",
    personalDetails: {
      fullName: "BALA MURUGAN",
      pan: "AVIPB8203B",
      taxpayerType: "Individual",
      filingSection: "139(1)"
    },
    salaryDetails: {
      grossSalary: salary,
      standardDeduction: 75000,
      netSalaryChargeable: salary - 75000
    },
    interestDetails: {
      savingsInterest: aisInterest,
      otherInterest: 0
    },
    dividendDetails: {
      dividendIncome: aisDividend
    },
    tdsDetails: {
      employerTan: "DELH09876C",
      employerName: parsedForm16s[0] ? parsedForm16s[0].employerName : "HCL TECHNOLOGIES LTD.",
      taxDeducted: tds,
      taxDeposited: tds
    },
    capitalGainsDetails: eligibleItr === 'ITR-2' ? {
      stcgEquity: stcg,
      ltcgEquity: ltcg
    } : null,
    systemMetadata: {
      clientApp: "TaxMate AI Mockup",
      timestamp: new Date().toISOString()
    }
  };
  
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", "itr_prefill_2026_27.json");
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  
  alert("ITR Portal pre-filled JSON downloaded successfully!");
}

// Legal Modal Controllers
function openLegalModal(type) {
  const modal = document.getElementById(`modal-${type}`);
  if (modal) modal.style.display = 'flex';
}

function closeLegalModal(type) {
  const modal = document.getElementById(`modal-${type}`);
  if (modal) modal.style.display = 'none';
}
