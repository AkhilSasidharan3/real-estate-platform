try { require('dotenv').config(); } catch (_) {}

module.exports = {
  networks: {
    development: {
      host: '127.0.0.1',
      port: 7545,
      network_id: '*'
    },
    sepolia: {
      provider: () => {
        const HDWalletProvider = require('@truffle/hdwallet-provider');
        const url = process.env.SEPOLIA_RPC_URL;
        if (!url) throw new Error('Missing SEPOLIA_RPC_URL in smart-contracts/.env');

        const mnemonic = (process.env.MNEMONIC || '').trim();
        let pk = (process.env.PRIVATE_KEY || '').trim();
        if (pk && !pk.startsWith('0x')) pk = '0x' + pk;

        if (pk) {
          return new HDWalletProvider({ privateKeys: [pk], providerOrUrl: url });
        }
        if (mnemonic) {
          return new HDWalletProvider({ mnemonic: { phrase: mnemonic }, providerOrUrl: url });
        }
        throw new Error('Provide MNEMONIC or PRIVATE_KEY in smart-contracts/.env');
      },
      network_id: 11155111,
      confirmations: 2,
      timeoutBlocks: 200,
      skipDryRun: true
    }
  },
  compilers: {
    solc: {
      version: '0.8.21',
      settings: {
        evmVersion: 'paris',
        optimizer: { enabled: true, runs: 200 }
      }
    }
  }
};
