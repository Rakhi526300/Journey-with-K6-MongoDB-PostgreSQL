const express = require('express');
const { Client } = require('pg');

const app = express();
const PORT = 3000;

// ==================
// API to run the query
// ==================
app.get('/run-query', async (req, res) => {
  const client = new Client({
    host: '10.150.150.219',
    port: 4550,
    user: 'bits',
    password: 'biTS@#123',
    database: 'sbicloud_bd',
  });

  try {
    await client.connect();
    const result = await client.query(`
      SELECT 'new' status,
        SUM(CASE WHEN lops.loan_status_id = 1 THEN lops.collection_amount ELSE 0 END) current_loan_collection_amt,
        SUM(CASE WHEN lops.loan_status_id = 3 THEN lops.collection_amount ELSE 0 END) late1_loan_collection_amt,
        SUM(CASE WHEN lops.loan_status_id = 4 THEN lops.collection_amount ELSE 0 END) late2_loan_collection_amt,
        SUM(CASE WHEN lops.loan_status_id = ANY('{5, 6}'::BIGINT[]) THEN lops.collection_amount ELSE 0 END) nibl_loan_collection_amt
      FROM loan_ofc_proj_summary lops
      WHERE office_info_id = ANY ('{3, 6, 391}' :: BIGINT[])
        AND project_info_id = ANY ('{1}' :: BIGINT[])
        AND loan_status_id = ANY('{1, 3, 4, 5, 6}' :: BIGINT[])
        AND transaction_date >= '2024-01-01'
        AND transaction_date <= '2025-01-31';
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Query Error:', err);
    res.status(500).send('Internal Server Error');
  } finally {
    await client.end();
  }
});

// ==================
// Start Express Server (WITHOUT auto load test)
// ==================
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log('API endpoint: http://localhost:3000/run-query');
  console.log('Server will keep running until you stop it with Ctrl+C');
  console.log('Ready for K6 load testing!');
});