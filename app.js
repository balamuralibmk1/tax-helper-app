// Global variables for parsed records
let parsedForm16s = [];
let parsedBroker = null;
let parsedAis = null;
let currentForm16File = null;
let pendingForm16NameLower = "";

window.simulateUpload = function(filename) {
  const file = new File(["test"], filename, { type: "application/pdf" });
  const event = { target: { files: [file] } };
  
  if (filename === 'form_16_part_b.pdf' && document.getElementById('missing-part-card').style.display === 'block') {
    handleMissingPartUpload(event);
  } else {
    handleForm16Upload(event);
  }
};


// Initial state transitions
function goToDashboard() {
  document.getElementById('screen-upload').classList.remove('active');
  document.getElementById('screen-dashboard').classList.add('active');
  recalculateAndRender();
}

function goToUpload() {
  document.getElementById('screen-dashboard').classList.remove('active');
  document.getElementById('screen-upload').classList.add('active');
}

function goToPayment() {
  document.getElementById('screen-dashboard').classList.remove('active');
  document.getElementById('screen-payment').classList.add('active');
}

function backToDashboard() {
  document.getElementById('screen-payment').classList.remove('active');
  document.getElementById('screen-dashboard').classList.add('active');
}

function triggerGooglePlayPayment() {
  alert("Simulating Google Play In-App Purchase. Charging ₹499 via Google Play...");
  setTimeout(() => {
    alert("Payment successful! Premium features unlocked.");
    backToDashboard();
  }, 1000);
}


// Show the missing part upload card
function showMissingPartCard(missingPart) {
  const card = document.getElementById('missing-part-card');
  const label = document.getElementById('missing-part-label');
  const desc = document.getElementById('missing-part-desc');
  card.style.display = 'block';
  
  if (missingPart === 'A') {
    label.innerText = 'Upload Form 16 Part A';
    desc.innerText = 'Your PDF only contains Part B (salary details). Please upload the Part A PDF which contains TDS quarter-wise details and challan information.';
  } else {
    label.innerText = 'Upload Form 16 Part B';
    desc.innerText = 'Your PDF only contains Part A (TDS certificate). Please upload the Part B PDF which contains salary breakdown, deductions, and tax computation.';
  }
}

function hideMissingPartCard() {
  document.getElementById('missing-part-card').style.display = 'none';
}

/// Render the list of uploaded Form 16s
function renderForm16List() {
  const listContainer = document.getElementById('form16-list');
  listContainer.innerHTML = '';
  
  if (parsedForm16s.length > 0) {
    parsedForm16s.forEach((f16, idx) => {
      let partsFound = [];
      if (f16.hasPartA) partsFound.push('Part A');
      if (f16.hasPartB) partsFound.push('Part B');
      const partsText = partsFound.join(' + ');
      
      const el = document.createElement('div');
      el.className = 'upload-status';
      el.style.display = 'flex';
      el.style.marginBottom = '8px';
      el.innerHTML = `<span>📄 Form 16 #${idx + 1} (${partsText}) - ₹${f16.totalSalary.toLocaleString('en-IN')}</span><span class="text-green">✓</span>`;
      listContainer.appendChild(el);
    });
    
    // Change upload text to "Upload Another Form 16"
    document.getElementById('form16-upload-text').innerText = 'Upload Another Form 16 (Optional)';
    document.getElementById('btn-calculate').removeAttribute('disabled');
  }
}

function handleForm16Upload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  currentForm16File = file;
  pendingForm16NameLower = file.name.toLowerCase();
  
  // Simulate password check (e.g. if file name has 'password' or 'protected')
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

function parseAndAddForm16() {
  const nameLower = pendingForm16NameLower;
  let hasPartA = true;
  let hasPartB = true;
  
  if (nameLower.includes('part a') || nameLower.includes('part_a') || nameLower.includes('parta')) {
    hasPartB = false;
  } else if (nameLower.includes('part b') || nameLower.includes('part_b') || nameLower.includes('partb')) {
    hasPartA = false;
  }
  
  // Mock random salary based on array length so multiple forms don't look identical
  const baseSalary = 1000000 + (parsedForm16s.length * 500000);
  const tds = Math.round(baseSalary * 0.1);

  const newForm16 = {
    hasPartA,
    hasPartB,
    employerName: 'EMPLOYER ' + (parsedForm16s.length + 1),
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
  
  // Missing part logic applies to the most recently uploaded form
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

// Handle missing part upload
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
    renderForm16List();
  }, 800);
}

