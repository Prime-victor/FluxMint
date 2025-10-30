import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useMetaTx } from '../hooks/useMetaTx';
import { Loader, CheckCircle, XCircle, ExternalLink } from 'lucide-react';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 400px;
  margin: 0 auto;
`;

const Input = styled.input`
  padding: 0.75rem;
  border: 1px solid #ccc;
  border-radius: 8px;
  font-size: 1rem;
  
  &:focus {
    outline: none;
    border-color: #007bff;
  }
`;

const TextArea = styled.textarea`
  padding: 0.75rem;
  border: 1px solid #ccc;
  border-radius: 8px;
  font-size: 1rem;
  min-height: 100px;
  resize: vertical;
  
  &:focus {
    outline: none;
    border-color: #007bff;
  }
`;

const Button = styled.button`
  padding: 0.75rem 1.5rem;
  background: ${props => props.disabled ? '#ccc' : '#007bff'};
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  
  &:hover {
    background: ${props => props.disabled ? '#ccc' : '#0056b3'};
  }
`;

const Status = styled.div`
  padding: 1rem;
  border-radius: 8px;
  background: ${props => {
    switch (props.status) {
      case 'success': return '#d4edda';
      case 'error': return '#f8d7da';
      default: return '#e2e3e5';
    }
  }};
  color: ${props => {
    switch (props.status) {
      case 'success': return '#155724';
      case 'error': return '#721c24';
      default: return '#383d41';
    }
  }};
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const TransactionLink = styled.a`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #007bff;
  text-decoration: none;
  
  &:hover {
    text-decoration: underline;
  }
`;

const AttributeInput = styled.div`
  display: flex;
  gap: 0.5rem;
  
  input {
    flex: 1;
  }
`;

const AttributeList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const MintButton = ({ provider, onMintSuccess }) => {
  const [nftName, setNftName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [attributes, setAttributes] = useState([]);
  const [traitType, setTraitType] = useState('');
  const [value, setValue] = useState('');
  
  const {
    loading,
    error,
    transaction,
    createMintRequest,
    submitMintRequest,
    checkTransactionStatus,
    pinMetadataToIPFS,
    clearState
  } = useMetaTx();

  const addAttribute = () => {
    if (traitType && value) {
      setAttributes([...attributes, { trait_type: traitType, value }]);
      setTraitType('');
      setValue('');
    }
  };

  const removeAttribute = (index) => {
    setAttributes(attributes.filter((_, i) => i !== index));
  };

  const handleMint = async () => {
    if (!provider || !nftName || !description || !imageUrl) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      clearState();

      // First, pin metadata to IPFS
      const metadata = {
        name: nftName,
        description,
        image: imageUrl,
        attributes
      };

      const ipfsResult = await pinMetadataToIPFS(metadata);
      const tokenURI = ipfsResult.ipfsUrl;

      // Create and sign mint request
      const mintRequest = await createMintRequest(provider, tokenURI);

      // Submit to relayer
      await submitMintRequest(mintRequest);

      if (onMintSuccess) {
        onMintSuccess();
      }
    } catch (err) {
      console.error('Mint error:', err);
    }
  };

  // Poll for transaction status
  useEffect(() => {
    if (transaction?.hash && transaction.status === 'submitted') {
      const interval = setInterval(async () => {
        try {
          const status = await checkTransactionStatus(transaction.hash);
          if (status.status === 'confirmed') {
            setTransaction(prev => ({ ...prev, status: 'confirmed' }));
            clearInterval(interval);
          } else if (status.status === 'failed') {
            setTransaction(prev => ({ ...prev, status: 'failed' }));
            clearInterval(interval);
          }
        } catch (err) {
          console.error('Error checking status:', err);
        }
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [transaction, checkTransactionStatus]);

  const getTransactionUrl = () => {
    if (!transaction?.hash) return '#';
    return `https://sepolia.scrollscan.com/tx/${transaction.hash}`;
  };

  return (
    <Container>
      <h2>Create Gasless NFT</h2>
      
      <Input
        type="text"
        placeholder="NFT Name *"
        value={nftName}
        onChange={(e) => setNftName(e.target.value)}
      />
      
      <TextArea
        placeholder="Description *"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      
      <Input
        type="url"
        placeholder="Image URL *"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
      />
      
      <h3>Attributes (Optional)</h3>
      
      <AttributeInput>
        <Input
          type="text"
          placeholder="Trait Type"
          value={traitType}
          onChange={(e) => setTraitType(e.target.value)}
        />
        <Input
          type="text"
          placeholder="Value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button onClick={addAttribute}>Add</Button>
      </AttributeInput>
      
      <AttributeList>
        {attributes.map((attr, index) => (
          <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span>{attr.trait_type}: {attr.value}</span>
            <button onClick={() => removeAttribute(index)}>Remove</button>
          </div>
        ))}
      </AttributeList>
      
      <Button 
        onClick={handleMint} 
        disabled={loading || !provider || !nftName || !description || !imageUrl}
      >
        {loading ? <Loader size={16} /> : null}
        {loading ? 'Minting...' : 'Mint Gasless NFT'}
      </Button>
      
      {error && (
        <Status status="error">
          <XCircle size={16} />
          Error: {error}
        </Status>
      )}
      
      {transaction && (
        <Status status={transaction.status === 'confirmed' ? 'success' : 'pending'}>
          {transaction.status === 'confirmed' ? (
            <CheckCircle size={16} />
          ) : (
            <Loader size={16} />
          )}
          Transaction {transaction.status}
          {transaction.hash && (
            <TransactionLink href={getTransactionUrl()} target="_blank" rel="noopener noreferrer">
              View on Scrollscan <ExternalLink size={14} />
            </TransactionLink>
          )}
        </Status>
      )}
    </Container>
  );
};

export default MintButton;