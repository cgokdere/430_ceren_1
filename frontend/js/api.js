/**
 * HEALTH-AI API client — Sprint 2
 * TASK-1 Domain context from backend (optional), TASK-4/5 Upload, TASK-15 Prepare stats
 */
(function (global) {
  'use strict';

  var API_BASE = global.HEALTH_AI_API_BASE || 'http://localhost:8000';

  function getDomainContext(domainId) {
    return fetch(API_BASE + '/api/domains/' + encodeURIComponent(domainId))
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function uploadCsv(file) {
    var form = new FormData();
    form.append('file', file);
    return fetch(API_BASE + '/api/upload/csv', { method: 'POST', body: form })
      .then(function (r) {
        if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || 'Upload failed'); });
        return r.json();
      });
  }

  function prepareStats(params) {
    return fetch(API_BASE + '/api/prepare/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {}),
    })
      .then(function (r) {
        if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || 'Prepare failed'); });
        return r.json();
      });
  }

  function saveMapping(column_roles) {
    return fetch(API_BASE + '/api/upload/save-mapping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ column_roles: column_roles || {} }),
    })
      .then(function (r) {
        if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || 'Save mapping failed'); });
        return r.json();
      });
  }

  function getSchemaOk() {
    return fetch(API_BASE + '/api/session/schema-ok')
      .then(function (r) { return r.ok ? r.json() : { schemaOK: false }; })
      .catch(function () { return { schemaOK: false }; });
  }

  function getDatasetInfo() {
    return fetch(API_BASE + '/api/session/dataset-info')
      .then(function (r) { return r.ok ? r.json() : { hasDataset: false, schemaOK: false }; })
      .catch(function () { return { hasDataset: false, schemaOK: false }; });
  }

  /** Pipeline: activate default dataset for the given domain. Same default is used for all 20 domains. Returns meta. */
  function useDefaultDataset(domainId) {
    return fetch(API_BASE + '/api/session/use-default-dataset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain: domainId || 'Cardiology' }),
    })
      .then(function (r) {
        if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || 'Default dataset failed'); });
        return r.json();
      });
  }

  /** Seçilen target sütununa göre class dağılımı (kenar paneli sayıları). */
  function getTargetColumnStats(targetColumn) {
    return fetch(API_BASE + '/api/session/target-column-stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target_column: targetColumn || '' }),
    })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; });
  }

  function trainModel(model, params) {
    return fetch(API_BASE + '/api/model/train', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model, params: params || {} }),
    })
      .then(function (r) {
        if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || 'Training failed'); });
        return r.json();
      });
  }

  global.HealthAI_API = {
    API_BASE: API_BASE,
    getDomainContext: getDomainContext,
    uploadCsv: uploadCsv,
    useDefaultDataset: useDefaultDataset,
    getTargetColumnStats: getTargetColumnStats,
    prepareStats: prepareStats,
    saveMapping: saveMapping,
    getSchemaOk: getSchemaOk,
    getDatasetInfo: getDatasetInfo,
    trainModel: trainModel,
  };
})(typeof window !== 'undefined' ? window : this);