// AIS PDF upload handler
function handleAisUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const password = document.getElementById('ais-password').value;
  if (!password) {
    alert("Please enter the AIS PDF password first.\n\nFormat: PAN in lowercase + DOB as ddmmyyyy\nExample: avipb8203b09061990");
    e.target.value = '';
    return;
  }
  
  // Show loading
  document.getElementById('ais-status').style.display = 'flex';
  document.getElementById('ais-status').innerHTML = '<span>🏛️ Decrypting & parsing AIS...</span><span style="color: var(--warning);">⏳</span>';
  
  // Simulate decryption and parsing of AIS PDF
  setTimeout(() => {
    // In production, we would decrypt the PDF with the password and extract text.
    // For this demo, we simulate realistic AIS income data.
    parsedAis = {
      dividendIncome: 12450,
      interestIncome: 28730,
      otherIncome: 0,
      salaryReported: 2783169,
      tdsDeducted: 408149,
      sources: [
        { type: 'Salary', payer: 'HCL TECHNOLOGIES LTD.', amount: 2783169, tds: 408149 },
        { type: 'Dividend', payer: 'HDFC BANK LTD', amount: 4200 },
        { type: 'Dividend', payer: 'RELIANCE INDUSTRIES LTD', amount: 3100 },
        { type: 'Dividend', payer: 'INFOSYS LTD', amount: 2850 },
        { type: 'Dividend', payer: 'TATA MOTORS LTD', amount: 2300 },
        { type: 'Interest', payer: 'STATE BANK OF INDIA', amount: 18230 },
        { type: 'Interest', payer: 'ICICI BANK LTD', amount: 10500 },
      ]
    };
    
    document.getElementById('ais-status').innerHTML = `<span>🏛️ ${file.name} (Parsed)</span><span class="text-green">✓</span>`;
    
    // Cross-verify salary with Form 16
    let crossVerifyMsg = `AIS Parsed Successfully!\n\nIncome Sources Found:\n`;
    crossVerifyMsg += `• Dividend Income: ₹${parsedAis.dividendIncome.toLocaleString('en-IN')}\n`;
    crossVerifyMsg += `• Interest Income: ₹${parsedAis.interestIncome.toLocaleString('en-IN')}\n`;
    
    if (parsedForm16) {
      if (parsedAis.salaryReported === parsedForm16.totalSalary) {
        crossVerifyMsg += `\n✅ Salary matches Form 16: ₹${parsedAis.salaryReported.toLocaleString('en-IN')}`;
      } else {
        crossVerifyMsg += `\n⚠️ Salary mismatch!\nAIS: ₹${parsedAis.salaryReported.toLocaleString('en-IN')}\nForm 16: ₹${parsedForm16.totalSalary.toLocaleString('en-IN')}`;
      }
    }
    
    alert(crossVerifyMsg);
  }, 1500);
}

function handleBrokerUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  // Simulation
  setTimeout(() => {
    parsedBroker = {
      broker: 'Zerodha',
      stcg: 35000,
      ltcg: 145000,
      totalSales: 840000,
      totalBuyValue: 660000,
      transactions: []
    };
    
    document.getElementById('broker-status').style.display = 'flex';
    document.getElementById('broker-status').querySelector('span').innerText = `📊 ${file.name} (Parsed Zerodha)`;
  }, 500);
}

