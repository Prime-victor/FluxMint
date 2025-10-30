const RelayerUtils = require('./utils');

class RelayerService {
  constructor() {
    this.utils = new RelayerUtils();
    this.pendingTransactions = new Map();
  }

  async processMintRequest(mintRequest) {
    try {
      // Validate request
      this.utils.validateMintRequest(mintRequest);
      
      // Check if signature was already used
      const isUsed = await this.utils.contract.usedSignatures(mintRequest.signature);
      if (isUsed) {
        throw new Error('Signature already used');
      }
      
      // Submit meta-transaction
      const result = await this.utils.submitMetaTransaction(mintRequest);
      
      // Store transaction info
      this.pendingTransactions.set(result.transactionHash, {
        ...mintRequest,
        submittedAt: Date.now(),
        status: 'submitted'
      });
      
      return result;
    } catch (error) {
      console.error('Error processing mint request:', error);
      throw error;
    }
  }

  async getTransactionInfo(txHash) {
    const pendingTx = this.pendingTransactions.get(txHash);
    if (!pendingTx) {
      throw new Error('Transaction not found');
    }
    
    const status = await this.utils.getTransactionStatus(txHash);
    return {
      ...pendingTx,
      ...status
    };
  }

  // Clean up old transactions
  cleanupOldTransactions(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    const now = Date.now();
    for (const [txHash, txInfo] of this.pendingTransactions.entries()) {
      if (now - txInfo.submittedAt > maxAge) {
        this.pendingTransactions.delete(txHash);
      }
    }
  }
}

module.exports = RelayerService;