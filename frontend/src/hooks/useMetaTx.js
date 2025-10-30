import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';

const RELAYER_URL = process.env.REACT_APP_RELAYER_URL || 'http://localhost:3001';

export const useMetaTx = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [transaction, setTransaction] = useState(null);

  const createMintRequest = useCallback(async (provider, tokenURI) => {
    try {
      setLoading(true);
      setError(null);

      // Get signer
      const signer = provider.getSigner();
      const userAddress = await signer.getAddress();

      // Create EIP-712 typed data
      const domain = {
        name: 'ScrollMint',
        version: '1',
        chainId: 534351, // Scroll testnet
        verifyingContract: process.env.REACT_APP_CONTRACT_ADDRESS
      };

      const types = {
        MintRequest: [
          { name: 'to', type: 'address' },
          { name: 'tokenURI', type: 'string' },
          { name: 'nonce', type: 'uint256' },
          { name: 'deadline', type: 'uint256' }
        ]
      };

      const nonce = Date.now();
      const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now

      const value = {
        to: userAddress,
        tokenURI,
        nonce,
        deadline
      };

      // Sign the typed data
      const signature = await signer._signTypedData(domain, types, value);

      return {
        to: userAddress,
        tokenURI,
        nonce,
        deadline,
        signature
      };
    } catch (err) {
      console.error('Error creating mint request:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const submitMintRequest = useCallback(async (mintRequest) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.post(`${RELAYER_URL}/mint`, mintRequest);
      
      if (response.data.success) {
        setTransaction({
          hash: response.data.transactionHash,
          status: 'submitted'
        });
        return response.data;
      } else {
        throw new Error(response.data.error);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const checkTransactionStatus = useCallback(async (txHash) => {
    try {
      const response = await axios.get(`${RELAYER_URL}/transaction/${txHash}`);
      return response.data;
    } catch (err) {
      console.error('Error checking transaction status:', err);
      throw err;
    }
  }, []);

  const pinMetadataToIPFS = useCallback(async (metadata) => {
    try {
      const response = await axios.post(`${RELAYER_URL}/pin-json`, metadata);
      return response.data;
    } catch (err) {
      console.error('Error pinning to IPFS:', err);
      throw err;
    }
  }, []);

  const clearState = useCallback(() => {
    setLoading(false);
    setError(null);
    setTransaction(null);
  }, []);

  return {
    loading,
    error,
    transaction,
    createMintRequest,
    submitMintRequest,
    checkTransactionStatus,
    pinMetadataToIPFS,
    clearState
  };
};