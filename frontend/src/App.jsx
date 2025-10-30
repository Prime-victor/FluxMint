import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { ethers } from 'ethers';
import Web3Modal from 'web3modal';
import WalletConnectProvider from '@walletconnect/web3-provider';
import MintButton from './components/MintButton';
import { Wallet, Zap, Shield } from 'lucide-react';

const Container = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem;
`;

const Header = styled.header`
  text-align: center;
  margin-bottom: 3rem;
  color: white;
`;

const Title = styled.h1`
  font-size: 3rem;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
`;

const Subtitle = styled.p`
  font-size: 1.2rem;
  opacity: 0.9;
`;

const Main = styled.main`
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border-radius: 16px;
  padding: 2rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
`;

const WalletSection = styled.div`
  text-align: center;
  margin-bottom: 2rem;
  padding: 2rem;
  background: #f8f9fa;
  border-radius: 12px;
`;

const ConnectButton = styled.button`
  padding: 1rem 2rem;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 auto;
  
  &:hover {
    background: #0056b3;
  }
`;

const WalletInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
`;

const Address = styled.code`
  background: #e9ecef;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
`;

const Features = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin: 2rem 0;
`;

const Feature = styled.div`
  text-align: center;
  padding: 1.5rem;
  background: #f8f9fa;
  border-radius: 12px;
  
  svg {
    margin: 0 auto 1rem;
    color: #007bff;
  }
`;

const App = () => {
  const [provider, setProvider] = useState(null);
  const [account, setAccount] = useState('');
  const [web3Modal, setWeb3Modal] = useState(null);

  useEffect(() => {
    const providerOptions = {
      walletconnect: {
        package: WalletConnectProvider,
        options: {
          rpc: {
            534351: process.env.REACT_APP_SCROLL_RPC_URL || 'https://sepolia-rpc.scroll.io'
          }
        }
      }
    };

    const web3Modal = new Web3Modal({
      network: 'scrollTestnet',
      cacheProvider: true,
      providerOptions
    });

    setWeb3Modal(web3Modal);

    // If user previously connected, auto connect
    if (web3Modal.cachedProvider) {
      connectWallet();
    }
  }, []);

  const connectWallet = async () => {
    try {
      const instance = await web3Modal.connect();
      const provider = new ethers.providers.Web3Provider(instance);
      const signer = provider.getSigner();
      const address = await signer.getAddress();

      setProvider(provider);
      setAccount(address);

      // Listen for account changes
      instance.on('accountsChanged', (accounts) => {
        setAccount(accounts[0]);
      });

      // Listen for chain changes
      instance.on('chainChanged', (chainId) => {
        console.log('Chain changed:', chainId);
      });

    } catch (error) {
      console.error('Error connecting wallet:', error);
    }
  };

  const disconnectWallet = async () => {
    if (web3Modal) {
      web3Modal.clearCachedProvider();
      setProvider(null);
      setAccount('');
    }
  };

  return (
    <Container>
      <Header>
        <Title>
          <Zap size={48} />
          ScrollMint
        </Title>
        <Subtitle>
          Gasless NFT Minting on Scroll zkEVM
        </Subtitle>
      </Header>

      <Main>
        <WalletSection>
          {!account ? (
            <ConnectButton onClick={connectWallet}>
              <Wallet size={20} />
              Connect Wallet
            </ConnectButton>
          ) : (
            <WalletInfo>
              <h3>Connected Wallet</h3>
              <Address>{account}</Address>
              <button onClick={disconnectWallet} style={{ marginTop: '1rem' }}>
                Disconnect
              </button>
            </WalletInfo>
          )}
        </WalletSection>

        <Features>
          <Feature>
            <Zap size={32} />
            <h3>Gasless Minting</h3>
            <p>Mint NFTs without paying gas fees using meta-transactions</p>
          </Feature>
          <Feature>
            <Shield size={32} />
            <h3>Secure</h3>
            <p>EIP-712 signed messages with replay protection</p>
          </Feature>
          <Feature>
            <Wallet size={32} />
            <h3>Scroll zkEVM</h3>
            <p>Built on Scroll for low-cost and scalable transactions</p>
          </Feature>
        </Features>

        {account ? (
          <MintButton 
            provider={provider}
            onMintSuccess={() => console.log('NFT minted successfully!')}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Please connect your wallet to start minting gasless NFTs</p>
          </div>
        )}
      </Main>
    </Container>
  );
};

export default App;