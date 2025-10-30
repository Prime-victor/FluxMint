const { ethers } = require('ethers');
const axios = require('axios');
require('dotenv').config();

class RelayerUtils {
  constructor() {
    this.provider = new ethers.providers.JsonRpcProvider(process.env.SCROLL_RPC_URL);
    this.relayerWallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY, this.provider);
    this.contractAddress = process.env.CONTRACT_ADDRESS;
    this.contractABI = require('../artifacts/contracts/ScrollMintERC721.sol/ScrollMintERC721.json').abi;
    this.contract = new ethers.Contract(this.contractAddress, this.contractABI, this.relayerWallet);
  }

  // Pin JSON to IPFS using Pinata
  async pinJSONToIPFS(json) {
    try {
      const url = `https://api.pinata.cloud/pinning/pinJSONToIPFS`;
      const response = await axios.post(url, json, {
        headers: {
          'pinata_api_key': process.env.PINATA_API_KEY,
          'pinata_secret_api_key': process.env.PINATA_SECRET_API_KEY,
          'Content-Type': 'application/json',
        },
      });
      
      return `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
    } catch (error) {
      console.error('Error pinning to IPFS:', error);
      throw new Error('IPFS pinning failed');
    }
  }

  // Pin file to IPFS
  async pinFileToIPFS(fileBuffer, fileName) {
    try {
      const FormData = require('form-data');
      const formData = new FormData();
      
      formData.append('file', fileBuffer, fileName);
      
      const metadata = JSON.stringify({
        name: fileName,
      });
      formData.append('pinataMetadata', metadata);
      
      const options = JSON.stringify({
        cidVersion: 0,
      });
      formData.append('pinataOptions', options);

      const response = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          headers: {
            'pinata_api_key': process.env.PINATA_API_KEY,
            'pinata_secret_api_key': process.env.PINATA_SECRET_API_KEY,
            ...formData.getHeaders(),
          },
        }
      );
      
      return `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
    } catch (error) {
      console.error('Error pinning file to IPFS:', error);
      throw new Error('File IPFS pinning failed');
    }
  }

  // Validate mint request
  validateMintRequest(request) {
    const { to, tokenURI, nonce, deadline, signature } = request;
    
    if (!to || !tokenURI || nonce === undefined || !deadline || !signature) {
      throw new Error('Missing required fields');
    }
    
    if (!ethers.utils.isAddress(to)) {
      throw new Error('Invalid address');
    }
    
    if (Date.now() > deadline * 1000) {
      throw new Error('Request expired');
    }
    
    return true;
  }

  // Submit meta-transaction
  async submitMetaTransaction(mintRequest) {
    try {
      const { to, tokenURI, nonce, deadline, signature } = mintRequest;
      
      // Estimate gas first
      const gasEstimate = await this.contract.estimateGas.lazyMint(
        to,
        tokenURI,
        nonce,
        deadline,
        signature
      );
      
      // Add 20% buffer
      const gasLimit = gasEstimate.mul(120).div(100);
      
      // Submit transaction with higher gas limit
      const tx = await this.contract.lazyMint(
        to,
        tokenURI,
        nonce,
        deadline,
        signature,
        {
          gasLimit: gasLimit,
        }
      );
      
      console.log(`Transaction submitted: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`Transaction confirmed in block: ${receipt.blockNumber}`);
      
      return {
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        status: receipt.status === 1 ? 'success' : 'failed'
      };
    } catch (error) {
      console.error('Error submitting meta-transaction:', error);
      throw new Error(`Meta-transaction failed: ${error.message}`);
    }
  }

  // Check transaction status
  async getTransactionStatus(txHash) {
    try {
      const receipt = await this.provider.getTransactionReceipt(txHash);
      
      if (!receipt) {
        return { status: 'pending' };
      }
      
      return {
        status: receipt.status === 1 ? 'confirmed' : 'failed',
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      console.error('Error checking transaction status:', error);
      return { status: 'error', error: error.message };
    }
  }
}

module.exports = RelayerUtils;