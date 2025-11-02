#!/usr/bin/env node
import http from 'http';

const HARDHAT_PORT = 8545;
const HARDHAT_HOST = '127.0.0.1';

function checkHardhatNode() {
  return new Promise((resolve) => {
    const req = http.request(
      {
        host: HARDHAT_HOST,
        port: HARDHAT_PORT,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      },
      (res) => {
        resolve(res.statusCode === 200);
      }
    );

    req.on('error', () => {
      resolve(false);
    });

    req.write(JSON.stringify({
      jsonrpc: '2.0',
      method: 'net_version',
      params: [],
      id: 1,
    }));

    req.end();
  });
}

checkHardhatNode().then((isRunning) => {
  if (!isRunning) {
    console.error(`❌ Hardhat node is not running on ${HARDHAT_HOST}:${HARDHAT_PORT}`);
    console.error(`   Please start it first with: cd fhevm-hardhat-template && npx hardhat node`);
    process.exit(1);
  }
  console.log(`✅ Hardhat node is running`);
});

