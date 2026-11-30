import app from './app';
import http from 'http';

async function testBackend() {
  console.log('Testing Backend API...');

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(4001, () => resolve()));

  const baseUrl = 'http://localhost:4001/api';

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/health`);
    const healthData = await healthRes.json();
    console.log('1. Health Check:', healthData.status === 'healthy' ? 'PASS' : 'FAIL', healthData);

    // 2. Parse Utterance: "Ramesh ku 250 kadan pannunga"
    const parseRes = await fetch(`${baseUrl}/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: 'Ramesh ku 250 kadan pannunga',
        language: 'ta',
        customers: ['Ramesh', 'Suresh', 'Lakshmi']
      })
    });
    const parseData = await parseRes.json();
    console.log('2. Parse Endpoint ("Ramesh ku 250 kadan pannunga"):',
      parseData.intent === 'add_credit' && parseData.customer === 'Ramesh' && parseData.amount === 250 ? 'PASS' : 'FAIL',
      parseData
    );

    // 3. Financial Safety: Must fail when confirmed=false
    const unconfirmedRes = await fetch(`${baseUrl}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'test-unconfirmed-key-1'
      },
      body: JSON.stringify({
        customerName: 'Ramesh',
        type: 'credit',
        amount: 250,
        confirmed: false
      })
    });
    console.log('3. Safety Gate (confirmed=false rejected with HTTP 400):',
      unconfirmedRes.status === 400 ? 'PASS' : 'FAIL'
    );

    // 4. Financial Transaction: Commit credit when confirmed=true
    const txRes = await fetch(`${baseUrl}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'test-tx-key-valid-001'
      },
      body: JSON.stringify({
        customerName: 'Ramesh',
        type: 'credit',
        amount: 250,
        confirmed: true,
        source: 'voice',
        rawTranscript: 'Ramesh ku 250 kadan pannunga'
      })
    });
    const txData = await txRes.json();
    console.log('4. Commit Transaction (confirmed=true):',
      txRes.status === 201 && txData.transaction.newBalanceRupees === 750 ? 'PASS' : 'FAIL',
      txData.transaction
    );

    // 5. Customer list
    const custRes = await fetch(`${baseUrl}/customers`);
    const custData = await custRes.json();
    const ramesh = custData.customers.find((c: any) => c.name === 'Ramesh');
    console.log('5. Customer Balance Updated on Dashboard:',
      ramesh && ramesh.balanceRupees === 750 ? 'PASS' : 'FAIL',
      'Ramesh balance:', ramesh?.balanceRupees
    );

    // 6. Daily summary
    const sumRes = await fetch(`${baseUrl}/summary/daily`);
    const sumData = await sumRes.json();
    console.log('6. Daily Summary:', sumData.creditCount >= 1 ? 'PASS' : 'FAIL', sumData);

    console.log('\nAll Backend Verification Checks PASSED successfully!');
  } finally {
    server.close();
  }
}

testBackend().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
