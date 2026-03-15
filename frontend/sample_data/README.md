# Sample dataset for HEALTH-AI ML Tool

Use this file to **observe how numbers change** on Step 2 and Step 3 when you upload your own data.

## File

- **heart_failure_sample.csv** — 50 patients, 8 columns (patient_id, age, ejection_fraction, serum_creatinine, readmitted_30d, sex, smoking, diabetes). One missing value (serum_creatinine for one patient) so you can see "Missing Data" and column behaviour.

## How to use

1. Open the app and go to **Step 2 — Data Exploration**.
2. Click **Upload Your CSV**.
3. Choose `heart_failure_sample.csv` from this folder (or drag and drop).
4. Check **Dataset Summary**: you should see **50** Patients, **8** Measurements, and a small **Missing Data** %.
5. Open **Column Mapper**, set roles (e.g. Target = readmitted_30d, Ignore = patient_id), validate and save.
6. Go to **Step 3**: the split hint will use **50** as total (e.g. 80% → 40 train / 10 test).

You can edit the CSV (add/remove rows or columns) to see how the numbers update.
