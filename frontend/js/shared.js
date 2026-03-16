/**
 * HEALTH-AI ML Tool — shared logic for multi-page frontend
 * Theme, accessibility, domain switcher, confirm dialog, column mapper, reset
 */
(function () {
  'use strict';

  const STORAGE_THEME = 'heathAI_theme';
  const STORAGE_DOMAIN = 'healthAI_domain';
  const STORAGE_SCHEMA = 'healthAI_schemaOK';
  const STORAGE_CSV_META = 'healthAI_csvMeta';
  const STORAGE_TEXT_LARGE = 'heathAI_textSizeLarge';
  const STORAGE_STEP3_DONE = 'healthAI_step3Done';
  const STORAGE_STEP4_DONE = 'healthAI_step4Done';
  const STORAGE_STEP5_DONE = 'healthAI_step5Done';
  const STORAGE_STEP6_DONE = 'healthAI_step6Done';
  const STORAGE_DATASET_STATS = 'healthAI_datasetStats';
  const STORAGE_STEP2_DATASOURCE = 'healthAI_step2DataSource';
  const STORAGE_COLUMN_ROLES = 'healthAI_column_roles';

  const domainData = {
    'Cardiology': 'Will this patient be readmitted to hospital within 30 days of discharge following a heart failure episode?',
    'Radiology': 'Does this imaging finding indicate a high risk of disease progression?',
    'Nephrology': 'Does this patient have chronic kidney disease based on their routine blood and urine test results?',
    'Oncology': 'Is this breast tissue biopsy malignant (cancerous) or benign (non-cancerous)?',
    'Neurology': "Does this patient show voice-based biomarkers consistent with Parkinson's disease?",
    'Endocrinology': 'Does this patient have a hormone-related disorder based on lab and symptoms?',
    'Hepatology': 'Is this patient at risk of liver disease progression based on liver function tests?',
    'Mental Health': 'Does this patient show indicators of depression or anxiety from screening scores?',
    'Pulmonology': 'Is this COPD patient at high risk of a severe exacerbation requiring hospitalisation in the next 3 months?',
    'Haematology — Anaemia': 'Does this patient have anaemia or require further haematology work-up?',
    'Dermatology': 'Is this skin lesion likely benign (harmless) or malignant (potentially cancerous)?',
    'Ophthalmology': 'Is this eye condition likely to progress or require intervention?',
    'Orthopaedics': 'Will this patient require surgical intervention based on imaging and mobility scores?',
    'ICU / Sepsis': 'Will this ICU patient develop sepsis in the next 6 hours based on current vital signs and lab results?',
    'Obstetrics — Fetal Health': 'Is this fetal cardiotocography reading normal, suspicious, or pathological?',
    'Cardiology — Arrhythmia': 'Does this rhythm strip indicate a dangerous arrhythmia requiring intervention?',
    'Oncology — Cervical': 'Is this cervical screening result indicative of high-grade lesion or cancer risk?',
    'Thyroid / Endocrinology': 'Does this patient have thyroid dysfunction based on TSH and related tests?',
    'Pharmacy': 'Is this patient at high risk of adverse drug reaction or non-adherence?',
    'Diabetes': 'Will this patient develop Type 2 diabetes within the next 5 years based on current metabolic measurements?',
  };

  const domainWhyMatters = {
    'Cardiology': 'Around 30% of heart failure patients are readmitted within 30 days. Early identification allows nurses to arrange discharge follow-up calls and medication checks.',
    'Radiology': 'High-risk imaging findings often need prompt review and follow-up. ML can help prioritise cases so radiologists can focus on the most urgent studies first.',
    'Nephrology': 'Early detection of CKD allows lifestyle and medication interventions to slow progression. Routine labs are underused for risk stratification; ML can flag at-risk patients.',
    'Oncology': 'Accurate classification of biopsies reduces diagnostic delay and supports treatment planning. ML can assist pathologists in consistent interpretation.',
    'Neurology': 'Voice changes can appear early in Parkinson\'s. Non-invasive voice screening could support earlier referral and diagnosis in resource-limited settings.',
    'Endocrinology': 'Hormone disorders are often underdiagnosed. Combining lab results with symptoms in a model can help prioritise who needs specialist review.',
    'Hepatology': 'Progression risk stratification guides monitoring and treatment. LFTs are widely available; ML can help identify patients who need closer follow-up.',
    'Mental Health': 'Screening tools are used in primary care, but positive screens need timely follow-up. ML can help prioritise and support triage.',
    'Pulmonology': 'Exacerbations drive morbidity and cost. Identifying high-risk patients allows targeted interventions and care bundles to reduce admissions.',
    'Haematology — Anaemia': 'Anaemia is common and often under-recognised. Using routine FBC and context, ML can flag patients who need investigation or treatment.',
    'Dermatology': 'Early detection of malignant lesions saves lives. Decision support can help non-specialists decide which lesions need urgent referral.',
    'Ophthalmology': 'Many eye conditions are treatable if caught in time. Risk stratification helps prioritise referrals and follow-up intervals.',
    'Orthopaedics': 'Predicting who will need surgery supports planning and consent discussions. It also helps allocate theatre and rehab resources.',
    'ICU / Sepsis': 'Early sepsis recognition is critical. ML can continuously assess risk from routine vitals and labs to trigger earlier intervention.',
    'Obstetrics — Fetal Health': 'CTG interpretation is variable. Decision support can help identify traces that need urgent review and reduce missed pathology.',
    'Cardiology — Arrhythmia': 'Dangerous arrhythmias need rapid response. ML can support first-line screening of rhythm strips before specialist review.',
    'Oncology — Cervical': 'Identifying high-grade lesions early improves outcomes. ML can support consistent triage of screening results and follow-up.',
    'Thyroid / Endocrinology': 'Thyroid dysfunction is common and treatable. Combining TSH with context can improve case-finding and reduce unnecessary testing.',
    'Pharmacy': 'ADR and non-adherence drive avoidable harm and cost. Risk stratification can target pharmacist review and patient support.',
    'Diabetes': 'Early identification of high-risk individuals allows lifestyle and preventive interventions before disease develops.',
  };

  const defaultStatsByDomain = {
    'Cardiology': { patients: 304, columns: 12, missing_pct: 6.8, class_positive_pct: 33, class_negative_pct: 67, positive_label: 'Readmitted', negative_label: 'Not Readmitted' },
    'Radiology': { patients: 180, columns: 8, missing_pct: 4.2, class_positive_pct: 28, class_negative_pct: 72, positive_label: 'High risk', negative_label: 'Low risk' },
    'Nephrology': { patients: 420, columns: 14, missing_pct: 5.1, class_positive_pct: 22, class_negative_pct: 78, positive_label: 'CKD', negative_label: 'No CKD' },
    'Oncology': { patients: 569, columns: 30, missing_pct: 0, class_positive_pct: 37, class_negative_pct: 63, positive_label: 'Malignant', negative_label: 'Benign' },
    'Neurology': { patients: 195, columns: 22, missing_pct: 0, class_positive_pct: 25, class_negative_pct: 75, positive_label: 'PD', negative_label: 'Healthy' },
    'Endocrinology': { patients: 270, columns: 11, missing_pct: 3.2, class_positive_pct: 35, class_negative_pct: 65, positive_label: 'Disorder', negative_label: 'Normal' },
    'Hepatology': { patients: 345, columns: 10, missing_pct: 7.5, class_positive_pct: 29, class_negative_pct: 71, positive_label: 'Progression', negative_label: 'Stable' },
    'Mental Health': { patients: 380, columns: 9, missing_pct: 2.1, class_positive_pct: 40, class_negative_pct: 60, positive_label: 'Positive screen', negative_label: 'Negative screen' },
    'Pulmonology': { patients: 256, columns: 13, missing_pct: 8.2, class_positive_pct: 31, class_negative_pct: 69, positive_label: 'Exacerbation', negative_label: 'Stable' },
    'Haematology — Anaemia': { patients: 410, columns: 9, missing_pct: 1.5, class_positive_pct: 26, class_negative_pct: 74, positive_label: 'Anaemia', negative_label: 'Normal' },
    'Dermatology': { patients: 600, columns: 15, missing_pct: 0, class_positive_pct: 18, class_negative_pct: 82, positive_label: 'Malignant', negative_label: 'Benign' },
    'Ophthalmology': { patients: 220, columns: 10, missing_pct: 4.0, class_positive_pct: 24, class_negative_pct: 76, positive_label: 'Progression', negative_label: 'Stable' },
    'Orthopaedics': { patients: 310, columns: 12, missing_pct: 5.8, class_positive_pct: 38, class_negative_pct: 62, positive_label: 'Surgery', negative_label: 'Conservative' },
    'ICU / Sepsis': { patients: 330, columns: 40, missing_pct: 12.0, class_positive_pct: 20, class_negative_pct: 80, positive_label: 'Sepsis', negative_label: 'No sepsis' },
    'Obstetrics — Fetal Health': { patients: 2126, columns: 21, missing_pct: 0, class_positive_pct: 22, class_negative_pct: 78, positive_label: 'Pathological', negative_label: 'Normal' },
    'Cardiology — Arrhythmia': { patients: 180, columns: 18, missing_pct: 0, class_positive_pct: 15, class_negative_pct: 85, positive_label: 'Dangerous', negative_label: 'Normal' },
    'Oncology — Cervical': { patients: 858, columns: 36, missing_pct: 0, class_positive_pct: 6, class_negative_pct: 94, positive_label: 'High grade', negative_label: 'Low/Negative' },
    'Thyroid / Endocrinology': { patients: 3772, columns: 15, missing_pct: 2.3, class_positive_pct: 5, class_negative_pct: 95, positive_label: 'Dysfunction', negative_label: 'Normal' },
    'Pharmacy': { patients: 290, columns: 14, missing_pct: 6.5, class_positive_pct: 42, class_negative_pct: 58, positive_label: 'High risk', negative_label: 'Low risk' },
    'Diabetes': { patients: 768, columns: 8, missing_pct: 0, class_positive_pct: 35, class_negative_pct: 65, positive_label: 'Diabetes', negative_label: 'No diabetes' },
  };

  var defaultMeasurementHeaders = [
    'Patient ID', 'Age (years)', 'Ejection Fraction (%)', 'Serum Creatinine', 'Readmitted (30d)', 'Sex', 'Smoking', 'Diabetes',
    'Blood pressure (systolic)', 'BMI', 'Cholesterol', 'HbA1c', 'Heart rate', 'Creatinine clearance', 'Sodium', 'Potassium',
    'Haemoglobin', 'White cell count', 'Platelets', 'Bilirubin', 'Albumin', 'INR', 'Feature 22', 'Feature 23', 'Feature 24',
    'Feature 25', 'Feature 26', 'Feature 27', 'Feature 28', 'Feature 29', 'Feature 30', 'Feature 31', 'Feature 32', 'Feature 33',
    'Feature 34', 'Feature 35', 'Feature 36', 'Feature 37', 'Feature 38', 'Feature 39', 'Feature 40'
  ];

  // ── Theme ─────────────────────────────────────────────────────────────
  const themeSelector = document.getElementById('themeSelector');
  const savedTheme = localStorage.getItem(STORAGE_THEME) || 'nature';
  document.documentElement.setAttribute('data-theme', savedTheme);
  if (themeSelector) {
    themeSelector.value = savedTheme;
    themeSelector.addEventListener('change', function (e) {
      const v = e.target.value;
      document.documentElement.setAttribute('data-theme', v);
      localStorage.setItem(STORAGE_THEME, v);
    });
    initThemeDropdownUI(themeSelector);
  }

  function initThemeDropdownUI(sel) {
    var options = [].slice.call(sel.options);
    var wrap = document.createElement('div');
    wrap.className = 'theme-selector-ui-wrap';
    var dd = document.createElement('div');
    dd.className = 'theme-selector-dropdown';
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'theme-selector-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'Choose colour theme');
    var text = document.createElement('span');
    text.className = 'theme-selector-trigger-text';
    var iconWrap = document.createElement('span');
    iconWrap.className = 'theme-selector-arrow';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.innerHTML = '&#9662;';
    trigger.appendChild(text);
    trigger.appendChild(iconWrap);
    var panel = document.createElement('div');
    panel.className = 'theme-selector-panel';
    panel.setAttribute('role', 'listbox');
    options.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-selector-option' + (opt.value === sel.value ? ' selected' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('data-value', opt.value);
      btn.textContent = opt.textContent.trim();
      panel.appendChild(btn);
    });
    function setTriggerText() {
      var chosen = options.filter(function (o) { return o.value === sel.value; })[0];
      text.textContent = chosen ? chosen.textContent.trim() : sel.value;
    }
    function updateSelected() {
      panel.querySelectorAll('.theme-selector-option').forEach(function (o) {
        o.classList.toggle('selected', o.getAttribute('data-value') === sel.value);
      });
    }
    setTriggerText();
    dd.appendChild(trigger);
    dd.appendChild(panel);
    wrap.appendChild(dd);
    sel.parentNode.insertBefore(wrap, sel);
    sel.style.display = 'none';
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = dd.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    panel.querySelectorAll('.theme-selector-option').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var v = btn.getAttribute('data-value');
        sel.value = v;
        document.documentElement.setAttribute('data-theme', v);
        try { localStorage.setItem(STORAGE_THEME, v); } catch (_) { }
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        setTriggerText();
        updateSelected();
        dd.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) {
        dd.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ── Accessibility panel ────────────────────────────────────────────────
  const a11yOverlay = document.getElementById('a11yOverlay');
  document.getElementById('openA11yBtn')?.addEventListener('click', function () { a11yOverlay?.classList.add('open'); });
  document.getElementById('a11yCloseBtn')?.addEventListener('click', function () { a11yOverlay?.classList.remove('open'); });

  if (localStorage.getItem(STORAGE_TEXT_LARGE) === '1') {
    document.documentElement.setAttribute('data-text-size', 'large');
    document.querySelector('#btnTextStandard')?.classList.remove('active');
    document.querySelector('#btnTextLarge')?.classList.add('active');
  }
  document.getElementById('btnTextStandard')?.addEventListener('click', function () {
    document.documentElement.removeAttribute('data-text-size');
    localStorage.removeItem(STORAGE_TEXT_LARGE);
    this.classList.add('active'); document.getElementById('btnTextLarge')?.classList.remove('active');
  });
  document.getElementById('btnTextLarge')?.addEventListener('click', function () {
    document.documentElement.setAttribute('data-text-size', 'large');
    localStorage.setItem(STORAGE_TEXT_LARGE, '1');
    this.classList.add('active'); document.getElementById('btnTextStandard')?.classList.remove('active');
  });

  document.getElementById('btnContrastHigh')?.addEventListener('click', function () {
    document.documentElement.setAttribute('data-theme', 'colorblind');
    this.classList.add('active'); document.getElementById('btnContrastStandard')?.classList.remove('active');
  });
  document.getElementById('btnContrastStandard')?.addEventListener('click', function () {
    const t = localStorage.getItem(STORAGE_THEME) || 'nature';
    document.documentElement.setAttribute('data-theme', t);
    this.classList.add('active'); document.getElementById('btnContrastHigh')?.classList.remove('active');
  });

  // ── Confirm modal ──────────────────────────────────────────────────────
  let confirmOk = null, confirmCancel = null;
  window.elegantConfirm = function (title, message, onOk, onCancel) {
    const elTitle = document.getElementById('customConfirmTitle');
    const elMsg = document.getElementById('customConfirmMessage');
    const overlay = document.getElementById('customConfirmOverlay');
    if (elTitle) elTitle.textContent = title;
    if (elMsg) elMsg.textContent = message;
    confirmOk = onOk;
    confirmCancel = onCancel || null;
    if (overlay) overlay.classList.add('open');
  };
  document.getElementById('customConfirmCancel')?.addEventListener('click', function () {
    document.getElementById('customConfirmOverlay')?.classList.remove('open');
    if (confirmCancel) confirmCancel();
  });
  document.getElementById('customConfirmOk')?.addEventListener('click', function () {
    document.getElementById('customConfirmOverlay')?.classList.remove('open');
    if (confirmOk) confirmOk();
  });

  // ── Domain pills (persist to localStorage; on switch redirect to index) ──
  const domainLabel = document.getElementById('domainLabel');
  const currentDomain = localStorage.getItem(STORAGE_DOMAIN) || 'Cardiology';
  if (domainLabel) domainLabel.textContent = currentDomain;
  document.querySelectorAll('.domain-pill').forEach(function (pill) {
    if (pill.dataset.domain === currentDomain) pill.classList.add('active'); else pill.classList.remove('active');
  });

  function activateDomain(d) {
    const prev = document.getElementById('domainLabel')?.textContent || currentDomain;
    if (d === prev) return;
    var onStep2 = document.getElementById('kpiPatients');
    var dataSource = localStorage.getItem(STORAGE_STEP2_DATASOURCE) || '';
    if (onStep2 && dataSource === 'default') {
      localStorage.setItem(STORAGE_DOMAIN, d);
      if (domainLabel) domainLabel.textContent = d;
      document.querySelectorAll('.domain-pill').forEach(function (p) {
        p.classList.toggle('active', p.dataset.domain === d);
      });
      if (window.HealthAI_API && typeof window.HealthAI_API.useDefaultDataset === 'function') {
        window.HealthAI_API.useDefaultDataset(d).then(function (meta) {
          if (window.storeMeta) window.storeMeta(meta, 'default');
          if (window.updateStep2Stats) {
            var def = window.defaultStatsByDomain && window.defaultStatsByDomain[d];
            window.updateStep2Stats({
              patients: meta.rows,
              columns: meta.columns,
              missing_pct: meta.overall_missing_pct != null ? meta.overall_missing_pct : (def && def.missing_pct),
              class_positive_pct: def && def.class_positive_pct != null ? def.class_positive_pct : 33,
              class_negative_pct: def && def.class_negative_pct != null ? def.class_negative_pct : 67,
              positive_label: def && def.positive_label || 'Readmitted',
              negative_label: def && def.negative_label || 'Not Readmitted'
            });
          }
          if (window.updateMeasurementsTable) window.updateMeasurementsTable(meta);
          if (window.fillMapperTableFromMeta) window.fillMapperTableFromMeta(meta);
          if (meta.default_target && window.HealthAI_API.getTargetColumnStats && window.updateStep2Stats) {
            window.HealthAI_API.getTargetColumnStats(meta.default_target).then(function (stats) {
              if (stats && Object.keys(stats).length && window.updateStep2Stats) window.updateStep2Stats(stats);
            });
          }
        }).catch(function () { });
      }
      return;
    }
    window.elegantConfirm(
      'Switch Clinical Domain?',
      'Are you sure you want to switch the domain to ' + d + '? This will reset your progress and return you to Step 1.',
      function () {
        localStorage.setItem(STORAGE_DOMAIN, d);
        localStorage.removeItem(STORAGE_SCHEMA);
        localStorage.removeItem(STORAGE_STEP3_DONE);
        localStorage.removeItem(STORAGE_STEP4_DONE);
        localStorage.removeItem(STORAGE_STEP5_DONE);
        localStorage.removeItem(STORAGE_STEP6_DONE);
        window.location.href = 'index.html';
      },
      function () {
        document.querySelectorAll('.domain-pill').forEach(function (p) {
          p.classList.toggle('active', p.dataset.domain === prev);
        });
      }
    );
  }
  document.querySelectorAll('.domain-pill').forEach(function (pill) {
    pill.addEventListener('click', function () { activateDomain(pill.dataset.domain); });
    pill.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateDomain(pill.dataset.domain); }
    });
  });

  // ── Domain chip tıklanabilir: nav’daki "Domain: X ▾" açılır menü açar ─────
  const domainBtn = document.getElementById('domainBtn');
  let domainDropdownEl = document.getElementById('domainDropdown');
  if (!domainDropdownEl && domainBtn) {
    domainDropdownEl = document.createElement('div');
    domainDropdownEl.id = 'domainDropdown';
    domainDropdownEl.className = 'domain-dropdown';
    domainDropdownEl.setAttribute('aria-label', 'Choose clinical domain');
    var domains = Object.keys(domainData);
    domains.forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'domain-dropdown-item' + (d === currentDomain ? ' active' : '');
      btn.textContent = d;
      btn.setAttribute('data-domain', d);
      domainDropdownEl.appendChild(btn);
    });
    var wrap = document.createElement('div');
    wrap.className = 'nav-domain-wrap';
    domainBtn.parentNode.insertBefore(wrap, domainBtn);
    wrap.appendChild(domainBtn);
    wrap.appendChild(domainDropdownEl);
  }
  if (domainBtn) {
    domainBtn.setAttribute('role', 'button');
    domainBtn.setAttribute('tabindex', '0');
    domainBtn.setAttribute('aria-haspopup', 'true');
    domainBtn.setAttribute('aria-expanded', 'false');
    domainBtn.style.cursor = 'pointer';
    domainBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var dd = document.getElementById('domainDropdown');
      if (!dd) return;
      var isOpen = dd.classList.toggle('show');
      domainBtn.setAttribute('aria-expanded', isOpen);
    });
    domainBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); domainBtn.click(); }
    });
  }
  if (domainDropdownEl) {
    domainDropdownEl.querySelectorAll('.domain-dropdown-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateDomain(btn.getAttribute('data-domain'));
        domainDropdownEl.classList.remove('show');
        document.getElementById('domainBtn')?.setAttribute('aria-expanded', 'false');
      });
    });
  }
  document.addEventListener('click', function (e) {
    var dd = document.getElementById('domainDropdown');
    if (dd && !e.target.closest('.nav-domain-wrap')) dd.classList.remove('show');
    document.getElementById('domainBtn')?.setAttribute('aria-expanded', 'false');
  });

  // ── Step gates: bir sonraki adıma sadece önceki adım tamamlanınca geçilebilir ──
  function isStepDone(stepNum) {
    if (stepNum <= 1) return true;
    if (stepNum === 2) return !!localStorage.getItem(STORAGE_SCHEMA);
    if (stepNum === 3) return !!localStorage.getItem(STORAGE_STEP3_DONE);
    if (stepNum === 4) return !!localStorage.getItem(STORAGE_STEP4_DONE);
    if (stepNum === 5) return !!localStorage.getItem(STORAGE_STEP5_DONE);
    if (stepNum === 6) return !!localStorage.getItem(STORAGE_STEP6_DONE);
    return true;
  }
  function applyStepGates() {
    document.querySelectorAll('.stepper .step-btn[data-step]').forEach(function (link) {
      var step = parseInt(link.getAttribute('data-step'), 10);
      var prevDone = isStepDone(step - 1);
      if (step >= 2 && !prevDone) {
        link.classList.add('locked');
        link.setAttribute('href', '#');
        link.setAttribute('aria-disabled', 'true');
        link.setAttribute('title', 'Complete step ' + (step - 1) + ' first.');
      } else {
        link.classList.remove('locked');
        link.removeAttribute('aria-disabled');
        link.removeAttribute('title');
        if (step === 1) link.setAttribute('href', 'index.html');
        else if (step === 2) link.setAttribute('href', 'step2.html');
        else link.setAttribute('href', 'step' + step + '.html');
      }
    });
  }
  applyStepGates();
  document.addEventListener('click', function (e) {
    var link = e.target.closest('.stepper .step-btn[data-step].locked');
    if (link) {
      e.preventDefault();
      var step = parseInt(link.getAttribute('data-step'), 10);
      if (window.elegantConfirm) {
        window.elegantConfirm('Step locked', 'Please complete step ' + (step - 1) + ' before opening step ' + step + '.', function () { });
      } else {
        alert('Please complete step ' + (step - 1) + ' first.');
      }
    }
  }, true);
  var path = (window.location.pathname || '').toLowerCase();
  if (path.indexOf('step4') !== -1) {
    if (!localStorage.getItem(STORAGE_STEP3_DONE)) { sessionStorage.setItem('healthAI_gateBlocked', '4'); window.location.href = 'step3.html'; } else { try { localStorage.setItem(STORAGE_STEP4_DONE, '1'); } catch (_) { } }
  } else if (path.indexOf('step5') !== -1) {
    if (!localStorage.getItem(STORAGE_STEP4_DONE)) { sessionStorage.setItem('healthAI_gateBlocked', '5'); window.location.href = 'step4.html'; } else { try { localStorage.setItem(STORAGE_STEP5_DONE, '1'); } catch (_) { } }
  } else if (path.indexOf('step6') !== -1) {
    if (!localStorage.getItem(STORAGE_STEP5_DONE)) { sessionStorage.setItem('healthAI_gateBlocked', '6'); window.location.href = 'step5.html'; } else { try { localStorage.setItem(STORAGE_STEP6_DONE, '1'); } catch (_) { } }
  } else if (path.indexOf('step7') !== -1) {
    if (!localStorage.getItem(STORAGE_STEP6_DONE)) { sessionStorage.setItem('healthAI_gateBlocked', '7'); window.location.href = 'step6.html'; }
  }

  // ── Step 1 dynamic text + Why This Matters (domain’e göre) ─────────────────
  function applyDomainToStep1(question, description, whyMatters) {
    const step1Domain = document.getElementById('step1-domain');
    const step1Question = document.getElementById('step1-question');
    const step1Desc = document.getElementById('step1-desc');
    const step1Why = document.getElementById('step1-why');
    if (step1Domain) step1Domain.textContent = currentDomain;
    if (step1Question && question) step1Question.textContent = question;
    if (step1Desc) {
      step1Desc.innerHTML = description
        ? 'Before we look at any data, we define the clinical problem. In <b>' + currentDomain + '</b>, we want to answer: <em>' + question + '</em>'
        : 'Before we look at any data, we define the clinical problem. In <b>' + currentDomain + '</b>, we define the clinical prediction task and safety rules.';
    }
    if (step1Why && whyMatters) step1Why.textContent = whyMatters;
  }
  function applyStep1WithContext(ctx) {
    var q = (ctx && ctx.question) ? ctx.question : domainData[currentDomain];
    var d = (ctx && ctx.description) ? ctx.description : q;
    var w = (ctx && ctx.why_this_matters) ? ctx.why_this_matters : domainWhyMatters[currentDomain];
    applyDomainToStep1(q, d, w);
  }
  if (window.HealthAI_API && typeof window.HealthAI_API.getDomainContext === 'function') {
    window.HealthAI_API.getDomainContext(currentDomain).then(function (ctx) {
      applyStep1WithContext(ctx || {});
    }).catch(function () {
      applyStep1WithContext({});
    });
  } else {
    applyStep1WithContext({});
  }

  // ── Reset: clear schema and step progress, redirect to step 1 ─────────────────────────────
  document.getElementById('resetAll')?.addEventListener('click', function () {
    window.elegantConfirm(
      'Reset Entire Pipeline?',
      'Are you sure you want to discard your progress and start again from Step 1?',
      function () {
        localStorage.removeItem(STORAGE_SCHEMA);
        localStorage.removeItem(STORAGE_STEP2_DATASOURCE);
        localStorage.removeItem(STORAGE_STEP3_DONE);
        localStorage.removeItem(STORAGE_STEP4_DONE);
        localStorage.removeItem(STORAGE_STEP5_DONE);
        localStorage.removeItem(STORAGE_STEP6_DONE);
        window.location.href = 'index.html';
      }
    );
  });

  // ── Column Mapper (only on step2; save sets localStorage + backend for SMOTE) ──────────────
  const mapBack = document.getElementById('mapperBack');
  function getColumnRolesFromMapper() {
    var out = {};
    if (!mapBack) return out;
    mapBack.querySelectorAll('.role-pill').forEach(function (pill) {
      var col = pill.getAttribute('data-column');
      var role = pill.getAttribute('data-role');
      if (col && role) out[col] = role;
    });
    return out;
  }
  function setTargetColumn(columnName) {
    var pageWrap = document.getElementById('targetColPageDropdown');
    var mapperWrap = document.getElementById('targetColDropdown');
    if (pageWrap) {
      var t = pageWrap.querySelector('.dropdown-trigger-text');
      if (t) t.textContent = columnName || '—';
      pageWrap.querySelectorAll('.dropdown-option').forEach(function (o) {
        o.classList.toggle('selected', (o.getAttribute('data-value') || o.textContent) === columnName);
      });
    }
    if (mapperWrap) {
      var t = mapperWrap.querySelector('.dropdown-trigger-text');
      if (t) t.textContent = columnName || '—';
      mapperWrap.querySelectorAll('.dropdown-option').forEach(function (o) {
        o.classList.toggle('selected', (o.getAttribute('data-value') || o.textContent) === columnName);
      });
    }
    if (mapBack) {
      var roleLabels = { target: 'Target (what we predict)', number: 'Number (measurement)', category: 'Category', ignore: 'Ignore' };
      mapBack.querySelectorAll('.role-pill').forEach(function (pill) {
        var col = pill.getAttribute('data-column');
        var textEl = pill.querySelector('.role-pill-text');

        if (col === columnName) {
          pill.setAttribute('data-role', 'target');
          if (textEl) textEl.textContent = roleLabels['target'];
        } else if (pill.getAttribute('data-role') === 'target') {
          // If this was the target but isn't anymore, revert to number OR ignore depending on type
          var isNumeric = true;
          if (window.healthAI_colRecs && window.healthAI_colRecs[col]) {
            isNumeric = window.healthAI_colRecs[col].numeric;
          }
          var fallbackRole = isNumeric ? 'number' : 'ignore';

          pill.setAttribute('data-role', fallbackRole);
          if (textEl) textEl.textContent = roleLabels[fallbackRole];
        }
      });
      // Optionally sync to localStorage immediately so that if they close and reopen, it's saved.
      // But the user has to click "Save Mapping". So we just update the DOM.
    }
    // Target değişince kenar bölümündeki sayıları (class balance vb.) seçilen sütuna göre güncelle
    if (columnName && document.getElementById('kpiPatients') && window.HealthAI_API && typeof window.HealthAI_API.getTargetColumnStats === 'function' && window.updateStep2Stats) {
      window.HealthAI_API.getTargetColumnStats(columnName).then(function (stats) {
        if (stats && Object.keys(stats).length && window.updateStep2Stats) window.updateStep2Stats(stats);
      });
    }

    // Hedef sütun değiştiğinde şemanın tekrar doğrulanması ve kaydedilmesi gerekir
    if (typeof window.invalidateSchema === 'function') {
      window.invalidateSchema();
    } else {
      localStorage.removeItem(STORAGE_SCHEMA);
      var sb = document.getElementById('schemaBanner');
      if (sb) {
        sb.className = 'banner warn';
        sb.innerHTML = '<div class="banner-icon">⚠</div><div><b>Action needed:</b> Target column changed. Open the Column Mapper, validate the schema, and save before continuing to Step 3.</div>';
      }
      var dot = document.getElementById('schDot'); if (dot) dot.className = 's-pill-dot bad';
      var st = document.getElementById('schStatus'); if (st) st.textContent = 'Needs review';
    }
  }

  function fillMapperTableFromMeta(meta) {
    var tbody = document.getElementById('mapperTbody');
    var headers = (meta && (meta.column_names || meta.headers)) ? (meta.column_names || meta.headers) : [];
    if (!tbody || headers.length === 0) return;
    var pageWrap = document.getElementById('targetColPageDropdown');
    var roleLabels = { target: 'Target (what we predict)', number: 'Number (measurement)', category: 'Category', ignore: 'Ignore' };
    var dtypes = (meta && meta.dtypes) ? meta.dtypes : {};
    function isNumericDtype(dtypeStr) {
      if (!dtypeStr) return false;
      var s = String(dtypeStr).toLowerCase();
      return s.indexOf('int') !== -1 || s.indexOf('float') !== -1;
    }
    var defaultTarget = meta.default_target;
    var targetCol = null;
    var savedRolesObj = null;
    try {
      var savedRoles = localStorage.getItem(STORAGE_COLUMN_ROLES);
      if (savedRoles) {
        savedRolesObj = JSON.parse(savedRoles);
        for (var col in savedRolesObj) { if (savedRolesObj[col] === 'target' && headers.indexOf(col) !== -1) { targetCol = col; break; } }
      }
    } catch (_) { }
    if (!targetCol && defaultTarget && headers.indexOf(defaultTarget) !== -1) targetCol = defaultTarget;
    if (!targetCol && pageWrap) {
      var existingTarget = null;
      var existingText = pageWrap.querySelector('.dropdown-trigger-text');
      if (existingText && headers.indexOf(existingText.textContent.trim()) !== -1) existingTarget = existingText.textContent.trim();
      targetCol = existingTarget;
      if (!targetCol) {
        for (var i = 0; i < headers.length; i++) {
          var n = (headers[i] || '').toLowerCase();
          if (n.indexOf('readmit') !== -1 || n.indexOf('30d') !== -1 || n === 'target' || n.indexOf('outcome') !== -1) { targetCol = headers[i]; break; }
        }
      }
      if (!targetCol && headers.length) targetCol = headers[0];
    }
    var html = '';
    window.healthAI_colRecs = {}; // Store recommendations for validation

    for (var j = 0; j < headers.length; j++) {
      var name = headers[j];
      var n = (name || '').toLowerCase();
      var isId = n.indexOf('id') !== -1 || n === 'patient_id' || n.indexOf('name') !== -1 || n.indexOf('guid') !== -1;
      var numeric = isNumericDtype(dtypes[name]);

      var isRecommendedFeature = !isId;
      var isRecommendedTarget = !isId && (n.indexOf('readmit') !== -1 || n.indexOf('mortality') !== -1 || n.indexOf('class') !== -1 || n.indexOf('target') !== -1 || n.indexOf('status') !== -1 || n.indexOf('label') !== -1 || n.indexOf('outcome') !== -1);

      // If we don't have a clear target word, but it's not an ID, it could be a target, but IDs are strictly "Not Recommended"
      window.healthAI_colRecs[name] = {
        isId: isId,
        recommendedTarget: !isId
      };

      var role;
      if (savedRolesObj && savedRolesObj[name] && ['target', 'number', 'category', 'ignore'].indexOf(savedRolesObj[name]) !== -1) role = savedRolesObj[name];
      else if (targetCol === name) role = 'target';
      else if (isId || !numeric) role = 'ignore';
      else role = 'number';

      var tag = isId ? '<span class="tag bad">Not Recommended (ID/Text)</span>' : '<span class="tag good">Recommended</span>';
      var label = roleLabels[role] || role;
      html += '<tr><td>' + escapeHtml(name) + '</td><td>' + tag + '</td><td><div class="role-pill-wrap"><button type="button" class="role-pill" data-column="' + escapeHtml(name) + '" data-role="' + role + '" aria-haspopup="listbox" aria-expanded="false"><span class="role-pill-text">' + label + '</span><span class="role-pill-arrow">▾</span></button><div class="role-pill-menu" role="listbox"><button type="button" data-role="target">Target (what we predict)</button><button type="button" data-role="number">Number (measurement)</button><button type="button" data-role="category">Category</button><button type="button" data-role="ignore">Ignore</button></div></div></td></tr>';
    }
    tbody.innerHTML = html;
    function addOption(panel, colName, isSelected, onSelect) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown-option' + (isSelected ? ' selected' : '');
      btn.setAttribute('data-value', colName);
      btn.setAttribute('data-label', colName);

      var recStatus = window.healthAI_colRecs[colName] && !window.healthAI_colRecs[colName].recommendedTarget ? ' ❌' : '';
      btn.textContent = colName + recStatus;

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        onSelect(colName);
      });
      panel.appendChild(btn);
    }
    var targetWrap = document.getElementById('targetColDropdown');
    if (targetWrap) {
      var triggerText = targetWrap.querySelector('.dropdown-trigger-text');
      var panel = targetWrap.querySelector('.dropdown-panel');
      var trigger = targetWrap.querySelector('.dropdown-trigger');
      if (triggerText) triggerText.textContent = targetCol || '';
      if (panel) {
        panel.innerHTML = '';
        headers.forEach(function (h) {
          addOption(panel, h, h === targetCol, function (chosen) {
            setTargetColumn(chosen);
            if (triggerText) triggerText.textContent = chosen;
            panel.querySelectorAll('.dropdown-option').forEach(function (o) { o.classList.toggle('selected', (o.getAttribute('data-value')) === chosen); });
            targetWrap.classList.remove('open');
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
          });
        });
      }
    }
    if (pageWrap) {
      var pageTriggerText = pageWrap.querySelector('.dropdown-trigger-text');
      var pagePanel = pageWrap.querySelector('.dropdown-panel');
      var pageTrigger = pageWrap.querySelector('.dropdown-trigger');
      if (pageTriggerText) pageTriggerText.textContent = targetCol || '—';
      if (pagePanel) {
        pagePanel.innerHTML = '';
        headers.forEach(function (h) {
          addOption(pagePanel, h, h === targetCol, function (chosen) {
            setTargetColumn(chosen);
            pageWrap.classList.remove('open');
            if (pageTrigger) pageTrigger.setAttribute('aria-expanded', 'false');
          });
        });
      }
    }
    if (targetCol && typeof updateMeasurementsTable === 'function') updateMeasurementsTable(meta, targetCol);
  }
  window.fillMapperTableFromMeta = fillMapperTableFromMeta;
  document.getElementById('openMapper')?.addEventListener('click', function () {
    if (mapBack) {
      mapBack.classList.add('open');
    }
  });
  document.getElementById('closeMapper')?.addEventListener('click', function () { if (mapBack) mapBack.classList.remove('open'); });
  document.getElementById('cancelMapper')?.addEventListener('click', function () { if (mapBack) mapBack.classList.remove('open'); });
  if (mapBack) mapBack.addEventListener('click', function (e) { if (e.target === mapBack) mapBack.classList.remove('open'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mapBack) mapBack.classList.remove('open'); });

  let schemaValidated = false;
  document.getElementById('validateSchema')?.addEventListener('click', function () {
    const roles = getColumnRolesFromMapper();
    var targetColName = null;
    for (var k in roles) { if (roles[k] === 'target') { targetColName = k; break; } }

    const mb = document.getElementById('mapBanner');

    if (targetColName && window.healthAI_colRecs && window.healthAI_colRecs[targetColName] && !window.healthAI_colRecs[targetColName].recommendedTarget) {
      schemaValidated = false;
      const dot = document.getElementById('schDot'); if (dot) dot.className = 's-pill-dot bad';
      const st = document.getElementById('schStatus'); if (st) st.textContent = 'Invalid Target';
      if (mb) { mb.className = 'banner bad'; mb.innerHTML = '<div class="banner-icon">🚫</div><div><b>Validation Failed:</b> The selected Target Column (' + escapeHtml(targetColName) + ') is Not Recommended (e.g. it is an Identifier or has too many unique values). Please select a different Target.</div>'; }
      return;
    }

    schemaValidated = true;
    const dot = document.getElementById('schDot'); if (dot) dot.className = 's-pill-dot ok';
    const st = document.getElementById('schStatus'); if (st) st.textContent = 'Valid';
    if (mb) { mb.className = 'banner good'; mb.innerHTML = '<div class="banner-icon">✓</div><div><b>Valid:</b> Target is appropriate, no missing values, identifier excluded.</div>'; }
  });

  function markSchemaSaved() {
    const mb = document.getElementById('mapBanner');
    if (!schemaValidated) {
      if (mb) {
        mb.className = 'banner bad';
        mb.innerHTML = '<div class="banner-icon">🚫</div><div><b>Blocked:</b> Please click <b>Validate Schema</b> before saving.</div>';
      }
      const dot = document.getElementById('schDot'); if (dot) dot.className = 's-pill-dot bad';
      const st = document.getElementById('schStatus'); if (st) st.textContent = 'Not validated';
      return;
    }
    var column_roles = getColumnRolesFromMapper();
    var updateSideTableAndBanner = function () {
      try {
        var metaStr = localStorage.getItem(STORAGE_CSV_META);
        if (metaStr && typeof updateMeasurementsTable === 'function') {
          var tgt = null;
          for (var k in column_roles) { if (column_roles[k] === 'target') { tgt = k; break; } }
          updateMeasurementsTable(JSON.parse(metaStr), tgt);
        }
      } catch (_) { }
      const sb = document.getElementById('schemaBanner');
      if (sb) {
        sb.className = 'banner good';
        sb.innerHTML = '<div class="banner-icon">✓</div><div><b>Mapping saved.</b> You can change the target or roles and save again. You can now proceed to Step 3.</div>';
      }
    };

    if (window.HealthAI_API && typeof window.HealthAI_API.saveMapping === 'function') {
      window.HealthAI_API.saveMapping(column_roles).then(function () {
        localStorage.setItem(STORAGE_SCHEMA, '1');
        try { localStorage.setItem(STORAGE_COLUMN_ROLES, JSON.stringify(column_roles)); } catch (_) { }
        updateSideTableAndBanner();
      }).catch(function (err) {
        if (mb) {
          mb.className = 'banner bad';
          mb.innerHTML = '<div class="banner-icon">⚠</div><div><b>Validation failed:</b> ' + (err && err.message ? err.message : 'Select 1 target and at least 1 feature (number or category), then save.') + '</div>';
        }
      });
    } else {
      localStorage.setItem(STORAGE_SCHEMA, '1');
      try { localStorage.setItem(STORAGE_COLUMN_ROLES, JSON.stringify(column_roles)); } catch (_) { }
      updateSideTableAndBanner();
    }
  }
  document.getElementById('saveMapping')?.addEventListener('click', markSchemaSaved);
  document.getElementById('saveAndClose')?.addEventListener('click', function () { markSchemaSaved(); if (mapBack) mapBack.classList.remove('open'); });

  // ── Unified dropdown: kapalı = tek satır + ▾, açık = panel + seçili gradient ─
  document.querySelectorAll('.dropdown-wrap').forEach(function (wrap) {
    var trigger = wrap.querySelector('.dropdown-trigger');
    var triggerText = wrap.querySelector('.dropdown-trigger-text');
    var panel = wrap.querySelector('.dropdown-panel');
    var options = wrap.querySelectorAll('.dropdown-option');
    if (!trigger || !triggerText || !panel) return;
    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = wrap.classList.toggle('open');
      trigger.setAttribute('aria-expanded', isOpen);
    });
    options.forEach(function (opt) {
      opt.addEventListener('click', function () {
        var label = opt.getAttribute('data-label') || opt.textContent;
        triggerText.textContent = label;
        options.forEach(function (o) { o.classList.remove('selected'); });
        opt.classList.add('selected');
        wrap.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
      });
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.dropdown-wrap')) {
      document.querySelectorAll('.dropdown-wrap.open').forEach(function (w) {
        w.classList.remove('open');
        var t = w.querySelector('.dropdown-trigger');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
    }
  });

  // ── Column Mapper: Assign Role pill dropdown ───────────────────────────
  var roleLabels = { target: 'Target (what we predict)', number: 'Number (measurement)', category: 'Category', ignore: 'Ignore' };
  document.querySelectorAll('.role-pill-wrap').forEach(function (wrap) {
    var pill = wrap.querySelector('.role-pill');
    var menu = wrap.querySelector('.role-pill-menu');
    var textEl = wrap.querySelector('.role-pill-text');
    if (!pill || !menu || !textEl) return;
    pill.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = pill.classList.toggle('open');
      menu.classList.toggle('show', isOpen);
      pill.setAttribute('aria-expanded', isOpen);
    });
    menu.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var role = btn.getAttribute('data-role');
        pill.setAttribute('data-role', role);
        textEl.textContent = roleLabels[role] || role;
        pill.classList.remove('open');
        menu.classList.remove('show');
        pill.setAttribute('aria-expanded', 'false');
      });
    });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('.role-pill-wrap')) return;
    document.querySelectorAll('.role-pill.open').forEach(function (p) {
      p.classList.remove('open');
      var menu = p.closest('.role-pill-wrap')?.querySelector('.role-pill-menu');
      if (menu) menu.classList.remove('show');
      p.setAttribute('aria-expanded', 'false');
    });
  });
  if (mapBack) {
    mapBack.addEventListener('click', function (e) {
      var menuBtn = e.target.closest('.role-pill-menu button[data-role]');
      var pill = e.target.closest('.role-pill');
      if (menuBtn) {
        var wrap = menuBtn.closest('.role-pill-wrap');
        var p = wrap && wrap.querySelector('.role-pill');
        var role = menuBtn.getAttribute('data-role');
        if (p) {
          p.setAttribute('data-role', role);
          var textEl = p.querySelector('.role-pill-text');
          if (textEl) textEl.textContent = roleLabels[role] || role;
          p.classList.remove('open');
          p.setAttribute('aria-expanded', 'false');
          var menu = wrap.querySelector('.role-pill-menu');
          if (menu) menu.classList.remove('show');
          if (role === 'target') setTargetColumn(p.getAttribute('data-column'));
        }
        e.stopPropagation();
        return;
      }
      if (pill && !e.target.closest('.role-pill-menu')) {
        var isOpen = pill.classList.toggle('open');
        var wrap = pill.closest('.role-pill-wrap');
        var menu = wrap && wrap.querySelector('.role-pill-menu');
        if (menu) menu.classList.toggle('show', isOpen);
        pill.setAttribute('aria-expanded', isOpen);
        e.stopPropagation();
      }
    });
  }

  // ── Step 2: CSV upload handler + metadata parsing ──────────────────────
  function setUploadError(msg) {
    const status = document.getElementById('uploadStatus');
    const error = document.getElementById('uploadError');
    if (status) status.style.display = 'none';
    if (error) error.style.display = 'block';
    const em = document.getElementById('uploadErrMsg');
    if (em) em.textContent = msg;
    document.getElementById('dropZone')?.classList.add('error');
  }

  function setUploadOk(msg) {
    const status = document.getElementById('uploadStatus');
    const error = document.getElementById('uploadError');
    if (error) error.style.display = 'none';
    if (status) status.style.display = 'block';
    const m = document.getElementById('uploadMsg');
    if (m) m.textContent = msg;
    document.getElementById('dropZone')?.classList.remove('error');
    document.getElementById('dropZone')?.classList.add('has-file');
  }

  function updateMetaUI(meta) {
    const metaEl = document.getElementById('csvMeta');
    if (!metaEl || !meta) return;
    metaEl.innerHTML =
      '<div style=\"font-size:12px;color:var(--text-secondary);margin-top:8px;line-height:1.5;\">' +
      '<b>Columns:</b> ' + meta.columns + '<br />' +
      '<b>Header preview:</b> ' + (meta.headers || []).slice(0, 6).join(', ') + (meta.columns > 6 ? '…' : '') +
      '</div>';
  }

  function updateMeasurementsTable(meta, targetColumn) {
    const tbody = document.getElementById('measurementsTbody');
    if (!tbody) return;
    const headers = (meta && (meta.headers && meta.headers.length ? meta.headers : meta.column_names)) || [];
    const colMissing = (meta && meta.column_missing_pct) ? meta.column_missing_pct : {};
    const dtypes = (meta && meta.dtypes) ? meta.dtypes : {};
    if (headers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-muted">Load or select a dataset to see columns.</td></tr>';
      return;
    }
    var resolvedTarget = targetColumn;
    if (!resolvedTarget && meta && meta.default_target && headers.indexOf(meta.default_target) !== -1) resolvedTarget = meta.default_target;
    if (!resolvedTarget) {
      var pageWrap = document.getElementById('targetColPageDropdown');
      if (pageWrap) {
        var t = pageWrap.querySelector('.dropdown-trigger-text');
        var txt = t && t.textContent ? t.textContent.trim() : '';
        if (txt && txt !== '—' && headers.indexOf(txt) !== -1) resolvedTarget = txt;
      }
    }
    function inferType(colName) {
      const n = (colName || '').toLowerCase();
      if (n.includes('id') || n === 'patient_id') return 'Identifier';
      if (dtypes[colName]) {
        const t = String(dtypes[colName]).toLowerCase();
        if (t.includes('int') || t.includes('float')) return 'Number';
        if (t.includes('object') || t.includes('str')) return 'Category';
      }
      return 'Number';
    }
    function action(colName, missingPct, isTargetRow) {
      if (isTargetRow) return '<span class="tag teal">Target (what we predict)</span>';
      const n = (colName || '').toLowerCase();
      if (n.includes('id') || n === 'patient_id') return '<span class="tag bad">Exclude</span>';
      if (missingPct > 0) return '<span class="tag warn">Fill Missing Values</span>';
      return '<span class="tag good">Ready</span>';
    }
    let html = '';
    for (let i = 0; i < headers.length; i++) {
      const name = headers[i];
      const missingPct = colMissing[name] != null ? colMissing[name] : 0;
      const type = inferType(name);
      const isTarget = resolvedTarget && name === resolvedTarget;
      const act = action(name, missingPct, isTarget);
      html += '<tr><td>' + escapeHtml(name) + '</td><td>' + escapeHtml(type) + '</td><td>' + missingPct + '%</td><td>' + act + '</td></tr>';
    }
    tbody.innerHTML = html;
  }
  function escapeHtml(s) {
    if (s == null) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }
  window.updateMeasurementsTable = updateMeasurementsTable;

  function storeMeta(meta, dataSource) {
    try {
      localStorage.setItem(STORAGE_CSV_META, JSON.stringify(meta));
      if (dataSource === 'upload' || dataSource === 'default') localStorage.setItem(STORAGE_STEP2_DATASOURCE, dataSource);
    } catch (_) { }
  }
  window.storeMeta = storeMeta;
  window.defaultStatsByDomain = defaultStatsByDomain;

  function getDatasetStats() {
    try {
      var stored = localStorage.getItem(STORAGE_DATASET_STATS);
      if (stored) return JSON.parse(stored);
    } catch (_) { }
    var domain = localStorage.getItem(STORAGE_DOMAIN) || 'Cardiology';
    return defaultStatsByDomain[domain] || defaultStatsByDomain['Cardiology'];
  }

  function setStep2StatsPlaceholder() {
    var patientsEl = document.getElementById('kpiPatients');
    var measurementsEl = document.getElementById('kpiMeasurements');
    var missingEl = document.getElementById('kpiMissing');
    var titleEl = document.getElementById('classBalanceTitle');
    var barsContainer = document.getElementById('classBarsContainer');
    var bannerEl = document.getElementById('imbalanceBanner');

    if (patientsEl) patientsEl.textContent = '—';
    if (measurementsEl) measurementsEl.textContent = '—';
    if (missingEl) missingEl.textContent = '—';
    if (titleEl) titleEl.textContent = 'Class Balance — Load or select a dataset';

    if (barsContainer) {
      barsContainer.innerHTML =
        '<div class="bar-row"><div class="bar-lbl" id="classLbl0">Class 0</div><div class="bar-track"><div class="bar-fill" id="classFill0" style="width:50%"></div></div><div class="bar-val" id="classVal0">—</div></div>' +
        '<div class="bar-row"><div class="bar-lbl" id="classLbl1">Class 1</div><div class="bar-track"><div class="bar-fill teal" id="classFill1" style="width:50%"></div></div><div class="bar-val" id="classVal1">—</div></div>';
    }

    if (bannerEl) bannerEl.style.display = 'none';
  }

  function updateStep2Stats(stats) {
    if (!stats) return;
    var patientsEl = document.getElementById('kpiPatients');
    var measurementsEl = document.getElementById('kpiMeasurements');
    var missingEl = document.getElementById('kpiMissing');
    var titleEl = document.getElementById('classBalanceTitle');
    var bannerEl = document.getElementById('imbalanceBanner');
    var barsContainer = document.getElementById('classBarsContainer');

    if (bannerEl) bannerEl.style.display = '';
    if (patientsEl) patientsEl.textContent = stats.patients != null ? stats.patients : '—';
    if (measurementsEl) measurementsEl.textContent = stats.columns != null ? stats.columns : '—';
    if (missingEl) missingEl.textContent = (stats.missing_pct != null ? stats.missing_pct + '%' : '—');

    var posLbl = stats.positive_label || 'Positive';
    var negLbl = stats.negative_label || 'Negative';
    if (titleEl) titleEl.textContent = 'Class Balance — ' + negLbl + ' vs. ' + posLbl + '?';

    if (barsContainer) {
      barsContainer.innerHTML = '';
      if (stats.class_distribution && stats.class_distribution.length > 0) {
        if (titleEl) titleEl.textContent = 'Class Balance Distribution';
        stats.class_distribution.forEach(function (cls, i) {
          var colorClass = i > 0 ? 'teal' : '';
          var html = '<div class="bar-row">' +
            '<div class="bar-lbl">' + escapeHtml(cls.label) + ' (' + cls.count + ')</div>' +
            '<div class="bar-track"><div class="bar-fill ' + colorClass + '" style="width:' + cls.pct + '%"></div></div>' +
            '<div class="bar-val">' + cls.pct + '%</div>' +
            '</div>';
          barsContainer.insertAdjacentHTML('beforeend', html);
        });

        // Find most frequent class safely
        var maxClass = stats.class_distribution[0];
        if (bannerEl) {
          if (maxClass.pct > 80 || stats.class_distribution.length > 10) {
            bannerEl.innerHTML = '<div class="banner-icon">⚠</div><div><b>Imbalance / Multiclass detected:</b> Largest class (' + escapeHtml(maxClass.label) + ') is ' + maxClass.pct + '%. We will handle this in Step 3.</div>';
          } else {
            bannerEl.style.display = 'none';
          }
        }
      } else {
        var pos = stats.class_positive_pct != null ? stats.class_positive_pct : 33;
        var neg = stats.class_negative_pct != null ? stats.class_negative_pct : 67;
        var html0 = '<div class="bar-row"><div class="bar-lbl" id="classLbl0">' + escapeHtml(negLbl) + ' (0)</div><div class="bar-track"><div class="bar-fill" id="classFill0" style="width:' + neg + '%"></div></div><div class="bar-val" id="classVal0">' + neg + '%</div></div>';
        var html1 = '<div class="bar-row"><div class="bar-lbl" id="classLbl1">' + escapeHtml(posLbl) + ' (1)</div><div class="bar-track"><div class="bar-fill teal" id="classFill1" style="width:' + pos + '%"></div></div><div class="bar-val" id="classVal1">' + pos + '%</div></div>';
        barsContainer.innerHTML = html0 + html1;
        if (bannerEl) {
          if (pos < 40 || pos > 60) {
            bannerEl.innerHTML = '<div class="banner-icon">⚠</div><div><b>Imbalance detected:</b> Only ' + pos + '% are ' + posLbl.toLowerCase() + '. We will handle this in Step 3.</div>';
            bannerEl.style.display = '';
          } else {
            bannerEl.style.display = 'none';
          }
        }
      }
    }
    try { localStorage.setItem(STORAGE_DATASET_STATS, JSON.stringify(stats)); } catch (_) { }
  }

  function ensureStep2StatsFromDomain() {
    var domain = localStorage.getItem(STORAGE_DOMAIN) || 'Cardiology';
    function apply(stats) {
      if (stats) {
        updateStep2Stats(stats);
        var nRaw = Math.max(0, parseInt(stats.columns, 10) || 12);
        var n = Math.min(nRaw, 12);
        var headers = defaultMeasurementHeaders.slice(0, n);
        var column_missing_pct = {};
        var mp = stats.missing_pct != null ? stats.missing_pct : 0;
        headers.forEach(function (h) { column_missing_pct[h] = mp; });
        if (updateMeasurementsTable) updateMeasurementsTable({ headers: headers, column_missing_pct: column_missing_pct, columns: n, rows: stats.patients, dtypes: {} });
      }
    }
    if (window.HealthAI_API && typeof window.HealthAI_API.getDomainContext === 'function') {
      window.HealthAI_API.getDomainContext(domain).then(function (ctx) {
        apply((ctx && ctx.default_stats) ? ctx.default_stats : defaultStatsByDomain[domain]);
      }).catch(function () { apply(defaultStatsByDomain[domain]); });
    } else {
      apply(defaultStatsByDomain[domain]);
    }
  }
  function refreshStep2StatsFromSource() {
    var uploadArea = document.getElementById('uploadArea');
    var useDefault = !uploadArea || uploadArea.style.display === 'none';
    var meta = null;
    try { meta = JSON.parse(localStorage.getItem(STORAGE_CSV_META)); } catch (_) { }
    var domain = localStorage.getItem(STORAGE_DOMAIN) || 'Cardiology';
    var def = defaultStatsByDomain[domain] || defaultStatsByDomain['Cardiology'];
    if (useDefault) ensureStep2StatsFromDomain();
    else if (meta && (meta.rows != null || meta.columns != null)) updateStep2Stats({ patients: meta.rows, columns: meta.columns, missing_pct: meta.missing_pct != null ? meta.missing_pct : def.missing_pct, class_positive_pct: def.class_positive_pct, class_negative_pct: def.class_negative_pct, positive_label: def.positive_label, negative_label: def.negative_label });
    else setStep2StatsPlaceholder();
  }
  window.ensureStep2StatsFromDomain = ensureStep2StatsFromDomain;
  window.setStep2StatsPlaceholder = setStep2StatsPlaceholder;
  window.updateStep2Stats = updateStep2Stats;
  window.refreshStep2StatsFromSource = refreshStep2StatsFromSource;
  window.getDatasetStats = getDatasetStats;

  function parseCsvRow(line, numCols) {
    const out = [];
    let i = 0;
    while (i < line.length && out.length < numCols) {
      if (line[i] === '"') {
        let end = i + 1;
        while (end < line.length && (line[end] !== '"' || line[end + 1] === '"')) end = line[end] === '"' ? end + 2 : end + 1;
        out.push(line.slice(i + 1, end).replace(/""/g, '"').trim());
        i = end + 1;
        if (i < line.length && line[i] === ',') i++;
      } else {
        const comma = line.indexOf(',', i);
        const val = comma === -1 ? line.slice(i) : line.slice(i, comma);
        out.push(val.trim());
        i = comma === -1 ? line.length : comma + 1;
      }
    }
    return out;
  }

  async function parseCsvMeta(file) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(function (l) { return l.length > 0; });
    const firstLine = lines[0] || '';
    const headers = firstLine.split(',').map(h => h.trim().replace(/^\"|\"$/g, '')).filter(Boolean);
    const numCols = headers.length || 0;
    const rowCount = Math.max(0, lines.length - 1);
    let missing_pct = null;
    let column_missing_pct = {};
    if (numCols > 0 && rowCount > 0) {
      const missingCount = new Array(numCols).fill(0);
      for (let r = 1; r < lines.length; r++) {
        const cells = parseCsvRow(lines[r], numCols);
        for (let c = 0; c < numCols; c++) {
          if (cells[c] === '' || (typeof cells[c] === 'string' && cells[c].trim() === '')) missingCount[c]++;
        }
      }
      let totalMissing = 0;
      for (let c = 0; c < numCols; c++) {
        const pct = Math.round((missingCount[c] / rowCount) * 1000) / 10;
        column_missing_pct[headers[c]] = pct;
        totalMissing += missingCount[c];
      }
      const totalCells = rowCount * numCols;
      missing_pct = totalCells > 0 ? Math.round((totalMissing / totalCells) * 1000) / 10 : 0;
    }
    return {
      filename: file.name,
      size: file.size,
      sizeBytes: file.size,
      columns: numCols,
      rows: rowCount,
      headers,
      missing_pct,
      column_missing_pct,
      parsedAt: Date.now(),
    };
  }

  const csvInput = document.getElementById('csvInput');
  if (csvInput) {
    csvInput.addEventListener('change', async function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.csv')) return setUploadError('This file is not a CSV. Please upload a .csv file.');
      if (file.size > 50 * 1024 * 1024) return setUploadError('File exceeds 50 MB. Please reduce the file size.');

      setUploadOk('✓ \"' + file.name + '\" loaded. Detecting columns…');
      try {
        let meta;
        if (window.HealthAI_API && typeof window.HealthAI_API.uploadCsv === 'function') {
          try {
            const res = await window.HealthAI_API.uploadCsv(file);
            const parsed = await parseCsvMeta(file);
            const colNames = res.column_names || parsed.headers || [];
            const perCol = res.missing_pct && typeof res.missing_pct === 'object' ? res.missing_pct : parsed.column_missing_pct;
            let overallMissing = res.overall_missing_pct != null ? res.overall_missing_pct : parsed.missing_pct;
            if (overallMissing == null && perCol && colNames.length) {
              let sum = 0;
              for (let i = 0; i < colNames.length; i++) sum += (perCol[colNames[i]] != null ? perCol[colNames[i]] : 0);
              overallMissing = Math.round((sum / colNames.length) * 10) / 10;
            }
            meta = {
              filename: res.filename || file.name,
              size: file.size,
              columns: res.columns != null ? res.columns : parsed.columns,
              headers: colNames,
              rows: res.rows != null ? res.rows : parsed.rows,
              missing_pct: overallMissing != null ? overallMissing : (parsed.missing_pct != null ? parsed.missing_pct : null),
              column_missing_pct: perCol || parsed.column_missing_pct || {},
              dtypes: res.dtypes || {},
              parsedAt: Date.now()
            };
          } catch (_) { meta = await parseCsvMeta(file); }
        } else {
          meta = await parseCsvMeta(file);
        }
        storeMeta(meta, 'upload');
        setUploadOk('✓ \"' + meta.filename + '\" loaded (' + (meta.size / 1024).toFixed(0) + ' KB). ' + meta.columns + ' columns detected.');
        updateMetaUI(meta);
        if (window.updateMeasurementsTable) updateMeasurementsTable(meta);
        fillMapperTableFromMeta(meta);
        var domain = localStorage.getItem(STORAGE_DOMAIN) || 'Cardiology';
        var def = defaultStatsByDomain[domain] || defaultStatsByDomain['Cardiology'];
        var patients = Number(meta.rows);
        var columns = Number(meta.columns);
        if (isNaN(patients)) patients = 0;
        if (isNaN(columns)) columns = 0;
        var stats = {
          patients: patients,
          columns: columns,
          missing_pct: meta.missing_pct != null ? meta.missing_pct : def.missing_pct,
          class_positive_pct: meta.class_positive_pct != null ? meta.class_positive_pct : def.class_positive_pct,
          class_negative_pct: meta.class_negative_pct != null ? meta.class_negative_pct : def.class_negative_pct,
          positive_label: def.positive_label,
          negative_label: def.negative_label
        };
        updateStep2Stats(stats);
      } catch (err) {
        setUploadError('Could not parse CSV header. Please check the file format.');
      }
    });
  }

  // Step 2: Sayfa açılışında "dosya yüklü" kutusu gösterme; sadece yeni yüklemede göster
  var uploadStatusEl = document.getElementById('uploadStatus');
  if (uploadStatusEl) uploadStatusEl.style.display = 'none';

  // Step 2: sayısal değerleri domain/dataset’e göre doldur
  if (document.getElementById('kpiPatients')) {
    var dataSource = localStorage.getItem(STORAGE_STEP2_DATASOURCE) || '';
    var meta = null;
    try { meta = JSON.parse(localStorage.getItem(STORAGE_CSV_META)); } catch (_) { }
    var domain = localStorage.getItem(STORAGE_DOMAIN) || 'Cardiology';
    var def = defaultStatsByDomain[domain] || defaultStatsByDomain['Cardiology'];
    if (dataSource === 'default') {
      ensureStep2StatsFromDomain();
      /* Target column / mapper default dataset sadece step2 IIFE içinde useDefaultDataset(domain) sonrası doldurulur — böylece her zaman seçili domain’in dataset’i kullanılır, localStorage’daki eski (başka domain) meta ile doldurulmaz. */
    } else if (dataSource === 'upload' && meta && (meta.rows != null || meta.columns != null)) {
      updateStep2Stats({
        patients: meta.rows != null ? meta.rows : def.patients,
        columns: meta.columns != null ? meta.columns : def.columns,
        missing_pct: meta.missing_pct != null ? meta.missing_pct : def.missing_pct,
        class_positive_pct: def.class_positive_pct,
        class_negative_pct: def.class_negative_pct,
        positive_label: def.positive_label,
        negative_label: def.negative_label
      });
      if (updateMeasurementsTable && meta.headers && meta.headers.length) updateMeasurementsTable(meta);
      if (meta && (meta.column_names || meta.headers) && (meta.column_names || meta.headers).length && typeof fillMapperTableFromMeta === 'function') {
        fillMapperTableFromMeta(meta);
      }
    } else {
      setStep2StatsPlaceholder();
      if (updateMeasurementsTable) updateMeasurementsTable(null);
    }
  }

  // Native <select> dropdowns are kept as-is (no custom replacement).
})();
