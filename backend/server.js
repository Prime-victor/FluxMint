const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const RelayerService = require('./relayer');
const RelayerUtils = require('./utils');

const app = express();
const relayerService = new RelayerService();
const relayerUtils = new RelayerUtils();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    network: process.env.SCROLL_RPC_URL,
    relayer: relayerUtils.relayerWallet.address 
  });
});

// Get relayer info
app.get('/info', (req, res) => {
  res.json({
    relayerAddress: relayerUtils.relayerWallet.address,
    contractAddress: relayerUtils.contractAddress,
    network: 'Scroll zkEVM'
  });
});

// Submit mint request
app.post('/mint', async (req, res) => {
  try {
    const { to, tokenURI, nonce, deadline, signature } = req.body;
    
    const result = await relayerService.processMintRequest({
      to,
      tokenURI,
      nonce,
      deadline,
      signature
    });
    
    res.json({
      success: true,
      transactionHash: result.transactionHash,
      status: 'submitted'
    });
  } catch (error) {
    console.error('Mint request error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Pin JSON metadata to IPFS
app.post('/pin-json', async (req, res) => {
  try {
    const { name, description, image, attributes } = req.body;
    
    const metadata = {
      name,
      description,
      image,
      attributes: attributes || [],
      created_at: Date.now()
    };
    
    const ipfsUrl = await relayerUtils.pinJSONToIPFS(metadata);
    
    res.json({
      success: true,
      ipfsUrl,
      metadata
    });
  } catch (error) {
    console.error('IPFS pinning error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get transaction status
app.get('/transaction/:txHash', async (req, res) => {
  try {
    const { txHash } = req.params;
    
    const txInfo = await relayerService.getTransactionInfo(txHash);
    
    res.json({
      success: true,
      ...txInfo
    });
  } catch (error) {
    console.error('Transaction status error:', error);
    res.status(404).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`ScrollMint Relayer running on port ${PORT}`);
  console.log(`Relayer address: ${relayerUtils.relayerWallet.address}`);
  console.log(`Contract address: ${relayerUtils.contractAddress}`);
});

// Clean up old transactions every hour
setInterval(() => {
  relayerService.cleanupOldTransactions();
}, 60 * 60 * 1000);

module.exports = app;