// Tax engine calculation functions for FY 2025-26
// Updated to include AIS other income (dividend + interest) in general income
function calculateOldRegime(salary, exemptHra, deductions80c, deductions80d, stcg, ltcg, otherIncome) {
  const stdDed = salary > 0 ? 50000 : 0;
  const taxableSalary = Math.max(0, salary - stdDed - exemptHra);
  
  const capGainsTotal = stcg + ltcg;
  const chapViADed = Math.min(150000, deductions80c) + deductions80d;
  
  // Other income from AIS (dividend + interest) is added to general income
  const generalIncome = Math.max(0, taxableSalary + otherIncome - chapViADed);
  
  // Slabs calculation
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
  
  // Capital gains tax
  const stcgTax = stcg * 0.20; // STCG is 20%
  const ltcgExempt = 125000;
  const ltcgTaxable = Math.max(0, ltcg - ltcgExempt);
  const ltcgTax = ltcgTaxable * 0.125; // LTCG is 12.5% u/s 112A
  
  let preCessTax = slabTax + stcgTax + ltcgTax;
  
  // Rebate 87A (Old Regime: income <= 5L, rebate up to 12.5k)
  let rebate87A = 0;
  const totalTaxableIncome = generalIncome + capGainsTotal;
  if (totalTaxableIncome <= 500000) {
    rebate87A = Math.min(slabTax + stcgTax, 12500);
  }
  
  preCessTax = Math.max(0, preCessTax - rebate87A);
  
  // Cess @ 4%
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
  // Other income is added to salary income before standard deduction
  const taxableSalary = Math.max(0, salary + otherIncome - stdDed);
  const capGainsTotal = stcg + ltcg;
  
  // New Regime slabs: 4L, 8L, 12L, 16L, 20L, 24L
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
  
  // Capital gains tax
  const stcgTax = stcg * 0.20;
  const ltcgExempt = 125000;
  const ltcgTaxable = Math.max(0, ltcg - ltcgExempt);
  const ltcgTax = ltcgTaxable * 0.125;
  
  let preCessTax = slabTax + stcgTax + ltcgTax;
  
  // Rebate 87A (New Regime: income <= 12L, rebate up to 60k)
  let rebate87A = 0;
  const totalTaxableIncome = taxableSalary + capGainsTotal;
  if (totalTaxableIncome <= 1200000) {
    rebate87A = Math.min(slabTax + stcgTax, 60000);
  }
  
  // Marginal Relief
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

// Render values onto dashboard view
function recalculateAndRender() {
  if (parsedForm16s.length === 0) return;
  
  let salary = 0;
  let totalTdsDeducted = 0;
  parsedForm16s.forEach(f => {
    salary += f.totalSalary || 0;
    totalTdsDeducted += f.totalTdsDeducted || 0;
  });
  
  // Get inputs
  const deductions80c = parseFloat(document.getElementById('inp-80c').value) || 0;
  const deductions80d = parseFloat(document.getElementById('inp-80d').value) || 0;
  const exemptHra = parseFloat(document.getElementById('inp-hra').value) || 0;
  
  const stcg = parsedBroker ? parsedBroker.stcg : 0;
  const ltcg = parsedBroker ? parsedBroker.ltcg : 0;
  
  // AIS other income
  const aisDividend = parsedAis ? parsedAis.dividendIncome : 0;
  const aisInterest = parsedAis ? parsedAis.interestIncome : 0;
  const aisOther = parsedAis ? parsedAis.otherIncome : 0;
  const otherIncome = aisDividend + aisInterest + aisOther;
  
  // Calculate regimes (now including other income from AIS)
  const oldRes = calculateOldRegime(salary, exemptHra, deductions80c, deductions80d, stcg, ltcg, otherIncome);
  const newRes = calculateNewRegime(salary, stcg, ltcg, otherIncome);
  
  // Render Recommended Banner
  const recBanner = document.getElementById('rec-banner');
  const recTitle = document.getElementById('rec-regime-title');
  const recSavings = document.getElementById('rec-savings');
  
  const oldTax = oldRes.totalTax;
  const newTax = newRes.totalTax;
  const savings = Math.abs(oldTax - newTax);
  
  if (newTax <= oldTax) {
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
  
  // Render Capital Gains if present
  const cgRow = document.getElementById('row-capgains');
  if (stcg + ltcg > 0) {
    cgRow.style.display = 'table-row';
    document.getElementById('tbl-old-cg').innerText = "₹" + (stcg + ltcg).toLocaleString('en-IN');
    document.getElementById('tbl-new-cg').innerText = "₹" + (stcg + ltcg).toLocaleString('en-IN');
  } else {
    cgRow.style.display = 'none';
  }
  
  // Render AIS Income rows
  const divRow = document.getElementById('row-ais-dividend');
  const intRow = document.getElementById('row-ais-interest');
  const otherRow = document.getElementById('row-ais-other');
  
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
  
  if (aisOther > 0) {
    otherRow.style.display = 'table-row';
    document.getElementById('tbl-old-other').innerText = "₹" + aisOther.toLocaleString('en-IN');
    document.getElementById('tbl-new-other').innerText = "₹" + aisOther.toLocaleString('en-IN');
  } else {
    otherRow.style.display = 'none';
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

  // Render TDS and Balance Tax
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
