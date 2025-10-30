# ScrollMint - Gasless NFT Minting Platform

A complete full-stack platform for gasless NFT minting on Scroll zkEVM using meta-transactions and relayers.

## 🚀 Features

- **Gasless NFT Minting**: Users can mint NFTs without paying gas fees
- **EIP-712 Signed Messages**: Secure typed data signing for meta-transactions
- **Scroll zkEVM Integration**: Built specifically for Scroll's Layer 2 solution
- **IPFS Storage**: Decentralized metadata storage using Pinata
- **WalletConnect Support**: Easy wallet integration
- **Real-time Status**: Live transaction tracking

## 🏗️ Architecture

User → Frontend → Signs EIP-712 → Backend Relayer → Scroll Contract → NFT Minted


## 📋 Prerequisites

- Node.js 16+
- MetaMask or compatible wallet
- Scroll zkEVM testnet configured in wallet
- Pinata account for IPFS storage

## 🛠️ Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd scrollmint
npm install
cd backend && npm install
cd ../frontend && npm install

```

2. Environment Configuration

create a .env and configure:

# Scroll RPC URLs
SCROLL_RPC_URL=https://sepolia-rpc.scroll.io
SCROLL_MAINNET_RPC_URL=https://rpc.scroll.io

# Wallet Private Keys (keep secure!)
DEPLOYER_PRIVATE_KEY=your_deployer_private_key
RELAYER_PRIVATE_KEY=your_relayer_private_key
RELAYER_ADDRESS=your_relayer_address

# Pinata IPFS Configuration
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_API_KEY=your_pinata_secret

# Contract Address (auto-populated after deployment)
CONTRACT_ADDRESS=

# Scrollscan API Key (optional)
SCROLLSCAN_API_KEY=your_scrollscan_api_key

3. Deploy Smart Contract

# Compile contract
npm run compile

# Deploy to Scroll Testnet
npm run deploy

4. Start Backend Relayer
npm run backend

5. Start Frontend
npm run frontend


# 🎮 Demo Instructions
Connect Wallet: Open the frontend and connect your wallet

Configure Network: Ensure you're on Scroll Sepolia Testnet

Get Test ETH: Use Scroll faucet to get test ETH for the relayer

Create NFT: Fill in NFT details and click "Mint Gasless NFT"

Sign Message: Approve the EIP-712 signature in your wallet

Wait for Confirmation: Watch the transaction status update

View NFT: Check your NFT on OpenSea or similar marketplace

# 🔧 Technical Details
Smart Contract Features
ERC721 compliant with gasless minting

EIP-712 domain separation for Scroll

Signature replay protection

Trusted forwarder pattern

Relayer Service
Express.js server with rate limiting

IPFS pinning integration

Meta-transaction processing

Transaction status tracking

Frontend Features
React with styled-components

Web3Modal for wallet connection

Real-time transaction updates

Responsive design

# 🛡️ Security Considerations
Signature expiration (1 hour default)

Nonce-based replay protection

Relayer whitelisting

Rate limiting on API endpoints

Input validation and sanitization

# 🧪 Testing
# Run contract tests
npm run test

# Test on local network
```bash
npx hardhat node
npm run deploy:local
```

🌐 Deployment
Scroll Testnet
```bash
npm run deploy
```
Scroll Mainnet

```bash

 npm run deploy:mainnet
```
